#!/usr/bin/env node
import path from 'node:path';
import sharp from 'sharp';

// -------- Types
type Rect = { x: number; y: number; w: number; h: number };
type PanelPositions = {
  outerRear: Rect;
  outerFront: Rect;
  insideFront: Rect;
  insideBack: Rect;
};

// -------- Canvas (px)
const DEFAULT_W = 6117;
const DEFAULT_H = 2161;

// -------- Bleed (px)
// If your flat is *trim size only*, set these > 0 and expand your canvas.
// In your case, keep canvas as-is and just *display* bleed in proof & use it for safe areas.
const BLEED_X_PX = 36; // ~3mm at 300dpi (3mm ≈ 35.4px)
const BLEED_Y_PX = 36;

// -------- Panel math (equal-width strip)
function fourStripRects(W: number, H: number): PanelPositions {
  const step = W / 4;
  const cut = (i: number) => Math.round(i * step);
  const xs = [cut(0), cut(1), cut(2), cut(3), W];
  const make = (i: number): Rect => ({
    x: xs[i],
    y: 0,
    w: xs[i + 1] - xs[i],
    h: H,
  });
  return {
    outerRear: make(0),
    outerFront: make(1),
    insideFront: make(2),
    insideBack: make(3),
  };
}

// Bleed per panel
function panelBleedMargins(key: keyof PanelPositions) {
  return {
    left: key === 'outerRear' ? BLEED_X_PX : 0,
    right: key === 'insideBack' ? BLEED_X_PX : 0,
    top: BLEED_Y_PX,
    bottom: BLEED_Y_PX,
  };
}

/**
 * Returns a rectangle inset by the given margins.
 *
 * Typical use: compute a "safe area" by subtracting bleed + padding from a panel.
 *
 * @param r - The source rect (x,y in pixels from top-left; w,h in pixels).
 * @param m - Margins to subtract from each side. Missing sides default to 0.
 *            Positive values shrink the rect; negative values would expand it.
 * @returns A new rect with:
 *          x' = r.x + left,  y' = r.y + top,
 *          w' = r.w - (left + right),  h' = r.h - (top + bottom)
 *
 * Note:
 * - This function does **not** clamp width/height to >= 0. If (left+right) > r.w
 *   or (top+bottom) > r.h, the result will have negative size. Callers should
 *   either validate margins or clamp as needed.
 */
function insetRect(
  r: Rect,
  m: { left?: number; right?: number; top?: number; bottom?: number }
): Rect {
  const left = m.left ?? 0;
  const right = m.right ?? 0;
  const top = m.top ?? 0;
  const bottom = m.bottom ?? 0;

  // Shift origin inward by left/top; reduce width/height by total margins
  return {
    x: r.x + left,
    y: r.y + top,
    w: r.w - left - right,
    h: r.h - top - bottom,
  };

  // If you prefer safety over strictness, you can clamp like this:
  // const w = Math.max(0, r.w - left - right);
  // const h = Math.max(0, r.h - top - bottom);
  // return { x: r.x + left, y: r.y + top, w, h };
}

/**
 * Returns a rectangle expanded by the given margins, but **clamped inside**
 * a containing canvas of size W×H.
 *
 * Typical use: compute the "paint area" for a panel including bleed,
 * without letting it spill outside the sheet.
 *
 * @param r - The source rect (x,y,w,h) in pixels.
 * @param m - Margins to add on each side. Missing sides default to 0.
 *            Positive values expand the rect; negative values would inset it.
 * @param W - Canvas width to clamp against (e.g., full flat width in pixels).
 * @param H - Canvas height to clamp against (e.g., full flat height in pixels).
 * @returns A new rect expanded by margins, then clipped to [0..W]×[0..H]:
 *          x' = max(0, r.x - left)
 *          y' = max(0, r.y - top)
 *          w' = min(W - x', r.w + left + right)
 *          h' = min(H - y', r.h + top + bottom)
 *
 * Notes:
 * - Because margins are added to width/height, w' and h' remain non-negative
 *   when margins are non-negative. If you pass negative margins large enough,
 *   clamping may still yield 0-sized rects.
 * - The function **clips** overshoot at the canvas edges rather than throwing.
 *   That’s usually what you want for full-bleed painting.
 */
function extendRectWithin(
  r: Rect,
  m: { left?: number; right?: number; top?: number; bottom?: number },
  W: number,
  H: number
): Rect {
  const left = m.left ?? 0;
  const right = m.right ?? 0;
  const top = m.top ?? 0;
  const bottom = m.bottom ?? 0;

  // Expand outward by margins
  const x = Math.max(0, r.x - left);
  const y = Math.max(0, r.y - top);
  const w = Math.min(W - x, r.w + left + right);
  const h = Math.min(H - y, r.h + top + bottom);

  // Clamp to canvas so the returned rect never leaves [0..W]×[0..H]
  return { x, y, w, h };
}

// -------- Template loader
function loadTemplate(): {
  W: number;
  H: number;
  rects: PanelPositions;
  bg: string;
  safePad: { x: number; y: number };
} {
  return {
    W: DEFAULT_W,
    H: DEFAULT_H,
    rects: fourStripRects(DEFAULT_W, DEFAULT_H),
    bg: '#FFFFFF',
    safePad: { x: 90, y: 90 },
  };
}

// -------- Simple SVG text panel
function svgTextPanel(
  w: number,
  h: number,
  text: string,
  padX: number,
  padY: number,
  fontPx = 42,
  lineHeight = 1.3,
  align: 'left' | 'center' | 'right' = 'left'
) {
  const estChar = 0.55 * fontPx;
  const maxChars = Math.max(10, Math.floor((w - 2 * padX) / estChar));
  const wrap = (t: string) => {
    const out: string[] = [];
    for (const para of t.replace(/\r/g, '').split(/\n{2,}/)) {
      let line = '';
      for (const word of para.split(/\s+/)) {
        const cand = line ? `${line} ${word}` : word;
        if (cand.length > maxChars) {
          if (line) out.push(line);
          line = word;
        } else line = cand;
      }
      if (line) out.push(line);
      out.push(''); // blank line between paragraphs
    }
    return out;
  };
  const lines = wrap(text);
  const anchor =
    align === 'center' ? 'middle' : align === 'right' ? 'end' : 'start';
  const baseX =
    align === 'center' ? w / 2 : align === 'right' ? w - padX : padX;
  const lh = Math.round(lineHeight * fontPx);
  const startY = padY + fontPx;

  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
      <rect width="100%" height="100%" fill="white"/>
      <g font-family="Arial, Helvetica, sans-serif" font-size="${fontPx}">
        ${lines.map((ln, i) => `<text x="${baseX}" y="${startY + i * lh}" text-anchor="${anchor}" fill="#000">${escapeXml(ln)}</text>`).join('')}
      </g>
    </svg>`
  );
}

function escapeXml(s: string) {
  return s.replace(
    /[&<>"']/g,
    (c) =>
      (
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&apos;',
        }) as any
      )[c]
  );
}

// -------- Proof overlay (bleed shading + trim box + per-panel safe areas + fold line)
function proofOverlaySVG(
  W: number,
  H: number,
  rects: PanelPositions,
  safePad: { x: number; y: number }
) {
  const foldX = rects.insideFront.x;

  const safeRect = (r: Rect, key: keyof PanelPositions) => {
    const b = panelBleedMargins(key);
    return insetRect(r, {
      left: b.left + safePad.x,
      right: b.right + safePad.x,
      top: b.top + safePad.y,
      bottom: b.bottom + safePad.y,
    });
  };

  const label = (r: Rect, txt: string) =>
    `<rect x="${r.x + 10}" y="${r.y + 10}" width="${Math.min(320, r.w - 20)}" height="56" fill="rgba(0,0,0,0.25)" rx="8"/>
     <text x="${r.x + 24}" y="${r.y + 48}" fill="#fff" font-size="28" font-family="Arial">${txt}</text>`;

  const sOuterRear = safeRect(rects.outerRear, 'outerRear');
  const sOuterFront = safeRect(rects.outerFront, 'outerFront');
  const sInsideFront = safeRect(rects.insideFront, 'insideFront');
  const sInsideBack = safeRect(rects.insideBack, 'insideBack');

  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <!-- Bleed shading -->
  <rect x="0" y="0" width="${W}" height="${BLEED_Y_PX}" fill="rgba(0,0,255,0.08)"/>
  <rect x="0" y="${H - BLEED_Y_PX}" width="${W}" height="${BLEED_Y_PX}" fill="rgba(0,0,255,0.08)"/>
  <rect x="0" y="0" width="${BLEED_X_PX}" height="${H}" fill="rgba(0,0,255,0.08)"/>
  <rect x="${W - BLEED_X_PX}" y="0" width="${BLEED_X_PX}" height="${H}" fill="rgba(0,0,255,0.08)"/>

  <!-- Trim box (inside bleed) -->
  <rect x="${BLEED_X_PX}" y="${BLEED_Y_PX}" width="${W - 2 * BLEED_X_PX}" height="${H - 2 * BLEED_Y_PX}"
        fill="none" stroke="rgba(0,0,255,0.5)" stroke-width="2" stroke-dasharray="10 6"/>

  <!-- Panel outlines -->
  <g stroke="rgba(0,0,255,0.35)" stroke-width="2" fill="none">
    <rect x="${rects.outerRear.x}"   y="${rects.outerRear.y}"   width="${rects.outerRear.w}"   height="${rects.outerRear.h}"/>
    <rect x="${rects.outerFront.x}"  y="${rects.outerFront.y}"  width="${rects.outerFront.w}"  height="${rects.outerFront.h}"/>
    <rect x="${rects.insideFront.x}" y="${rects.insideFront.y}" width="${rects.insideFront.w}" height="${rects.insideFront.h}"/>
    <rect x="${rects.insideBack.x}"  y="${rects.insideBack.y}"  width="${rects.insideBack.w}"  height="${rects.insideBack.h}"/>
  </g>

  <!-- Safe areas (panel minus bleed minus padding) -->
  <g stroke="rgba(0,128,0,0.7)" stroke-width="2" fill="none">
    <rect x="${sOuterRear.x}"   y="${sOuterRear.y}"   width="${sOuterRear.w}"   height="${sOuterRear.h}"/>
    <rect x="${sOuterFront.x}"  y="${sOuterFront.y}"  width="${sOuterFront.w}"  height="${sOuterFront.h}"/>
    <rect x="${sInsideFront.x}" y="${sInsideFront.y}" width="${sInsideFront.w}" height="${sInsideFront.h}"/>
    <rect x="${sInsideBack.x}"  y="${sInsideBack.y}"  width="${sInsideBack.w}"  height="${sInsideBack.h}"/>
  </g>

  <!-- Labels -->
  ${label(rects.outerRear, 'OUTER REAR')}
  ${label(rects.outerFront, 'OUTER FRONT')}
  ${label(rects.insideFront, 'INSIDE FRONT')}
  ${label(rects.insideBack, 'INSIDE BACK')}

  <!-- Fold line -->
  <line x1="${foldX}" y1="0" x2="${foldX}" y2="${H}" stroke="rgba(255,0,0,0.65)" stroke-width="3"/>
</svg>`
  );
}

// -------- Core compose
async function compose({
  W,
  H,
  rects,
  bg = '#FFFFFF',
  frontPath,
  message,
  messagePanel = 'insideFront',
  messagePad = { x: 90, y: 90 },
  outPath,
  proof = false,
}: {
  W: number;
  H: number;
  rects: PanelPositions;
  bg?: string;
  frontPath: string;
  message?: string;
  messagePanel?: keyof PanelPositions;
  messagePad?: { x: number; y: number };
  outPath: string;

  proof?: boolean;
}) {
  const composite: sharp.OverlayOptions[] = [];

  // FRONT image on outerFront
  const rFrontPanel = rects.outerFront;
  const rFrontPaint = extendRectWithin(
    rFrontPanel,
    panelBleedMargins('outerFront'),
    W,
    H
  );
  const frontBuf = await sharp(frontPath)
    .resize(rFrontPaint.w, rFrontPaint.h, {
      fit: 'cover',
      position: 'attention',
    })
    .toBuffer();
  composite.push({ input: frontBuf, left: rFrontPaint.x, top: rFrontPaint.y });

  // Inside message constrained to safe area (panel minus bleed minus padding)
  if (message?.trim()) {
    const rPanel = rects[messagePanel];
    const b = panelBleedMargins(messagePanel);
    const safe = insetRect(rPanel, {
      left: b.left + messagePad.x,
      right: b.right + messagePad.x,
      top: b.top + messagePad.y,
      bottom: b.bottom + messagePad.y,
    });
    const svg = svgTextPanel(safe.w, safe.h, message, /*padX*/ 0, /*padY*/ 0);
    const msgBuf = await sharp(svg).png().toBuffer();
    composite.push({ input: msgBuf, left: safe.x, top: safe.y });
  }

  // Proof overlay
  if (proof) {
    const pov = proofOverlaySVG(W, H, rects, messagePad);
    composite.push({ input: pov, left: 0, top: 0 });
  }

  await sharp({ create: { width: W, height: H, channels: 3, background: bg } })
    .composite(composite)
    .png()
    .toFile(outPath);
}

// -------- CLI
async function main() {
  const args = Object.fromEntries(
    process.argv.slice(2).map((s) => {
      const [k, v] = s.startsWith('--') ? s.slice(2).split('=') : [s, ''];
      return [k, v ?? ''];
    })
  );

  const front = args.front ? path.resolve(process.cwd(), args.front) : '';
  const out = args.out || path.resolve(process.cwd(), 'card-flat.png');
  const message = args.message || '';
  const proof = 'proof' in args;

  if (!front) {
    console.error('Missing --front=/path/to/front.jpg');
    process.exit(2);
  }

  const { W, H, rects, bg, safePad } = loadTemplate();

  await compose({
    W,
    H,
    rects,
    bg,
    frontPath: front,
    message: message || undefined,
    messagePad: safePad,
    outPath: out,
    proof,
  });

  console.log(`✓ wrote ${out} (${W}×${H})`);
  console.log(`Panels (x,y,w,h):`, rects);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

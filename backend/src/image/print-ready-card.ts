import sharp from 'sharp';

// The printable sheet is laid out as four vertical panels: outer rear, outer
// front, inside front, and inside back. Prodigi expects a PNG that already
// accounts for the required bleed and trim areas, so the positions and
// dimensions below mirror the research codified in the experimental script.
type Rect = { x: number; y: number; w: number; h: number };
type PanelPositions = {
  outerRear: Rect;
  outerFront: Rect;
  insideFront: Rect;
  insideBack: Rect;
};

// Prodigi's 7x5" card at 300 DPI translates to a 6117x2161px flat layout.
// These values include the extra width needed for the four panels and the
// outer bleed.
const TEMPLATE_WIDTH = 6117 as const;
const TEMPLATE_HEIGHT = 2161 as const;

// The manufacturing spec calls for ~3mm bleed on every edge which equals 36px
// at 300 DPI.
const BLEED_X_PX = 36 as const;
const BLEED_Y_PX = 36 as const;

// Copying the strip math from the prototype: each panel has the same width, so
// cutting the canvas into quarters gives us the absolute coordinates required
// for the composite operation.
const buildPanelRects = (width: number, height: number): PanelPositions => {
  const step = width / 4;
  const cut = (index: number) => Math.round(index * step);
  const xs = [cut(0), cut(1), cut(2), cut(3), width];
  const makeRect = (index: number): Rect => {
    // Clamp defensively so TypeScript understands the coordinates always exist
    // even if rounding ever produced an unexpected gap.
    const startX = xs[index] ?? 0;
    const endX = xs[index + 1] ?? width;
    return {
      x: startX,
      y: 0,
      w: endX - startX,
      h: height,
    };
  };

  return {
    outerRear: makeRect(0),
    outerFront: makeRect(1),
    insideFront: makeRect(2),
    insideBack: makeRect(3),
  };
};

// Only the left-most and right-most panels need bleed on the x-axis. All
// panels receive bleed on the top/bottom edges.
const panelBleedMargins = (panel: keyof PanelPositions) => ({
  left: panel === 'outerRear' ? BLEED_X_PX : 0,
  right: panel === 'insideBack' ? BLEED_X_PX : 0,
  top: BLEED_Y_PX,
  bottom: BLEED_Y_PX,
});

// Sharp composites operate with absolute pixel positions. The helper below
// expands a rectangle by the given margins while clamping the output back into
// the printable canvas, ensuring we never place pixels outside the image.
const extendRectWithin = (
  rect: Rect,
  margins: { left?: number; right?: number; top?: number; bottom?: number },
  canvasWidth: number,
  canvasHeight: number
): Rect => {
  const left = margins.left ?? 0;
  const right = margins.right ?? 0;
  const top = margins.top ?? 0;
  const bottom = margins.bottom ?? 0;

  const x = Math.max(0, rect.x - left);
  const y = Math.max(0, rect.y - top);
  const w = Math.min(canvasWidth - x, rect.w + left + right);
  const h = Math.min(canvasHeight - y, rect.h + top + bottom);

  return { x, y, w, h };
};

// Minimal base64 decoding helper that supports plain payloads and data URLs.
const decodeImage = (value: string): Buffer => {
  const trimmed = value.trim();
  if (trimmed.startsWith('data:')) {
    const commaIndex = trimmed.indexOf(',');
    if (commaIndex === -1) {
      throw new Error('invalid data URL missing comma separator');
    }
    return Buffer.from(trimmed.slice(commaIndex + 1), 'base64');
  }
  return Buffer.from(trimmed, 'base64');
};

// The final layout description used by the composer. Keeping this together
// makes it easier to tweak if Prodigi ever updates their requirements.
const TEMPLATE = {
  width: TEMPLATE_WIDTH,
  height: TEMPLATE_HEIGHT,
  background: '#FFFFFF',
  rects: buildPanelRects(TEMPLATE_WIDTH, TEMPLATE_HEIGHT),
};

// Generates the flat PNG that Prodigi expects. Only the outer front panel is
// populated right now; the inside message area will be wired in once the UI can
// capture the personalised text.
interface PrintReadyCardOptions {
  logoUrl?: string | null;
}

const loadLogoFromUrl = async (logoUrl: string): Promise<Buffer> => {
  const trimmed = logoUrl.trim();
  if (trimmed.length === 0) {
    throw new Error('logo url must not be empty');
  }

  if (trimmed.startsWith('data:')) {
    return decodeImage(trimmed);
  }

  const response = await fetch(trimmed);
  if (!response.ok) {
    throw new Error(`failed to load logo: received ${response.status}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
};

const createPrintReadyCard = async (
  frontImageBase64: string,
  options: PrintReadyCardOptions = {}
): Promise<Buffer> => {
  const frontSource = decodeImage(frontImageBase64);
  const logoUrl = options.logoUrl?.trim();
  const { width, height, background, rects } = TEMPLATE;

  const frontPaintArea = extendRectWithin(
    rects.outerFront,
    panelBleedMargins('outerFront'),
    width,
    height
  );

  const frontBuffer = await sharp(frontSource)
    .resize(frontPaintArea.w, frontPaintArea.h, {
      fit: 'cover',
      position: 'attention',
    })
    .toBuffer();

  const composite = [
    {
      input: frontBuffer,
      left: frontPaintArea.x,
      top: frontPaintArea.y,
    },
  ];

  if (logoUrl) {
    const logoSource = await loadLogoFromUrl(logoUrl);
    const rearPaintArea = extendRectWithin(
      rects.outerRear,
      panelBleedMargins('outerRear'),
      width,
      height
    );

    const { data: logoBuffer, info: logoInfo } = await sharp(logoSource)
      .resize({
        width: Math.max(1, Math.round(rearPaintArea.w * 0.5)),
        height: Math.max(1, Math.round(rearPaintArea.h * 0.5)),
        fit: 'inside',
      })
      .png()
      .toBuffer({ resolveWithObject: true });

    const logoWidth = logoInfo.width ?? rearPaintArea.w;
    const logoHeight = logoInfo.height ?? rearPaintArea.h;

    composite.push({
      input: logoBuffer,
      left:
        rearPaintArea.x +
        Math.max(0, Math.round((rearPaintArea.w - logoWidth) / 2)),
      top:
        rearPaintArea.y +
        Math.max(0, Math.round((rearPaintArea.h - logoHeight) / 2)),
    });
  }

  return sharp({
    create: {
      width,
      height,
      channels: 3,
      background,
    },
  })
    .composite(composite)
    .png()
    .toBuffer();
};

export { createPrintReadyCard };

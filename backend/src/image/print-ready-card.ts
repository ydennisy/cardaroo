import sharp from 'sharp';
import { config } from '../config.js';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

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

const getLogoBuffer = async (): Promise<Buffer> => {
  if (config.CARDAROO_LOGO_URL) {
    try {
      const response = await fetch(config.CARDAROO_LOGO_URL);
      if (response.ok) {
        const arrayBuffer = await response.arrayBuffer();
        return Buffer.from(arrayBuffer);
      }
      // TODO: Add logging here for observability
    } catch (error) {
      // TODO: Add logging here for observability
    }
  }

  // The __dirname variable is not available in ES modules. A common workaround is
  // to derive it from import.meta.url.
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);
  const fallbackLogoPath = path.resolve(__dirname, 'assets', 'cardaroo.webp');
  return fs.readFile(fallbackLogoPath);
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
const createPrintReadyCard = async (
  frontImageBase64: string
): Promise<Buffer> => {
  const frontSource = decodeImage(frontImageBase64);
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

  const logoBuffer = await getLogoBuffer();

  // The rear panel's safe area is inset from the bleed margins.
  const rearMargins = panelBleedMargins('outerRear');
  const rearSafeArea = {
    w: rects.outerRear.w - rearMargins.left - rearMargins.right,
    h: rects.outerRear.h - rearMargins.top - rearMargins.bottom,
  };

  const logoMetadata = await sharp(logoBuffer).metadata();
  const logoAspectRatio = (logoMetadata.width ?? 1) / (logoMetadata.height ?? 1);

  // Size the logo to take up 1/4 of the safe area.
  const targetLogoArea = (rearSafeArea.w * rearSafeArea.h) / 4;
  const logoHeight = Math.sqrt(targetLogoArea / logoAspectRatio);
  const logoWidth = logoHeight * logoAspectRatio;

  const resizedLogoBuffer = await sharp(logoBuffer)
    .resize(Math.round(logoWidth), Math.round(logoHeight))
    .toBuffer();

  // Center the logo within the safe area of the rear panel.
  const safeAreaX = rects.outerRear.x + rearMargins.left;
  const safeAreaY = rects.outerRear.y + rearMargins.top;
  const logoLeft = safeAreaX + (rearSafeArea.w - logoWidth) / 2;
  const logoTop = safeAreaY + (rearSafeArea.h - logoHeight) / 2;

  const composite = [
    {
      input: frontBuffer,
      left: frontPaintArea.x,
      top: frontPaintArea.y,
    },
    {
      input: resizedLogoBuffer,
      left: Math.round(logoLeft),
      top: Math.round(logoTop),
    },
  ];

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

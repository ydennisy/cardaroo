import sharp from 'sharp';

type SceneryImage = { base64: string; mime: string };

const createSceneryImageDefaultFactory = async (): Promise<SceneryImage> => {
  const height = 1024; // 7-side
  const width = Math.round((height * 5) / 7); // 731

  const mime = 'image/png'; // PNG (lossless)
  const buffer = await sharp({
    create: {
      width,
      height,
      channels: 3, // RGB
      background: '#ffffff', // white
    },
  })
    .png() // switch to .jpeg()
    .toBuffer();

  const base64 = buffer.toString('base64');
  return { base64, mime };
};

type CreateSceneryImageFactory = () => Promise<SceneryImage>;

// Allow tests to swap out the expensive Sharp pipeline while production uses the
// default factory. The resolved data is cached via a shared promise so the
// underlying image generation only runs once per process.
let createSceneryImageFactory: CreateSceneryImageFactory =
  createSceneryImageDefaultFactory;
let createSceneryImagePromise: Promise<SceneryImage> | undefined;

const createSceneryImage = async (): Promise<SceneryImage> => {
  // Reuse an existing promise when available and reset the cache if the
  // pipeline rejects. This prevents multiple invocations from triggering
  // separate Sharp work while still surfacing the original error.
  if (!createSceneryImagePromise) {
    createSceneryImagePromise = createSceneryImageFactory().catch((error) => {
      createSceneryImagePromise = undefined;
      throw error;
    });
  }

  return createSceneryImagePromise;
};

const __setCreateSceneryImageFactory = (
  factory?: CreateSceneryImageFactory
) => {
  // Changing the factory should invalidate any previously cached promise so
  // tests can assert the fresh behavior exposed by the injected implementation.
  createSceneryImagePromise = undefined;
  createSceneryImageFactory = factory ?? createSceneryImageDefaultFactory;
};

const addTextOverlay = async (
  b64: string,
  text: string,
  position: 'top' | 'center' | 'bottom' = 'center'
) => {
  const buf = Buffer.from(b64, 'base64');
  const image = sharp(buf);
  const { width, height } = await image.metadata();
  if (!width || !height) {
    throw new Error('image metadata missing dimensions');
  }

  const y = {
    top: '25%',
    center: '50%',
    bottom: '75%',
  }[position];

  const svg = `<svg width="${width}" height="${height}">
    <style>
      text { fill: #000; font-size: 64px; font-family: Arial, sans-serif; dominant-baseline: middle; text-anchor: middle; }
    </style>
    <text x="50%" y="${y}">${text}</text>
  </svg>`;

  const svgBuffer = Buffer.from(svg);
  const out = await image
    .composite([{ input: svgBuffer }])
    .png()
    .toBuffer();
  return out.toString('base64');
};

const toImageBuffer = (input: string): Buffer => {
  if (typeof input !== 'string' || input.trim() === '') {
    throw new TypeError('input must be a non-empty base64 string or data URL.');
  }

  const value = input.trim();
  if (value.startsWith('data:')) {
    const match = /^data:([^;]+);base64,(.*)$/i.exec(value);
    if (!match) {
      throw new Error('invalid data URL missing `;base64,` or payload');
    }
    const payload = match[2];
    if (!payload) {
      throw new Error(
        'payload in provided data URL is undefined, expected a string'
      );
    }
    return Buffer.from(payload.replace(/\s/g, ''), 'base64');
  }

  return Buffer.from(value.replace(/\s/g, ''), 'base64');
};

const extractImageMeta = async (b64: string) => {
  const buffer = toImageBuffer(b64);
  const meta = await sharp(buffer).metadata();
  return JSON.stringify(meta, null, 2);
};

const gcd = (a: number, b: number): number => {
  return b === 0 ? a : gcd(b, a % b);
};

const formatAspectRatioLabel = (width: number, height: number): string => {
  const safeWidth = Math.max(Math.round(width), 1);
  const safeHeight = Math.max(Math.round(height), 1);
  const divisor = gcd(safeWidth, safeHeight);
  return `${safeWidth / divisor}:${safeHeight / divisor}`;
};

const describeImage = async (b64: string) => {
  const buffer = toImageBuffer(b64);
  const metadata = await sharp(buffer).metadata();
  const width = metadata.width ?? null;
  const height = metadata.height ?? null;
  const sizeBytes = buffer.byteLength;
  const pixels = width && height ? width * height : null;
  const aspectRatio =
    width && height ? Number((width / height).toFixed(3)) : null;
  const aspectRatioLabel =
    width && height ? formatAspectRatioLabel(width, height) : null;

  return {
    format: metadata.format ?? null,
    width,
    height,
    sizeBytes,
    megabytes: Number((sizeBytes / (1024 * 1024)).toFixed(2)),
    pixels,
    aspectRatio,
    aspectRatioLabel,
  };
};

const getImageMimeType = async (b64: string) => {
  const { format } = await describeImage(b64);
  switch (format) {
    case 'png':
      return 'image/png';
    default:
      throw new Error(`unknown image format: ${format}`);
  }
};

export {
  createSceneryImage,
  extractImageMeta,
  addTextOverlay,
  describeImage,
  __setCreateSceneryImageFactory,
  getImageMimeType,
};

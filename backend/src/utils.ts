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

const extractImageMeta = async (b64: string) => {
  if (typeof b64 !== 'string' || b64.trim() === '') {
    throw new TypeError('input must be a non-empty base64 string or data URL.');
  }

  const s = b64.trim();

  let buf;

  // data URL?
  if (s.startsWith('data:')) {
    const m = /^data:([^;]+);base64,(.*)$/i.exec(s);
    if (!m) throw new Error('invalid data URL missing `;base64,` or payload');
    // const mime = m[1]; // string (not undefined after the guard)
    const payload = m[2]; // string (not undefined after the guard)
    if (!payload) {
      throw new Error(
        'payload in provided data URL is undefined, expected a string'
      );
    }
    buf = Buffer.from(payload.replace(/\s/g, ''), 'base64');
    // return { buffer, mime };
  }

  // raw base64
  buf = Buffer.from(s.replace(/\s/g, ''), 'base64');

  const meta = await sharp(buf).metadata();
  return JSON.stringify(meta, null, 2);
};

export {
  createSceneryImage,
  extractImageMeta,
  addTextOverlay,
  __setCreateSceneryImageFactory,
};

import sharp from 'sharp';

const createSceneryImage = async () => {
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

export { createSceneryImage, extractImageMeta };

import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { getLogger } from './logger.js';
import { config } from './config.js';
import { GoogleGenAI } from '@google/genai';
import { File } from 'node:buffer';
import { z } from 'zod';

const app = new Hono();
const log = getLogger('server');
const genAI = new GoogleGenAI({ apiKey: config.GEMINI_API_KEY });

const cardDataSchema = z.object({
  description: z.string().min(1),
  occasion: z.string().min(1),
  customOccasion: z.string().optional(),
  artStyle: z.string().min(1),
  customStyle: z.string().optional(),
});

app.use(cors());

app.post('/generate-card', async (c) => {
  const body = await c.req.parseBody();
  const image = body['image'];
  if (!(image instanceof File)) {
    return c.json({ error: 'image is required' }, 400);
  }

  const { image: _img, ...rawData } = body as Record<string, unknown>;
  const parsed = cardDataSchema.safeParse(rawData);
  if (!parsed.success) {
    return c.json({ error: parsed.error.flatten() }, 400);
  }

  const cardInfo = parsed.data;
  const description = Object.entries(cardInfo)
    .map(([k, v]) => `${k}: ${v}`)
    .join(', ');
  const prompt = `Create a greetings card using the uploaded image. ${description}`;

  try {
    const buffer = Buffer.from(await image.arrayBuffer());
    const base64Image = buffer.toString('base64');
    const result = await genAI.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt },
            { inlineData: { data: base64Image, mimeType: image.type } },
          ],
        },
      ],
    });
    const card = result.data;
    if (!card) {
      return c.json({ error: 'failed to generate card' }, 500);
    }
    return c.json({ image: card });
  } catch (err) {
    log.error(err);
    return c.json({ error: 'generation failed' }, 500);
  }
});

async function main() {
  const server = serve(
    {
      port: config.PORT,
      fetch: app.fetch,
    },
    (info) => {
      log.info(`server listening on http://localhost:${info.port}`);
    }
  );

  process.on('SIGINT', () => {
    server.close();
    process.exit(0);
  });

  process.on('SIGTERM', () => {
    server.close((err) => {
      if (err) {
        log.error(err);
        process.exit(1);
      }
      process.exit(0);
    });
  });
}

main();

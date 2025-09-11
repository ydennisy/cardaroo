import { File } from 'node:buffer';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { z } from 'zod';
import { getLogger } from './logger.js';
import { config } from './config.js';
import { generateCardUseCase, getQuoteUseCase } from './use-cases/index.js';

const app = new Hono();
const log = getLogger('server');

const generateCardSchema = z.object({
  description: z.string().min(1),
  occasion: z.string().min(1),
  customOccasion: z.string().optional(),
  artStyle: z.string().min(1),
  customStyle: z.string().optional(),
  image: z
    .instanceof(File)
    .refine(
      (file) => ['image/png', 'image/jpg', 'image/jpeg'].includes(file.type),
      {
        message: 'Invalid file type',
      }
    ),
});

const getQuoteSchema = z.object({
  destinationCountryCode: z.string().min(2).max(2),
  currencyCode: z.enum(['GBP', 'USD', 'EUR']),
});

app.use(cors());

app.post('/generate-card', async (c) => {
  const body = await c.req.parseBody();
  const parsed = generateCardSchema.safeParse(body);
  if (!parsed.success) {
    log.error(parsed.error);
    return c.json('Invalid payload', 400);
  }

  try {
    const result = await generateCardUseCase.execute(parsed.data);
    return c.json({ result });
  } catch (err) {
    log.error(err);
    return c.json({ error: 'failed to generate card' }, 500);
  }
});

app.get('/get-quote', async (c) => {
  const query = c.req.query();
  const parsed = getQuoteSchema.safeParse(query);
  if (!parsed.success) {
    log.error(parsed.error);
    return c.json('Invalid query parameters', 400);
  }

  try {
    const quotes = await getQuoteUseCase.execute(parsed.data);
    return c.json({ quotes });
  } catch (err) {
    log.error(err);
    return c.json({ error: 'failed to get quotes' }, 500);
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

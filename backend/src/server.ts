import { File } from 'node:buffer';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { z } from 'zod';
import { getLogger } from './logger.js';
import { config } from './config.js';
import {
  generateCardUseCase,
  getQuoteUseCase,
  createCheckoutSessionUseCase,
  handleCheckoutWebhooks,
  getProductDetailsUseCase,
  getImageUseCase,
} from './use-cases/index.js';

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
  destinationCountryCode: z.string().min(2).max(2).default('GB'),
  currencyCode: z.enum(['GBP', 'USD', 'EUR']).default('GBP'),
});

const getImageParamsSchema = z.object({
  id: z.string().min(1),
  stage: z.enum(['original', 'generated', 'upscaled']),
});

const createCheckoutSessionSchema = z.object({
  shippingMethod: z.enum([
    'budget',
    'standard',
    'standardplus',
    'express',
    'overnight',
  ]),
  currencyCode: z.enum(['GBP', 'USD', 'EUR']),
  destinationCountryCode: z.string().min(2).max(2),
  cardCost: z.number().positive(),
  shippingCost: z.number().nonnegative(),
  taxCost: z.number().nonnegative(),
  totalCost: z.number().positive(),
  cardImageBase64: z.string().optional(),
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

app.post('/create-checkout-session', async (c) => {
  const body = await c.req.json();
  const parsed = createCheckoutSessionSchema.safeParse(body);
  if (!parsed.success) {
    log.error(parsed.error);
    return c.json('Invalid payload', 400);
  }

  try {
    const result = await createCheckoutSessionUseCase.execute(parsed.data);
    return c.json({ result });
  } catch (err) {
    log.error(err);
    return c.json({ error: 'failed to create checkout session' }, 500);
  }
});

app.get('/images/:id', async (c) => {
  const id = c.req.param('id');
  const stage = c.req.query('stage');
  const parsed = getImageParamsSchema.safeParse({ id, stage });
  if (!parsed.success) {
    log.error(parsed.error);
    return c.json('Invalid parameters', 400);
  }

  try {
    const { image } = await getImageUseCase.execute(parsed.data);
    const buffer = Buffer.from(image, 'base64');
    return new Response(buffer, {
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch (err) {
    log.error(err);
    return c.json({ error: 'failed to load image' }, 500);
  }
});

app.get('/products/:sku', async (c) => {
  const sku = c.req.param('sku');
  const parsed = z.object({ sku: z.string().min(1) }).safeParse({ sku });
  if (!parsed.success) {
    log.error(parsed.error);
    return c.json('Invalid sku', 400);
  }

  try {
    const product = await getProductDetailsUseCase.execute(parsed.data);
    return c.json({ product });
  } catch (err) {
    log.error(err);
    return c.json({ error: 'failed to get product details' }, 500);
  }
});

app.post('/checkout/webhooks', async (c) => {
  // Stripe requires an unparsed string to verify the signature
  const payload = await c.req.text();
  const signature = c.req.header('stripe-signature');

  if (!signature) {
    return c.json({ error: 'missing required `stripe-signature` header' }, 400);
  }

  try {
    await handleCheckoutWebhooks.execute({ payload, signature });
    return c.json(undefined, 200);
  } catch (err) {
    log.error(err);
    return c.json({ error: 'failed to handle checkout webhook' }, 500);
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

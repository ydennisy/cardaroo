import { File } from 'node:buffer';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { z } from 'zod';
import { getLogger } from './logger.js';
import { config } from './config.js';
import {
  createCardUseCase,
  getQuoteUseCase,
  createCheckoutSessionUseCase,
  handleStripeWebhooks,
  handleProdigiWebhooks,
  getProductDetailsUseCase,
  getImageUseCase,
  createOrderDraftUseCase,
  ordersRepository,
  sendEcardUseCase,
  getEcardUseCase,
  listCardsUseCase,
  generateCardVariationsUseCase,
  finalizeCardVariationUseCase,
} from './use-cases/index.js';
import { currencyCodes, shippingMethods } from './domain/commerce.js';
import { DomainError, isDomainError, toErrorResponse } from './errors.js';
import { adminRoutes } from './modules/admin/router.js';
import type { ClientErrorStatusCode } from 'hono/utils/http-status';
import type { MiddlewareHandler } from 'hono';

const app = new Hono();
const log = getLogger('server');

const domainErrorStatusMap: Record<string, ClientErrorStatusCode> = {
  PROHIBITED_CONTENT: 422,
};

const getDomainErrorStatus = (error: DomainError): ClientErrorStatusCode => {
  return domainErrorStatusMap[error.code] ?? 400;
};

const generateCardSchema = z.object({
  description: z.string().min(1),
  occasion: z.string().min(1),
  artStyle: z.string().min(1),
  image: z
    .instanceof(File)
    .refine(
      (file) => ['image/png', 'image/jpg', 'image/jpeg'].includes(file.type),
      {
        message: 'Invalid file type',
      }
    ),
});

const adminGenerateCardSchema = generateCardSchema.extend({
  prompt: z.string().min(1),
});

const getQuoteSchema = z.object({
  destinationCountryCode: z.string().min(2).max(2).default('GB'),
  currencyCode: z.enum(currencyCodes).default(currencyCodes[0]),
});

const getImageParamsSchema = z.object({
  id: z.string().min(1),
  stage: z.enum(['original', 'generated', 'upscaled', 'print']),
});

const createOrderSchema = z.object({
  cardId: z.string().min(1),
  shippingMethod: z.enum(shippingMethods),
  destinationCountryCode: z.string().min(2).max(2),
  currencyCode: z.enum(currencyCodes),
  cardCost: z.number().positive(),
  shippingCost: z.number().nonnegative(),
  taxCost: z.number().nonnegative(),
  totalCost: z.number().positive(),
  recipient: z.object({
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    addressLine1: z.string().min(1),
    addressLine2: z.string().optional(),
    city: z.string().min(1),
    stateProvince: z.string().optional(),
    postalCode: z.string().min(1),
    countryCode: z.string().min(2).max(2),
  }),
});

const createEcardSchema = z.object({
  cardId: z.string(),
  from: z.email(),
  to: z.email(),
  message: z.string(),
});

const getEcardParamsSchema = z.object({
  id: z.string().min(1),
});

const listAdminCardsSchema = z.object({
  offset: z.coerce.number().int().min(0).default(0),
  limit: z.coerce.number().int().min(1).max(10).default(1),
});

app.use(
  cors({
    origin: config.FRONTEND_URL,
    allowHeaders: ['Content-Type', 'Authorization'],
  })
);

const unauthorizedResponse = (c: Parameters<MiddlewareHandler>[0]) => {
  return c.json({ error: 'unauthorized' }, 401);
};

const adminAuth: MiddlewareHandler = async (c, next) => {
  const header = c.req.header('Authorization');

  if (!header?.startsWith('Basic ')) {
    return unauthorizedResponse(c);
  }

  const encoded = header.slice('Basic '.length);

  let decoded: string;
  try {
    decoded = Buffer.from(encoded, 'base64').toString('utf8');
  } catch {
    return unauthorizedResponse(c);
  }

  const separatorIndex = decoded.indexOf(':');
  if (separatorIndex < 0) {
    return unauthorizedResponse(c);
  }

  const username = decoded.slice(0, separatorIndex);
  const password = decoded.slice(separatorIndex + 1);

  if (
    username !== config.ADMIN_USERNAME ||
    password !== config.ADMIN_PASSWORD
  ) {
    return unauthorizedResponse(c);
  }

  return next();
};

app.use('/api/admin/*', adminAuth);

app.get('/api/admin/cards', async (c) => {
  const query = c.req.query();
  const parsed = listAdminCardsSchema.safeParse(query);
  if (!parsed.success) {
    log.error(parsed.error);
    return c.json({ error: 'invalid query parameters' }, 400);
  }

  try {
    const result = await listCardsUseCase.execute(parsed.data);
    return c.json(result);
  } catch (err) {
    log.error(err);
    return c.json({ error: 'failed to load admin cards' }, 500);
  }
});

app.post('/api/admin/cards', async (c) => {
  const body = await c.req.parseBody();
  const parsed = adminGenerateCardSchema.safeParse(body);
  if (!parsed.success) {
    log.error(parsed.error);
    return c.json('invalid payload', 400);
  }

  try {
    const result = await createCardUseCase.execute({
      description: parsed.data.description,
      occasion: parsed.data.occasion,
      artStyle: parsed.data.artStyle,
      image: parsed.data.image,
      prompt: parsed.data.prompt,
    });
    return c.json({ result });
  } catch (err) {
    log.error(err);
    if (isDomainError(err)) {
      return c.json(toErrorResponse(err), {
        status: getDomainErrorStatus(err),
      });
    }
    return c.json({ error: { message: 'failed to generate card' } }, 500);
  }
});

app.route('/api/admin', adminRoutes());

app.get('/api/health', (c) => {
  return c.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.post('/api/cards', async (c) => {
  const body = await c.req.parseBody();
  const parsed = generateCardSchema.safeParse(body);
  if (!parsed.success) {
    log.error(parsed.error);
    return c.json('invalid payload', 400);
  }

  try {
    const result = await createCardUseCase.execute(parsed.data);
    return c.json({ result });
  } catch (err) {
    log.error(err);
    if (isDomainError(err)) {
      return c.json(toErrorResponse(err), {
        status: getDomainErrorStatus(err),
      });
    }
    return c.json({ error: { message: 'failed to generate card' } }, 500);
  }
});

app.post('/api/cards/variations', async (c) => {
  const body = await c.req.parseBody();
  const parsed = generateCardSchema.safeParse(body);
  if (!parsed.success) {
    log.error(parsed.error);
    return c.json('invalid payload', 400);
  }

  try {
    const result = await generateCardVariationsUseCase.execute(parsed.data);
    return c.json({ result });
  } catch (err) {
    log.error(err);
    if (isDomainError(err)) {
      return c.json(toErrorResponse(err), {
        status: getDomainErrorStatus(err),
      });
    }
    return c.json(
      { error: { message: 'failed to generate card variations' } },
      500
    );
  }
});

app.post('/api/cards/:id/finalize', async (c) => {
  const id = c.req.param('id');
  if (!id) {
    return c.json('invalid card id', 400);
  }

  try {
    const result = await finalizeCardVariationUseCase.execute({ id });
    return c.json({ result });
  } catch (err) {
    log.error(err);
    if (isDomainError(err)) {
      return c.json(toErrorResponse(err), {
        status: getDomainErrorStatus(err),
      });
    }
    return c.json({ error: { message: 'failed to finalize card' } }, 500);
  }
});

app.get('/api/quotes', async (c) => {
  const query = c.req.query();
  const parsed = getQuoteSchema.safeParse(query);
  if (!parsed.success) {
    log.error(parsed.error);
    return c.json('Invalid query parameters', 400);
  }

  try {
    const quotes = await getQuoteUseCase.execute(parsed.data);
    // allow CDN caches to serve quotes for four hours while keeping browser caches disabled
    c.header('Cache-Control', 'public, max-age=0, s-maxage=14400');
    return c.json({ quotes });
  } catch (err) {
    log.error(err);
    return c.json({ error: 'failed to get quotes' }, 500);
  }
});

app.post('/api/ecards', async (c) => {
  const body = await c.req.json();
  const parsed = createEcardSchema.safeParse(body);
  if (!parsed.success) {
    log.error(parsed.error);
    return c.json('invalid payload', 400);
  }

  try {
    await sendEcardUseCase.execute(parsed.data);
    return c.json(undefined, 201);
  } catch (err) {
    return c.json('failed to send ecard', 500);
  }
});

app.get('/api/ecards/:id', async (c) => {
  const id = c.req.param('id');
  const parsed = getEcardParamsSchema.safeParse({ id });
  if (!parsed.success) {
    log.error(parsed.error);
    return c.json('invalid parameters', 400);
  }

  try {
    const ecard = await getEcardUseCase.execute({ id: parsed.data.id });
    if (!ecard) {
      return c.json({ error: 'ecard not found' }, 404);
    }
    return c.json({ ecard });
  } catch (err) {
    log.error(err);
    return c.json({ error: 'failed to get ecard' }, 500);
  }
});

// Orders API
app.post('/api/orders', async (c) => {
  const body = await c.req.json();
  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    log.error(parsed.error);
    return c.json('invalid payload', 400);
  }

  try {
    const p = parsed.data;
    const result = await createOrderDraftUseCase.execute({
      cardId: p.cardId,
      shippingMethod: p.shippingMethod,
      destinationCountryCode: p.destinationCountryCode,
      currencyCode: p.currencyCode,
      cardCost: p.cardCost,
      shippingCost: p.shippingCost,
      taxCost: p.taxCost,
      totalCost: p.totalCost,
      recipient: {
        firstName: p.recipient.firstName,
        lastName: p.recipient.lastName,
        addressLine1: p.recipient.addressLine1,
        addressLine2: p.recipient.addressLine2 ?? null,
        city: p.recipient.city,
        stateOrCounty: p.recipient.stateProvince ?? null,
        postalCode: p.recipient.postalCode,
        countryCode: p.recipient.countryCode,
      },
    });
    return c.json({ order: result });
  } catch (err) {
    log.error(err);
    return c.json({ error: 'failed to create order' }, 500);
  }
});

app.post('/api/orders/:id/checkout', async (c) => {
  const id = c.req.param('id');
  const parsed = z.object({ id: z.string().min(1) }).safeParse({ id });
  if (!parsed.success) {
    log.error(parsed.error);
    return c.json('Invalid order id', 400);
  }
  try {
    const result = await createCheckoutSessionUseCase.execute(parsed.data.id);
    return c.json({ result });
  } catch (err) {
    log.error(err);
    return c.json({ error: 'failed to create checkout session' }, 500);
  }
});

app.get('/api/orders/:id', async (c) => {
  const id = c.req.param('id');
  const parsed = z.object({ id: z.string().min(1) }).safeParse({ id });
  if (!parsed.success) {
    log.error(parsed.error);
    return c.json('Invalid order id', 400);
  }
  try {
    const order = await ordersRepository.findById(parsed.data.id);
    if (!order) return c.json({ error: 'order not found' }, 404);
    return c.json({ order });
  } catch (err) {
    log.error(err);
    return c.json({ error: 'failed to get order' }, 500);
  }
});

app.get('/api/images/:id', async (c) => {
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

app.get('/api/products/:sku', async (c) => {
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

app.post('/api/webhooks/prodigi', async (c) => {
  let rawPayload: string;
  try {
    rawPayload = await c.req.text();
  } catch (err) {
    log.error(err);
    return c.json({ error: 'invalid payload' }, 400);
  }

  let event: unknown;
  try {
    event = JSON.parse(rawPayload);
  } catch (err) {
    log.error(err);
    return c.json({ error: 'invalid payload' }, 400);
  }

  try {
    const result = await handleProdigiWebhooks.execute({ event, rawPayload });
    if (result === 'stored') {
      return c.json(undefined, 200);
    }
    if (result === 'duplicate') {
      return c.json({ status: 'already_processed' }, 200);
    }
    return c.json({ error: 'invalid event' }, 400);
  } catch (err) {
    log.error(err);
    return c.json({ error: 'failed to handle prodigi webhook' }, 500);
  }
});

app.post('/api/webhooks/stripe', async (c) => {
  // Stripe requires an unparsed string to verify the signature
  const payload = await c.req.text();
  const signature = c.req.header('stripe-signature');

  if (!signature) {
    return c.json({ error: 'missing required `stripe-signature` header' }, 400);
  }

  try {
    await handleStripeWebhooks.execute({ payload, signature });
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

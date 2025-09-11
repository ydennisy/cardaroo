import { z } from 'zod';

const ConfigSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']),
  PORT: z.coerce.number().int(),
  LOG_LEVEL: z.enum(['debug', 'info']),
  LOG_PRETTY: z.coerce.boolean(),
  FRONTEND_URL: z.string(),
  USE_MOCK_AI: z.coerce.boolean().default(false),
  GEMINI_API_KEY: z.string(),
  PRODIGI_API_KEY: z.string(),
  STRIPE_SECRET_KEY: z.string(),
  STRIPE_WEBHOOK_SECRET: z.string(),
});

const config = ConfigSchema.parse(process.env);

export { config };

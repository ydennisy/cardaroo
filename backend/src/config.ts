import { z } from 'zod';

const booleanStringSchema = z.string().transform((value) => {
  if (value === 'true') {
    return true;
  } else if (value === 'false') {
    return false;
  } else {
    throw new Error("The string must be 'true' or 'false'");
  }
});

const ConfigSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']),
  PORT: z.coerce.number().int(),
  LOG_LEVEL: z.enum(['debug', 'info']),
  LOG_PRETTY: booleanStringSchema,
  FRONTEND_URL: z.string(),
  USE_MOCK_AI: booleanStringSchema,
  GEMINI_API_KEY: z.string(),
  GOOGLE_CLOUD_PROJECT: z.string(),
  GOOGLE_CLOUD_LOCATION: z.string(),
  REPLICATE_API_KEY: z.string(),
  PRODIGI_API_KEY: z.string(),
  STRIPE_SECRET_KEY: z.string(),
  STRIPE_WEBHOOK_SECRET: z.string(),
});

const config = ConfigSchema.parse(process.env);

export { config };

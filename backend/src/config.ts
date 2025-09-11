import { z } from 'zod';

const ConfigSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']),
  PORT: z.coerce.number().int(),
  LOG_LEVEL: z.enum(['debug', 'info']),
  LOG_PRETTY: z.coerce.boolean(),
  GEMINI_API_KEY: z.string(),
  PRODIGI_API_KEY: z.string(),
});

const config = ConfigSchema.parse(process.env);

export { config };

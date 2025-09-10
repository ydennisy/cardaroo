import { z } from 'zod';

const ConfigSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']),
  PORT: z.coerce.number().int(),
  LOG_LEVEL: z.enum(['debug', 'info']),
  LOG_PRETTY: z.coerce.boolean(),
});

const config = ConfigSchema.parse(process.env);

export { config };
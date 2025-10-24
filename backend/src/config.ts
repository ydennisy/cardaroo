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

const optionalStringSchema = z.string().trim().min(1).optional();

const adminCredentialSchema = z
  .string()
  .optional()
  .transform((value) => (value ?? 'admin').trim())
  .refine((value) => value.length > 0, 'admin credential must not be empty');

const ConfigSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']),
    PORT: z.coerce.number().int(),
    LOG_LEVEL: z.enum(['debug', 'info']),
    LOG_PRETTY: booleanStringSchema,
    FRONTEND_URL: z.string(),
    DATABASE_URL: z.string(),
    DATABASE_TOKEN: optionalStringSchema,
    USE_MOCK_AI: booleanStringSchema,
    USE_GCLOUD_STORAGE: booleanStringSchema,
    GOOGLE_CLOUD_PROJECT: z.string(),
    GOOGLE_CLOUD_LOCATION: z.string(),
    GOOGLE_CLOUD_STORAGE_BUCKET: z.string(),
    PRODIGI_API_KEY: z.string(),
    PRODIGI_API_URL: z.string(),
    STRIPE_SECRET_KEY: z.string(),
    STRIPE_WEBHOOK_SECRET: z.string(),
    RESEND_API_KEY: z.string(),
    CARDEROO_LOGO_URL: optionalStringSchema,
    ADMIN_USERNAME: adminCredentialSchema,
    ADMIN_PASSWORD: adminCredentialSchema,
    FACEBOOK_PAGE_ID: z.coerce.number().int(),
    FACEBOOK_BUSINESS_USER_TOKEN: z.string(),
  })
  .superRefine((parsedConfig, ctx) => {
    const requiresDatabaseToken =
      parsedConfig.DATABASE_URL.startsWith('libsql://');

    if (requiresDatabaseToken && !parsedConfig.DATABASE_TOKEN) {
      ctx.addIssue({
        code: 'custom',
        path: ['DATABASE_TOKEN'],
        message:
          'DATABASE_TOKEN is required when DATABASE_URL uses the libsql:// protocol',
      });
    }
  });

const config = ConfigSchema.parse(process.env);

export { config };

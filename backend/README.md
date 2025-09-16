# Gcards Backend

- **Stack:** Node.js + TypeScript with Hono, Drizzle ORM (libsql/Turso), Pino
  logging, Stripe, Resend, and Google Cloud Storage clients.
- **Run:** `pnpm install` (once) then `pnpm --filter backend dev` (set the env
  vars described in `src/config.ts`; local tooling expects the API on
  http://localhost:5555).
- **Tests:** No automated backend test suite yet (integration is covered via the
  shared Playwright E2E tests).
- **Typecheck:** `pnpm --filter backend typecheck`.
- **Migrations:** `pnpm --filter backend db:migrate:remote` loads credentials
  from `.env.remote` (override with `REMOTE_ENV_FILE`) and applies Drizzle
  migrations to the Turso database (supports `DATABASE_TOKEN` or
  `DATABASE_AUTH_TOKEN`).
- **Deploy:** GitHub Actions calls `make gcloud-deploy` to publish the service
  to Google Cloud Run (`gcards-backend` in project `kg1-prod-405611`).

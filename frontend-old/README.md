# Gcards Frontend

- **Stack:** Nuxt 4 (Vue 3 + Nitro), Nuxt UI, Tailwind CSS, TypeScript.
- **Run:** `pnpm install` (once) then `pnpm --filter frontend dev` (dev server
  on http://localhost:3000; set `NUXT_PUBLIC_API_BASE` for the backend URL).
- **Tests:** No dedicated unit tests yet; end-to-end coverage lives in `/e2e`
  and runs with `pnpm --filter e2e test`.
- **Typecheck:** `pnpm --filter frontend typecheck`.
- **Deploy:** GitHub Actions builds `pnpm --filter frontend generate` and
  deploys the static site to Firebase Hosting (`kg1-prod-405611`).

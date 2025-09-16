# Nuxt Minimal Starter

Look at the
[Nuxt documentation](https://nuxt.com/docs/getting-started/introduction) to
learn more.

## Setup

Make sure to install dependencies:

```bash
# npm
npm install

# pnpm
pnpm install

# yarn
yarn install

# bun
bun install
```

## Development Server

Start the development server on `http://localhost:3000`:

```bash
# npm
npm run dev

# pnpm
pnpm dev

# yarn
yarn dev

# bun
bun run dev
```

## Production

Build the application for production:

```bash
# npm
npm run build

# pnpm
pnpm build

# yarn
yarn build

# bun
bun run build
```

Locally preview production build:

```bash
# npm
npm run preview

# pnpm
pnpm preview

# yarn
yarn preview

# bun
bun run preview
```

Check out the
[deployment documentation](https://nuxt.com/docs/getting-started/deployment) for
more information.

## API Base URL

- Configure the backend base URL via `runtimeConfig.public.apiBase` using the
  env var `NUXT_PUBLIC_API_BASE`.
- For local dev, copy `.env.example` to `.env.local` and set
  `NUXT_PUBLIC_API_BASE=http://localhost:5555`.
- For production on Firebase Hosting (static), set `NUXT_PUBLIC_API_BASE` at
  build time, e.g.:

```bash
NUXT_PUBLIC_API_BASE="https://api.example.com" pnpm build
firebase deploy --only hosting
```

- Alternatively, if your backend runs on Cloud Run or Functions, configure a
  Hosting rewrite to keep FE calls relative to `/api` and avoid CORS.

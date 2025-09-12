You’ve got three clean ways to get “instant first paint + SEO” on Google Cloud
with a separate Hono backend. The common theme: **pre-render Nuxt to static
HTML** and put it behind Google’s CDN; run **Hono on Cloud Run**; route `/api`
to Hono. That keeps TTFB tiny and SEO happy.

---

# Recommended architecture

- **Nuxt (SSG/prerendered) →** Firebase Hosting (built on Google CDN) **or**
  Cloud Storage + Cloud CDN
- **Hono backend →** Cloud Run (container, autoscaling, service-account auth is
  native)
- **Routing:** either `/api/**` path-based routing (same domain) or
  `api.example.com` subdomain.

This gives you:

- **Very fast first load:** static HTML at the edge with long-cache assets.
- **SEO:** real HTML at crawl time, not client-rendered.
- **Simple Google auth:** assign a service account to Cloud Run for
  backend-to-Google access (no JSON keys needed).

---

# Option A (easiest): Firebase Hosting (+ CDN) for Nuxt static, Cloud Run for Hono

## 1) Nuxt config for SSG/prerender

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  ssr: true,
  routeRules: {
    '/**': { prerender: true }, // SSG by default
  },
  nitro: {
    prerender: {
      crawlLinks: true, // discover links at build time
      // Add any route seeds you need if not link-discoverable:
      routes: ['/', '/about', '/blog'],
    },
  },
});
```

Build:

```bash
npx nuxi generate             # outputs static site at .output/public
```

## 2) Deploy static to Firebase Hosting

```bash
npm i -g firebase-tools
firebase init hosting          # set public dir to .output/public
firebase deploy --only hosting
```

`firebase.json` (good caching for speed + SEO):

```json
{
  "hosting": {
    "public": ".output/public",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "headers": [
      {
        "source": "**/*.@(js|css|png|jpg|jpeg|gif|svg|webp|ico|woff|woff2)",
        "headers": [
          {
            "key": "Cache-Control",
            "value": "public,max-age=31536000,immutable"
          }
        ]
      },
      {
        "source": "**",
        "headers": [{ "key": "Cache-Control", "value": "public,max-age=300" }]
      }
    ],
    "rewrites": [
      {
        "source": "/api/**",
        "run": { "serviceId": "hono-api", "region": "europe-west1" }
      }
    ]
  }
}
```

That rewrite proxies `/api/*` to your Cloud Run service (same origin URLs; no
CORS headaches, and CDN still serves your static).

## 3) Deploy Hono to Cloud Run

Minimal Dockerfile:

```dockerfile
# ./api/Dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
ENV PORT=8080
EXPOSE 8080
CMD ["node", "server.js"]  # or "dist/server.js"
```

Deploy:

```bash
gcloud run deploy hono-api \
  --source ./api \
  --region europe-west1 \
  --allow-unauthenticated \
  --min-instances 0 --max-instances 50 \
  --cpu 1 --memory 512Mi
```

Give it a **service account** if you need Google APIs:

```bash
gcloud iam service-accounts create hono-api-sa --display-name "Hono API SA"
gcloud run services update hono-api --service-account hono-api-sa@$(gcloud config get-value project).iam.gserviceaccount.com --region europe-west1
```

Now the backend can call Google APIs using **Application Default Credentials** —
no JSON key files.

---

# Option B: Cloud Storage + Cloud CDN + HTTPS Load Balancer (single entry domain)

- Upload `./.output/public` to a GCS bucket, enable **origin “backend bucket”**
  with **Cloud CDN**.
- Put Cloud Run (Hono) behind the same HTTPS Load Balancer using a **serverless
  NEG**.
- Use path-based routing:

  - `/**` → backend bucket (static)
  - `/api/**` → Cloud Run NEG (Hono)

This gives you more LB control (Cloud Armor, WAF, custom TLS), but setup is a
bit more involved.

---

# Option C: Single Cloud Run for everything (okay, but slower first byte unless CDN)

Package Nuxt’s **generated static** in the image (serve with a tiny static file
server) and proxy `/api` to Hono (embedded or sidecar). Still fine, but you’ll
want a CDN in front to match Option A/B’s first-load speed.

---

# CI/CD sketch (Cloud Build)

`cloudbuild.yaml` that builds Nuxt, ships static to Hosting, and deploys Hono:

```yaml
steps:
  - name: node:22
    entrypoint: bash
    dir: frontend
    args: ['-lc', 'npm ci && npx nuxi generate']

  - name: gcr.io/cloud-builders/gcloud
    dir: frontend
    args: ['firebase', 'deploy', '--only', 'hosting']
    # Make sure the builder has firebase-tools or use a custom image.

  - name: gcr.io/cloud-builders/gcloud
    dir: api
    args:
      [
        'run',
        'deploy',
        'hono-api',
        '--source',
        '.',
        '--region',
        'europe-west1',
        '--allow-unauthenticated',
      ]
```

(You can also deploy Hosting via `gcloud firebase hosting:channel:deploy` or use
the Hosting REST API if you prefer pure gcloud.)

---

# Vercel vs your requirements (blunt facts)

- **Standalone backend:** Vercel does **not** run arbitrary long-lived servers.
  It runs **Serverless Functions** (Node) and **Edge Functions** (Web Runtime).
  If your Hono app fits that model, you _can_ deploy it there; if you need
  background workers, TCP, or long-lived processes, it’s not a fit.
- **Google service accounts:** You _can_ store SA JSON in Vercel env vars and
  use Node serverless functions to sign JWTs for Google APIs. Works fine **in
  Serverless Functions**. **Edge Functions** don’t have Node crypto APIs; many
  Google SDKs assume Node — you’d need a web-crypto compatible client or raw JWT
  code.
- **Nuxt SSG:** Vercel is great for SSG. But since you specifically want Google
  service accounts and a separate backend, **GCP is the path of least friction**
  (first-class service accounts, Cloud Run, and global CDN on Firebase/Cloud
  CDN).

---

# Performance checklist (do these)

- **Hash & immutable cache** for assets (above headers cover it).
- **Inline critical CSS** or use Nuxt’s `experimental.inlineSSRStyles` if
  appropriate.
- **HTTP/2 + Brotli** is automatic on Hosting/CDN.
- **Image optimization:** pre-generate responsive media (Nuxt Image with static
  provider during build).
- **Preload critical assets:** `<link rel="preload" as="style/script/font">`
  where it actually helps.
- **Keep HTML small:** enable payload extraction for large JSON chunks;
  lazy-hydrate components where possible.

---

# What I’d implement for you

- **Option A** (Firebase Hosting + Cloud Run) unless you need custom LB
  features. It’s the fastest route to “instant first load + SEO” and painless
  Google auth on the backend.

If you want, say the word and I’ll give you:

- A minimal Hono repo with Dockerfile and production server entry.
- A Nuxt demo repo with `routeRules`/`nitro.prerender` dialed in.
- `firebase.json` + sample `rewrites`/`headers`.
- A ready-to-run `gcloud` command set or Terraform module wiring Hosting ↔ Cloud
  Run.

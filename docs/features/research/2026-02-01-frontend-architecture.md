---
date: '2026-02-01T16:08:59Z'
researcher: dennis
git_commit: e444712db14edbbeed817832513724b880462b28
branch: main
repository: gcards
topic: 'Frontend Architecture and Implementation'
tags:
  [research, codebase, frontend, nuxt, vue, tailwind, nuxtui, stripe, firebase]
status: complete
last_updated: '2026-02-01'
last_updated_by: dennis
---

# Research: Frontend Architecture and Implementation

**Date**: 2026-02-01T16:08:59Z **Researcher**: dennis **Git Commit**:
e444712db14edbbeed817832513724b880462b28 **Branch**: main **Repository**: gcards

## Research Question

Comprehensive research of the entire frontend: what it does, how it works, how
it's set up, how it talks to the backend, and any gotchas.

## Summary

The frontend is a **Nuxt 4.1.2** application (Vue 3.5) that powers
**Cardaroo** - a greeting card creation platform where users upload a photo,
describe their vision, and receive an AI-generated card they can send as a free
e-card or purchase as a physical printed card. The app is statically generated
via `nuxt generate`, hosted on **Firebase Hosting**, and proxies API requests
through Firebase rewrites to a **Google Cloud Run** backend in `europe-west1`.
It uses **NuxtUI 3.3.4** for components, **Tailwind CSS v4** for styling, and
enforces a light-only color mode. Admin pages are protected by HTTP Basic Auth
stored in sessionStorage. Payments redirect to Stripe-hosted checkout pages.

---

## Detailed Findings

### 1. Project Structure

```
frontend/
  app/
    app.vue                  # Root component (SEO, schema.org, layout shell)
    assets/css/main.css      # Tailwind v4 imports + custom cursor utilities
    components/
      AppHeader.vue          # Site header with logo and blog link
      AppFooter.vue          # Footer with privacy/opt-out links
      UploadStep.vue         # Image upload (file, drag-drop, paste)
      CustomizeStep.vue      # Card customization (description, occasion, style)
      GenerateStep.vue       # AI card generation with progress bar
      FulfillStep.vue        # E-card or physical card fulfillment
    composables/
      use-api.ts             # API URL construction helper
      use-blog-date.ts       # Date formatting for blog posts
      use-create-flow.ts     # Central state management for card creation
    layouts/
      admin.vue              # Admin layout with tab navigation
    pages/
      index.vue              # Homepage with hero and carousel
      create.vue             # Multi-step card creation wizard
      success.vue            # Post-purchase success page
      cancel.vue             # Cancelled checkout page
      privacy.vue            # Privacy policy
      opt-out.vue            # Analytics opt-out page
      ecards/[id].vue        # E-card viewer (public link)
      admin/
        index.vue            # Admin dashboard + login
        cards.vue            # Card browser with pagination
        prompts.vue          # Prompt lab for custom generation
        test.vue             # Image generation sandbox
        design-system.vue    # Design token reference
        facebook.vue         # Facebook post publisher
      blog/
        index.vue            # Blog listing
        [slug].vue           # Individual blog post
    plugins/
      gtag.client.ts         # Google Analytics manual init + consent
    utils/
      admin-auth.ts          # Basic auth helpers (header, storage)
      design-system.ts       # Color palettes, gradients, font tokens
  content/
    blog/                    # Markdown blog posts with frontmatter
  server/                    # Empty (no Nitro server routes)
  nuxt.config.ts             # Framework configuration
  content.config.ts          # Blog collection schema (Zod)
  sentry.client.config.ts    # Sentry SDK initialization
  firebase.json              # Hosting config + API proxy rewrite
  Makefile                   # Deployment script
  package.json               # Dependencies and scripts
```

### 2. Nuxt Configuration

[nuxt.config.ts](frontend/nuxt.config.ts)

Key settings:

| Setting                             | Value                                     | Purpose                               |
| ----------------------------------- | ----------------------------------------- | ------------------------------------- |
| `ssr`                               | `true`                                    | SSR enabled (for prerendering)        |
| `compatibilityDate`                 | `2025-07-15`                              | Nuxt compatibility target             |
| `colorMode.preference`              | `'light'`                                 | Light-only theme                      |
| `gtag.initMode`                     | `'manual'`                                | Analytics loaded conditionally        |
| `sentry.sourceMapsUploadOptions`    | org: cardaroo, project: cardaroo-frontend | Source map uploads                    |
| `sourcemap.client`                  | `'hidden'`                                | Source maps generated but not exposed |
| `content.experimental.nativeSqlite` | `true`                                    | SQLite-based content storage          |

**Runtime config** (populated from environment variables):

- `apiBase` - Backend API URL
- `nodeEnv` - Environment name
- `gtagId` - Google Analytics measurement ID
- `sentryDsn` - Sentry DSN

**Route rules** ([nuxt.config.ts:15-19](frontend/nuxt.config.ts#L15-L19)):

- `/admin/**` - Not prerendered (requires runtime auth)
- `/ecards/**` - Not prerendered (requires runtime data)
- `/**` - Prerendered at build time

**Modules** ([nuxt.config.ts:34-41](frontend/nuxt.config.ts#L34-L41)):

1. `@nuxt/ui` - Component library
2. `@nuxtjs/sitemap` - XML sitemap generation
3. `@nuxt/content` - Markdown content management
4. `nuxt-gtag` - Google Analytics
5. `@sentry/nuxt/module` - Error monitoring
6. `nuxt-schema-org` - Schema.org structured data

### 3. Pages and Routing

#### Public Pages

**Homepage** (`/`) - [index.vue](frontend/app/pages/index.vue)

- Hero section with gradient background (`from-blue-50 to-purple-50`)
- CTA button linking to `/create`
- Carousel of 5 sample card before/after pairs using `UCarousel`
- Schema.org WebPage structured data
- Facebook domain verification meta tag

**Create** (`/create`) - [create.vue](frontend/app/pages/create.vue)

- Multi-step wizard using `UStepper` component
- 4 steps: Upload -> Customize -> Generate -> Fulfill
- Responsive stepper: vertical on mobile, horizontal on desktop
- All state managed by `useCreateFlow()` composable
- Step synced with `?step=` query parameter

**Success** (`/success?session_id=...&card_id=...`) -
[success.vue](frontend/app/pages/success.vue)

- Post-purchase confirmation page
- Displays "What happens next" checklist
- Tracks `purchase_complete` GA event on mount

**Cancel** (`/cancel?card_id=...`) - [cancel.vue](frontend/app/pages/cancel.vue)

- Cancelled checkout page with retry/new card/home options
- Tracks `purchase_cancelled` GA event on mount

**E-card Viewer** (`/ecards/:id`) -
[ecards/[id].vue](frontend/app/pages/ecards/[id].vue)

- Public page for viewing sent e-cards
- Fetches e-card data via `useFetch('/ecards/{id}')`
- Handles both URL and base64 image formats
- Localised date/time via `Intl.DateTimeFormat`
- 4 conditional states: loading, error (with 404 handling), content, missing

**Privacy** (`/privacy`) - [privacy.vue](frontend/app/pages/privacy.vue)

- Static privacy policy page
- Lists third-party services (Stripe, Google, Sentry, etc.)
- Links to `/opt-out`

**Opt-out** (`/opt-out`) - [opt-out.vue](frontend/app/pages/opt-out.vue)

- Analytics opt-out toggle using `ga_optout` cookie (1-year expiry)
- Calls `disableAnalytics()`/`enableAnalytics()` from `useGtag()`
- Updates Google Consent Mode v2

#### Admin Pages (all use `admin` layout, all `ssr: false`)

**Dashboard** (`/admin`) - [admin/index.vue](frontend/app/pages/admin/index.vue)

- Login form with username/password
- Verifies credentials by calling `GET /admin/cards?offset=0&limit=1`
- Stores credentials in sessionStorage
- Auto-verifies stored credentials on mount
- Grid of admin tool links

**Cards** (`/admin/cards`) -
[admin/cards.vue](frontend/app/pages/admin/cards.vue)

- Paginated card browser (1 card at a time via offset/limit)
- Displays card stages: original, generated, upscaled, print
- Card metadata and generated prompt display
- Local card cache by index

**Prompt Lab** (`/admin/prompts`) -
[admin/prompts.vue](frontend/app/pages/admin/prompts.vue)

- Custom prompt textarea for card generation
- Sample image dropdown + file upload
- Side-by-side original/generated preview
- Generation timer display
- Posts to `POST /admin/cards` with custom prompt field

**Test** (`/admin/test`) - [admin/test.vue](frontend/app/pages/admin/test.vue)

- Image generation sandbox
- Uses public `POST /cards` endpoint (no auth)
- Hardcoded cardData values

**Design System** (`/admin/design-system`) -
[admin/design-system.vue](frontend/app/pages/admin/design-system.vue)

- Visual reference for all design tokens
- Renders color palettes, font samples, gradient recipes
- Data sourced from `utils/design-system.ts`

**Facebook** (`/admin/facebook`) -
[admin/facebook.vue](frontend/app/pages/admin/facebook.vue)

- Two-step flow: generate copy, then preview and publish
- Schedule support (now or future, up to 30 days)
- Facebook post preview mockup
- Calls `POST /admin/create-facebook-post-copy` and
  `POST /admin/create-facebook-post`

#### Blog Pages

**Blog Listing** (`/blog`) - [blog/index.vue](frontend/app/pages/blog/index.vue)

- Fetches all posts via `queryCollection('blog').all()`
- Responsive 1-2 column grid of `UCard` components
- Tag badges, image, title, description, formatted date

**Blog Post** (`/blog/:slug`) -
[blog/[slug].vue](frontend/app/pages/blog/[slug].vue)

- Fetches single post via `queryCollection('blog').path(route.path).first()`
- `ContentRenderer` with `prose prose-lg prose-gray` typography classes
- Full Schema.org BlogPosting structured data
- CTA section linking to `/create`

#### Admin Layout

[admin.vue](frontend/app/layouts/admin.vue)

- Tab-style horizontal navigation bar
- Links: Cards, Prompt lab, Test tools, Design system, Facebook
- Active state detection via exact match or prefix match on route path
- Purple highlight for active tab

### 4. Components

#### Step Components (used in `/create` page)

**UploadStep** - [UploadStep.vue](frontend/app/components/UploadStep.vue)

- File upload via browser, drag-and-drop, or clipboard paste
- Validates: JPEG/PNG only, max 10MB
- FileReader converts to data URL for preview
- Emits: `upload` (file + preview), `clear`, `next`
- Global paste listener added on mount, cleaned up on unmount

**CustomizeStep** -
[CustomizeStep.vue](frontend/app/components/CustomizeStep.vue)

- Description textarea (500 char limit, autoresize)
- Occasion selection: 5 presets (birthday, anniversary, thank_you,
  congratulations, get_well) + custom
- Art style selection: 5 presets (cartoon, realistic, watercolor, vintage,
  modern) + custom
- Each preset shown as image tile from `/occasion-banners/` and
  `/style-examples/`
- Deep watch on `cardData` emits updates on every change

**GenerateStep** - [GenerateStep.vue](frontend/app/components/GenerateStep.vue)

- Auto-generates on mount via `onMounted`
- Sends `POST /cards` with FormData (image, description, occasion, artStyle)
- Simulated progress bar: increments 5% every 750ms, caps at 90%
- Special error handling for `PROHIBITED_CONTENT` code (famous person detection)
- Emits: `generated` (image + id), `next`, `change-image`, `customize`

**FulfillStep** - [FulfillStep.vue](frontend/app/components/FulfillStep.vue)

- Two delivery options: free e-card or physical printed card
- **E-card path**: from/to email + message, sends via parent composable
  - Tracks edit-after-submit state for UX feedback
- **Physical card path**: 3 sub-steps:
  1. Select type
  2. Shipping details (country, currency, shipping method from `GET /quotes`)
  3. Address form with validation
- Supported countries: GB, US, CA, AU, DE, FR, IT, ES, NL, JP
- Currencies: GBP, USD, EUR
- Emits: `back`, `checkout` (CheckoutData), `send-ecard` (EcardData)

#### Shell Components

**AppHeader** - [AppHeader.vue](frontend/app/components/AppHeader.vue)

- Logo (Cardaroo wordmark in Rampart One font) linking to `/`
- Blog button linking to `/blog`

**AppFooter** - [AppFooter.vue](frontend/app/components/AppFooter.vue)

- Links to `/privacy` and `/opt-out`

### 5. State Management

#### useCreateFlow Composable

[use-create-flow.ts](frontend/app/composables/use-create-flow.ts)

Central state management for the card creation wizard. Returns reactive state
and handler functions consumed by the `/create` page and its step components.

**Step Definitions**
([use-create-flow.ts:4-25](frontend/app/composables/use-create-flow.ts#L4-L25)):

1. `upload` - "Upload an image or inspiration to start your card"
2. `customize` - "Fine-tune the prompts and card messaging"
3. `generate` - "Generate AI artwork and review the results"
4. `fulfill` - "Send an e-card or checkout a printed card"

**Reactive State**:

- `currentStep` - Synced with `?step=` query param (bidirectional watcher)
- `uploadedImage` / `uploadedFile` - Image preview and File object
- `generatedCard` / `generatedCardId` - AI result
- `cardData` - Description, occasion, art style
- `ecardStatus` / `ecardError` - E-card sending state

**Handler Functions**:

- `nextStep()` / `prevStep()` - Step navigation
- `handleUpload()` / `handleClear()` - File management
- `handleGenerated()` - Stores generation result, fires `card_generated` GA
  event
- `handleCardDataUpdate()` - Syncs customisation data
- `handleSendEcard()` - Validates, sends `POST /ecards`, tracks `ecard_sent`
- `handleCheckout()` - Creates order (`POST /orders`), gets checkout URL
  (`POST /orders/{id}/checkout`), redirects to Stripe

**Type Exports**: `StepDefinition`, `StepId`, `CardData`, `ShippingAddress`,
`CheckoutData`, `QuoteResponse`, `ShippingMethod`, `CurrencyCode`, `EcardData`,
`EcardStatus`

### 6. Backend Communication

#### API URL Construction

[use-api.ts](frontend/app/composables/use-api.ts)

The `apiUrl(path)` function reads `runtimeConfig.public.apiBase` and joins it
with the given path. If no base is configured, the path is returned as-is.

- Development: `http://localhost:5555/api` (from `.env`)
- Production: `/api` (from Makefile env var)

All API calls use native `fetch()` or Nuxt's `useFetch()` (e-card viewer only).

#### API Endpoints

| Endpoint                           | Method | Auth  | Used By                       |
| ---------------------------------- | ------ | ----- | ----------------------------- |
| `/cards`                           | POST   | None  | GenerateStep, admin/test      |
| `/ecards`                          | POST   | None  | useCreateFlow.handleSendEcard |
| `/ecards/:id`                      | GET    | None  | ecards/[id].vue               |
| `/quotes`                          | GET    | None  | FulfillStep.fetchQuotes       |
| `/orders`                          | POST   | None  | useCreateFlow.handleCheckout  |
| `/orders/:id/checkout`             | POST   | None  | useCreateFlow.handleCheckout  |
| `/admin/cards`                     | GET    | Basic | admin/index, admin/cards      |
| `/admin/cards`                     | POST   | Basic | admin/prompts                 |
| `/admin/create-facebook-post-copy` | POST   | Basic | admin/facebook                |
| `/admin/create-facebook-post`      | POST   | Basic | admin/facebook                |

#### Admin Authentication

[admin-auth.ts](frontend/app/utils/admin-auth.ts)

- Credentials stored in **sessionStorage** (expires when tab closes)
- Storage key: `cardaroo-admin-auth`
- `toBasicAuthHeader()` constructs `Basic {base64}` header from
  username:password via TextEncoder + btoa
- `persistAdminCredentials()` / `clearStoredAdminCredentials()` /
  `readStoredAdminCredentials()` manage sessionStorage
- Client-side guards (`process.client`) prevent SSR errors
- Verification: calls `GET /admin/cards?offset=0&limit=1` with auth header; 401
  clears credentials

#### Stripe Checkout Flow

Despite `@stripe/stripe-js` being listed in `package.json`, the Stripe JS SDK is
**not imported or used** anywhere in the frontend. The checkout flow:

1. `POST /orders` - creates order with card ID, shipping details, costs, address
2. `POST /orders/{orderId}/checkout` - backend creates Stripe Checkout Session
3. Frontend redirects to `result.checkoutUrl` via `window.location.href`
4. Stripe handles payment on their hosted page
5. Success redirect: `/success?session_id={id}&card_id={id}`
6. Cancel redirect: `/cancel?card_id={id}`

### 7. Styling and Design System

#### Tailwind CSS v4

[main.css](frontend/app/assets/css/main.css)

Uses CSS-first configuration (no `tailwind.config.ts`):

```css
@import 'tailwindcss';
@plugin "@tailwindcss/typography";
@import '@nuxt/ui';
```

Custom utilities: `cursor-pointer` for enabled buttons, `cursor-not-allowed` for
disabled buttons.

#### NuxtUI 3.3.4

Semantic color mapping (generated in `.nuxt/app.config.mjs`):

- primary: green
- secondary: blue
- success: green
- info: blue
- warning: yellow
- error: red
- neutral: slate

Uses Lucide icons via `@iconify-json/heroicons`.

#### Design Tokens

[design-system.ts](frontend/app/utils/design-system.ts)

**Color palettes** (4 categories, 19 swatches total):

- Brand: Blue 600, Purple 600, Blue 500, Purple 500
- Accents: Green 500, Emerald 500, Orange 400, Red 500
- Surfaces: Blue 50, Purple 50, Green 50, Red 50, Orange 50, White
- Neutrals: Gray 900, 700, 600, 200, 100

**Gradient tokens** (5 recipes):

- Hero sky: `from-blue-50 to-purple-50` (marketing backgrounds)
- Primary action: `from-blue-600 to-purple-600` (CTA buttons)
- Original badge: `from-blue-500 to-purple-500` (photo labels)
- Generated badge: `from-green-500 to-emerald-500` (AI labels)
- Sunset caution: `from-red-50 to-orange-50` (cancellation flows)

**Font tokens** (4 samples):

- UI Sans (body, `font-sans`)
- UI Sans Semibold (headings, `font-sans font-semibold`)
- Rampart One (brand wordmark, inline `fontFamily` style)
- Monospace (admin data, `font-mono`)

#### Color Mode

Forced light-only via `colorMode` config. NuxtUI installs `@nuxtjs/color-mode`
under the hood; the config prevents following system/browser dark mode.

### 8. Content and Blog System

#### Collection Configuration

[content.config.ts](frontend/content.config.ts)

Blog collection with Zod schema validation:

- Source: `content/blog/**/*.md`
- Fields: title, description, date (coerced), tags, image, imageAlt
- Wrapped with `asSitemapCollection()` for automatic sitemap entries

#### Blog Posts

5 posts in `content/blog/`:

- `01.global-handwashing-day-25.md`
- `02.world-food-day-25.md`
- `03.world-mental-health-day-25.md`
- `04.day-of-the-dead-25.md`
- `05.remembrance-day-25.md`

Standard YAML frontmatter + markdown body. Images stored in `public/blog/`.

#### Date Formatting

[use-blog-date.ts](frontend/app/composables/use-blog-date.ts)

`formatBlogDate()` parses ISO strings and formats via
`toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })`.
Output example: "September 24, 2025".

### 9. Integrations

#### Google Analytics

[gtag.client.ts](frontend/app/plugins/gtag.client.ts)

- Manual initialization mode (gtag.js not loaded automatically)
- Plugin checks `ga_optout` cookie and environment at startup
- If opted out or development: disables analytics + consent denied
- If opted in and production: calls `initialize()` to load gtag.js
- Consent Mode v2 ready (commented-out default deny configuration)

**Tracked events**: | Event | Trigger | Parameters |
|-------|---------|------------| | `card_generated` | Card generation completes
| card_id | | `ecard_sent` | E-card sent successfully | card_id | |
`purchase_complete` | Success page mount | card_id, session_id | |
`purchase_cancelled` | Cancel page mount | card_id |

#### Sentry Error Monitoring

[sentry.client.config.ts](frontend/sentry.client.config.ts)

- 100% trace sampling rate
- 10% session replay sampling, 100% on error
- Logs enabled for capture
- Source maps uploaded during build (org: cardaroo, project: cardaroo-frontend)
- Hidden source maps (generated but not exposed in browser)

#### Schema.org

App-level organization schema in [app.vue](frontend/app/app.vue#L43-L53):

- Type: Organization + OnlineStore
- Name: Cardaroo
- URL: https://cardaroo.shop

Page-level schemas:

- Homepage: WebPage
- Blog posts: BlogPosting with Organization author/publisher

### 10. Build and Deployment

#### Build Process

[Makefile](frontend/Makefile)

```makefile
gcloud-deploy:
	NUXT_PUBLIC_API_BASE=/api pnpm generate && firebase deploy
```

1. Sets `NUXT_PUBLIC_API_BASE=/api`
2. Runs `pnpm generate` (static site generation)
3. Nuxt prerenders all routes except `/admin/**` and `/ecards/**`
4. Link crawling discovers pages from `/` seed
5. Output to `.output/public/`
6. `firebase deploy` uploads to Firebase Hosting

#### Firebase Hosting

[firebase.json](frontend/firebase.json)

- Serves `.output/public` directory
- No trailing slashes
- Rewrites `/api/**` to Cloud Run service `gcards-backend` in `europe-west1`
- Firebase project: `kg1-prod-405611`

#### npm Scripts

| Script      | Command                     | Purpose                |
| ----------- | --------------------------- | ---------------------- |
| `dev`       | `nuxt dev`                  | Development server     |
| `build`     | `nuxt build`                | Standard build         |
| `generate`  | `nuxt generate`             | Static site generation |
| `preview`   | `nuxt preview`              | Preview built site     |
| `typecheck` | `nuxt typecheck`            | TypeScript checking    |
| `format`    | `prettier --write .`        | Code formatting        |
| `serve`     | `pnpx serve .output/public` | Serve static output    |

### 11. Dependencies

#### Production

| Package                   | Version | Purpose                |
| ------------------------- | ------- | ---------------------- |
| `nuxt`                    | 4.1.2   | Framework              |
| `vue`                     | 3.5.21  | Reactivity / templates |
| `vue-router`              | 4.5.1   | Routing                |
| `@nuxt/ui`                | 3.3.4   | Component library      |
| `@nuxt/content`           | 3.7.1   | Content management     |
| `@nuxtjs/sitemap`         | 7.4.7   | Sitemap generation     |
| `@sentry/nuxt`            | 10.12.0 | Error monitoring       |
| `@stripe/stripe-js`       | 7.9.0   | Listed but unused      |
| `@tailwindcss/typography` | 0.5.19  | Prose styling          |
| `@vueuse/core`            | ^13.9.0 | Composition utilities  |
| `nuxt-gtag`               | 4.0.0   | Google Analytics       |
| `nuxt-schema-org`         | 5.0.9   | Structured data        |
| `tailwindcss`             | 4.1.13  | CSS utility framework  |

#### Dev

| Package                   | Version | Purpose                 |
| ------------------------- | ------- | ----------------------- |
| `@iconify-json/heroicons` | 1.2.2   | Icon set                |
| `prettier`                | 3.6.2   | Code formatting         |
| `typescript`              | 5.9.2   | Type checking           |
| `vue-tsc`                 | 3.0.7   | Vue TypeScript compiler |

### 12. Data Flow Diagrams

#### Card Creation Flow

```
User -> UploadStep -> emit upload -> useCreateFlow.handleUpload()
         -> stores file + preview in refs

User -> CustomizeStep -> emit update -> useCreateFlow.handleCardDataUpdate()
         -> stores description, occasion, artStyle

GenerateStep mounts -> POST /cards (FormData) -> backend
         <- { result: { image, id } }
         -> emit generated -> useCreateFlow.handleGenerated()
         -> stores image + id, fires card_generated GA event
```

#### E-card Flow

```
User fills form in FulfillStep -> emit send-ecard
  -> useCreateFlow.handleSendEcard()
  -> POST /ecards { cardId, from, to, message }
  <- 200 OK
  -> fires ecard_sent GA event
  -> sets ecardStatus = 'success'
  -> FulfillStep shows success message
```

#### Physical Card / Checkout Flow

```
User selects country + currency in FulfillStep
  -> GET /quotes?destinationCountryCode=XX&currencyCode=YYY
  <- { quotes: QuoteResponse[] }

User selects shipping + fills address -> emit checkout
  -> useCreateFlow.handleCheckout()
  -> POST /orders { cardId, shipping, costs, address }
  <- { order: { id } }
  -> POST /orders/{id}/checkout
  <- { result: { checkoutUrl } }
  -> window.location.href = checkoutUrl  (Stripe hosted page)
  -> Stripe redirects to /success or /cancel
```

#### Admin Auth Flow

```
Admin enters credentials on /admin
  -> fetch GET /admin/cards?offset=0&limit=1 with Basic auth header
  <- 200 OK: credentials valid, stored in sessionStorage
  <- 401: invalid, storage cleared

Page mount on any admin page:
  -> readStoredAdminCredentials() from sessionStorage
  -> verify against API
  -> valid: proceed; invalid: clear + redirect to /admin
```

## Code References

- [nuxt.config.ts](frontend/nuxt.config.ts) - Framework configuration
- [app.vue](frontend/app/app.vue) - Root component with SEO and schema.org
- [use-create-flow.ts](frontend/app/composables/use-create-flow.ts) - Central
  state management
- [use-api.ts](frontend/app/composables/use-api.ts) - API URL helper
- [use-blog-date.ts](frontend/app/composables/use-blog-date.ts) - Blog date
  formatting
- [admin-auth.ts](frontend/app/utils/admin-auth.ts) - Admin auth utilities
- [design-system.ts](frontend/app/utils/design-system.ts) - Design tokens
- [main.css](frontend/app/assets/css/main.css) - Tailwind v4 CSS entry
- [gtag.client.ts](frontend/app/plugins/gtag.client.ts) - Analytics plugin
- [sentry.client.config.ts](frontend/sentry.client.config.ts) - Error monitoring
- [firebase.json](frontend/firebase.json) - Hosting and API proxy config
- [content.config.ts](frontend/content.config.ts) - Blog collection schema
- [Makefile](frontend/Makefile) - Deployment script
- [create.vue](frontend/app/pages/create.vue) - Card creation wizard page
- [ecards/[id].vue](frontend/app/pages/ecards/[id].vue) - E-card viewer
- [admin/index.vue](frontend/app/pages/admin/index.vue) - Admin dashboard
- [admin/cards.vue](frontend/app/pages/admin/cards.vue) - Card browser
- [admin/prompts.vue](frontend/app/pages/admin/prompts.vue) - Prompt lab
- [admin/facebook.vue](frontend/app/pages/admin/facebook.vue) - Facebook
  publisher
- [blog/index.vue](frontend/app/pages/blog/index.vue) - Blog listing
- [blog/[slug].vue](frontend/app/pages/blog/[slug].vue) - Blog post page

## Architecture Documentation

### Component Communication Pattern

Props flow down, events flow up. All cross-step state lives in the
`useCreateFlow` composable. Step components never communicate directly with each
other. The create page orchestrates by destructuring the composable and wiring
handlers to component events.

### API Layer Pattern

No HTTP client library (no axios). All calls use native `fetch()` with
`apiUrl()` for URL construction. Only the e-card viewer uses Nuxt's
`useFetch()`. Admin calls add Basic Auth headers manually.

### Rendering Strategy

Hybrid static/dynamic: most pages are prerendered at build time via
`nuxt generate`. Admin and e-card routes are excluded from prerendering and
rendered client-side (admin pages set `ssr: false`). Firebase serves prerendered
HTML for fast initial loads.

### Error Handling Strategy

- **Validation errors**: Inline in components (file size, type, required fields)
- **API errors**: Parsed from response body, multiple formats supported (string,
  object with code/message, nested payload)
- **Special error codes**: `PROHIBITED_CONTENT` gets custom messaging
- **Auth errors**: 401 responses trigger credential clearing and redirect
- **Network errors**: Caught in try/catch, logged to console, user-friendly
  fallback messages

### Analytics Strategy

Manual GA initialization with cookie-based consent. Development mode
automatically disables tracking. Consent Mode v2 infrastructure is in place but
the default-deny configuration is currently commented out.

## Related Research

No other research documents exist in `docs/features/research/` yet.

## Open Questions

1. `@stripe/stripe-js` is listed as a dependency but not imported anywhere - is
   it still needed or can it be removed?
2. The Rampart One brand font has no explicit `@font-face` or Google Fonts
   loading configuration visible in the codebase. It may be handled by
   `@nuxt/fonts` auto-detection or may need explicit loading.
3. Consent Mode v2 default deny configuration is commented out in
   `nuxt.config.ts` - is this intentional or pending implementation?
4. The `server/` directory exists but is empty - are there planned Nitro server
   routes?

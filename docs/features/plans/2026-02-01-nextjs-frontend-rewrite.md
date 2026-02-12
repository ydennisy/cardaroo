# Next.js Frontend Rewrite Implementation Plan

## Overview

Rewrite the Cardaroo frontend from Nuxt 4 to Next.js 15 (App Router) with a
complete rebrand, new card creation UX (multi-card generation + card history),
and static export to Firebase Hosting. The backend remains unchanged - all
existing API endpoints are reused as-is.

## Current State Analysis

The existing frontend is a Nuxt 4.1.2 app using NuxtUI 3.3.4 and Tailwind CSS
v4, statically generated via `nuxt generate` and deployed to Firebase Hosting.
API requests are proxied through Firebase rewrites to a Cloud Run backend in
`europe-west1`. The card creation flow is a 4-step wizard (Upload -> Customize
-> Generate -> Fulfill) that generates one card at a time with no history - if
the user navigates away or regenerates, the previous card is lost.

### Key Discoveries

- Backend `POST /api/cards` is stateless - can be called multiple times in
  parallel to generate multiple cards
  ([server.ts:202-222](backend/src/server.ts#L202-L222))
- `GET /api/images/:id?stage=upscaled` returns raw card images by ID - usable
  for displaying historical cards
  ([server.ts:350-372](backend/src/server.ts#L350-L372))
- No public `GET /api/cards/:id` endpoint exists - card metadata must be stored
  client-side for history
- Firebase Hosting proxies `/api/**` to Cloud Run via rewrite rules
  ([firebase.json:6-11](frontend/firebase.json#L6-L11))
- Blog uses `@nuxt/content` with 5 markdown posts in `content/blog/`
- E-card viewer (`/ecards/[id]`) fetches data at runtime - needs client-side
  rendering in static export

## Desired End State

A new Next.js 15 frontend with:

1. **Fresh brand identity** - new color palette, typography, and visual language
   (not matching the existing Cardaroo design)
2. **Multi-card generation** - generates 3 card ideas in parallel, user picks
   their favourite
3. **Card history** - all generated cards saved in localStorage, browsable from
   the create flow, selectable for fulfillment
4. **Improved card iteration** - users can tweak settings and regenerate without
   losing previous cards
5. **All existing public functionality** preserved - blog, e-card viewer,
   checkout flow, analytics, error monitoring
6. **Static export** deployed to Firebase Hosting with the same `/api/**` proxy
   to Cloud Run

### Verification

- `pnpm --filter frontend-next run build` produces a static `out/` directory
- All public pages render correctly in a local static server
- Card creation generates 3 cards in parallel, all appear in a gallery
- Card history persists across page reloads (localStorage)
- Selecting a historical card allows proceeding to fulfillment
- Blog posts render from MDX source files
- E-card viewer loads card data client-side at `/ecards/:id`
- `firebase deploy` succeeds and the site works at the production URL
- `/api/**` requests proxy correctly to the Cloud Run backend

## What We're NOT Doing

- No backend changes - all existing API endpoints used as-is
- No admin pages (dashboard, card browser, prompt lab, test, design system,
  Facebook publisher) - out of scope
- No user authentication or server-side card history
- No SSR or ISR - static export only
- No migration of the old frontend - this is a clean rewrite in a new directory

## Implementation Approach

Create a new `frontend-next/` directory alongside the existing `frontend/`. Use
Next.js 15 App Router with `output: 'export'` for static generation. Use
shadcn/ui for the component library with a custom theme. Use MDX +
`next-mdx-remote` for the blog. Manage card creation state with React Context +
useReducer, and card history with a custom hook backed by localStorage.

For dynamic client-side routes (e-card viewer), use Firebase Hosting rewrites to
serve a static shell page that fetches data client-side.

---

## Phase 1: Project Scaffolding

### Overview

Initialize the Next.js project with all tooling configured: static export,
shadcn/ui, Tailwind, TypeScript, and Firebase hosting.

### Changes Required

#### 1. Initialize Next.js Project

Create `frontend-next/` at the repository root.

```bash
pnpm create next-app frontend-next \
  --typescript \
  --tailwind \
  --eslint \
  --app \
  --src-dir \
  --import-alias "@/*"
```

#### 2. Configure Static Export

**File**: `frontend-next/next.config.ts`

```typescript
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'export',
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
```

Key settings:

- `output: 'export'` - static HTML generation
- `images.unoptimized: true` - skip server-side image optimization (not
  available in static export)

#### 3. Initialize shadcn/ui

```bash
cd frontend-next && pnpm dlx shadcn@latest init
```

Configure with:

- Style: Default
- Base color: Customized (see Phase 2)
- CSS variables: Yes

Install core components upfront:

```bash
pnpm dlx shadcn@latest add button card input textarea select label badge \
  separator tabs dialog sheet toast progress skeleton
```

#### 4. Install Additional Dependencies

```bash
pnpm add next-mdx-remote gray-matter remark remark-html
pnpm add -D @types/mdx
```

#### 5. Environment Configuration

**File**: `frontend-next/.env`

```
NEXT_PUBLIC_API_BASE=http://localhost:5555/api
NEXT_PUBLIC_NODE_ENV=development
NEXT_PUBLIC_GTAG_ID=G-LQ1D20VSJ6
NEXT_PUBLIC_SENTRY_DSN=<sentry-dsn>
```

#### 6. API Helper

**File**: `frontend-next/src/lib/api.ts`

```typescript
function getApiBase(): string {
  return process.env.NEXT_PUBLIC_API_BASE || '/api';
}

function apiUrl(path: string): string {
  const base = getApiBase();
  const cleanBase = base.endsWith('/') ? base.slice(0, -1) : base;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${cleanBase}${cleanPath}`;
}

export { apiUrl };
```

#### 7. Firebase Hosting Configuration

**File**: `frontend-next/firebase.json`

```json
{
  "hosting": {
    "public": "out",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "cleanUrls": true,
    "rewrites": [
      {
        "source": "/api/**",
        "run": {
          "serviceId": "gcards-backend",
          "region": "europe-west1"
        }
      },
      {
        "source": "/ecards/**",
        "destination": "/ecards/view.html"
      }
    ]
  }
}
```

**File**: `frontend-next/.firebaserc`

```json
{
  "projects": {
    "default": "kg1-prod-405611"
  }
}
```

The `/ecards/**` rewrite serves a single static shell page for all e-card URLs.
The page reads the ID from the URL client-side.

#### 8. Package Scripts

**File**: `frontend-next/package.json` (scripts section)

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "preview": "pnpx serve out",
    "typecheck": "tsc --noEmit",
    "format": "prettier --write .",
    "test": "echo 'no tests configured'"
  }
}
```

#### 9. Makefile

**File**: `frontend-next/Makefile`

```makefile
gcloud-deploy:
	NEXT_PUBLIC_API_BASE=/api pnpm build && firebase deploy
```

### Success Criteria

#### Automated Verification

- [x] `pnpm --filter frontend-next run build` completes without errors
- [x] `out/` directory is generated with static HTML files
- [x] `pnpm --filter frontend-next run typecheck` passes

#### Manual Verification

- [ ] `pnpm --filter frontend-next run dev` starts the dev server
- [ ] Default Next.js page renders at `http://localhost:3000`
- [ ] shadcn/ui Button component renders correctly

---

## Phase 2: Design System & Layout

### Overview

Establish the new brand identity and build the app shell (header, footer, root
layout). This phase defines the visual foundation for every subsequent page.

### Changes Required

#### 1. Color Theme & Typography

Define the new brand in shadcn/ui's CSS variables. The design direction is
**modern, clean, and jazzy** - warm and celebratory rather than corporate.

**File**: `frontend-next/src/app/globals.css`

Define a custom theme with:

- A distinctive primary palette (warm, energetic - think creative/celebratory)
- Clean neutral backgrounds with subtle warmth
- Accent colors that add personality without clutter
- Generous use of gradients for key CTAs and decorative elements

Import a distinctive heading font (e.g., via `next/font/google`) paired with a
clean sans-serif for body text. The brand wordmark should use a display font
that sets the tone.

shadcn/ui theme variables to customize:

- `--primary` / `--primary-foreground` - main action color
- `--secondary` / `--secondary-foreground` - supporting color
- `--accent` / `--accent-foreground` - jazzy highlight
- `--background` / `--foreground` - page base
- `--card` / `--card-foreground` - card surfaces
- `--muted` / `--muted-foreground` - subdued elements
- `--destructive` - error states
- `--border`, `--ring`, `--radius` - consistent UI feel

#### 2. Root Layout

**File**: `frontend-next/src/app/layout.tsx`

- Load brand fonts via `next/font/google`
- Set global metadata (title template, description, Open Graph defaults)
- Render `<Header />` and `<Footer />` around `{children}`
- Include analytics script component (conditionally)

```typescript
import type { Metadata } from 'next';

const metadata: Metadata = {
  title: {
    template: '%s | Cardaroo',
    default: 'Cardaroo - AI Greeting Cards',
  },
  description:
    'Create unique AI-generated greeting cards from your photos. Send as a free e-card or order a printed card.',
};
```

#### 3. Header Component

**File**: `frontend-next/src/components/layout/header.tsx`

- Brand wordmark in display font, links to `/`
- Navigation link to `/blog`
- CTA button linking to `/create` (primary gradient style)
- Clean, minimal - just the essentials
- Responsive: logo + hamburger on mobile, full nav on desktop

#### 4. Footer Component

**File**: `frontend-next/src/components/layout/footer.tsx`

- Links to `/privacy` and `/opt-out`
- Copyright notice
- Clean single-line layout

### Success Criteria

#### Automated Verification

- [x] `pnpm --filter frontend-next run build` succeeds
- [x] `pnpm --filter frontend-next run typecheck` passes

#### Manual Verification

- [x] Brand fonts load and display correctly
- [x] Header renders with logo, blog link, and CTA
- [x] Footer renders with privacy links
- [x] Color theme applies consistently across light mode
- [x] Layout is responsive (mobile, tablet, desktop)
- [x] The overall feel is clean, modern, and distinctive

---

## Phase 3: Homepage

### Overview

Build the landing page with a hero section and card showcase. This is the first
impression of the new brand.

### Changes Required

#### 1. Homepage

**File**: `frontend-next/src/app/page.tsx`

- **Hero section**: Bold headline, concise value proposition, prominent CTA
  button to `/create`
  - Use gradient background or decorative elements for visual interest
  - The hero should communicate "create unique AI greeting cards from your
    photos" in a compelling way
- **Card showcase**: Display sample before/after card pairs showing what the
  platform produces
  - Use shadcn `Card` components in a responsive grid or carousel
  - Show the transformation: user photo -> AI-generated card
- **How it works**: Brief 3-step visual explanation (Upload -> Create -> Send)
- Schema.org WebPage structured data

Improvement over current: The existing homepage has a basic hero + carousel. The
new version should have a more engaging layout with better visual hierarchy and
a clearer value proposition flow.

#### 2. Home Components

**File**: `frontend-next/src/components/home/hero.tsx`

- Self-contained hero section with all styling
- Accepts no props - content is static

**File**: `frontend-next/src/components/home/card-showcase.tsx`

- Displays sample card transformations
- Images stored in `public/samples/`
- Responsive grid layout

### Success Criteria

#### Automated Verification

- [x] `pnpm --filter frontend-next run build` succeeds
- [x] Homepage generates as `out/index.html`

#### Manual Verification

- [x] Hero section is visually compelling with clear CTA
- [x] Card showcase displays sample cards correctly
- [x] Page is fully responsive
- [x] CTA button navigates to `/create`

---

## Phase 4: Card Creation Flow

### Overview

The core feature rework. Build the multi-step card creation wizard with 3
parallel card generations and localStorage-based card history. This is the most
complex phase and the primary reason for the rewrite.

### Architecture

```
CreatePage
  └── CreateFlowProvider (React Context)
        ├── StepIndicator
        ├── UploadStep
        ├── CustomizeStep
        ├── GenerateStep
        │     ├── CardGallery (3 newly generated cards)
        │     └── CardHistoryPanel (all past cards)
        └── FulfillStep
              ├── EcardForm
              └── PhysicalCardForm
```

State management uses React Context with useReducer for the wizard flow, and a
separate custom hook for card history backed by localStorage.

### Changes Required

#### 1. Shared Types

**File**: `frontend-next/src/types/index.ts`

```typescript
interface CardData {
  description: string;
  occasion: string;
  artStyle: string;
}

interface GeneratedCard {
  id: string;
  imageUrl: string; // constructed as /api/images/{id}?stage=upscaled
}

interface CardHistoryEntry {
  id: string;
  imageUrl: string;
  description: string;
  occasion: string;
  artStyle: string;
  createdAt: string; // ISO timestamp
}

type StepId = 'upload' | 'customize' | 'generate' | 'fulfill';

interface ShippingAddress {
  firstName: string;
  lastName: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  stateProvince: string;
  postalCode: string;
  country: string;
}

interface QuoteResponse {
  shippingMethod: string;
  currencyCode: string;
  carrier: { name: string; service: string };
  cost: { card: number; shipping: number; tax: number; total: number };
}

interface CheckoutData {
  shippingMethod: string;
  shippingAddress: ShippingAddress;
  quote: QuoteResponse;
}

interface EcardData {
  from: string;
  to: string;
  message: string;
}
```

Note: `GeneratedCard.imageUrl` is constructed from the card ID using the
existing `GET /api/images/:id?stage=upscaled` endpoint. No new backend endpoint
needed.

#### 2. Card History Hook

**File**: `frontend-next/src/hooks/use-card-history.ts`

localStorage-backed card history management.

```typescript
const STORAGE_KEY = 'cardaroo-card-history';
const MAX_HISTORY = 50; // prevent unbounded growth

interface UseCardHistory {
  history: CardHistoryEntry[];
  addCards: (cards: CardHistoryEntry[]) => void;
  removeCard: (id: string) => void;
  clearHistory: () => void;
}
```

Key behaviours:

- Reads from localStorage on mount (inside useEffect to avoid SSR issues)
- Writes to localStorage on every mutation
- Caps history at 50 entries (oldest dropped first)
- Stores metadata + image URL reference (not base64) to stay within storage
  limits
- Returns empty array if localStorage is unavailable

#### 3. Create Flow Context

**File**: `frontend-next/src/hooks/use-create-flow.ts`

React Context + useReducer managing wizard state.

State shape:

```typescript
interface CreateFlowState {
  currentStep: StepId;
  uploadedFile: File | null;
  uploadedPreview: string | null; // data URL from FileReader
  cardData: CardData;
  generatedCards: GeneratedCard[]; // the 3 cards from latest generation
  selectedCard: GeneratedCard | null; // user's pick
  isGenerating: boolean;
  generateError: string | null;
  ecardStatus: 'idle' | 'loading' | 'success' | 'error';
  ecardError: string | null;
}
```

Actions:

- `SET_STEP` - navigate to a step
- `SET_UPLOAD` - store file + preview
- `CLEAR_UPLOAD` - remove uploaded file
- `SET_CARD_DATA` - update description/occasion/artStyle
- `START_GENERATE` - set loading state
- `SET_GENERATED` - store 3 generated cards
- `GENERATE_ERROR` - store error message
- `SELECT_CARD` - pick a card from gallery or history
- `SET_ECARD_STATUS` - update ecard sending state
- `RESET` - clear all state for starting over

Improvement over current: The existing composable holds state in simple refs
with no clear state machine. The reducer pattern makes state transitions
explicit, easier to debug, and prevents impossible states.

#### 4. Create Page

**File**: `frontend-next/src/app/create/page.tsx`

- Wraps content in `CreateFlowProvider`
- Renders step indicator and current step component
- Syncs step with `?step=` URL query parameter for shareability
- Uses `useSearchParams()` and `useRouter()` for URL sync

Improvement over current: URL sync is handled at the page level rather than
inside the state composable, separating concerns.

#### 5. Step Indicator

A horizontal progress indicator showing the 4 steps with the current step
highlighted. Use shadcn styling - clean, minimal, not a heavy stepper widget.

#### 6. Upload Step

**File**: `frontend-next/src/components/create/upload-step.tsx`

- File input, drag-and-drop zone, clipboard paste support
- Validates: JPEG/PNG only, max 10MB
- Shows image preview after upload
- Clear button to remove and re-upload
- Proceed button to move to customize step

Carries over the same functionality from the existing `UploadStep.vue` but with
a cleaner drop zone design using shadcn Card styling.

#### 7. Customize Step

**File**: `frontend-next/src/components/create/customize-step.tsx`

- Description textarea (500 char limit)
- Occasion selection: 5 presets (birthday, anniversary, thank_you,
  congratulations, get_well) + custom text input
- Art style selection: 5 presets (cartoon, realistic, watercolor, vintage,
  modern) + custom text input
- Presets shown as selectable cards/tiles with images
- Back/Next navigation

Same options as current, but with improved selection UI using shadcn components.

#### 8. Generate Step

**File**: `frontend-next/src/components/create/generate-step.tsx`

This is the key UX improvement. Instead of generating 1 card, we generate 3 in
parallel.

Flow:

1. On mount (or when user clicks "Generate"), fire 3 parallel `POST /api/cards`
   requests
2. Show a progress indicator while generating (skeleton cards that fill in as
   results arrive)
3. As each card completes, display it in the gallery immediately
4. All 3 cards are added to localStorage history via the card history hook
5. User clicks a card to select it
6. "Regenerate" button fires 3 new requests (adds to history, doesn't replace)
7. "Edit settings" button navigates back to customize step

```
POST /api/cards (FormData: image, description, occasion, artStyle)
  → { result: { id, image, url } }
  × 3 parallel requests
```

Each successful response provides:

- `id` - stored in history and used for fulfillment
- `image` - base64 for immediate display
- `url` - storage URL (not used directly; we construct
  `/api/images/{id}?stage=upscaled` for history)

Error handling:

- If a single generation fails, show error state for that card slot, show the
  others that succeeded
- `PROHIBITED_CONTENT` error gets special messaging (celebrity detection)
- "Retry" button per failed card

**File**: `frontend-next/src/components/create/card-gallery.tsx`

- Responsive grid showing the 3 generated cards
- Each card has a select button / click handler
- Selected card gets a visual highlight (border, check mark)
- Loading skeleton state for cards still generating

**File**: `frontend-next/src/components/create/card-history-panel.tsx`

- Collapsible panel or sidebar showing past card generations
- Thumbnail grid of historical cards loaded via
  `<img src="/api/images/{id}?stage=upscaled" />`
- Click to select a historical card for fulfillment
- Clear history button
- Shows card metadata (occasion, style, date) on hover or in a detail view

#### 9. Fulfill Step

**File**: `frontend-next/src/components/create/fulfill-step.tsx`

Two paths, same as current:

**E-card path:**

- From/to email fields + message textarea
- Sends `POST /api/ecards` with `{ cardId, from, to, message }`
- Shows success/error state
- Tracks `ecard_sent` analytics event

**Physical card path (3 sub-steps):**

1. Select card type (currently single SKU, but UI suggests choice)
2. Shipping details:
   - Country selection (GB, US, CA, AU, DE, FR, IT, ES, NL, JP)
   - Currency selection (GBP, USD, EUR)
   - Fetches quotes:
     `GET /api/quotes?destinationCountryCode=XX&currencyCode=YYY`
   - User selects shipping method from returned options
3. Address form:
   - firstName, lastName, addressLine1, addressLine2, city, stateProvince,
     postalCode
   - Form validation before proceeding
   - Order summary with costs

Checkout flow:

```
POST /api/orders { cardId, shippingMethod, destinationCountryCode, currencyCode,
                   cardCost, shippingCost, taxCost, totalCost, recipient }
  → { order: { id } }

POST /api/orders/{id}/checkout
  → { result: { checkoutUrl, sessionId } }

window.location.href = checkoutUrl  (redirect to Stripe)
```

Improvement over current: Use shadcn form components with proper validation
feedback. Consider using a form library (e.g., react-hook-form + zod) for the
address form to reduce boilerplate and improve UX.

### Data Flow Diagram

```
User uploads photo
  → UploadStep stores File + preview in context

User customizes card
  → CustomizeStep updates cardData in context

User triggers generation
  → GenerateStep fires 3x POST /api/cards in parallel
  → Each response: store in context (generatedCards) + add to history
  → Display in CardGallery

User selects a card (from gallery or history)
  → selectedCard set in context

User sends e-card
  → POST /api/ecards { cardId: selectedCard.id, from, to, message }

User orders physical card
  → GET /api/quotes (shipping options)
  → POST /api/orders (create order)
  → POST /api/orders/{id}/checkout (get Stripe URL)
  → Redirect to Stripe
```

### Success Criteria

#### Automated Verification

- [x] `pnpm --filter frontend-next run build` succeeds
- [x] `pnpm --filter frontend-next run typecheck` passes
- [x] `/create` page generates as static HTML

#### Manual Verification

- [ ] Upload step accepts JPEG/PNG files via click, drag-drop, and paste
- [ ] Customize step shows all occasion and style options
- [ ] Generate step fires 3 parallel API requests
- [ ] 3 cards appear in gallery as they complete (progressive loading)
- [ ] Selecting a card highlights it visually
- [ ] Card history persists after page reload
- [ ] Clicking a history card selects it for fulfillment
- [ ] Regenerating adds new cards to history without removing old ones
- [ ] E-card form validates and sends successfully
- [ ] Physical card checkout flow reaches Stripe redirect
- [ ] `PROHIBITED_CONTENT` error shows appropriate message
- [ ] Failed individual generations show error with retry option

---

## Phase 5: Blog System

### Overview

Set up MDX-based blog with next-mdx-remote, migrate existing posts, and build
listing and detail pages.

### Changes Required

#### 1. Blog Content Directory

**Directory**: `frontend-next/src/content/blog/`

Migrate the 5 existing markdown posts, converting to MDX format. The existing
posts use standard YAML frontmatter:

```yaml
title: 'Post Title'
description: 'Post description'
date: '2025-10-15'
tags: ['tag1', 'tag2']
image: '/blog/image.jpg'
imageAlt: 'Alt text'
```

The posts are:

- `global-handwashing-day-25.mdx`
- `world-food-day-25.mdx`
- `world-mental-health-day-25.mdx`
- `day-of-the-dead-25.mdx`
- `remembrance-day-25.mdx`

#### 2. Blog Utilities

**File**: `frontend-next/src/lib/blog.ts`

```typescript
import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

const BLOG_DIR = path.join(process.cwd(), 'src/content/blog');

interface BlogPost {
  slug: string;
  title: string;
  description: string;
  date: string;
  tags: string[];
  image: string;
  imageAlt: string;
  content: string; // raw MDX content
}

function getAllPosts(): BlogPost[];
function getPostBySlug(slug: string): BlogPost | null;
```

These functions run at build time in Server Components. They read the filesystem
to enumerate posts and parse frontmatter with `gray-matter`.

#### 3. Blog Listing Page

**File**: `frontend-next/src/app/blog/page.tsx`

- Server Component that calls `getAllPosts()` at build time
- Responsive grid of blog post cards (shadcn `Card`)
- Each card shows: image, title, description, date, tags
- Links to `/blog/[slug]`

#### 4. Blog Post Page

**File**: `frontend-next/src/app/blog/[slug]/page.tsx`

- `generateStaticParams()` enumerates all post slugs at build time
- `generateMetadata()` sets page title, description, OG image from frontmatter
- Server Component that reads the MDX file and renders via
  `<MDXRemote source={content} />`
- Prose styling via `@tailwindcss/typography`
- Schema.org BlogPosting structured data
- CTA section at bottom linking to `/create`

#### 5. Blog Post Images

Copy existing blog images from `frontend/public/blog/` to
`frontend-next/public/blog/`.

### Success Criteria

#### Automated Verification

- [x] `pnpm --filter frontend-next run build` succeeds
- [x] All 5 blog posts generate as static HTML in `out/blog/`
- [x] Blog listing generates as `out/blog.html`

#### Manual Verification

- [ ] Blog listing shows all 5 posts with images and metadata
- [ ] Each blog post renders MDX content with prose styling
- [ ] Blog post pages have correct metadata and OG tags
- [ ] CTA at bottom of posts links to `/create`

---

## Phase 6: Remaining Pages

### Overview

Build the supporting pages: e-card viewer, post-checkout pages, and legal pages.

### Changes Required

#### 1. E-card Viewer

**File**: `frontend-next/src/app/ecards/view.tsx` (or `ecards/page.tsx`)

This page needs special handling for static export. E-card IDs are dynamic
(created at runtime), so we can't prerender them. The approach:

1. Create a single static page that serves as the e-card viewer shell
2. Firebase rewrite routes all `/ecards/**` to this page (configured in Phase 1)
3. The page is a Client Component that:
   - Extracts the card ID from `window.location.pathname`
   - Fetches e-card data: `GET /api/ecards/{id}`
   - Displays: sender, recipient, message, card image, sent date
   - Handles loading, error (404), and success states
   - Formats dates with `Intl.DateTimeFormat`

Response shape from `GET /api/ecards/:id`:

```typescript
{
  ecard: {
    id: string;
    cardId: string;
    from: string;
    to: string;
    message: string;
    image: string; // base64 or URL
    imageUrl: string;
    sentAt: string; // ISO
  }
}
```

#### 2. Success Page

**File**: `frontend-next/src/app/success/page.tsx`

- Reads `session_id` and `card_id` from URL search params
- Displays purchase confirmation with "what happens next" checklist
- Tracks `purchase_complete` analytics event on mount
- Link to create another card

#### 3. Cancel Page

**File**: `frontend-next/src/app/cancel/page.tsx`

- Reads `card_id` from URL search params
- Displays cancellation message with options:
  - Retry checkout (navigate back to create flow)
  - Start a new card
  - Go home
- Tracks `purchase_cancelled` analytics event on mount

#### 4. Privacy Page

**File**: `frontend-next/src/app/privacy/page.tsx`

- Static content listing third-party services and data handling
- Link to `/opt-out`
- Migrate content from existing `privacy.vue`

#### 5. Opt-out Page

**File**: `frontend-next/src/app/opt-out/page.tsx`

- Client Component with analytics opt-out toggle
- Sets `ga_optout` cookie (1-year expiry)
- Updates Google Consent Mode v2

### Success Criteria

#### Automated Verification

- [x] `pnpm --filter frontend-next run build` succeeds
- [x] Static pages generate: success, cancel, privacy, opt-out
- [x] E-card viewer shell page generates

#### Manual Verification

- [ ] E-card viewer loads and displays card data for a valid ID
- [ ] E-card viewer shows 404 state for invalid ID
- [ ] Success page displays confirmation and tracks analytics
- [ ] Cancel page displays options and tracks analytics
- [ ] Opt-out toggle works and persists via cookie

---

## Phase 7: Integrations & SEO

### Overview

Add Google Analytics, Sentry, Schema.org structured data, sitemap generation,
and meta tags.

### Changes Required

#### 1. Google Analytics

**File**: `frontend-next/src/components/analytics.tsx`

Client Component that:

- Checks `ga_optout` cookie and environment at startup
- If opted out or development: does not load gtag.js
- If opted in and production: loads gtag.js via `next/script`
- Sets up Consent Mode v2 (default deny, update on consent)

**Tracked events** (same as current):

| Event                | Trigger                   | Parameters          |
| -------------------- | ------------------------- | ------------------- |
| `card_generated`     | Card generation completes | card_id             |
| `ecard_sent`         | E-card sent               | card_id             |
| `purchase_complete`  | Success page mount        | card_id, session_id |
| `purchase_cancelled` | Cancel page mount         | card_id             |

**File**: `frontend-next/src/lib/analytics.ts`

Helper functions for firing events:

```typescript
function trackEvent(name: string, params?: Record<string, string>): void;
function disableAnalytics(): void;
function enableAnalytics(): void;
```

#### 2. Sentry Error Monitoring

```bash
pnpm add @sentry/nextjs
```

Configure via `sentry.client.config.ts` at the project root. Settings to match
current:

- 100% trace sample rate
- 10% session replay, 100% on error
- Source maps uploaded during build (configure in `next.config.ts` via
  `withSentryConfig`)

Note: With static export, Sentry operates client-side only. No server-side error
capturing.

#### 3. Schema.org Structured Data

Use `next-seo` or manual JSON-LD script tags in page metadata.

- **Root layout**: Organization + OnlineStore (name: Cardaroo, url:
  https://cardaroo.shop)
- **Homepage**: WebPage
- **Blog posts**: BlogPosting with Organization author/publisher

#### 4. Sitemap

Since we're doing static export, generate the sitemap at build time. Options:

- Use `next-sitemap` package (runs post-build to generate `sitemap.xml` from the
  `out/` directory)
- Configure in `next-sitemap.config.js`

```bash
pnpm add -D next-sitemap
```

Add to build script: `"build": "next build && next-sitemap"`

#### 5. Meta Tags

Each page exports `metadata` or uses `generateMetadata()`:

- Title (via template: `%s | Cardaroo`)
- Description
- Open Graph image, title, description
- Facebook domain verification meta tag (if still needed for the new brand)

### Success Criteria

#### Automated Verification

- [x] `pnpm --filter frontend-next run build` succeeds
- [x] `out/sitemap.xml` is generated
- [ ] No Sentry configuration errors during build

#### Manual Verification

- [ ] Google Analytics loads in production mode, not in development
- [ ] Opt-out toggle prevents analytics from loading
- [ ] Sentry captures a test error
- [ ] Schema.org structured data validates (Google Rich Results Test)
- [ ] Meta tags render correctly (check with browser dev tools)

---

## Phase 8: Deployment Pipeline

### Overview

Set up the GitHub Actions workflow for automated deployment and verify the full
production pipeline.

### Changes Required

#### 1. GitHub Actions Workflow

**File**: `.github/workflows/frontend-next-deploy.yml`

```yaml
name: Deploy Frontend (Next.js)

on:
  push:
    branches: [main]
    paths:
      - 'frontend-next/**'
  workflow_dispatch:

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version-file: '.nvmrc'

      - name: Install pnpm
        run: corepack enable && corepack prepare pnpm@latest --activate

      - name: Install dependencies
        run: pnpm --filter frontend-next install --frozen-lockfile

      - name: Build
        run: pnpm --filter frontend-next run build
        env:
          NEXT_PUBLIC_API_BASE: /api
          NEXT_PUBLIC_NODE_ENV: production
          NEXT_PUBLIC_GTAG_ID: ${{ secrets.GTAG_ID }}
          NEXT_PUBLIC_SENTRY_DSN: ${{ secrets.SENTRY_DSN }}

      - name: Deploy to Firebase
        uses: FirebaseExtended/action-hosting-deploy@v0
        with:
          repoToken: ${{ secrets.GITHUB_TOKEN }}
          firebaseServiceAccount: ${{ secrets.FIREBASE_SERVICE_ACCOUNT }}
          channelId: live
          projectId: kg1-prod-405611
          entryPoint: frontend-next
```

#### 2. pnpm Workspace Configuration

Add `frontend-next` to the pnpm workspace so `--filter` works.

**File**: `pnpm-workspace.yaml` (update existing)

```yaml
packages:
  - 'frontend'
  - 'frontend-next'
  - 'backend'
```

#### 3. Production Environment Variables

Set during CI build (no `.env` file in production):

| Variable                 | Value               |
| ------------------------ | ------------------- |
| `NEXT_PUBLIC_API_BASE`   | `/api`              |
| `NEXT_PUBLIC_NODE_ENV`   | `production`        |
| `NEXT_PUBLIC_GTAG_ID`    | From GitHub Secrets |
| `NEXT_PUBLIC_SENTRY_DSN` | From GitHub Secrets |

The `/api` base is the critical setting - it makes all API calls go to
`/api/...` which Firebase Hosting rewrites to the Cloud Run backend.

### Success Criteria

#### Automated Verification

- [ ] GitHub Actions workflow runs successfully on push to main
- [ ] Firebase deploy completes without errors
- [x] `out/` directory contains all expected static files

#### Manual Verification

- [ ] Production site loads at the hosting URL
- [ ] `/api/health` returns `{ status: 'ok' }` (proxy working)
- [ ] Card creation flow works end-to-end in production
- [ ] Blog posts load correctly
- [ ] Analytics fires events in production

---

## Testing Strategy

### Automated Testing

This plan does not include a comprehensive test suite as part of the initial
rewrite. Focus is on getting the new frontend functional and deployed. Tests can
be added incrementally after launch.

Minimum automated checks:

- TypeScript compilation: `pnpm typecheck`
- Build succeeds: `pnpm build`
- Linting: ESLint via `pnpm lint`

### Manual Testing Checklist

Before deployment, manually verify:

1. **Card creation happy path**: Upload -> Customize -> Generate 3 -> Select ->
   Send e-card
2. **Card creation happy path**: Upload -> Customize -> Generate 3 -> Select ->
   Physical card checkout (verify Stripe redirect)
3. **Card history**: Generate cards, reload page, verify history persists,
   select a historical card
4. **Regeneration**: Generate 3, tweak settings, regenerate, verify 6 cards in
   history
5. **Error handling**: Upload invalid file type, generate with prohibited
   content
6. **Blog**: All 5 posts render correctly, listing shows all posts
7. **E-card viewer**: Access a valid e-card URL, access an invalid one
8. **Analytics**: Verify events fire in production (GA Real-time view)
9. **Responsive**: Test all pages on mobile, tablet, desktop
10. **Cross-browser**: Chrome, Firefox, Safari

## Performance Considerations

- **3 parallel generations**: Each `POST /api/cards` involves AI image
  generation + upscaling on the backend. 3 parallel requests triple the compute
  load. Monitor backend performance and consider if the Cloud Run max-instances
  setting (currently 1) needs increasing.
- **localStorage limits**: Typically 5-10MB. Card history stores metadata +
  image URL references (not base64), so this should be well within limits. The
  50-entry cap adds safety.
- **Static export size**: The `out/` directory should be small (HTML + JS + CSS
  - static images). Blog images are the main contributor to bundle size.
- **Image loading**: Card images from `/api/images/:id?stage=upscaled` are
  served with `Cache-Control: public, max-age=31536000, immutable` by the
  backend, so they cache well.

## Migration Notes

- The new frontend lives in `frontend-next/` during development
- The existing `frontend/` continues to work unchanged
- When ready to switch production:
  1. Update the frontend deploy GitHub Action to point to `frontend-next/`
  2. Or rename directories: `frontend` -> `frontend-legacy`, `frontend-next` ->
     `frontend`
- The backend requires no changes at any point
- Firebase Hosting config and project ID remain the same

## References

- Frontend architecture research:
  `docs/features/research/2026-02-01-frontend-architecture.md`
- Backend API: [server.ts](backend/src/server.ts) - all route definitions
- Card creation use case: [create-card.ts](backend/src/use-cases/create-card.ts)
- Current Firebase config: [firebase.json](frontend/firebase.json)
- Current deployment workflow:
  [frontend-deploy.yml](.github/workflows/frontend-deploy.yml)
- Backend deployment workflow:
  [backend-deploy.yml](.github/workflows/backend-deploy.yml)

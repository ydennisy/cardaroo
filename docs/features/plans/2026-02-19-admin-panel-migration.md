# Admin Panel Migration: Nuxt → Next.js

## Context

The frontend was rewritten from Nuxt (Vue 3) to Next.js 16 (React 19), but the admin panel was left behind in the old codebase. The image generation pipeline also changed from 4 stages (original → generated → upscaled → print) to 3 stages (original → generated → print). The backend API already reflects this — old cards may have missing stages, which we display gracefully.

**Goal:** Port the admin panel (3 pages + dashboard + layout) to the new React frontend, using the existing shadcn/ui components and patterns.

---

## Files to Create

### Shared utilities & types

| File | Purpose |
|------|---------|
| `frontend/src/lib/admin-auth.ts` | Auth utilities (port from old `frontend-old/app/utils/admin-auth.ts`) |
| `frontend/src/hooks/use-admin-auth.ts` | React hook for auth state + credential verification |
| `frontend/src/types/admin.ts` | Admin-specific types (`AdminCard`, `AdminCardStage`, etc.) |

### Pages & layout

| File | Purpose |
|------|---------|
| `frontend/src/app/admin/layout.tsx` | Admin layout with nav tabs (replaces old `layouts/admin.vue`) |
| `frontend/src/app/admin/page.tsx` | Dashboard: login form + nav links grid |
| `frontend/src/app/admin/cards/page.tsx` | Cards overview: paginated card browser |
| `frontend/src/app/admin/prompts/page.tsx` | Prompt lab: custom prompt testing |
| `frontend/src/app/admin/facebook/page.tsx` | Facebook publishing: generate copy → preview → publish |

**Total: 8 new files. No existing files modified.**

---

## Step-by-step Plan

### Step 1: Shared utilities

**`frontend/src/lib/admin-auth.ts`**
- Port `toBasicAuthHeader`, `persistAdminCredentials`, `clearStoredAdminCredentials`, `readStoredAdminCredentials` from `frontend-old/app/utils/admin-auth.ts`
- Replace Nuxt's `process.client` guards with `typeof window !== 'undefined'`
- Export `AdminCredentials` type

**`frontend/src/types/admin.ts`**
- Define types matching the backend API response:
  - `AdminCardImageMeta` — format, width, height, sizeBytes, megabytes, pixels, aspectRatio, aspectRatioLabel
  - `LoadedAdminCardStage` — stage (string), status 'ready', image, meta
  - `MissingAdminCardStage` — stage (string), status 'missing', error
  - `AdminCardStage = LoadedAdminCardStage | MissingAdminCardStage`
  - `AdminCard` — id, description, occasion, artStyle, createdAt, updatedAt, prompt, stages[]
  - `AdminCardsResponse` — totalCount, cards[]
- Stage type should be `string` (not a union) to handle both old and new stage names dynamically

**`frontend/src/hooks/use-admin-auth.ts`**
- `useAdminAuth()` hook managing:
  - `credentials` state (from sessionStorage on mount)
  - `isVerifying` state (initial credential check)
  - `authError` state
  - `login(username, password)` — verifies via `GET /api/admin/cards?offset=0&limit=1`, persists on success
  - `logout()` — clears state + sessionStorage
  - `isAuthenticated` derived boolean
  - `getAuthHeader()` — returns Basic Auth header string for API calls

### Step 2: Admin layout

**`frontend/src/app/admin/layout.tsx`** (`'use client'`)
- Minimal layout (NOT the public Header/Footer)
- Simple header with "Cardaroo Admin" text/link
- Nav tabs: Cards, Prompt lab, Facebook — with active state highlighting using `usePathname()`
- `{children}` slot
- Container with max-width and padding, gray-50 background
- Tab styling: purple active state (matching old admin aesthetic)

### Step 3: Dashboard page

**`frontend/src/app/admin/page.tsx`** (`'use client'`)
- Uses `useAdminAuth()` hook
- **Unauthenticated state:** Login form with username/password inputs, sign-in button, error alert
- **Authenticated state:**
  - Signed-in status with username display + sign-out button
  - Nav links grid (3 cards): Cards overview, Prompt lab, Facebook — each with lucide-react icon + description
  - Links disabled when not authenticated
- Icons: `Image` for Cards, `FlaskConical` for Prompt lab, `Globe` for Facebook (from lucide-react)
- Uses shadcn Card, Button, Input, Label components

### Step 4: Cards overview page

**`frontend/src/app/admin/cards/page.tsx`** (`'use client'`)
- Auth check on mount → redirect to `/admin` if not authenticated
- Paginated single-card viewer (offset/limit=1 API calls)
- **Card details section:** ID, occasion, art style, description, created/updated dates
- **Prompt section:** full compiled prompt in a pre/code block
- **Stages section:** grid of stage cards rendered dynamically from the API response
  - Label map for known stages: `{ original: 'Original', generated: 'Generated', upscaled: 'Upscaled', print: 'Print-ready' }` with fallback to capitalized stage name
  - Ready stages: image preview + metadata table (dimensions, aspect ratio, pixels, file size)
  - Missing stages: amber warning with error message
  - This handles backward compatibility naturally — old cards may return upscaled stage, new cards won't
- **Navigation:** Previous/Next buttons, position label "X / Y", Refresh button, Sign out
- State: currentIndex, totalCards, cardCache (Record<number, AdminCard>), isLoading
- Helper functions: `formatDate`, `formatDimensions`, `formatAspectRatio`, `formatPixels`, `formatFileSize`

### Step 5: Prompt lab page

**`frontend/src/app/admin/prompts/page.tsx`** (`'use client'`)
- Auth check on mount → redirect to `/admin` if not authenticated
- **Prompt input section:** textarea for full prompt text
- **Card metadata section:** description, occasion, artStyle input fields
- **Image selection section:**
  - Sample image selector (same 3 URLs from old code) using shadcn Select
  - File upload input for custom images
  - Side-by-side preview: original (uploaded) vs generated (result)
- **Generate action:** POST `/api/admin/cards` with FormData
- Generation timer (seconds counter via setInterval)
- Shows created card ID on success
- Error handling with alert display

### Step 6: Facebook publishing page

**`frontend/src/app/admin/facebook/page.tsx`** (`'use client'`)
- Auth check on mount → redirect to `/admin` if not authenticated
- **Step 1 card:** Image ID input + "Generate Facebook copy" button
  - POST `/api/admin/create-facebook-post-copy` → receives copy text + image preview
- **Step 2 card** (shown after step 1 succeeds):
  - Editable copy textarea
  - Schedule mode: "Publish immediately" or "Schedule for later" (datetime picker, max 30 days)
  - Facebook preview pane (styled like a Facebook post with avatar, name, copy, image)
  - "Post to Facebook" button
  - POST `/api/admin/create-facebook-post`
- Success: shows JSON API response
- Reset workflow button

---

## Key Patterns

- **All pages are `'use client'`** — required for sessionStorage access and state management with static export
- **Auth redirects** use `useRouter().push('/admin')` from `next/navigation`
- **API calls** use `apiUrl()` from `@/lib/api.ts` (already exists)
- **Icons** from lucide-react: `RefreshCw`, `ChevronLeft`, `ChevronRight`, `LogOut`, `Lock`, `Sparkles`, `Image`, `FlaskConical`, `Globe`, `Loader2`
- **shadcn components** used: Card/CardHeader/CardContent, Button, Input, Label, Textarea, Select/SelectTrigger/SelectValue/SelectContent/SelectItem, Badge, Separator, Skeleton
- **Sonner toast** for non-blocking notifications (e.g. copy success) via `toast` from `sonner`

---

## Verification

1. `pnpm typecheck` in `/frontend` — no type errors
2. `pnpm build` in `/frontend` — static export succeeds with new admin routes
3. Manual testing:
   - Navigate to `/admin` → see login form
   - Enter credentials → see dashboard with nav links
   - Navigate to `/admin/cards` → browse cards, verify old cards show missing stages gracefully
   - Navigate to `/admin/prompts` → upload image, enter prompt, generate card
   - Navigate to `/admin/facebook` → enter card ID, generate copy, preview
   - Sign out → redirects to login
4. `pnpm format` in `/frontend`

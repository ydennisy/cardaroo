# Card Back Redesign Implementation Plan

## Overview

Redesign the card back (outer rear panel) to replace the current centered-logo-only layout with a richer branded layout that includes the Cardaroo kangaroo logo, "Cardaroo" brand text, the "cardaroo.shop" website URL, and small rounded-corner thumbnails of the original source photo(s) used to generate the card. The layout is designed to support multiple thumbnails for when multi-image uploads are added in the future.

## Current State Analysis

The card back is composed in `createPrintReadyCard` at `backend/src/image/print-ready-card.ts:131-204`. It receives only the AI-generated front image (base64) and an optional logo URL. The outer rear panel (~1234×1854px) currently renders only the kangaroo logo, centered and sized to 50% of the panel.

The kangaroo logo (`cardaroo.png` hosted on GCS) is a black line-art kangaroo holding an envelope — it does not include the brand name or website anywhere.

### Key Discoveries:

- `sharp` is the only image library used (`backend/src/image/print-ready-card.ts:1`) — it supports SVG composite overlays, which we can use for text rendering without adding dependencies
- The original uploaded image is available as a buffer in `CreateCardUseCase.execute()` (`backend/src/use-cases/create-card.ts:45-46`) but is not currently passed to the print composition step
- The `PrintReadyCardOptions` interface (`backend/src/image/print-ready-card.ts:108-110`) only has `logoUrl` — needs extending for original images
- Panel dimensions: the outer rear paint area is ~1270×1926px (1234px panel + bleed), at 300 DPI
- Existing test (`backend/src/image/print-ready-card.test.ts:32-77`) only verifies that non-white pixels exist on the rear panel — needs expanding

## Desired End State

The card back panel renders a vertically stacked layout:

```
┌─────────────────────┐
│                     │
│     [Kangaroo]      │  ← Logo (~30% of panel width, centered)
│                     │
│      Cardaroo       │  ← Brand name (bold, dark text)
│    cardaroo.shop    │  ← Website URL (lighter, smaller text)
│                     │
│                     │
│ Made with your      │  ← Caption (small, muted text)
│       photos        │
│   [img] [img] ...   │  ← Rounded-corner thumbnail(s), centered row
│                     │
└─────────────────────┘
```

### How to verify:

1. Run `pnpm typecheck` in `backend/` — passes
2. Run `pnpm test` in `backend/` — all tests pass including new/updated card back tests
3. Create a card locally and inspect the generated `print/image.png` — the outer rear panel (leftmost quarter) shows the new layout with logo, text, and thumbnail

## What We're NOT Doing

- Changing the card front, inside front, or inside back panels
- Adding new fonts to the project or Docker image (using SVG with system font fallbacks)
- Changing the Prodigi SKU or card dimensions
- Implementing multi-image upload in the frontend or API (just preparing the backend layout to accept an array)
- Changing the logo image itself — we keep the existing kangaroo PNG

## Implementation Approach

All changes are in the backend image composition layer. We use `sharp`'s existing SVG composite support to render text — no new dependencies needed. The original image buffer(s) are passed through from the use case into the compositor, where they're resized into small rounded-corner thumbnails.

## Phase 1: Extend the interface and wire original images through

### Overview

Update `PrintReadyCardOptions` to accept original source images and pass them from `CreateCardUseCase`.

### Changes Required:

#### 1. Update `PrintReadyCardOptions`

**File**: `backend/src/image/print-ready-card.ts`
**Changes**: Add `originalImages` to the options interface.

```typescript
interface PrintReadyCardOptions {
  logoUrl?: string | null;
  originalImages?: Buffer[];
}
```

#### 2. Pass original image buffer from use case

**File**: `backend/src/use-cases/create-card.ts`
**Changes**: Build a `Buffer` from the original image and include it in print-ready options.

```typescript
const originalImageBuffer = Buffer.from(originalBuffer);

const printReadyOptions: PrintReadyCardOptions = {
  ...(config.CARDEROO_LOGO_URL ? { logoUrl: config.CARDEROO_LOGO_URL } : {}),
  originalImages: [originalImageBuffer],
};

const printReadyBuffer = await createPrintReadyCard(
  generated.image,
  printReadyOptions
);
```

Note: `originalBuffer` is already available from line 45 (`await input.image.arrayBuffer()`). We create a `Buffer` from it directly rather than round-tripping through base64.

We also need to export the `PrintReadyCardOptions` type from `print-ready-card.ts` so `create-card.ts` can reference it.

### Success Criteria:

#### Automated Verification:

- [ ] Type checking passes: `pnpm --filter backend typecheck`
- [ ] Existing tests still pass: `pnpm --filter backend test`

---

## Phase 2: Redesign the card back composition

### Overview

Replace the current logo-only rear panel composition with the new vertically stacked layout: logo at top, brand text in the middle, and source photo thumbnails at the bottom.

### Changes Required:

#### 1. Add SVG text rendering helper

**File**: `backend/src/image/print-ready-card.ts`
**Changes**: Add a helper function that creates an SVG buffer for a text string with configurable font size, weight, colour, and dimensions.

```typescript
const createTextSvg = (options: {
  text: string;
  width: number;
  fontSize: number;
  fontWeight?: string;
  fill?: string;
  lineHeight?: number;
}): Buffer => {
  const {
    text,
    width,
    fontSize,
    fontWeight = 'normal',
    fill = '#333333',
    lineHeight = 1.4,
  } = options;

  const lines = text.split('\n');
  const height = Math.ceil(fontSize * lineHeight * lines.length);
  const cx = Math.round(width / 2);

  const tspans = lines
    .map(
      (line, i) =>
        `<tspan x="${cx}" dy="${i === 0 ? fontSize : fontSize * lineHeight}">${line}</tspan>`
    )
    .join('');

  return Buffer.from(
    `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <text text-anchor="middle" font-family="Arial, Helvetica, Liberation Sans, sans-serif" font-size="${fontSize}" font-weight="${fontWeight}" fill="${fill}">${tspans}</text>
    </svg>`
  );
};
```

#### 2. Add rounded-corner thumbnail helper

**File**: `backend/src/image/print-ready-card.ts`
**Changes**: Add a function that takes an image buffer and produces a small square thumbnail with rounded corners.

```typescript
const createRoundedThumbnail = async (
  imageBuffer: Buffer,
  size: number,
  radius: number
): Promise<Buffer> => {
  const mask = Buffer.from(
    `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="${size}" height="${size}" rx="${radius}" ry="${radius}" fill="white"/>
    </svg>`
  );

  return sharp(imageBuffer)
    .resize(size, size, { fit: 'cover', position: 'attention' })
    .ensureAlpha()
    .composite([{ input: mask, blend: 'dest-in' }])
    .png()
    .toBuffer();
};
```

#### 3. Rewrite the rear panel composition block

**File**: `backend/src/image/print-ready-card.ts`
**Changes**: Replace the existing `if (logoUrl) { ... }` block (lines 161-191) with the new layout logic. The new layout calculates vertical zones within the rear paint area and composites each element.

Layout constants (approximate — fine-tune during implementation):

```typescript
// Card back layout proportions relative to the rear paint area
const LOGO_WIDTH_RATIO = 0.30;        // logo at 30% of panel width
const BRAND_FONT_SIZE = 70;           // "Cardaroo"
const URL_FONT_SIZE = 40;             // "cardaroo.shop"
const CAPTION_FONT_SIZE = 28;         // "Made with your photos"
const THUMBNAIL_SIZE = 150;           // px per thumbnail square
const THUMBNAIL_RADIUS = 20;          // rounded corner radius
const THUMBNAIL_GAP = 24;             // gap between thumbnails
const MAX_THUMBNAILS = 6;             // max thumbnails to render
```

The composition flow:
1. Calculate `rearPaintArea` (as today)
2. If `logoUrl` provided: load logo, resize to `LOGO_WIDTH_RATIO` of panel width with `fit: 'inside'`, position at top-center of the paint area
3. Create brand text SVG ("Cardaroo") — bold, dark, positioned below the logo
4. Create URL text SVG ("cardaroo.shop") — regular weight, lighter colour, positioned below the brand
5. If `originalImages` provided and non-empty:
   - Create caption text SVG ("Made with your photos") — small, muted, positioned above the thumbnails near the bottom
   - For each image (up to `MAX_THUMBNAILS`): create a rounded thumbnail
   - Center the row of thumbnails horizontally, positioned at the bottom of the paint area
6. Push all elements into the `composite` array with absolute pixel positions

### Success Criteria:

#### Automated Verification:

- [ ] Type checking passes: `pnpm --filter backend typecheck`
- [ ] Tests pass: `pnpm --filter backend test`

#### Manual Verification:

- [ ] Create a card locally and inspect the print image — the rear panel shows the kangaroo logo at the top, "Cardaroo" text, "cardaroo.shop" URL, and a rounded thumbnail of the source photo
- [ ] The text is readable and well-positioned
- [ ] The thumbnail has visible rounded corners

---

## Phase 3: Update tests

### Overview

Expand the existing test to verify the new card back elements, and add new test cases for edge cases (no logo, no original images, multiple original images).

### Changes Required:

#### 1. Update existing test and add new ones

**File**: `backend/src/image/print-ready-card.test.ts`
**Changes**:

- **Update the existing test** ("places the Carderoo logo on the outer rear panel") to also pass `originalImages` and verify the rear panel has non-white pixels in the expected zones (top for logo, bottom for thumbnails)
- **Add test**: "renders card back without logo when logoUrl is not provided" — verify the text and thumbnails still render
- **Add test**: "renders card back with multiple original images" — pass 2-3 synthetic images and verify the rear panel contains content
- **Add test**: "renders card back without thumbnails when no original images provided" — pass only `logoUrl` with no `originalImages` and verify it still works (graceful fallback)

### Success Criteria:

#### Automated Verification:

- [ ] All tests pass: `pnpm --filter backend test`
- [ ] No type errors: `pnpm --filter backend typecheck`

---

## Phase 4: Format and verify

### Overview

Run the formatter and do a final check.

### Changes Required:

- Run `pnpm format` from the repo root
- Run `pnpm --filter backend typecheck`
- Run `pnpm --filter backend test`

### Success Criteria:

#### Automated Verification:

- [ ] `pnpm format` completes with no changes needed
- [ ] `pnpm --filter backend typecheck` passes
- [ ] `pnpm --filter backend test` passes

---

## Testing Strategy

### Unit Tests:

- Verify rear panel contains non-white pixels in the expected zones (logo area, text area, thumbnail area)
- Verify canvas dimensions remain 4937×1854
- Verify graceful handling when `logoUrl` is undefined
- Verify graceful handling when `originalImages` is empty or undefined
- Verify multiple thumbnails are composited (2-3 images)

### Manual Testing Steps:

1. Start the backend locally with `CARDEROO_LOGO_URL` set
2. Upload a photo and create a card
3. Open the generated `print/image.png` file
4. Verify the leftmost quarter (outer rear) shows:
   - Kangaroo logo at the top
   - "Cardaroo" text below the logo
   - "cardaroo.shop" below the brand text
   - "Made with your photos" caption near the bottom
   - A small rounded-corner thumbnail of the uploaded photo

## Performance Considerations

- Thumbnail creation adds one `sharp` resize + composite per original image. Since we cap at `MAX_THUMBNAILS` (6) and images are tiny (150px), the overhead is negligible
- SVG text rendering is lightweight — no external font files or network calls
- The logo is already fetched via URL (no change from current behaviour)

## Font Availability Note

SVG text rendering in `sharp` uses `librsvg` which relies on system fonts via `fontconfig`. The font fallback chain (`Arial, Helvetica, Liberation Sans, sans-serif`) covers most environments. If the deployed environment (e.g., Cloud Run container) doesn't have any of these, the `sans-serif` generic family will be used. If font rendering is ever an issue, install `fonts-liberation` in the Dockerfile.

## References

- Current composition code: `backend/src/image/print-ready-card.ts:131-204`
- Use case wiring: `backend/src/use-cases/create-card.ts:71-78`
- Existing test: `backend/src/image/print-ready-card.test.ts:32-77`
- Logo image: `https://storage.googleapis.com/gcards-images/cardaroo.png`
- sharp composite docs: https://sharp.pixelplumbing.com/api-composite

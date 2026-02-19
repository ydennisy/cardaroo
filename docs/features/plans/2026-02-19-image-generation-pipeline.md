# Image Generation Pipeline Cleanup — Implementation Plan

## Overview

Streamline the image generation pipeline by switching to
`gemini-3-pro-image-preview` with native `imageConfig` support
(`aspectRatio: '3:2'`, `imageSize: '2K'`), removing the upscaling step entirely,
and switching from a 7x5" to a 6x4" card (matching the 3:2 aspect ratio). This
eliminates two pipeline stages (the scenery image hack and the Imagen upscale
call), making card generation faster and simpler.

## Current State Analysis

The pipeline flows through four stages: **original** → **generated** (via
`gemini-2.5-flash-image`) → **upscaled** (via `imagen-4.0-upscale-preview` at
x2) → **print** (Sharp composite to 6117x2161 flat layout). A blank 731x1024
white PNG is sent alongside the user's photo to coerce the model into outputting
a 5:7 aspect ratio — a fragile workaround from the preview era. The card is a
7x5" portrait glossy (`GLOBAL-GRE-GLOS-7X5-DIR`), and the upscaled image is what
users see and what's used in checkout/e-cards.

### Key Discoveries:

- `gemini-3-pro-image-preview` supports `imageConfig.aspectRatio` (including
  `'3:2'`) and `imageConfig.imageSize` (`'2K'`), eliminating both the scenery
  image hack and the upscale step
- The `@google/genai` SDK at version 1.42.0 has the `imageConfig` fix (resolved
  in 1.32.0+)
- Prodigi SKU `GLOBAL-GRE-GLOS-6X4-DIR` exists — same gloss/direct-to-recipient
  spec as the current 7x5, just smaller
- 6x4" = 3:2 aspect ratio — matches the image generation output perfectly
- The `upscaled` stage is referenced in 16 files across frontend/backend; all
  need updating
- No tests exist for `google-ai-client.ts` or `create-card.ts`; tests exist for
  `utils.ts` (scenery image caching) and `print-ready-card.ts` (layout
  dimensions)

## Desired End State

After this plan is complete:

- **Model**: `gemini-3-pro-image-preview` with
  `imageConfig: { aspectRatio: '3:2', imageSize: '2K' }`
- **Pipeline**: original → generated → print (3 stages, no upscaling)
- **Card**: `GLOBAL-GRE-GLOS-6X4-DIR` (6x4" glossy, direct-to-recipient)
- **Print layout**: Updated template dimensions for 6x4" card
- **No scenery image**: Removed entirely (aspect ratio controlled natively)
- **No upscale step**: Removed from AI client interface, implementations, and
  storage
- **Frontend**: References `stage=generated` instead of `stage=upscaled`

### Verification:

- `pnpm typecheck` passes
- `pnpm test` passes
- Manual: generate a card end-to-end and verify the image is 3:2 landscape, the
  print layout is correct, and the frontend displays the generated image
  correctly

## What We're NOT Doing

- **Not switching to Prodigi v4 named print areas** — staying with the legacy
  `printArea: 'default'` stitched flat image approach for now
- **Not changing the prompt content** beyond removing the scenery image
  reference
- **Not adding new tests** for `google-ai-client.ts` or `create-card.ts`
- **Not changing the frontend-old** Vue app (it's a deprecated codebase)

## Implementation Approach

Work through five phases, each producing a buildable/testable checkpoint. Phase
0 is a prerequisite to confirm exact print dimensions from Prodigi before
writing code.

---

## Phase 0: Verify Prodigi 6x4" Print Dimensions (Prerequisite)

### Overview

Call the Prodigi Products API to get the authoritative `printAreaSizes` for
`GLOBAL-GRE-GLOS-6X4-DIR`. This determines the exact pixel dimensions for
Phase 4.

### Steps:

1. Run:
   `curl "https://api.prodigi.com/v4.0/products/GLOBAL-GRE-GLOS-6X4-DIR" -H "X-API-Key: $PRODIGI_API_KEY"`
   (or sandbox equivalent)
2. Extract `printAreaSizes.default.horizontalResolution` and
   `verticalResolution` from the response
3. Record these values — they become the `TEMPLATE_WIDTH` and `TEMPLATE_HEIGHT`
   constants in Phase 4

### Estimated dimensions (derived from 300 DPI + 3mm bleed):

- Single panel: ~1872 × 1272px (6" × 4" + bleed)
- 4-panel flat: ~7272 × 1272px (estimate — Prodigi API is authoritative)

### Success Criteria:

#### Manual Verification:

- [x] Prodigi Products API returns valid dimensions for
      `GLOBAL-GRE-GLOS-6X4-DIR`
- [x] Dimensions are recorded and ready for use in Phase 4

---

## Phase 1: Update Image Generation Model

### Overview

Switch from `gemini-2.5-flash-image` with the scenery image hack to
`gemini-3-pro-image-preview` with native `imageConfig` support. This phase alone
won't break the pipeline — the upscaling step still runs on whatever image the
new model produces.

### Changes Required:

#### 1. Google AI Client

**File**: `backend/src/clients/google-ai-client.ts`

**Changes**: Update `generateContent` to use the new model, add `imageConfig`,
and remove the scenery image from the API call.

```typescript
// Before (lines 37-56):
const result = await this.llm.models.generateContent({
  model: 'gemini-2.5-flash-image',
  contents: [
    {
      role: 'user',
      parts: [
        { text: prompt },
        { inlineData: { data: base64Image, mimeType: input.image.type } },
        {
          inlineData: {
            data: sceneryImage.base64,
            mimeType: sceneryImage.mime,
          },
        },
      ],
    },
  ],
  config: {
    responseModalities: [Modality.IMAGE, Modality.TEXT],
  },
});

// After:
const result = await this.llm.models.generateContent({
  model: 'gemini-3-pro-image-preview',
  contents: [
    {
      role: 'user',
      parts: [
        { text: prompt },
        { inlineData: { data: base64Image, mimeType: input.image.type } },
      ],
    },
  ],
  config: {
    responseModalities: [Modality.IMAGE, Modality.TEXT],
    imageConfig: {
      aspectRatio: '3:2',
      imageSize: '2K',
    },
  },
});
```

Also remove the `createSceneryImage` import (line 11) and the scenery image
creation (line 35).

#### 2. Prompt Template

**File**: `backend/src/domain/prompt.ts`

**Changes**: Remove the two lines referencing the second input image:

```
// Remove these lines from the default prompt:
// "- The second input image is blank, this is on purpose - it is just showing the dimension required of the final output image. You are free to create the scene."
// And update "using the first input image as the subject and the second as the scene dimensions"
// to "using the input image as the subject"
```

The prompt should change from:

```
Create a creative, captivating & fun greetings card, using the first input image as the subject and the second as the scene dimensions.
```

to:

```
Create a creative, captivating & fun greetings card, using the input image as the subject.
```

And remove line 37:

```
- The second input image is blank, this is on purpose - it is just showing the dimension required of the final output image. You are free to create the scene.
```

### Success Criteria:

#### Automated Verification:

- [x] `pnpm typecheck` passes
- [x] `pnpm test` passes

#### Manual Verification:

- [x] Generate a card and verify the output image is 3:2 landscape at ~2K
      resolution

---

## Phase 2: Remove Upscaling Step

### Overview

Remove the `upscaleImage` method from the AI client interface and all
implementations. Update the card creation use case to pass the generated image
directly to the print-ready card composer and return it to the frontend.

### Changes Required:

#### 1. AI Client Interface

**File**: `backend/src/clients/ai-client.ts`

**Changes**: Remove `upscaleImage` method and `UpscaleImageOutput` type.

```typescript
// Remove:
interface UpscaleImageOutput {
  image: string;
}

// Remove from AIClient interface:
upscaleImage(image: string): Promise<UpscaleImageOutput>;

// Remove from exports:
UpscaleImageOutput,
```

#### 2. Google AI Client

**File**: `backend/src/clients/google-ai-client.ts`

**Changes**: Remove the entire `upscaleImage` method (lines 76-99) and the
`UpscaleImageOutput` import.

#### 3. Mock AI Client

**File**: `backend/src/clients/mock-ai-client.ts`

**Changes**: Remove the entire `upscaleImage` method (lines 40-46) and the
`UpscaleImageOutput` import.

#### 4. Card Creation Use Case

**File**: `backend/src/use-cases/create-card.ts`

**Changes**: Remove the upscaling step and use the generated image directly.

```typescript
// Before (lines 71-96):
const upscaled = await this.aiClient.upscaleImage(generated.image);
const upscaledImageMeta = await extractImageMeta(upscaled.image);
await this.storage.saveUpscaledImage(id, upscaled.image, upscaledImageMeta);

const printReadyBuffer = await createPrintReadyCard(
  upscaled.image,
  printReadyOptions
);
// ...
const { url } = await this.storage.loadUpscaledImage(id);
// ...
return { id, image: upscaled.image, url };

// After:
const printReadyBuffer = await createPrintReadyCard(
  generated.image,
  printReadyOptions
);
// ...
const { url } = await this.storage.loadGeneratedImage(id);
// ...
return { id, image: generated.image, url };
```

### Success Criteria:

#### Automated Verification:

- [x] `pnpm typecheck` passes
- [x] `pnpm test` passes

---

## Phase 3: Remove Upscaled Storage Stage

### Overview

Clean up the `upscaled` storage stage from the interface, implementations, and
all consumers. This touches many files but each change is mechanical.

### Changes Required:

#### 1. Storage Interface

**File**: `backend/src/use-cases/ports/storage.ts`

**Changes**: Remove `saveUpscaledImage` and `loadUpscaledImage` from the
`Storage` interface.

#### 2. GCloud Storage

**File**: `backend/src/external/gcloud-storage.ts`

**Changes**: Remove `saveUpscaledImage` (lines 33-39) and `loadUpscaledImage`
(lines 57-59).

#### 3. Local Storage

**File**: `backend/src/external/local-storage.ts`

**Changes**: Remove `saveUpscaledImage` (lines 78-84) and `loadUpscaledImage`
(lines 102-104).

#### 4. Get Image Use Case

**File**: `backend/src/use-cases/get-image.ts`

**Changes**: Remove `'upscaled'` from the `Stage` type and the corresponding
`case 'upscaled':` switch branch.

#### 5. List Cards Use Case

**File**: `backend/src/use-cases/list-cards.ts`

**Changes**: Remove `'upscaled'` from the `Stage` type and from the stages array
at line 78.

#### 6. Get E-Card Use Case

**File**: `backend/src/use-cases/get-ecard.ts`

**Changes**: Change `this.storage.loadUpscaledImage(record.cardId)` (line 38) to
`this.storage.loadGeneratedImage(record.cardId)`.

#### 7. Checkout Session Use Case

**File**: `backend/src/use-cases/create-checkout-session.ts`

**Changes**: Change `this.storage.loadUpscaledImage(order.cardId)` (line 31) to
`this.storage.loadGeneratedImage(order.cardId)`.

#### 8. Server Route Validation

**File**: `backend/src/server.ts`

**Changes**: Remove `'upscaled'` from the `getImageParamsSchema` stage enum
(line 64).

#### 9. Frontend — Generate Step

**File**: `frontend/src/components/create/generate-step.tsx`

**Changes**: Change `stage=upscaled` to `stage=generated` at line 51.

#### 10. Frontend — Card History Panel

**File**: `frontend/src/components/create/card-history-panel.tsx`

**Changes**: Change `stage=upscaled` to `stage=generated` at line 59.

### Success Criteria:

#### Automated Verification:

- [x] `pnpm typecheck` passes
- [x] `pnpm test` passes

---

## Phase 4: Switch to 6x4" Card

### Overview

Update the Prodigi SKU from 7x5" to 6x4" and recalculate the print-ready card
template dimensions. The exact dimensions should come from Phase 0's Prodigi API
call.

### Changes Required:

#### 1. Quote Use Case

**File**: `backend/src/use-cases/get-quote.ts`

**Changes**: Update SKU at line 54.

```typescript
// Before:
sku: 'GLOBAL-GRE-GLOS-7X5-DIR',

// After:
sku: 'GLOBAL-GRE-GLOS-6X4-DIR',
```

#### 2. Order Use Case

**File**: `backend/src/use-cases/create-order.ts`

**Changes**: Update SKU at line 78.

```typescript
// Before:
sku: 'GLOBAL-GRE-GLOS-7X5-DIR',

// After:
sku: 'GLOBAL-GRE-GLOS-6X4-DIR',
```

#### 3. Print-Ready Card Layout

**File**: `backend/src/image/print-ready-card.ts`

**Changes**: Update `TEMPLATE_WIDTH` and `TEMPLATE_HEIGHT` constants (lines
18-19) with the authoritative values from Phase 0. Update comments to reflect
6x4" card.

```typescript
// Before:
// Prodigi's 7x5" card at 300 DPI translates to a 6117x2161px flat layout.
const TEMPLATE_WIDTH = 6117 as const;
const TEMPLATE_HEIGHT = 2161 as const;

// After (dimensions from Prodigi Products API — Phase 0):
// Prodigi's 6x4" card flat layout dimensions from Products API.
const TEMPLATE_WIDTH = <value from Phase 0> as const;
const TEMPLATE_HEIGHT = <value from Phase 0> as const;
```

The bleed constants (`BLEED_X_PX = 36`, `BLEED_Y_PX = 36`) remain the same —
Prodigi uses 3mm bleed across all card products.

### Success Criteria:

#### Automated Verification:

- [x] `pnpm typecheck` passes
- [x] `pnpm test` passes (note: `print-ready-card.test.ts` will need updating —
      see Phase 5)

---

## Phase 5: Clean Up Dead Code & Update Tests

### Overview

Remove the now-unused `createSceneryImage` infrastructure from `utils.ts` and
update existing tests to reflect the new dimensions and removed stages.

### Changes Required:

#### 1. Utils — Remove Scenery Image

**File**: `backend/src/utils.ts`

**Changes**: Remove:

- `createSceneryImageDefaultFactory` function (lines 5-23)
- `SceneryImage` type (line 3)
- `CreateSceneryImageFactory` type (line 25)
- `createSceneryImageFactory` variable (lines 30-31)
- `createSceneryImagePromise` variable (line 32)
- `createSceneryImage` function (lines 34-46)
- `__setCreateSceneryImageFactory` function (lines 48-55)
- Remove `createSceneryImage` and `__setCreateSceneryImageFactory` from exports
  (lines 164-169)
- Remove the `sharp` import if no longer needed by remaining functions (it's
  still needed by `addTextOverlay`, `extractImageMeta`, `describeImage`)

#### 2. Utils Test — Remove Scenery Image Tests

**File**: `backend/src/utils.test.ts`

**Changes**: Remove all tests for `createSceneryImage` (the "caches the
generated result" and "reuses the in-flight promise" tests). If no other tests
remain in this file, delete it entirely.

#### 3. Print-Ready Card Test — Update Dimensions

**File**: `backend/src/image/print-ready-card.test.ts`

**Changes**: Update the assertion that checks for 6117×2161 to use the new 6x4"
template dimensions from Phase 0. The test creates a 100×100 white PNG as input
and verifies the output matches the template dimensions — update those expected
values.

#### 4. Mock AI Client — Remove Scenery Image Usage

**File**: `backend/src/clients/mock-ai-client.ts`

**Changes**: The `generateContent` method currently uses `createSceneryImage()`
to return a mock image (line 30). Replace this with a simple Sharp-generated
white image at the expected 3:2 aspect ratio (e.g., 300×200 pixels). Remove the
`createSceneryImage` import.

### Success Criteria:

#### Automated Verification:

- [x] `pnpm typecheck` passes
- [x] `pnpm test` passes
- [x] `pnpm format` passes

#### Manual Verification:

- [x] Generate a card end-to-end and verify:
  - The generated image is 3:2 landscape
  - The print layout has correct 6x4" dimensions
  - The frontend displays the card correctly
  - Quote API returns pricing for the 6x4" card
  - No references to `upscaled` remain in the codebase (except docs/research
    files)

---

## Testing Strategy

### Unit Tests:

- `utils.test.ts` — remove scenery image tests (or delete file)
- `print-ready-card.test.ts` — update expected template dimensions to 6x4"
  values

### Manual Testing Steps:

1. Run `pnpm typecheck` to verify no type errors
2. Run `pnpm test` to verify all tests pass
3. Start the backend with `USE_MOCK_AI=true` and verify the pipeline completes
   without the upscale step
4. Generate a card with the real API and verify:
   - Image is 3:2 landscape at ~2K resolution
   - Print layout matches 6x4" dimensions
   - Frontend shows the generated image (not a broken upscaled URL)
5. Test the quote endpoint and verify it returns valid prices for
   `GLOBAL-GRE-GLOS-6X4-DIR`

## Performance Considerations

- **Faster pipeline**: Removing the `imagen-4.0-upscale-preview` call saves one
  API round-trip per card generation
- **Reduced storage**: 3 stages instead of 4 means ~25% less storage per card
- **`gemini-3-pro-image-preview` is in Preview**: May have different
  latency/availability characteristics than the GA `gemini-2.5-flash-image`.
  Monitor generation times after deployment.
- **2K output**: Larger generated images mean more data transferred to/from
  storage, but this is offset by removing the upscale step

## References

- Research document:
  `docs/features/research/2026-02-19-image-generation-pipeline.md`
- Earlier API research:
  `docs/features/research/2026-02-12-card-image-generation-api.md`
- [Gemini 3 Pro Image - Vertex AI docs](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/models/gemini/3-pro-image)
- [ImageConfig interface - @google/genai SDK](https://googleapis.github.io/js-genai/release_docs/interfaces/types.ImageConfig.html)
- [Prodigi Fine Art Greetings Cards](https://www.prodigi.com/products/cards-and-stationery/greetings-cards/fine-art-greetings-cards/)

---
date: 2026-02-19T15:36:29Z
researcher: dennis
git_commit: 9459364dd9fe7b3c1c8adcaaf91ad444f6a06536
branch: main
repository: gcards
topic:
  'Image generation pipeline: end-to-end flow, storage, upscaling, external
  APIs, and sizing'
tags:
  [
    research,
    codebase,
    image-generation,
    gemini,
    imagen,
    prodigi,
    sharp,
    storage,
  ]
status: complete
last_updated: 2026-02-19
last_updated_by: dennis
---

# Research: Image Generation Pipeline

**Date**: 2026-02-19T15:36:29Z **Researcher**: dennis **Git Commit**:
9459364dd9fe7b3c1c8adcaaf91ad444f6a06536 **Branch**: main **Repository**: gcards

## Research Question

Full pipeline research covering: how images are generated, stored, upscaled, and
prepared for print. External API research into Gemini/Nano Banana (model
versions, image sizing, new capabilities). Prodigi printing API research
(required sizes, specifications). Whether the current blank-image sizing
workaround can be replaced with a better approach.

## Summary

The image pipeline has four stages: **original** (user upload) -> **generated**
(Gemini 2.5 Flash Image / "Nano Banana") -> **upscaled** (Imagen 4.0 Upscale
Preview, x2) -> **print** (Sharp composite for Prodigi). Images are stored in
either local filesystem or Google Cloud Storage with a `<id>/<stage>/image.png`
layout. The current approach uses a blank 731x1024 white PNG to coerce the model
into outputting a 5:7 aspect ratio image; there is now an official
`imageConfig.aspectRatio` parameter available, though it does not support 5:7
exactly (closest is 3:4). A newer model, `gemini-3-pro-image-preview`, supports
2K/4K output which could reduce or eliminate the need for a separate upscale
step.

---

## Detailed Findings

### 1. End-to-End Pipeline

The card creation flow lives in
[create-card.ts](backend/src/use-cases/create-card.ts) and proceeds through four
stages:

#### Stage 1: Original Image (User Upload)

- User uploads an image via the API (a `File` object)
- The image is converted to base64 and stored as the `original` stage
- Image metadata (dimensions, format, etc.) is extracted via Sharp and stored
  alongside as `meta.json`
- File: [create-card.ts:44-48](backend/src/use-cases/create-card.ts#L44-L48)

#### Stage 2: Generated Image (Gemini API)

- A prompt is built from user inputs (description, occasion, art style) via
  [prompt.ts](backend/src/domain/prompt.ts)
- A blank white "scenery image" is created at **731x1024 pixels** (5:7 ratio)
  via [utils.ts:5-23](backend/src/utils.ts#L5-L23)
- Both the user's photo and the blank scenery image are sent to
  `gemini-2.5-flash-image` (internally called "Nano Banana") via
  [google-ai-client.ts:27-73](backend/src/clients/google-ai-client.ts#L27-L73)
- The prompt tells the model: "The second input image is blank, this is on
  purpose - it is just showing the dimension required of the final output
  image."
- The model outputs an image (base64) which is stored as the `generated` stage
- Config: `responseModalities: [Modality.IMAGE, Modality.TEXT]`
- No `imageConfig` is currently passed (no `aspectRatio` or `imageSize`)

#### Stage 3: Upscaled Image (Imagen API)

- The generated image is sent to `imagen-4.0-upscale-preview` with
  `upscaleFactor: 'x2'`
- File:
  [google-ai-client.ts:76-98](backend/src/clients/google-ai-client.ts#L76-L98)
- The upscaled result is stored as the `upscaled` stage
- This is the image shown to users and used for e-cards

#### Stage 4: Print-Ready Image (Sharp Composite)

- The upscaled image is composed into a flat 4-panel layout for Prodigi printing
- File: [print-ready-card.ts](backend/src/image/print-ready-card.ts)
- Template dimensions: **6117x2161 pixels**
- Layout: 4 equal-width panels (outer rear, outer front, inside front, inside
  back)
- Each panel: ~1529px wide x 2161px tall
- Bleed: 36px (3mm at 300 DPI) on outer edges (left of outer rear, right of
  inside back) and top/bottom of all panels
- The outer front panel is populated with the upscaled card image (resized with
  `fit: 'cover', position: 'attention'`)
- An optional logo is centered on the outer rear panel (scaled to 50% of panel
  dimensions)
- Inside front and inside back panels are currently empty (white)
- The composite is output as a PNG buffer and stored as the `print` stage

### 2. Storage Architecture

Two storage implementations exist behind a `Storage` port interface
([storage.ts](backend/src/use-cases/ports/storage.ts)):

#### Local Storage

- File: [local-storage.ts](backend/src/external/local-storage.ts)
- Base path: `<cwd>/data/`
- Layout: `data/<uuid>/<stage>/image.png` and `data/<uuid>/<stage>/meta.json`
- Public URL: `http://localhost:<port>/api/images/<id>?stage=<stage>`
- Used when `USE_GCLOUD_STORAGE=false`

#### Google Cloud Storage

- File: [gcloud-storage.ts](backend/src/external/gcloud-storage.ts)
- Bucket configured via `GOOGLE_CLOUD_STORAGE_BUCKET` env var
- Layout: `<uuid>/<stage>/image.png` and `<uuid>/<stage>/meta.json`
- Public URL: `https://storage.googleapis.com/<bucket>/<uuid>/<stage>/image.png`
- Bucket created with `location: 'EU'` and `publicRead` ACLs
- Used when `USE_GCLOUD_STORAGE=true`

#### Four storage stages

| Stage       | Description                 | Populated by           |
| ----------- | --------------------------- | ---------------------- |
| `original`  | User's uploaded photo       | `create-card.ts:48`    |
| `generated` | AI-generated card front     | `create-card.ts:65-69` |
| `upscaled`  | 2x upscaled version         | `create-card.ts:71-73` |
| `print`     | Flat 4-panel Prodigi layout | `create-card.ts:79-85` |

### 3. External API: Gemini / "Nano Banana" Image Generation

#### Current model: `gemini-2.5-flash-image`

- Internally called **"Nano Banana"** — a Multimodal Diffusion Transformer
- Capabilities: text-to-image, image editing, multi-image fusion, character
  consistency
- Default output: **1024x1024 pixels** (1:1 square) when no config is provided
- GA status: Stable (the `-preview` variant was shut down January 15, 2026)

#### Image size control

The API now supports an `imageConfig` object with:

| Parameter     | Values                                                                  | Notes                                                           |
| ------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------- |
| `aspectRatio` | `1:1`, `2:3`, `3:2`, `3:4`, `4:3`, `4:5`, `5:4`, `9:16`, `16:9`, `21:9` | 10 supported ratios                                             |
| `imageSize`   | `1K`, `2K`, `4K`                                                        | Must be uppercase; `gemini-2.5-flash-image` appears fixed at 1K |

**5:7 is not a supported aspect ratio.** The closest is `3:4` (0.75 vs 5:7 =
0.714).

There was a known bug where `aspectRatio` was ignored in the JS SDK (GitHub
issue js-genai#1009), reported as resolved in GA. SDK version 1.42.0 (current)
should have this fix.

#### Newer models available

| Model                           | Status  | Key advantage                            |
| ------------------------------- | ------- | ---------------------------------------- |
| `gemini-2.5-flash-image`        | GA      | Current — fast, creative                 |
| `gemini-3-pro-image-preview`    | Preview | Supports 1K/2K/4K output via `imageSize` |
| `imagen-4.0-generate-001`       | GA      | Text-to-image, up to 2K native           |
| `imagen-4.0-ultra-generate-001` | GA      | Highest quality                          |
| `imagen-4.0-fast-generate-001`  | GA      | Speed-optimized                          |

`gemini-2.5-pro` does NOT support image generation output.

#### The blank image workaround

The current approach creates a 731x1024 white PNG and passes it as a second
input to coerce the model output dimensions. This was a common community
workaround from the preview era. The official replacement is
`imageConfig.aspectRatio`, but:

1. No `5:7` ratio exists — closest is `3:4`
2. No pixel-level dimension control exists
3. The blank image workaround may still be more accurate for the exact 5:7
   ratio, though it is fragile and undocumented

### 4. External API: Imagen Upscale

#### Current model: `imagen-4.0-upscale-preview`

- Status: **Preview** (Pre-GA) — no GA version available
- Max input: 10 MB (PNG or JPEG)
- Max output: **17 megapixels** hard ceiling
- Output aspect ratio always matches input

#### Supported upscale factors

| Factor | Notes                                         |
| ------ | --------------------------------------------- |
| `x2`   | Currently used in codebase                    |
| `x3`   | Documented in guides, ambiguous in REST types |
| `x4`   | Maximum factor                                |

If omitted, the API auto-determines the factor from the input's longer side.

#### Practical size calculations

Given a ~731x1024 generated image:

- `x2`: ~1462x2048 = ~3.0 MP (well within 17 MP limit)
- `x4`: ~2924x4096 = ~12.0 MP (within 17 MP limit)

#### No newer upscale models exist

As of February 2026, `imagen-4.0-upscale-preview` remains the only available
upscale model. Imagen 1/2 upscale models were phased out in September 2025.

### 5. Prodigi Printing API

#### Current product: `GLOBAL-GRE-GLOS-7X5-DIR`

| Attribute     | Value                                           |
| ------------- | ----------------------------------------------- |
| Type          | Fine Art Greetings Card                         |
| Size (folded) | 7x5" (178x127mm)                                |
| Material      | 280gsm gloss-laminated                          |
| Printing      | HP Indigo digital                               |
| Delivery      | Direct to recipient (Mail4Me) in kraft envelope |
| Ships from    | UK only                                         |
| Production    | 24-72 hours                                     |

#### Image specifications

- Recommended: **300 DPI**
- Formats: PNG, JPG, PDF
- Bleed: 3mm standard
- Color mode: RGB

Prodigi does not publish exact pixel dimensions publicly. The authoritative
source is their Products API: `GET /v4.0/products/GLOBAL-GRE-GLOS-7X5-DIR`
(returns `printAreaSizes`).

#### v4 API and named print areas

Prodigi v4 introduced **named print areas** for greeting cards. Instead of
submitting a single stitched 4-panel flat image, v4 allows submitting separate
images per panel:

```json
"assets": [
  { "printArea": "outsideFront", "url": "..." },
  { "printArea": "outsideBack", "url": "..." },
  { "printArea": "insideFront", "url": "..." },
  { "printArea": "insideBack", "url": "..." }
]
```

The codebase currently uses `printArea: 'default'` with a single stitched image,
which corresponds to the **v3 legacy approach**. This still works due to
backwards compatibility.

#### Sizing options

| Value                | Behaviour                            |
| -------------------- | ------------------------------------ |
| `fillPrintArea`      | Centre-crop to fill (current)        |
| `fitPrintArea`       | Fit inside with possible white space |
| `stretchToPrintArea` | Stretch/distort to fill              |

#### Other available card SKUs

| SKU                        | Size     | Material         | Delivery  |
| -------------------------- | -------- | ---------------- | --------- |
| `GLOBAL-GRE-GLOS-6X4-BLA`  | 6x4"     | Gloss            | Self-send |
| `GLOBAL-GRE-GLOS-6X6-BLA`  | 5.5x5.5" | Gloss            | Self-send |
| `GLOBAL-GRE-GLOS-7X5-BLA`  | 7x5"     | Gloss            | Self-send |
| `GLOBAL-GRE-MOH-7X5-BLA`   | 7x5"     | Mohawk 324gsm    | Self-send |
| `GLOBAL-GRE-GLOS-6X4-DIR`  | 6x4"     | Gloss            | Direct    |
| `GLOBAL-GRE-MOH-7X5-DIR`   | 7x5"     | Mohawk 324gsm    | Direct    |
| `CLASSIC-GRE-FEDR-7X5-BLA` | 7x5"     | Fedrigoni 330gsm | Self-send |
| `CLASSIC-GRE-FEDR-A5-BLA`  | A5       | Fedrigoni 330gsm | Self-send |

### 6. Image Sizing Analysis

#### Current approach

```
User photo + blank 731x1024 PNG -> Gemini (output ~1024px) -> Imagen x2 upscale (~2048px) -> Sharp composite to 6117x2161 -> Prodigi
```

The 731x1024 blank image serves as a dimension hint. The model sometimes
respects it, sometimes doesn't — the behaviour is undocumented.

#### What the APIs now support

**Gemini image generation:**

- Can specify `aspectRatio` from 10 presets (no 5:7)
- Can specify `imageSize`: 1K, 2K, 4K (1K appears fixed for
  `gemini-2.5-flash-image`)
- `gemini-3-pro-image-preview` supports actual 2K/4K output
- No pixel-level control

**Imagen upscale:**

- Factors: x2, x3, x4
- Max output: 17 megapixels
- Only Preview status

**Prodigi requirements:**

- 300 DPI recommended
- 7x5" card = ~2100x1500 at 300 DPI (single panel)
- Exact pixel requirements available via Products API
- v4 supports separate panel images (no need to stitch a flat layout)

#### Size flow through the pipeline

| Stage           | Approximate dimensions | Notes                                  |
| --------------- | ---------------------- | -------------------------------------- |
| Original        | Varies (user upload)   | Any size                               |
| Scenery hint    | 731x1024               | Blank white PNG, 5:7 ratio             |
| Generated       | ~731x1024 (hoped)      | Model may output 1024x1024 instead     |
| Upscaled (x2)   | ~1462x2048             | Doubles generated dimensions           |
| Print composite | 6117x2161              | Fixed template, front panel ~1529x2161 |

## Code References

- [backend/src/use-cases/create-card.ts](backend/src/use-cases/create-card.ts) -
  Main pipeline orchestration
- [backend/src/clients/google-ai-client.ts](backend/src/clients/google-ai-client.ts) -
  Gemini and Imagen API calls
- [backend/src/clients/ai-client.ts](backend/src/clients/ai-client.ts) -
  AIClient interface definition
- [backend/src/clients/mock-ai-client.ts](backend/src/clients/mock-ai-client.ts) -
  Mock client for testing
- [backend/src/utils.ts](backend/src/utils.ts) - Scenery image creation, image
  metadata extraction
- [backend/src/image/print-ready-card.ts](backend/src/image/print-ready-card.ts) -
  Print layout composition
- [backend/src/image/print-ready-card.test.ts](backend/src/image/print-ready-card.test.ts) -
  Print layout tests
- [backend/src/domain/prompt.ts](backend/src/domain/prompt.ts) - Prompt template
- [backend/src/use-cases/ports/storage.ts](backend/src/use-cases/ports/storage.ts) -
  Storage interface
- [backend/src/external/gcloud-storage.ts](backend/src/external/gcloud-storage.ts) -
  GCS implementation
- [backend/src/external/local-storage.ts](backend/src/external/local-storage.ts) -
  Local filesystem implementation
- [backend/src/use-cases/create-order.ts](backend/src/use-cases/create-order.ts) -
  Prodigi order submission
- [backend/src/use-cases/get-quote.ts](backend/src/use-cases/get-quote.ts) -
  Prodigi quote retrieval
- [backend/src/config.ts](backend/src/config.ts) - Environment configuration
- [backend/src/domain/commerce.ts](backend/src/domain/commerce.ts) - Shipping
  methods and currency codes
- [backend/scripts/optimize-images.js](backend/scripts/optimize-images.js) -
  Frontend sample image optimizer

## Architecture Documentation

### Dependencies

| Package                 | Version | Purpose                                        |
| ----------------------- | ------- | ---------------------------------------------- |
| `@google/genai`         | 1.42.0  | Gemini and Imagen API SDK                      |
| `@google-cloud/storage` | 7.19.0  | GCS bucket operations                          |
| `sharp`                 | 0.34.5  | Image processing (resize, composite, metadata) |

### Configuration

| Env Var                       | Purpose                               |
| ----------------------------- | ------------------------------------- |
| `USE_MOCK_AI`                 | Toggle mock AI client for development |
| `USE_GCLOUD_STORAGE`          | Toggle GCS vs local filesystem        |
| `GOOGLE_CLOUD_PROJECT`        | Vertex AI project ID                  |
| `GOOGLE_CLOUD_LOCATION`       | Vertex AI region                      |
| `GOOGLE_CLOUD_STORAGE_BUCKET` | GCS bucket name                       |
| `PRODIGI_API_KEY`             | Prodigi API authentication            |
| `PRODIGI_API_URL`             | Prodigi API base URL                  |
| `CARDEROO_LOGO_URL`           | Optional logo for card rear panel     |

## Related Research

- [2026-02-12-card-image-generation-api.md](2026-02-12-card-image-generation-api.md)

## Open Questions

1. **What are the exact `printAreaSizes` for `GLOBAL-GRE-GLOS-7X5-DIR`?** Needs
   a call to `GET /v4.0/products/GLOBAL-GRE-GLOS-7X5-DIR` to get authoritative
   pixel dimensions for each print area.

2. **Does `printArea: 'default'` correctly handle the stitched 6117x2161 flat
   layout in Prodigi v4?** The v4 API supports named print areas per panel; the
   legacy single-image approach may still work due to backwards compatibility,
   but this should be verified.

3. **How reliably does the blank image workaround control output dimensions?**
   With the GA `imageConfig.aspectRatio` parameter now available, testing both
   approaches side-by-side would clarify which produces more consistent results
   for the 5:7 target ratio.

4. **Would `gemini-3-pro-image-preview` with `imageSize: "2K"` eliminate the
   need for a separate upscale step?** If the model can output at 2K natively
   with a portrait aspect ratio, the upscaled image could exceed what
   `imagen-4.0-upscale-preview` currently produces at x2.

5. **What is the correct DPI derivation for the 6117x2161 template?** The math
   for a standard 7x5" unfolded (14x5") card at 300 DPI yields 4200x1500, not
   6117x2161. The template dimensions appear to come from a Prodigi-specific
   specification or an earlier prototype.

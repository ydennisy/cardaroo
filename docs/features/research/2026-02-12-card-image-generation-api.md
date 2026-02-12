---
date: "2026-02-12T16:42:26Z"
researcher: claude
git_commit: 49aed9e7e1c39235a7bb18c22d95924a53f0ffdd
branch: main
repository: gcards
topic: "Backend API for Card Image Generation"
tags: [research, codebase, backend, api, image-generation, cards]
status: complete
last_updated: "2026-02-12"
last_updated_by: claude
---

# Backend API: Card Image Generation

**Date**: 2026-02-12T16:42:26Z
**Git Commit**: 49aed9e
**Branch**: main
**Repository**: gcards

## Overview

The gcards backend exposes a Hono-based REST API that generates custom greeting
card images using Google's Gemini and Imagen AI models. A single `POST` request
with a photo and some metadata triggers a multi-stage pipeline that produces four
image artefacts: the original upload, an AI-generated card front, an upscaled
version, and a print-ready layout suitable for Prodigi fulfilment.

---

## API Endpoints for Card Generation

### 1. Create a Card (Public)

```
POST /api/cards
Content-Type: multipart/form-data
```

#### Request Fields (multipart form data)

| Field         | Type   | Required | Description                                                                     |
| ------------- | ------ | -------- | ------------------------------------------------------------------------------- |
| `description` | string | yes      | Free-text describing what should appear on the card (subject, theme, etc.)       |
| `occasion`    | string | yes      | The occasion being celebrated (e.g. "Birthday", "Christmas", "Wedding")         |
| `artStyle`    | string | yes      | The art style to use (e.g. "Watercolor", "Pop Art", "Cartoon")                  |
| `image`       | File   | yes      | A reference photo (PNG or JPEG). Used as the subject/basis for the AI generation |

#### Example (cURL)

```bash
curl -X POST https://<api-host>/api/cards \
  -F "description=A funny birthday card for my dad who loves fishing" \
  -F "occasion=Birthday" \
  -F "artStyle=Cartoon" \
  -F "image=@photo.jpg"
```

#### Success Response

```json
{
  "result": {
    "id": "a1b2c3d4-e5f6-...",
    "image": "<base64-encoded upscaled PNG>",
    "url": "https://storage.googleapis.com/<bucket>/<id>/upscaled/image.png"
  }
}
```

- `id` — UUID identifying this card, used in all subsequent API calls.
- `image` — The upscaled card image as a base64-encoded PNG string.
- `url` — A public URL to the upscaled image in Google Cloud Storage.

#### Error Responses

| Status | Body                                                                                     | Cause                              |
| ------ | ---------------------------------------------------------------------------------------- | ---------------------------------- |
| 400    | `"invalid payload"`                                                                      | Missing or invalid form fields     |
| 422    | `{ "error": { "code": "PROHIBITED_CONTENT", "message": "cannot generate cards..." } }`  | Image contains famous people, etc. |
| 500    | `{ "error": { "message": "failed to generate card" } }`                                 | Internal server error              |

---

### 2. Create a Card (Admin)

```
POST /api/admin/cards
Content-Type: multipart/form-data
Authorization: Basic <base64(username:password)>
```

Identical to the public endpoint with one addition:

| Field    | Type   | Required | Description                                             |
| -------- | ------ | -------- | ------------------------------------------------------- |
| `prompt` | string | yes      | A full prompt template to override the default. Supports `{{description}}`, `{{occasion}}`, and `{{artStyle}}` placeholders. |

All other fields (`description`, `occasion`, `artStyle`, `image`) are the same
as the public endpoint.

---

### 3. List Cards (Admin)

```
GET /api/admin/cards?offset=0&limit=5
Authorization: Basic <base64(username:password)>
```

Returns paginated cards with all four image stages and metadata.

---

### 4. Retrieve a Card Image by Stage

```
GET /api/images/:id?stage=<stage>
```

| Parameter | Type   | Values                                        | Description                       |
| --------- | ------ | --------------------------------------------- | --------------------------------- |
| `id`      | path   | UUID                                          | The card ID from creation         |
| `stage`   | query  | `original`, `generated`, `upscaled`, `print`  | Which processing stage to return  |

Returns the raw PNG image with `Content-Type: image/png` and aggressive caching
headers (`Cache-Control: public, max-age=31536000, immutable`).

---

## Image Generation Pipeline

When a card is created, the `CreateCardUseCase` orchestrates a four-stage
pipeline:

```
┌─────────────┐     ┌──────────────┐     ┌──────────────┐     ┌────────────────┐
│  1. Upload   │────▶│  2. Generate  │────▶│  3. Upscale   │────▶│  4. Print-Ready │
│  (original)  │     │  (generated)  │     │  (upscaled)   │     │  (print)        │
└─────────────┘     └──────────────┘     └──────────────┘     └────────────────┘
```

### Stage 1: Original Upload

The user-provided photo is saved as-is to storage under `<id>/original/image.png`.

### Stage 2: AI Generation (`gemini-2.5-flash-image`)

A prompt is built from the user's inputs using the template in
`backend/src/domain/prompt.ts`. The prompt instructs the model to:

- Create a greeting card front using the uploaded photo as the subject
- Apply the requested art style prominently
- Match the occasion theme
- Preserve recognisable faces from the input photo
- Match specific card dimensions (5:7 portrait aspect ratio, derived from a
  blank "scenery image" of 731x1024px)

The Google GenAI SDK sends both the prompt and the user's photo (plus the blank
scenery image for dimension guidance) to `gemini-2.5-flash-image`. The response
is a base64-encoded image.

### Stage 3: Upscaling (`imagen-4.0-upscale-preview`)

The generated image is upscaled 2x using Google's Imagen upscaler via:

```
model: imagen-4.0-upscale-preview
upscaleFactor: x2
```

This produces the high-resolution version that is returned to the caller and
used as the display image.

### Stage 4: Print-Ready Layout (Sharp)

The upscaled image is composited onto a flat 6117x2161px PNG template using
Sharp. This template represents Prodigi's 7x5" greeting card at 300 DPI with
four panels:

```
┌────────────┬────────────┬────────────┬────────────┐
│ Outer Rear │ Outer Front│ Inside     │ Inside     │
│ (logo)     │ (artwork)  │ Front      │ Back       │
└────────────┴────────────┴────────────┴────────────┘
```

- **Outer Front**: The AI-generated artwork, resized to fill with 36px bleed
- **Outer Rear**: Optional brand logo (fetched from `CARDEROO_LOGO_URL` env var)
- **Inside panels**: Currently blank (white)

---

## Storage

Images are stored at four stages using a consistent path pattern:

```
<card-id>/<stage>/image.png
<card-id>/<stage>/meta.json
```

Where `<stage>` is one of: `original`, `generated`, `upscaled`, `print`.

Two storage backends are available, selected by the `USE_GCLOUD_STORAGE` config:

- **Google Cloud Storage** (`GCloudStorage`): Files stored in a GCS bucket,
  accessible via public URLs like
  `https://storage.googleapis.com/<bucket>/<id>/<stage>/image.png`
- **Local filesystem** (`LocalStorage`): Files stored under `backend/data/`,
  served through the `/api/images/:id` endpoint

---

## Database Record

Each card is recorded in the `cards` SQLite table (via Drizzle ORM):

| Column       | Type    | Description                              |
| ------------ | ------- | ---------------------------------------- |
| `id`         | TEXT PK | UUID generated at creation               |
| `description`| TEXT    | User-provided description                |
| `occasion`   | TEXT    | The occasion (e.g. "Birthday")           |
| `art_style`  | TEXT    | The art style (e.g. "Watercolor")        |
| `prompt`     | TEXT    | The full resolved prompt sent to the AI  |
| `created_at` | INTEGER | Unix timestamp (ms)                      |
| `updated_at` | INTEGER | Unix timestamp (ms)                      |

---

## Authentication

- **Public endpoints** (`POST /api/cards`, `GET /api/images/:id`): No
  authentication required.
- **Admin endpoints** (`/api/admin/*`): HTTP Basic Authentication using
  `ADMIN_USERNAME` and `ADMIN_PASSWORD` environment variables. Send the
  `Authorization: Basic <base64(user:pass)>` header.

---

## AI Agent Integration Guide

For an AI agent to generate cards via this API, the workflow is:

### Step 1: Prepare Inputs

The agent needs:
1. A reference **photo** (PNG or JPEG file)
2. A **description** of what the card should depict
3. An **occasion** (e.g. "Birthday", "Christmas", "Valentine's Day")
4. An **art style** (e.g. "Watercolor", "Pop Art", "Cartoon", "Photorealistic")

### Step 2: Call the API

```bash
curl -X POST https://<api-host>/api/cards \
  -F "description=A funny retirement card for a colleague who loves gardening" \
  -F "occasion=Retirement" \
  -F "artStyle=Watercolor" \
  -F "image=@reference-photo.jpg"
```

Or using the admin endpoint for custom prompt control:

```bash
curl -X POST https://<api-host>/api/admin/cards \
  -H "Authorization: Basic $(echo -n 'user:pass' | base64)" \
  -F "description=A romantic anniversary card" \
  -F "occasion=Anniversary" \
  -F "artStyle=Art Nouveau" \
  -F "prompt=Your custom prompt with {{description}} {{occasion}} {{artStyle}} placeholders" \
  -F "image=@photo.png"
```

### Step 3: Use the Result

The response contains:
- `result.id` — Save this to retrieve images later
- `result.image` — Base64-encoded upscaled PNG (can be decoded directly)
- `result.url` — Public URL to the upscaled image

### Step 4: Retrieve Specific Image Stages (Optional)

```bash
# Get the original uploaded photo
curl https://<api-host>/api/images/<card-id>?stage=original -o original.png

# Get the AI-generated image (before upscaling)
curl https://<api-host>/api/images/<card-id>?stage=generated -o generated.png

# Get the upscaled image
curl https://<api-host>/api/images/<card-id>?stage=upscaled -o upscaled.png

# Get the print-ready layout for Prodigi
curl https://<api-host>/api/images/<card-id>?stage=print -o print-ready.png
```

---

## Environment Configuration

Key environment variables relevant to card generation:

| Variable                       | Description                                                    |
| ------------------------------ | -------------------------------------------------------------- |
| `PORT`                         | Server port (used for local image URLs)                        |
| `USE_MOCK_AI`                  | `true` to use a mock AI client (returns placeholder images)    |
| `USE_GCLOUD_STORAGE`           | `true` to use GCS, `false` for local filesystem                |
| `GOOGLE_CLOUD_PROJECT`         | GCP project ID (for Vertex AI)                                 |
| `GOOGLE_CLOUD_LOCATION`        | GCP region (for Vertex AI)                                     |
| `GOOGLE_CLOUD_STORAGE_BUCKET`  | GCS bucket name for image storage                              |
| `CARDEROO_LOGO_URL`            | Optional URL to a logo image placed on the card's rear panel   |
| `ADMIN_USERNAME`               | Username for admin endpoints (defaults to "admin")             |
| `ADMIN_PASSWORD`               | Password for admin endpoints (defaults to "admin")             |

---

## Code References

| File | Description |
| ---- | ----------- |
| `backend/src/server.ts` | HTTP routes, request validation schemas, CORS config |
| `backend/src/use-cases/create-card.ts` | Core card creation pipeline orchestration |
| `backend/src/use-cases/get-image.ts` | Image retrieval by stage |
| `backend/src/use-cases/list-cards.ts` | Admin card listing with all stages |
| `backend/src/clients/ai-client.ts` | AIClient interface definition |
| `backend/src/clients/google-ai-client.ts` | Google GenAI/Vertex AI implementation |
| `backend/src/clients/mock-ai-client.ts` | Mock client for development/testing |
| `backend/src/domain/prompt.ts` | Prompt template builder |
| `backend/src/image/print-ready-card.ts` | Print-ready card compositor (Sharp) |
| `backend/src/use-cases/ports/storage.ts` | Storage interface |
| `backend/src/external/gcloud-storage.ts` | Google Cloud Storage implementation |
| `backend/src/external/local-storage.ts` | Local filesystem storage |
| `backend/src/external/database/schema.ts` | Drizzle ORM schema (cards table) |
| `backend/src/config.ts` | Environment configuration with Zod validation |

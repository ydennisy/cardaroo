# Database Schema Review

## Overview

- Current stack: Drizzle ORM on SQLite backing services for card generation,
  e-cards, physical orders, and Stripe webhook processing.
- Focus of review: schema fitness for upcoming frontend flows (multi-card
  experiences, user history, richer e-card delivery) and backend API evolution
  (Prodigi fulfilment, Stripe lifecycle, analytics).

## Key Findings

### 1. Cards lack ownership, asset, and generation metadata (`cards`)

- Schema only retains description, occasion, and style text; there is no linkage
  to the user/session that created the card, no storage pointers to
  original/generated/upscaled assets, and no record of the prompt/model used.
- Impact: any future "my cards" dashboard, moderation tooling, regeneration, or
  analytics endpoints will be blocked because the card cannot be correlated with
  an owner or asset bundle in storage.
- Recommendation: add a `creator_id` (or session token reference), timestamps
  for publication/archival, and normalize assets into a child table (e.g.
  `card_assets(card_id, stage, storage_key, meta_json)`), plus prompt/model
  metadata for reproducibility.

### 2. Orders are rigid single-item purchases (`orders`)

- The table conflates order header and line item details: one `card_id`, flat
  `card_cost_cents`, and aggregate tax totals.
- Impact: expanding to multiples, size variants, envelopes, or upsell items
  requires invasive API/schema rewrites and complicates reconciliation with
  Prodigi & Stripe when more than one SKU is involved.
- Recommendation: split into `orders` (payment + shipping) and `order_items`
  (card_id, sku/variant, quantity, unit/subtotal amounts, tax breakdown).
  Preserve monetary amounts in integers, key `order_items` back to Prodigi
  product SKUs, and allow extensible add-ons.

### 3. Duplicate destination vs. recipient country columns (`orders`)

- Both `destination_country_code` and `recipient_country_code` exist, while the
  API accepts a single recipient address.
- Impact: these can diverge, leading to mismatched quote calculations, tax
  computation errors, and confusing FE validation.
- Recommendation: move to one canonical shipping address structure. If different
  destinations are sometimes needed (e.g. pricing vs. delivery), enforce
  consistency via constraints or derive one column from the other inside the
  application layer.

### 4. E-card delivery lacks status tracking (`ecards`)

- Rows store sender/recipient/message and a send timestamp, assuming immediate,
  single-recipient delivery.
- Impact: cannot support scheduled sends, resends, multiple recipients,
  open-tracking, or bounce handling. The FE cannot surface delivery state or
  analytics.
- Recommendation: introduce an `ecards` header with metadata (creator_id,
  template reference, scheduled_at) and a child `ecard_recipients` table
  capturing email, current status, provider message ID, delivered/failed
  timestamps. That keeps future feature work additive.

### 5. Webhook events offer limited observability (`stripe_webhook_events`, `prodigi_webhook_events`)

- Tables act purely as an idempotency log with `id`, `type`, `created_at`, and
  `raw_payload`.
- Impact: no ability to audit processing outcome, correlate to orders, or
  implement safe retries.
- Recommendation: extend with `processed_at`, `status`, `error_message`,
  `resource_id` (order/payment intent), and index by `type`. This enables
  deterministic replay tooling and customer support queries.

### 6. Free-form taxonomy fields invite drift (`cards`)

- `occasion` and `art_style` are unbounded text; the FE currently relies on
  curated pick-lists.
- Impact: typos or renamed options create orphaned values, breaking filters and
  localization efforts.
- Recommendation: normalize to lookup tables (`occasions`, `art_styles`) or
  enforce through CHECK constraints synced with design tokens. Allow custom
  overrides via separate columns, keeping canonical values strict.

## Additional Opportunities

- Persist Stripe/customer metadata (customer id, charge id) to simplify refund
  flows.
- Store Prodigi status history in a dedicated table if multi-step fulfilment
  insights become valuable.
- Add audit timestamps (`processed_at`, `completed_at`) to long-running
  workflows (fulfilment, e-card delivery) for SLA dashboards.

## Suggested Roadmap

1. Model target ERD covering cards, assets, orders/order_items,
   ecard_recipients, and webhook processing metadata; validate with upcoming FE
   capabilities.
2. Plan incremental migrations starting with lookup normalization and
   `order_items` introduction. Ensure backfill scripts migrate existing data and
   keep APIs compatible.
3. Introduce ownership fields (creator/session) to cards and e-cards, aligning
   with authentication plans on the frontend.
4. Expand webhook logging and e-card delivery tracking once background
   workers/providers are in scope, using the new tables to power admin tooling
   and customer support.

This phased approach keeps current flows working while opening the door for
richer experiences without future-breaking schema changes.

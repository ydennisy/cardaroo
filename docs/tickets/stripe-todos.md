````markdown
# Stripe Checkout – To-Dos (Most → Least Important)

> Context: You’re creating Stripe Checkout Sessions with dynamic product images
> and custom shipping. These tasks harden correctness, resilience, and ops.

---

## 1) Use integer money amounts (no float math)

**What to do**

- Ensure `unit_amount` and any other amounts are **integers in the currency’s
  minor unit** (e.g., £10.23 → `1023`).
- Do not derive these from JS floats. Either:
  - Pass precomputed integers into this use case, **or**
  - Use a decimal lib and convert to integers at the boundary.

**Why**

- Stripe expects minor units; float math can mischarge by a penny or fail
  validations.

**How**

- Replace `Math.round(input.totalCost * 100)` with a minor-unit integer that
  never touches floating point.

**Refs**  
Stripe expects minor units for all API amounts.
:contentReference[oaicite:0]{index=0}

---

## 2) Add an idempotency key on Session creation

**What to do**

- Include a stable, request-scoped idempotency key when calling
  `checkout.sessions.create(...)`.

**Why**

- Prevents duplicate Sessions/orders if your server retries (network blips,
  deploys, etc.).

**How**

```ts
await stripe.checkout.sessions.create(params, {
  idempotencyKey: `chk_${orderId}`, // e.g., UUID tied to your order/cart
});
```
````

**Refs** Idempotent requests; Stripe recommends UUIDs. ([Stripe Docs][1])

---

## 3) Copy business metadata onto the **PaymentIntent**

**What to do**

- Keep your current `metadata` on the Session **and also** set:

  - `payment_intent_data: { metadata: { ... } }`

**Why**

- Session metadata does **not** automatically appear on the underlying
  PaymentIntent. Putting it on the PI makes it available in webhooks, exports,
  and the Dashboard’s “Payments” view.

**How**

```ts
payment_intent_data: {
  metadata: {
    shippingMethod: input.shippingMethod,
    destinationCountryCode: input.destinationCountryCode,
    currencyCode: input.currencyCode,
    imageId: input.cardImageId,
  },
},
```

**Refs** Use `payment_intent_data.metadata` when creating a Checkout Session.
([Stripe Docs][2])

---

## 4) Pin the Stripe API version in code

**What to do**

- Instantiate the client with an explicit `apiVersion`.

**Why**

- Avoids surprise behavior changes when Stripe upgrades your account or SDK.

**How**

```ts
this.stripe = new Stripe(config.STRIPE_SECRET_KEY, {
  apiVersion: '2024-06-20', // choose the exact version you’ve tested
});
```

**Refs** API versioning overview; SDK/versioning behavior. ([Stripe Docs][3])

---

## 5) Use Checkout’s native **shipping options** and **automatic tax** (if you need itemized UX/compliance)

**What to do**

- Instead of baking shipping/tax into one line item, let Checkout add them:

  - Keep product price in the line item.
  - Add `shipping_options` (or pre-created Shipping Rate IDs).
  - Enable Stripe Tax: `automatic_tax: { enabled: true }`.

**Why**

- Clearer breakdown for customers; Stripe computes and presents taxes; you
  reduce home-grown tax logic.

**How**

```ts
automatic_tax: { enabled: true },
shipping_options: [
  { shipping_rate_data: { display_name: 'Standard', fixed_amount: { amount: 399, currency: 'gbp' }, delivery_estimate: { minimum: { unit: 'business_day', value: 3 }, maximum: { unit: 'business_day', value: 5 } } } },
  { shipping_rate_data: { display_name: 'Express', fixed_amount: { amount: 899, currency: 'gbp' }, delivery_estimate: { minimum: { unit: 'business_day', value: 1 }, maximum: { unit: 'business_day', value: 2 } } } },
],
```

**Refs** Charge for shipping with `shipping_options`; Stripe Tax with Checkout.
([Stripe Docs][4])

---

## 6) Normalize country codes (ISO 3166-1 alpha-2)

**What to do**

- Ensure `shipping_address_collection.allowed_countries` and any address fields
  use two-letter ISO codes (e.g., `GB` not `UK`). Normalize inputs before
  passing to Stripe.

**Why**

- Stripe’s address and shipping APIs expect ISO two-letter codes. Bad values
  lead to validation errors or missing options.

**Refs** Collect addresses in Checkout → `allowed_countries` expects two-letter
ISO codes; PI/Shipping address uses ISO codes. ([Stripe Docs][5])

---

## 7) Pass a **public, stable** image URL to Checkout

**What to do**

- Keep `line_items[].price_data.product_data.images = [url]`.
- Ensure the URL:

  - Is HTTPS, public, and directly fetchable (no auth/cookies).
  - Won’t expire while the buyer is on Checkout (avoid short-lived signed URLs).

**Why**

- Checkout pulls the image from your URL at render time; expiring/blocked URLs
  break the thumbnail.

**Refs** `product_data.images` is a list of image URLs; intended for display to
the customer. ([Stripe Docs][6])

---

## 8) Let Stripe manage payment methods dynamically (don’t hard-code `payment_method_types` unless you must)

**What to do**

- Remove `payment_method_types: ['card']` unless you have a hard requirement.
- Manage methods in the Dashboard and (optionally) use Payment Method
  Configurations.

**Why**

- Checkout + Dynamic Payment Methods auto-selects the best methods per
  buyer/currency and lets you toggle them without code changes.

**Refs** Dynamic payment methods with Checkout; manage methods in Dashboard.
([Stripe Docs][7])

---

## 9) Fail fast if the product image URL is invalid

**What to do**

- Guard before creating the Session:

```ts
if (!url || !url.startsWith('https://')) {
  throw new Error('Product image URL must be a public HTTPS link');
}
```

**Why**

- Avoids creating unusable Sessions and chasing 400s/support tickets later.

**Refs** Image must be supplied as a URL via `product_data.images`. ([Stripe
Docs][6])

```
::contentReference[oaicite:9]{index=9}
```

[1]:
  https://docs.stripe.com/api/idempotent_requests?utm_source=chatgpt.com
  'Idempotent requests | Stripe API Reference'
[2]: https://docs.stripe.com/metadata?utm_source=chatgpt.com 'Metadata'
[3]:
  https://docs.stripe.com/api/versioning?utm_source=chatgpt.com
  'Versioning | Stripe API Reference'
[4]:
  https://docs.stripe.com/payments/during-payment/charge-shipping?utm_source=chatgpt.com
  'Charge for shipping'
[5]:
  https://docs.stripe.com/payments/collect-addresses?utm_source=chatgpt.com
  'Collect physical addresses'
[6]:
  https://docs.stripe.com/api/checkout/sessions/create?utm_source=chatgpt.com
  'Create a Checkout Session | Stripe API Reference'
[7]:
  https://docs.stripe.com/payments/payment-methods/dynamic-payment-methods?utm_source=chatgpt.com
  'Dynamic payment methods'

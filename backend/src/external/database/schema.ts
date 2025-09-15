import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';

// orders table holds the buyer's selection and the recipient's shipping address
// amounts are stored in cents for accuracy
const ordersTable = sqliteTable(
  'orders',
  {
    id: text('id').primaryKey(),
    status: text('status', { enum: ['draft', 'checkout_created'] }).notNull(), // draft, checkout_created, paid, fulfillment_submitted, fulfillment_failed, shipped, canceled

    cardId: text('card_id').notNull(),
    shippingMethod: text('shipping_method').notNull(), // budget|standard|standardplus|express|overnight
    destinationCountryCode: text('destination_country_code').notNull(),
    currencyCode: text('currency_code').notNull(), // GBP|USD|EUR

    cardCostCents: integer('card_cost_cents').notNull(),
    shippingCostCents: integer('shipping_cost_cents').notNull(),
    taxCostCents: integer('tax_cost_cents').notNull(),
    totalCostCents: integer('total_cost_cents').notNull(),

    stripeSessionId: text('stripe_session_id').unique(),
    stripePaymentIntentId: text('stripe_payment_intent_id'),

    // recipient address (from UI)
    recipientFirstName: text('recipient_first_name'),
    recipientLastName: text('recipient_last_name'),
    recipientAddressLine1: text('recipient_address_line1'),
    recipientAddressLine2: text('recipient_address_line2'),
    recipientCity: text('recipient_city'),
    recipientStateOrCounty: text('recipient_state_or_county'),
    recipientPostalCode: text('recipient_postal_code'),
    recipientCountryCode: text('recipient_country_code'),

    prodigiOrderId: text('prodigi_order_id'),
    prodigiStatus: text('prodigi_status'),

    createdAt: integer('created_at').notNull(), // unix ms
    updatedAt: integer('updated_at').notNull(), // unix ms
  },
  (t) => [
    index('idx_orders_stripe_session').on(t.stripeSessionId),
    index('idx_orders_card_id').on(t.cardId),
  ]
);

// webhook_events ensures idempotent processing of Stripe events
const webhookEventsTable = sqliteTable('webhook_events', {
  id: text('id').primaryKey(), // Stripe event id
  type: text('type').notNull(),
  createdAt: integer('created_at').notNull(),
  rawPayload: text('raw_payload'),
});

// Type definitions
type OrderRecord = typeof ordersTable.$inferSelect;
type WebhookEventRecord = typeof webhookEventsTable.$inferSelect;

export { ordersTable, webhookEventsTable };
export type { OrderRecord, WebhookEventRecord };

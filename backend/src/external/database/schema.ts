import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';
import {
  shippingMethods,
  currencyCodes,
  type ShippingMethod,
  type CurrencyCode,
} from '../../domain/commerce.js';

const orderStatusEnum = [
  'draft',
  'checkout_created',
  'paid',
  'fulfillment_submitted',
  'fulfillment_failed',
  'shipped',
  'canceled',
] as const;
const shippingMethodEnum = shippingMethods;
const currencyEnum = currencyCodes;
const prodigiStatusEnum = [
  'submitted',
  'accepted',
  'in_production',
  'on_hold',
  'shipped',
  'cancelled',
  'failed',
] as const;

const cardsTable = sqliteTable('cards', {
  id: text('id').primaryKey(),
  description: text('description').notNull(),
  occasion: text('occasion').notNull(),
  customOccasion: text('custom_occasion'),
  artStyle: text('art_style').notNull(),
  customStyle: text('custom_style'),
  prompt: text('prompt').notNull().default(''),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
});

const ecardsTable = sqliteTable(
  'ecards',
  {
    id: text('id').primaryKey(),
    cardId: text('card_id')
      .notNull()
      .references(() => cardsTable.id),
    senderEmail: text('sender_email').notNull(),
    recipientEmail: text('recipient_email').notNull(),
    message: text('message').notNull(),
    sentAt: integer('sent_at').notNull(),
  },
  (table) => [index('idx_ecards_card_id').on(table.cardId)]
);

// orders table holds the buyer's selection and the recipient's shipping address
// amounts are stored in cents for accuracy
const ordersTable = sqliteTable(
  'orders',
  {
    id: text('id').primaryKey(),
    status: text('status', { enum: orderStatusEnum }).notNull(),

    cardId: text('card_id')
      .notNull()
      .references(() => cardsTable.id),
    shippingMethod: text('shipping_method', {
      enum: shippingMethodEnum,
    }).notNull(),
    destinationCountryCode: text('destination_country_code').notNull(),
    currencyCode: text('currency_code', { enum: currencyEnum }).notNull(),

    cardCostCents: integer('card_cost_cents').notNull(),
    shippingCostCents: integer('shipping_cost_cents').notNull(),
    taxCostCents: integer('tax_cost_cents').notNull(),
    totalCostCents: integer('total_cost_cents').notNull(),

    stripeSessionId: text('stripe_session_id').unique(),
    stripePaymentIntentId: text('stripe_payment_intent_id'),
    // buyer contact
    buyerEmail: text('buyer_email'),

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
    prodigiStatus: text('prodigi_status', { enum: prodigiStatusEnum }),

    createdAt: integer('created_at').notNull(), // unix ms
    updatedAt: integer('updated_at').notNull(), // unix ms
  },
  (t) => [
    index('idx_orders_stripe_session').on(t.stripeSessionId),
    index('idx_orders_card_id').on(t.cardId),
  ]
);

// stripe_webhook_events ensures idempotent processing of Stripe events
const stripeWebhookEventsTable = sqliteTable('stripe_webhook_events', {
  id: text('id').primaryKey(), // Stripe event id
  type: text('type').notNull(),
  createdAt: integer('created_at').notNull(),
  rawPayload: text('raw_payload'),
});

const prodigiWebhookEventsTable = sqliteTable('prodigi_webhook_events', {
  id: text('id').primaryKey(),
  type: text('type').notNull(),
  createdAt: integer('created_at').notNull(),
  rawPayload: text('raw_payload'),
});

// Type definitions
type CardRecord = typeof cardsTable.$inferSelect;
type EcardRecord = typeof ecardsTable.$inferSelect;
type OrderRecord = typeof ordersTable.$inferSelect;
type StripeWebhookEventRecord = typeof stripeWebhookEventsTable.$inferSelect;
type ProdigiWebhookEventRecord = typeof prodigiWebhookEventsTable.$inferSelect;
type OrderStatus = (typeof orderStatusEnum)[number];
export {
  cardsTable,
  ecardsTable,
  ordersTable,
  stripeWebhookEventsTable,
  prodigiWebhookEventsTable,
  orderStatusEnum,
  shippingMethodEnum,
  currencyEnum,
  prodigiStatusEnum,
};
export type {
  CardRecord,
  EcardRecord,
  OrderRecord,
  StripeWebhookEventRecord,
  ProdigiWebhookEventRecord,
  OrderStatus,
  ShippingMethod,
  CurrencyCode,
};

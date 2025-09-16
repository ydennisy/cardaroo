import { eq } from 'drizzle-orm';
import type { DatabaseClient } from '../database/client.js';
import {
  ordersTable,
  type OrderRecord,
  type OrderStatus,
} from '../database/schema.js';
import type {
  ShippingMethod,
  CurrencyCode,
} from '../../domain/commerce.js';

type Recipient = {
  firstName: string;
  lastName: string;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  stateOrCounty?: string | null;
  postalCode: string;
  countryCode: string;
};

type CreateOrderDraftInput = {
  id: string;
  cardId: string;
  shippingMethod: ShippingMethod;
  destinationCountryCode: string;
  currencyCode: CurrencyCode;
  cardCostCents: number;
  shippingCostCents: number;
  taxCostCents: number;
  totalCostCents: number;
  recipient: Recipient;
};

class OrdersRepository {
  private db: DatabaseClient;

  constructor(db: DatabaseClient) {
    this.db = db;
  }

  async createDraft(input: CreateOrderDraftInput): Promise<OrderRecord> {
    const now = Date.now();
    await this.db.insert(ordersTable).values({
      id: input.id,
      status: 'draft',
      cardId: input.cardId,
      shippingMethod: input.shippingMethod,
      destinationCountryCode: input.destinationCountryCode,
      currencyCode: input.currencyCode,
      cardCostCents: input.cardCostCents,
      shippingCostCents: input.shippingCostCents,
      taxCostCents: input.taxCostCents,
      totalCostCents: input.totalCostCents,
      recipientFirstName: input.recipient.firstName,
      recipientLastName: input.recipient.lastName,
      recipientAddressLine1: input.recipient.addressLine1,
      recipientAddressLine2: input.recipient.addressLine2 ?? null,
      recipientCity: input.recipient.city,
      recipientStateOrCounty: input.recipient.stateOrCounty ?? null,
      recipientPostalCode: input.recipient.postalCode,
      recipientCountryCode: input.recipient.countryCode,
      createdAt: now,
      updatedAt: now,
    });
    const [order] = await this.db
      .select()
      .from(ordersTable)
      .where(eq(ordersTable.id, input.id));
    return order!;
  }

  async setStripeSession(orderId: string, sessionId: string): Promise<void> {
    await this.db
      .update(ordersTable)
      .set({
        stripeSessionId: sessionId,
        status: 'checkout_created',
        updatedAt: Date.now(),
      })
      .where(eq(ordersTable.id, orderId));
  }

  async markPaid(orderId: string, paymentIntentId: string): Promise<void> {
    await this.db
      .update(ordersTable)
      .set({
        stripePaymentIntentId: paymentIntentId,
        status: 'paid',
        updatedAt: Date.now(),
      })
      .where(eq(ordersTable.id, orderId));
  }

  async setBuyerEmail(orderId: string, email: string): Promise<void> {
    await this.db
      .update(ordersTable)
      .set({ buyerEmail: email, updatedAt: Date.now() })
      .where(eq(ordersTable.id, orderId));
  }

  async setFulfillment(
    orderId: string,
    prodigiOrderId: string,
    prodigiStatus:
      | 'submitted'
      | 'accepted'
      | 'in_production'
      | 'on_hold'
      | 'shipped'
      | 'cancelled'
      | 'failed'
  ): Promise<void> {
    await this.db
      .update(ordersTable)
      .set({
        prodigiOrderId,
        prodigiStatus,
        status: 'fulfillment_submitted',
        updatedAt: Date.now(),
      })
      .where(eq(ordersTable.id, orderId));
  }

  async setFulfillmentFailed(orderId: string): Promise<void> {
    await this.db
      .update(ordersTable)
      .set({ status: 'fulfillment_failed', updatedAt: Date.now() })
      .where(eq(ordersTable.id, orderId));
  }

  async findById(orderId: string): Promise<OrderRecord | undefined> {
    const [order] = await this.db
      .select()
      .from(ordersTable)
      .where(eq(ordersTable.id, orderId));
    return order;
  }

  async findByStripeSessionId(
    sessionId: string
  ): Promise<OrderRecord | undefined> {
    const [order] = await this.db
      .select()
      .from(ordersTable)
      .where(eq(ordersTable.stripeSessionId, sessionId));
    return order;
  }
}

export { OrdersRepository };
export type {
  CreateOrderDraftInput,
  Recipient,
  OrderStatus,
  ShippingMethod,
  CurrencyCode,
};

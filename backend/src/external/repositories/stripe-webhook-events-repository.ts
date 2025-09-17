import { eq } from 'drizzle-orm';
import {
  stripeWebhookEventsTable,
  type StripeWebhookEventRecord,
} from '../database/schema.js';
import type { DatabaseClient } from '../database/client.js';

class StripeWebhookEventsRepository {
  private db: DatabaseClient;

  constructor(db: DatabaseClient) {
    this.db = db;
  }

  async isProcessed(id: string): Promise<boolean> {
    const [row] = await this.db
      .select({ id: stripeWebhookEventsTable.id })
      .from(stripeWebhookEventsTable)
      .where(eq(stripeWebhookEventsTable.id, id));
    return !!row;
  }

  async markProcessed(
    id: string,
    type: string,
    rawPayload?: string
  ): Promise<StripeWebhookEventRecord> {
    const now = Date.now();
    const [row] = await this.db
      .insert(stripeWebhookEventsTable)
      .values({
        id,
        type,
        createdAt: now,
        rawPayload: rawPayload ?? null,
      })
      .returning();
    return row!;
  }
}

export { StripeWebhookEventsRepository };

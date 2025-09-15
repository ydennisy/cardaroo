import { eq } from 'drizzle-orm';
import {
  webhookEventsTable,
  type WebhookEventRecord,
} from '../external/database/schema.js';
import type { DatabaseClient } from '../external/database/client.js';

class WebhookEventsRepository {
  private db: DatabaseClient;

  constructor(db: DatabaseClient) {
    this.db = db;
  }

  async isProcessed(id: string): Promise<boolean> {
    const [row] = await this.db
      .select({ id: webhookEventsTable.id })
      .from(webhookEventsTable)
      .where(eq(webhookEventsTable.id, id));
    return !!row;
  }

  async markProcessed(
    id: string,
    type: string,
    rawPayload?: string
  ): Promise<WebhookEventRecord> {
    const now = Date.now();
    const [row] = await this.db
      .insert(webhookEventsTable)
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

export { WebhookEventsRepository };

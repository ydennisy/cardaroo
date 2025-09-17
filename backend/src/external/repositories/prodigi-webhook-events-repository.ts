import { eq } from 'drizzle-orm';
import {
  prodigiWebhookEventsTable,
  type ProdigiWebhookEventRecord,
} from '../database/schema.js';
import type { DatabaseClient } from '../database/client.js';

class ProdigiWebhookEventsRepository {
  private db: DatabaseClient;

  constructor(db: DatabaseClient) {
    this.db = db;
  }

  async isStored(id: string): Promise<boolean> {
    const [row] = await this.db
      .select({ id: prodigiWebhookEventsTable.id })
      .from(prodigiWebhookEventsTable)
      .where(eq(prodigiWebhookEventsTable.id, id));
    return !!row;
  }

  async store(
    id: string,
    type: string,
    createdAt: number,
    rawPayload?: string
  ): Promise<ProdigiWebhookEventRecord> {
    const [row] = await this.db
      .insert(prodigiWebhookEventsTable)
      .values({
        id,
        type,
        createdAt,
        rawPayload: rawPayload ?? null,
      })
      .returning();
    return row!;
  }
}

export { ProdigiWebhookEventsRepository };

import { eq } from 'drizzle-orm';
import { ecardsTable, type EcardRecord } from '../database/schema.js';
import type { DatabaseClient } from '../database/client.js';

type CreateEcardRecordInput = {
  id: string;
  cardId: string;
  senderEmail: string;
  recipientEmail: string;
  message: string;
};

class EcardsRepository {
  private db: DatabaseClient;

  constructor(db: DatabaseClient) {
    this.db = db;
  }

  async create(input: CreateEcardRecordInput): Promise<EcardRecord> {
    const [record] = await this.db
      .insert(ecardsTable)
      .values({
        id: input.id,
        cardId: input.cardId,
        senderEmail: input.senderEmail,
        recipientEmail: input.recipientEmail,
        message: input.message,
        sentAt: Date.now(),
      })
      .returning();

    return record!;
  }

  async findById(id: string): Promise<EcardRecord | undefined> {
    const [record] = await this.db
      .select()
      .from(ecardsTable)
      .where(eq(ecardsTable.id, id));

    return record;
  }
}

export { EcardsRepository };
export type { CreateEcardRecordInput };

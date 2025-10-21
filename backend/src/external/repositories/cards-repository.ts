import { count, desc, eq } from 'drizzle-orm';
import { cardsTable, type CardRecord } from '../database/schema.js';
import type { DatabaseClient } from '../database/client.js';

type CreateCardRecordInput = {
  id: string;
  description: string;
  occasion: string;
  customOccasion?: string | null;
  artStyle: string;
  customStyle?: string | null;
  prompt?: string | null;
};

class CardsRepository {
  private db: DatabaseClient;

  constructor(db: DatabaseClient) {
    this.db = db;
  }

  async create(input: CreateCardRecordInput): Promise<CardRecord> {
    const now = Date.now();
    const [record] = await this.db
      .insert(cardsTable)
      .values({
        id: input.id,
        description: input.description,
        occasion: input.occasion,
        customOccasion: input.customOccasion ?? null,
        artStyle: input.artStyle,
        customStyle: input.customStyle ?? null,
        prompt: input.prompt ?? null,
        createdAt: now,
        updatedAt: now,
      })
      .returning();
    return record!;
  }

  async findById(id: string): Promise<CardRecord | undefined> {
    const [record] = await this.db
      .select()
      .from(cardsTable)
      .where(eq(cardsTable.id, id));
    return record;
  }

  async countAll(): Promise<number> {
    const [result] = await this.db.select({ value: count() }).from(cardsTable);
    const total = result?.value ?? 0;
    return typeof total === 'number' ? total : Number(total);
  }

  async findPage(offset: number, limit: number): Promise<CardRecord[]> {
    const safeOffset = Math.max(0, offset);
    const safeLimit = Math.max(0, limit);
    if (safeLimit === 0) {
      return [];
    }

    const records = await this.db
      .select()
      .from(cardsTable)
      .orderBy(desc(cardsTable.createdAt))
      .limit(safeLimit)
      .offset(safeOffset);
    return records;
  }
}

export { CardsRepository };
export type { CreateCardRecordInput };

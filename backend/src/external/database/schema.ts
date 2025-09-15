import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';

const ordersTable = sqliteTable('orders', {
  id: text('id').primaryKey(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

// Type definitions
type OrderRecord = typeof ordersTable.$inferSelect;

export { ordersTable };
export type { OrderRecord };

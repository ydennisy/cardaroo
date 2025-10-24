import * as schema from '../src/external/database/schema.js';
import { createDatabaseClient } from '../src/external/database/client.js';
import { pushSQLiteSchema } from 'drizzle-kit/api';

const DATABASE_URL = 'file:test.db';
const db = createDatabaseClient(DATABASE_URL);

const setupDb = async () => {
  const { apply } = await pushSQLiteSchema(schema, db);
  await apply();
};

export { db, setupDb };

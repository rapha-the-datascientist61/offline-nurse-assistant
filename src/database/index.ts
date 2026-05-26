import { getDb } from './client';
import { runMigrations } from './migrations';

export async function initDatabase(): Promise<void> {
  const db = await getDb();
  await runMigrations(db);
}

export { getDb, closeDb } from './client';
export { runMigrations } from './migrations';

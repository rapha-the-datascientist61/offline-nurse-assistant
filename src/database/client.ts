import * as SQLite from 'expo-sqlite';
import { DB_NAME } from '../constants';
import { logger } from '../utils/logger';

let dbInstance: SQLite.SQLiteDatabase | null = null;

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) return dbInstance;

  const db = await SQLite.openDatabaseAsync(DB_NAME);
  await db.execAsync('PRAGMA journal_mode = WAL');
  await db.execAsync('PRAGMA foreign_keys = ON');

  dbInstance = db;
  logger.info('SQLite connection opened:', DB_NAME);
  return db;
}

export async function closeDb(): Promise<void> {
  if (!dbInstance) return;
  await dbInstance.closeAsync();
  dbInstance = null;
  logger.info('SQLite connection closed');
}

// Test-only: forces the next getDb() call to reopen.
export function _resetDbForTests(): void {
  dbInstance = null;
}

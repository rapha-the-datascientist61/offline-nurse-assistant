import type { SQLiteDatabase } from 'expo-sqlite';

export type DbStatus = 'idle' | 'initializing' | 'ready' | 'error';

export interface Migration {
  version: number;
  name: string;
  up: (db: SQLiteDatabase) => Promise<void>;
}

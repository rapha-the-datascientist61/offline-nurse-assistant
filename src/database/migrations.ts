import type { SQLiteDatabase } from 'expo-sqlite';
import type { Migration } from '../types';
import { logger } from '../utils/logger';
import { createPatientsMigration } from './schema/001_create_patients';
import { addSoftDeleteAndCodeMigration } from './schema/002_add_soft_delete_and_code';
import { visitsAndVitalsMigration } from './schema/003_visits_vitals';

// Append-only. Never edit an applied migration; add a new one instead.
const MIGRATIONS: Migration[] = [
  createPatientsMigration,
  addSoftDeleteAndCodeMigration,
  visitsAndVitalsMigration,
];

async function getUserVersion(db: SQLiteDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version'
  );
  return row?.user_version ?? 0;
}

async function setUserVersion(
  db: SQLiteDatabase,
  version: number
): Promise<void> {
  // PRAGMA user_version does not support bound parameters.
  await db.execAsync(`PRAGMA user_version = ${version}`);
}

export async function runMigrations(db: SQLiteDatabase): Promise<void> {
  const current = await getUserVersion(db);
  const pending = MIGRATIONS.filter((m) => m.version > current).sort(
    (a, b) => a.version - b.version
  );

  if (pending.length === 0) {
    logger.info(`DB up-to-date at v${current}`);
    return;
  }

  for (const migration of pending) {
    logger.info(`Applying migration v${migration.version}: ${migration.name}`);
    await db.withTransactionAsync(async () => {
      await migration.up(db);
      await setUserVersion(db, migration.version);
    });
  }
  logger.info(`Migrations complete. DB now at v${pending[pending.length - 1]!.version}`);
}

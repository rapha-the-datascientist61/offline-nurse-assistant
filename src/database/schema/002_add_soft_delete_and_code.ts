import type { Migration } from '../../types';

export const addSoftDeleteAndCodeMigration: Migration = {
  version: 2,
  name: 'add_soft_delete_and_code',
  async up(db) {
    await db.execAsync(`
      ALTER TABLE patients ADD COLUMN deleted_at TEXT;
      ALTER TABLE patients ADD COLUMN code TEXT;

      CREATE UNIQUE INDEX IF NOT EXISTS idx_patients_code ON patients(code);
      CREATE INDEX IF NOT EXISTS idx_patients_deleted_at ON patients(deleted_at);

      CREATE TABLE IF NOT EXISTS meta (
        key   TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
      INSERT OR IGNORE INTO meta (key, value) VALUES ('patient_code_counter', '0');
    `);
  },
};

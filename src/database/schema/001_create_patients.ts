import type { Migration } from '../../types';

export const createPatientsMigration: Migration = {
  version: 1,
  name: 'create_patients',
  async up(db) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS patients (
        id           TEXT PRIMARY KEY NOT NULL,
        full_name    TEXT NOT NULL,
        gender       TEXT NOT NULL CHECK(gender IN ('male','female','other')),
        dob          TEXT,
        phone        TEXT,
        address      TEXT,
        created_at   TEXT NOT NULL,
        updated_at   TEXT NOT NULL,
        sync_status  TEXT NOT NULL DEFAULT 'pending'
                       CHECK(sync_status IN ('pending','synced','failed'))
      );
      CREATE INDEX IF NOT EXISTS idx_patients_full_name ON patients(full_name);
      CREATE INDEX IF NOT EXISTS idx_patients_sync_status ON patients(sync_status);
    `);
  },
};

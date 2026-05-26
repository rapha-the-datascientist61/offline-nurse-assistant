import type { Migration } from '../../types';

export const visitsAndVitalsMigration: Migration = {
  version: 3,
  name: 'visits_and_vitals',
  async up(db) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS visits (
        id              TEXT PRIMARY KEY NOT NULL,
        code            TEXT,
        patient_id      TEXT NOT NULL,
        visit_date      TEXT NOT NULL,
        chief_complaint TEXT,
        notes           TEXT,
        created_at      TEXT NOT NULL,
        updated_at      TEXT NOT NULL,
        deleted_at      TEXT,
        sync_status     TEXT NOT NULL DEFAULT 'pending'
                          CHECK(sync_status IN ('pending','synced','failed')),
        FOREIGN KEY (patient_id) REFERENCES patients(id)
      );
      CREATE UNIQUE INDEX IF NOT EXISTS idx_visits_code        ON visits(code);
      CREATE        INDEX IF NOT EXISTS idx_visits_patient     ON visits(patient_id);
      CREATE        INDEX IF NOT EXISTS idx_visits_visit_date  ON visits(visit_date);
      CREATE        INDEX IF NOT EXISTS idx_visits_deleted_at  ON visits(deleted_at);

      CREATE TABLE IF NOT EXISTS vitals (
        id                TEXT PRIMARY KEY NOT NULL,
        visit_id          TEXT NOT NULL,
        measured_at       TEXT NOT NULL,
        systolic          INTEGER,
        diastolic         INTEGER,
        pulse             INTEGER,
        temperature_c     REAL,
        spo2              INTEGER,
        respiratory_rate  INTEGER,
        weight_kg         REAL,
        height_cm         REAL,
        notes             TEXT,
        created_at        TEXT NOT NULL,
        updated_at        TEXT NOT NULL,
        deleted_at        TEXT,
        sync_status       TEXT NOT NULL DEFAULT 'pending'
                            CHECK(sync_status IN ('pending','synced','failed')),
        FOREIGN KEY (visit_id) REFERENCES visits(id)
      );
      CREATE INDEX IF NOT EXISTS idx_vitals_visit       ON vitals(visit_id);
      CREATE INDEX IF NOT EXISTS idx_vitals_deleted_at  ON vitals(deleted_at);

      INSERT OR IGNORE INTO meta (key, value) VALUES ('visit_code_counter', '0');
    `);
  },
};

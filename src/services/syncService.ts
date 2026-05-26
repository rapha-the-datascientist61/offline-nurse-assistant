import { getDb } from '../database/client';
import type { Patient, Visit, Vitals, SyncCounts, SyncTable } from '../types';
import { nowIso } from '../utils/date';

// All sync-related SQL lives here. Engine/UI never touch the DB directly.

const LAST_SYNC_KEY = 'last_sync_at';

// ── Read pending / failed rows ────────────────────────────────────────────────

// Soft-deleted rows are intentionally included — the server needs the tombstone.
export async function listPendingPatients(): Promise<Patient[]> {
  const db = await getDb();
  return db.getAllAsync<Patient>(
    `SELECT * FROM patients
      WHERE sync_status IN ('pending','failed')
      ORDER BY datetime(updated_at) ASC`
  );
}

export async function listPendingVisits(): Promise<Visit[]> {
  const db = await getDb();
  return db.getAllAsync<Visit>(
    `SELECT * FROM visits
      WHERE sync_status IN ('pending','failed')
      ORDER BY datetime(updated_at) ASC`
  );
}

export async function listPendingVitals(): Promise<Vitals[]> {
  const db = await getDb();
  return db.getAllAsync<Vitals>(
    `SELECT * FROM vitals
      WHERE sync_status IN ('pending','failed')
      ORDER BY datetime(updated_at) ASC`
  );
}

// ── Mark sync outcome ─────────────────────────────────────────────────────────

export async function markSynced(table: SyncTable, id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE ${table} SET sync_status = 'synced' WHERE id = ?`,
    [id]
  );
}

export async function markFailed(table: SyncTable, id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE ${table} SET sync_status = 'failed' WHERE id = ?`,
    [id]
  );
}

// ── Apply server-wins row (LWW) ───────────────────────────────────────────────

export async function applyRemotePatient(row: Patient): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE patients
        SET code = ?, full_name = ?, gender = ?, dob = ?, phone = ?, address = ?,
            created_at = ?, updated_at = ?, deleted_at = ?, sync_status = 'synced'
      WHERE id = ?`,
    [
      row.code,
      row.full_name,
      row.gender,
      row.dob,
      row.phone,
      row.address,
      row.created_at,
      row.updated_at,
      row.deleted_at,
      row.id,
    ]
  );
}

export async function applyRemoteVisit(row: Visit): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE visits
        SET code = ?, patient_id = ?, visit_date = ?, chief_complaint = ?, notes = ?,
            created_at = ?, updated_at = ?, deleted_at = ?, sync_status = 'synced'
      WHERE id = ?`,
    [
      row.code,
      row.patient_id,
      row.visit_date,
      row.chief_complaint,
      row.notes,
      row.created_at,
      row.updated_at,
      row.deleted_at,
      row.id,
    ]
  );
}

export async function applyRemoteVitals(row: Vitals): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE vitals
        SET visit_id = ?, measured_at = ?,
            systolic = ?, diastolic = ?, pulse = ?, temperature_c = ?,
            spo2 = ?, respiratory_rate = ?, weight_kg = ?, height_cm = ?,
            notes = ?, created_at = ?, updated_at = ?, deleted_at = ?,
            sync_status = 'synced'
      WHERE id = ?`,
    [
      row.visit_id,
      row.measured_at,
      row.systolic,
      row.diastolic,
      row.pulse,
      row.temperature_c,
      row.spo2,
      row.respiratory_rate,
      row.weight_kg,
      row.height_cm,
      row.notes,
      row.created_at,
      row.updated_at,
      row.deleted_at,
      row.id,
    ]
  );
}

// ── Aggregate counts ──────────────────────────────────────────────────────────

export async function getCounts(): Promise<SyncCounts> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ pending: number; failed: number }>(
    `SELECT
       (SELECT COUNT(*) FROM patients WHERE sync_status = 'pending')
       + (SELECT COUNT(*) FROM visits   WHERE sync_status = 'pending')
       + (SELECT COUNT(*) FROM vitals   WHERE sync_status = 'pending') AS pending,
       (SELECT COUNT(*) FROM patients WHERE sync_status = 'failed')
       + (SELECT COUNT(*) FROM visits   WHERE sync_status = 'failed')
       + (SELECT COUNT(*) FROM vitals   WHERE sync_status = 'failed') AS failed`
  );
  return { pending: row?.pending ?? 0, failed: row?.failed ?? 0 };
}

// ── Last-sync timestamp (stored in meta) ──────────────────────────────────────

export async function getLastSyncedAt(): Promise<string | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM meta WHERE key = ?',
    [LAST_SYNC_KEY]
  );
  return row?.value ?? null;
}

export async function setLastSyncedAt(iso: string = nowIso()): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO meta (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [LAST_SYNC_KEY, iso]
  );
}

import { getDb } from '../database/client';
import type {
  ListPatientsOptions,
  NewPatientInput,
  Patient,
  PatientPatch,
} from '../types';
import { generateId } from '../utils/id';
import { nowIso } from '../utils/date';

// Services own all SQL. Screens never touch the DB directly.

// ── Sequence / human-readable patient code ────────────────────────────────────

export async function nextPatientCode(): Promise<string> {
  const db = await getDb();
  let nextValue = 0;
  await db.withTransactionAsync(async () => {
    const row = await db.getFirstAsync<{ value: string }>(
      'SELECT value FROM meta WHERE key = ?',
      ['patient_code_counter']
    );
    nextValue = (row ? parseInt(row.value, 10) : 0) + 1;
    await db.runAsync('UPDATE meta SET value = ? WHERE key = ?', [
      String(nextValue),
      'patient_code_counter',
    ]);
  });
  return `PT-${nextValue.toString().padStart(4, '0')}`;
}

// ── Create / read / update / soft-delete ──────────────────────────────────────

export async function createPatient(input: NewPatientInput): Promise<Patient> {
  const db = await getDb();
  const code = await nextPatientCode();
  const now = nowIso();
  const patient: Patient = {
    id: generateId(),
    code,
    ...input,
    created_at: now,
    updated_at: now,
    deleted_at: null,
    sync_status: 'pending',
  };

  await db.runAsync(
    `INSERT INTO patients
       (id, code, full_name, gender, dob, phone, address,
        created_at, updated_at, deleted_at, sync_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      patient.id,
      patient.code,
      patient.full_name,
      patient.gender,
      patient.dob,
      patient.phone,
      patient.address,
      patient.created_at,
      patient.updated_at,
      patient.deleted_at,
      patient.sync_status,
    ]
  );

  return patient;
}

export async function updatePatient(
  id: string,
  patch: PatientPatch
): Promise<void> {
  const db = await getDb();
  const fields: string[] = [];
  const values: (string | null)[] = [];

  (Object.keys(patch) as (keyof PatientPatch)[]).forEach((key) => {
    fields.push(`${key} = ?`);
    values.push(patch[key] ?? null);
  });

  if (fields.length === 0) return;

  fields.push('updated_at = ?', "sync_status = 'pending'");
  values.push(nowIso());
  values.push(id);

  await db.runAsync(
    `UPDATE patients SET ${fields.join(', ')}
     WHERE id = ? AND deleted_at IS NULL`,
    values
  );
}

export async function softDeletePatient(id: string): Promise<void> {
  const db = await getDb();
  const now = nowIso();
  await db.runAsync(
    `UPDATE patients
        SET deleted_at = ?, updated_at = ?, sync_status = 'pending'
      WHERE id = ? AND deleted_at IS NULL`,
    [now, now, id]
  );
}

// ── List / search / lookup ────────────────────────────────────────────────────

export async function listPatients(
  opts: ListPatientsOptions = {}
): Promise<Patient[]> {
  const db = await getDb();
  const { query, sortBy = 'name' } = opts;

  const orderBy =
    sortBy === 'recent'
      ? 'datetime(created_at) DESC'
      : 'full_name COLLATE NOCASE ASC';

  if (query && query.trim().length > 0) {
    return db.getAllAsync<Patient>(
      `SELECT * FROM patients
        WHERE deleted_at IS NULL
          AND full_name LIKE ? COLLATE NOCASE
        ORDER BY ${orderBy}`,
      [`%${query.trim()}%`]
    );
  }

  return db.getAllAsync<Patient>(
    `SELECT * FROM patients
      WHERE deleted_at IS NULL
      ORDER BY ${orderBy}`
  );
}

export async function getPatientById(id: string): Promise<Patient | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<Patient>(
    'SELECT * FROM patients WHERE id = ?',
    [id]
  );
  return row ?? null;
}

export async function findByName(name: string): Promise<Patient[]> {
  const db = await getDb();
  return db.getAllAsync<Patient>(
    `SELECT * FROM patients
      WHERE deleted_at IS NULL
        AND full_name = ? COLLATE NOCASE`,
    [name.trim()]
  );
}

export async function countActivePatients(): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM patients WHERE deleted_at IS NULL'
  );
  return row?.count ?? 0;
}

// Kept for back-compat with Module 1's HomeScreen smoke test. Active only.
export const countPatients = countActivePatients;

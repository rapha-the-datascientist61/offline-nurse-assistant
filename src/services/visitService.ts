import { getDb } from '../database/client';
import type {
  NewVisitInput,
  NewVitalsInput,
  Visit,
  VisitPatch,
  VisitWithVitals,
  Vitals,
  VitalsPatch,
} from '../types';
import { generateId } from '../utils/id';
import { nowIso } from '../utils/date';

// Services own all SQL. Screens never touch the DB directly.

// ── Visit code sequence ──────────────────────────────────────────────────────

export async function nextVisitCode(): Promise<string> {
  const db = await getDb();
  let nextValue = 0;
  await db.withTransactionAsync(async () => {
    const row = await db.getFirstAsync<{ value: string }>(
      'SELECT value FROM meta WHERE key = ?',
      ['visit_code_counter']
    );
    nextValue = (row ? parseInt(row.value, 10) : 0) + 1;
    await db.runAsync('UPDATE meta SET value = ? WHERE key = ?', [
      String(nextValue),
      'visit_code_counter',
    ]);
  });
  return `V-${nextValue.toString().padStart(4, '0')}`;
}

// ── Visits ───────────────────────────────────────────────────────────────────

export async function createVisit(input: NewVisitInput): Promise<Visit> {
  const db = await getDb();
  const code = await nextVisitCode();
  const now = nowIso();
  const visit: Visit = {
    id: generateId(),
    code,
    patient_id: input.patient_id,
    visit_date: input.visit_date,
    chief_complaint: input.chief_complaint,
    notes: input.notes,
    created_at: now,
    updated_at: now,
    deleted_at: null,
    sync_status: 'pending',
  };

  await db.runAsync(
    `INSERT INTO visits
       (id, code, patient_id, visit_date, chief_complaint, notes,
        created_at, updated_at, deleted_at, sync_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      visit.id,
      visit.code,
      visit.patient_id,
      visit.visit_date,
      visit.chief_complaint,
      visit.notes,
      visit.created_at,
      visit.updated_at,
      visit.deleted_at,
      visit.sync_status,
    ]
  );

  return visit;
}

export async function createQuickVitalsVisit(patientId: string): Promise<Visit> {
  return createVisit({
    patient_id: patientId,
    visit_date: nowIso(),
    chief_complaint: 'Vitals check',
    notes: null,
  });
}

export async function updateVisit(
  id: string,
  patch: VisitPatch
): Promise<void> {
  const db = await getDb();
  const fields: string[] = [];
  const values: (string | null)[] = [];

  (Object.keys(patch) as (keyof VisitPatch)[]).forEach((key) => {
    fields.push(`${key} = ?`);
    values.push(patch[key] ?? null);
  });
  if (fields.length === 0) return;

  fields.push('updated_at = ?', "sync_status = 'pending'");
  values.push(nowIso());
  values.push(id);

  await db.runAsync(
    `UPDATE visits SET ${fields.join(', ')}
      WHERE id = ? AND deleted_at IS NULL`,
    values
  );
}

export async function softDeleteVisit(id: string): Promise<void> {
  const db = await getDb();
  const now = nowIso();
  // Cascade: soft-delete the visit AND its vitals in one transaction.
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `UPDATE visits
          SET deleted_at = ?, updated_at = ?, sync_status = 'pending'
        WHERE id = ? AND deleted_at IS NULL`,
      [now, now, id]
    );
    await db.runAsync(
      `UPDATE vitals
          SET deleted_at = ?, updated_at = ?, sync_status = 'pending'
        WHERE visit_id = ? AND deleted_at IS NULL`,
      [now, now, id]
    );
  });
}

// ── Read ─────────────────────────────────────────────────────────────────────

export async function listVisitsByPatient(
  patientId: string
): Promise<VisitWithVitals[]> {
  const db = await getDb();
  const visits = await db.getAllAsync<Visit>(
    `SELECT * FROM visits
      WHERE patient_id = ? AND deleted_at IS NULL
      ORDER BY datetime(visit_date) DESC`,
    [patientId]
  );
  if (visits.length === 0) return [];

  const ids = visits.map((v) => v.id);
  const placeholders = ids.map(() => '?').join(',');
  const allVitals = await db.getAllAsync<Vitals>(
    `SELECT * FROM vitals
      WHERE deleted_at IS NULL
        AND visit_id IN (${placeholders})
      ORDER BY datetime(measured_at) ASC`,
    ids
  );

  const byVisit = new Map<string, Vitals[]>();
  for (const v of allVitals) {
    const arr = byVisit.get(v.visit_id) ?? [];
    arr.push(v);
    byVisit.set(v.visit_id, arr);
  }

  return visits.map((v) => ({ ...v, vitals: byVisit.get(v.id) ?? [] }));
}

export async function getVisitById(id: string): Promise<VisitWithVitals | null> {
  const db = await getDb();
  const visit = await db.getFirstAsync<Visit>(
    'SELECT * FROM visits WHERE id = ?',
    [id]
  );
  if (!visit) return null;

  const vitals = await db.getAllAsync<Vitals>(
    `SELECT * FROM vitals
      WHERE visit_id = ? AND deleted_at IS NULL
      ORDER BY datetime(measured_at) ASC`,
    [id]
  );
  return { ...visit, vitals };
}

// ── Vitals ───────────────────────────────────────────────────────────────────

export async function createVitals(input: NewVitalsInput): Promise<Vitals> {
  const db = await getDb();
  const now = nowIso();
  const vitals: Vitals = {
    id: generateId(),
    ...input,
    created_at: now,
    updated_at: now,
    deleted_at: null,
    sync_status: 'pending',
  };

  await db.runAsync(
    `INSERT INTO vitals
       (id, visit_id, measured_at, systolic, diastolic, pulse,
        temperature_c, spo2, respiratory_rate, weight_kg, height_cm,
        notes, created_at, updated_at, deleted_at, sync_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      vitals.id,
      vitals.visit_id,
      vitals.measured_at,
      vitals.systolic,
      vitals.diastolic,
      vitals.pulse,
      vitals.temperature_c,
      vitals.spo2,
      vitals.respiratory_rate,
      vitals.weight_kg,
      vitals.height_cm,
      vitals.notes,
      vitals.created_at,
      vitals.updated_at,
      vitals.deleted_at,
      vitals.sync_status,
    ]
  );

  return vitals;
}

export async function getVitalsById(id: string): Promise<Vitals | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<Vitals>(
    'SELECT * FROM vitals WHERE id = ?',
    [id]
  );
  return row ?? null;
}

export async function updateVitals(
  id: string,
  patch: VitalsPatch
): Promise<void> {
  const db = await getDb();
  const fields: string[] = [];
  const values: (string | number | null)[] = [];

  (Object.keys(patch) as (keyof VitalsPatch)[]).forEach((key) => {
    fields.push(`${key} = ?`);
    values.push(patch[key] ?? null);
  });
  if (fields.length === 0) return;

  fields.push('updated_at = ?', "sync_status = 'pending'");
  values.push(nowIso());
  values.push(id);

  await db.runAsync(
    `UPDATE vitals SET ${fields.join(', ')}
      WHERE id = ? AND deleted_at IS NULL`,
    values
  );
}

export async function softDeleteVitals(id: string): Promise<void> {
  const db = await getDb();
  const now = nowIso();
  await db.runAsync(
    `UPDATE vitals
        SET deleted_at = ?, updated_at = ?, sync_status = 'pending'
      WHERE id = ? AND deleted_at IS NULL`,
    [now, now, id]
  );
}

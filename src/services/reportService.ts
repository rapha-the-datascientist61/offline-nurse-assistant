import { getDb } from '../database/client';
import type { Vitals } from '../types';
import { startOfDayIso, endOfDayIso } from '../utils/date';
import { isAbnormal } from '../utils/vitals';

// All report SQL lives here. Read-only — no writes, no sync_status churn.

export interface DailySummary {
  date: string;
  patientsSeen: number;
  visitCount: number;
  abnormalCount: number;
  visits: DailySummaryRow[];
}

export interface DailySummaryRow {
  visit_id: string;
  visit_code: string | null;
  visit_date: string;
  chief_complaint: string | null;
  patient_id: string;
  patient_code: string | null;
  patient_name: string;
  latest_vitals: Vitals | null;
  has_abnormal: boolean;
}

interface VisitWithPatientRow {
  visit_id: string;
  visit_code: string | null;
  visit_date: string;
  chief_complaint: string | null;
  patient_id: string;
  patient_code: string | null;
  patient_name: string;
}

export async function getDailySummary(date: string): Promise<DailySummary> {
  const db = await getDb();
  const start = startOfDayIso(date);
  const end = endOfDayIso(date);

  const visits = await db.getAllAsync<VisitWithPatientRow>(
    `SELECT
        v.id          AS visit_id,
        v.code        AS visit_code,
        v.visit_date  AS visit_date,
        v.chief_complaint AS chief_complaint,
        p.id          AS patient_id,
        p.code        AS patient_code,
        p.full_name   AS patient_name
       FROM visits v
       JOIN patients p ON p.id = v.patient_id
      WHERE v.deleted_at IS NULL
        AND p.deleted_at IS NULL
        AND v.visit_date >= ?
        AND v.visit_date <  ?
      ORDER BY datetime(v.visit_date) ASC`,
    [start, end]
  );

  if (visits.length === 0) {
    return {
      date,
      patientsSeen: 0,
      visitCount: 0,
      abnormalCount: 0,
      visits: [],
    };
  }

  const visitIds = visits.map((v) => v.visit_id);
  const placeholders = visitIds.map(() => '?').join(',');
  const vitalsRows = await db.getAllAsync<Vitals>(
    `SELECT * FROM vitals
      WHERE deleted_at IS NULL
        AND visit_id IN (${placeholders})
      ORDER BY datetime(measured_at) ASC`,
    visitIds
  );

  // Build latest-vitals lookup. Vitals are sorted ASC by measured_at, so the
  // last one we see per visit is the latest.
  const latestByVisit = new Map<string, Vitals>();
  for (const v of vitalsRows) {
    latestByVisit.set(v.visit_id, v);
  }

  const rows: DailySummaryRow[] = visits.map((v) => {
    const latest = latestByVisit.get(v.visit_id) ?? null;
    return {
      visit_id: v.visit_id,
      visit_code: v.visit_code,
      visit_date: v.visit_date,
      chief_complaint: v.chief_complaint,
      patient_id: v.patient_id,
      patient_code: v.patient_code,
      patient_name: v.patient_name,
      latest_vitals: latest,
      has_abnormal: latest ? vitalsHasAbnormal(latest) : false,
    };
  });

  // Count abnormal vitals across ALL vitals taken today (not just "latest").
  // A patient with one bad reading and one good one still counts as one abnormal.
  const abnormalVisitIds = new Set<string>();
  for (const v of vitalsRows) {
    if (vitalsHasAbnormal(v)) abnormalVisitIds.add(v.visit_id);
  }

  const patientsSeen = new Set(rows.map((r) => r.patient_id)).size;

  return {
    date,
    patientsSeen,
    visitCount: rows.length,
    abnormalCount: abnormalVisitIds.size,
    visits: rows,
  };
}

function vitalsHasAbnormal(v: Vitals): boolean {
  return (
    isAbnormal('systolic', v.systolic) ||
    isAbnormal('diastolic', v.diastolic) ||
    isAbnormal('pulse', v.pulse) ||
    isAbnormal('temperature_c', v.temperature_c) ||
    isAbnormal('spo2', v.spo2) ||
    isAbnormal('respiratory_rate', v.respiratory_rate)
  );
}

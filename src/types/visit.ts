import type { SyncStatus } from './patient';

export interface Visit {
  id: string;
  code: string | null;
  patient_id: string;
  visit_date: string;
  chief_complaint: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  sync_status: SyncStatus;
}

export interface Vitals {
  id: string;
  visit_id: string;
  measured_at: string;
  systolic: number | null;
  diastolic: number | null;
  pulse: number | null;
  temperature_c: number | null;
  spo2: number | null;
  respiratory_rate: number | null;
  weight_kg: number | null;
  height_cm: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  sync_status: SyncStatus;
}

export type NewVisitInput = Pick<
  Visit,
  'patient_id' | 'visit_date' | 'chief_complaint' | 'notes'
>;

export type VisitPatch = Partial<
  Pick<Visit, 'visit_date' | 'chief_complaint' | 'notes'>
>;

export type NewVitalsInput = Omit<
  Vitals,
  'id' | 'created_at' | 'updated_at' | 'deleted_at' | 'sync_status'
>;

export type VitalsPatch = Partial<
  Omit<NewVitalsInput, 'visit_id'>
>;

export type VisitWithVitals = Visit & { vitals: Vitals[] };

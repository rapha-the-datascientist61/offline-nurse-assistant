export type Gender = 'male' | 'female' | 'other';

export type SyncStatus = 'pending' | 'synced' | 'failed';

export interface Patient {
  id: string;
  code: string | null;
  full_name: string;
  gender: Gender;
  dob: string | null;
  phone: string | null;
  address: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  sync_status: SyncStatus;
}

export type NewPatientInput = Pick<
  Patient,
  'full_name' | 'gender' | 'dob' | 'phone' | 'address'
>;

export type PatientPatch = Partial<NewPatientInput>;

export type PatientSortBy = 'name' | 'recent';

export interface ListPatientsOptions {
  query?: string;
  sortBy?: PatientSortBy;
}

import type { NewPatientInput } from '../types';

export type FieldErrors = Partial<Record<keyof NewPatientInput, string>>;

export type ValidationResult =
  | { ok: true }
  | { ok: false; errors: FieldErrors };

export function validatePatientForm(values: {
  full_name: string;
  gender: NewPatientInput['gender'] | '';
  dob: string | null;
  phone: string | null;
  address: string | null;
}): ValidationResult {
  const errors: FieldErrors = {};

  const name = values.full_name.trim();
  if (name.length < 2) {
    errors.full_name = 'Enter at least 2 characters';
  }

  if (!values.gender) {
    errors.gender = 'Select a gender';
  }

  if (values.phone && values.phone.trim().length > 0) {
    const digits = values.phone.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) {
      errors.phone = 'Use 7–15 digits';
    }
  }

  if (values.dob) {
    const d = new Date(values.dob);
    if (Number.isNaN(d.getTime())) {
      errors.dob = 'Invalid date';
    } else if (d.getTime() > Date.now()) {
      errors.dob = 'Date is in the future';
    }
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }
  return { ok: true };
}

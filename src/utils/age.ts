export function ageFromDob(iso: string | null): string {
  if (!iso) return '—';
  const dob = new Date(iso);
  if (Number.isNaN(dob.getTime())) return '—';

  const now = new Date();
  let years = now.getFullYear() - dob.getFullYear();
  const beforeBirthdayThisYear =
    now.getMonth() < dob.getMonth() ||
    (now.getMonth() === dob.getMonth() && now.getDate() < dob.getDate());
  if (beforeBirthdayThisYear) years -= 1;

  if (years < 0) return '—';
  return `${years} yrs`;
}

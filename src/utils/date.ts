export function nowIso(): string {
  return new Date().toISOString();
}

export function formatDob(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString();
}

// "2026-05-22" in the device's local timezone — the natural date label
// a nurse thinks in. Used for the Reports screen day picker.
export function todayIsoDate(): string {
  return toLocalDateString(new Date());
}

export function toLocalDateString(d: Date): string {
  const year = d.getFullYear();
  const month = (d.getMonth() + 1).toString().padStart(2, '0');
  const day = d.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Local-time midnight (start) and exclusive next-midnight (end) for a YYYY-MM-DD.
// Returned as ISO strings so they compare lexicographically against visit_date.
export function startOfDayIso(localDate: string): string {
  const [y, m, d] = localDate.split('-').map(Number);
  return new Date(y!, m! - 1, d!, 0, 0, 0, 0).toISOString();
}

export function endOfDayIso(localDate: string): string {
  const [y, m, d] = localDate.split('-').map(Number);
  return new Date(y!, m! - 1, d! + 1, 0, 0, 0, 0).toISOString();
}

export function formatDateLong(localDate: string): string {
  const [y, m, d] = localDate.split('-').map(Number);
  const date = new Date(y!, m! - 1, d!);
  if (Number.isNaN(date.getTime())) return localDate;
  return date.toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

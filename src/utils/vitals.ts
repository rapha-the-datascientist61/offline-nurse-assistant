// Simplified adult, rest, room-air reference ranges.
// Clinical judgment lives with the nurse — these are visual cues only,
// not a substitute for assessment.

export type VitalMetric =
  | 'systolic'
  | 'diastolic'
  | 'pulse'
  | 'temperature_c'
  | 'spo2'
  | 'respiratory_rate';

interface Range {
  low: number;
  high: number;
}

const RANGES: Record<VitalMetric, Range> = {
  systolic:         { low: 90,  high: 140 },
  diastolic:        { low: 60,  high: 90  },
  pulse:            { low: 60,  high: 100 },
  temperature_c:    { low: 36.0, high: 37.5 },
  spo2:             { low: 95,  high: 100 },
  respiratory_rate: { low: 12,  high: 20  },
};

export function isAbnormal(
  metric: VitalMetric,
  value: number | null | undefined
): boolean {
  if (value === null || value === undefined) return false;
  const r = RANGES[metric];
  return value < r.low || value > r.high;
}

export function formatBp(
  systolic: number | null,
  diastolic: number | null
): string {
  if (systolic === null && diastolic === null) return '—';
  return `${systolic ?? '?'}/${diastolic ?? '?'}`;
}

const UNITS: Record<VitalMetric | 'weight_kg' | 'height_cm', string> = {
  systolic: 'mmHg',
  diastolic: 'mmHg',
  pulse: 'bpm',
  temperature_c: '°C',
  spo2: '%',
  respiratory_rate: '/min',
  weight_kg: 'kg',
  height_cm: 'cm',
};

export function formatVital(
  metric: VitalMetric | 'weight_kg' | 'height_cm',
  value: number | null | undefined
): string {
  if (value === null || value === undefined) return '—';
  return `${value} ${UNITS[metric]}`;
}

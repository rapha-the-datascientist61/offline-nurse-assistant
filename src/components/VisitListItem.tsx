import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '../theme';
import type { VisitWithVitals } from '../types';
import { isAbnormal } from '../utils/vitals';
import { SyncDot } from './SyncDot';

interface VisitListItemProps {
  visit: VisitWithVitals;
  onPress: () => void;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString();
}

export function VisitListItem({ visit, onPress }: VisitListItemProps) {
  const latest = visit.vitals[visit.vitals.length - 1];
  const summary = buildVitalsSummary(latest);
  const summaryColor =
    latest && hasAbnormalVitals(latest) ? colors.danger : colors.textMuted;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open visit ${visit.code ?? ''}`}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <View style={styles.headerRow}>
        <Text style={styles.code}>{visit.code ?? '—'}</Text>
        <View style={styles.headerRight}>
          <SyncDot status={visit.sync_status} />
          <Text style={styles.date}>{formatDate(visit.visit_date)}</Text>
        </View>
      </View>
      <Text style={styles.complaint} numberOfLines={1}>
        {visit.chief_complaint && visit.chief_complaint.length > 0
          ? visit.chief_complaint
          : 'No chief complaint recorded'}
      </Text>
      {summary ? (
        <Text style={[styles.summary, { color: summaryColor }]} numberOfLines={1}>
          {summary}
        </Text>
      ) : null}
    </Pressable>
  );
}

function buildVitalsSummary(vitals: VisitWithVitals['vitals'][number] | undefined): string | null {
  if (!vitals) return null;
  const parts: string[] = [];
  if (vitals.systolic !== null || vitals.diastolic !== null) {
    parts.push(`BP ${vitals.systolic ?? '?'}/${vitals.diastolic ?? '?'}`);
  }
  if (vitals.pulse !== null) parts.push(`Pulse ${vitals.pulse}`);
  if (vitals.temperature_c !== null) parts.push(`${vitals.temperature_c} °C`);
  if (vitals.spo2 !== null) parts.push(`SpO₂ ${vitals.spo2}%`);
  return parts.length > 0 ? parts.join(' · ') : null;
}

function hasAbnormalVitals(v: VisitWithVitals['vitals'][number]): boolean {
  return (
    isAbnormal('systolic', v.systolic) ||
    isAbnormal('diastolic', v.diastolic) ||
    isAbnormal('pulse', v.pulse) ||
    isAbnormal('temperature_c', v.temperature_c) ||
    isAbnormal('spo2', v.spo2) ||
    isAbnormal('respiratory_rate', v.respiratory_rate)
  );
}

const styles = StyleSheet.create({
  row: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    gap: 2,
  },
  rowPressed: {
    backgroundColor: colors.border,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  code: {
    ...typography.bodyBold,
    color: colors.primary,
  },
  date: {
    ...typography.caption,
    color: colors.textMuted,
  },
  complaint: {
    ...typography.body,
    color: colors.text,
  },
  summary: {
    ...typography.caption,
    marginTop: 2,
  },
});

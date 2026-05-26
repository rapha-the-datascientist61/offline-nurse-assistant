import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '../theme';
import {
  formatVital,
  isAbnormal,
  type VitalMetric,
} from '../utils/vitals';

interface VitalRowProps {
  label: string;
  metric: VitalMetric | 'weight_kg' | 'height_cm';
  value: number | null | undefined;
}

export function VitalRow({ label, metric, value }: VitalRowProps) {
  if (value === null || value === undefined) return null;

  const abnormal =
    metric !== 'weight_kg' &&
    metric !== 'height_cm' &&
    isAbnormal(metric, value);
  const valueColor = abnormal ? colors.danger : colors.text;

  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.valueWrap}>
        <Text style={[styles.value, { color: valueColor }]}>
          {formatVital(metric, value)}
        </Text>
        {abnormal ? <Text style={styles.badge}>!</Text> : null}
      </View>
    </View>
  );
}

interface BpRowProps {
  systolic: number | null;
  diastolic: number | null;
}

export function BpRow({ systolic, diastolic }: BpRowProps) {
  if (systolic === null && diastolic === null) return null;
  const abnormal =
    isAbnormal('systolic', systolic) || isAbnormal('diastolic', diastolic);
  const valueColor = abnormal ? colors.danger : colors.text;

  return (
    <View style={styles.row}>
      <Text style={styles.label}>Blood pressure</Text>
      <View style={styles.valueWrap}>
        <Text style={[styles.value, { color: valueColor }]}>
          {systolic ?? '?'}/{diastolic ?? '?'} mmHg
        </Text>
        {abnormal ? <Text style={styles.badge}>!</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  label: {
    ...typography.label,
    color: colors.textMuted,
  },
  valueWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  value: {
    ...typography.bodyBold,
  },
  badge: {
    ...typography.caption,
    color: colors.textInverse,
    backgroundColor: colors.danger,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 999,
    overflow: 'hidden',
    fontWeight: '700',
  },
});

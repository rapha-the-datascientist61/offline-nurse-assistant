import { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  StatTile,
} from '../components';
import { useDailySummary } from '../hooks';
import type { RootStackScreenProps } from '../navigation/types';
import type { DailySummaryRow } from '../services/reportService';
import { colors, radius, spacing, typography } from '../theme';
import {
  buildCsv,
  formatBp,
  formatDateLong,
  formatTime,
  shareCsv,
  todayIsoDate,
  toLocalDateString,
} from '../utils';
import { logger } from '../utils/logger';

type Props = RootStackScreenProps<'Reports'>;

export function ReportsScreen({ route, navigation }: Props) {
  const initialDate = route.params?.date ?? todayIsoDate();
  const [date, setDate] = useState<string>(initialDate);
  const [showPicker, setShowPicker] = useState(false);
  const [sharing, setSharing] = useState(false);

  const { data, status, error, refresh } = useDailySummary(date);

  const onShareCsv = useCallback(async () => {
    if (!data || data.visits.length === 0) return;
    setSharing(true);
    try {
      const csv = buildSummaryCsv(date, data.visits);
      await shareCsv(`daily-summary-${date}.csv`, csv);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      logger.error('shareCsv failed', message);
      Alert.alert('Could not share', message);
    } finally {
      setSharing(false);
    }
  }, [data, date]);

  return (
    <Screen padded={false}>
      <View style={styles.toolbar}>
        <Pressable
          onPress={() => setShowPicker(true)}
          accessibilityRole="button"
          accessibilityLabel={`Pick a date. Currently ${formatDateLong(date)}`}
          style={styles.dateRow}
        >
          <Text style={styles.dateLabel}>Date</Text>
          <Text style={styles.dateValue}>{formatDateLong(date)}</Text>
        </Pressable>

        <View style={styles.statsRow}>
          <StatTile label="Patients seen" value={data?.patientsSeen ?? 0} />
          <StatTile label="Visits" value={data?.visitCount ?? 0} />
          <StatTile
            label="Abnormal"
            value={data?.abnormalCount ?? 0}
            accent={(data?.abnormalCount ?? 0) > 0 ? colors.danger : colors.success}
          />
        </View>
      </View>

      {status === 'error' && error ? (
        <ErrorState message={error.message} onRetry={refresh} />
      ) : status === 'loading' && !data ? (
        <LoadingState label="Loading summary…" />
      ) : !data || data.visits.length === 0 ? (
        <EmptyState
          icon="✓"
          title="No visits on this date"
          hint="Pick another date or record a new visit from the patient list."
        />
      ) : (
        <FlatList
          data={data.visits}
          keyExtractor={(v) => v.visit_id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <SummaryRow
              row={item}
              onPress={() => navigation.navigate('VisitDetail', { id: item.visit_id })}
            />
          )}
        />
      )}

      <View style={styles.footer}>
        <Button
          label={sharing ? 'Preparing…' : 'Share CSV'}
          onPress={onShareCsv}
          loading={sharing}
          disabled={sharing || !data || data.visits.length === 0}
        />
      </View>

      {showPicker ? (
        <DatePickerModal
          value={date}
          onClose={() => setShowPicker(false)}
          onSelect={(next) => {
            setDate(next);
            setShowPicker(false);
          }}
        />
      ) : null}
    </Screen>
  );
}

// ── Date picker (uses DateTimePicker directly — DateField returns an ISO
//    that includes the time of day, but for reports we want a local YYYY-MM-DD.)

import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { Platform } from 'react-native';

interface DatePickerModalProps {
  value: string;
  onClose: () => void;
  onSelect: (next: string) => void;
}

function DatePickerModal({ value, onClose, onSelect }: DatePickerModalProps) {
  const handleChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') onClose();
    if (event.type === 'dismissed') return;
    if (selected) onSelect(toLocalDateString(selected));
  };

  const [y, m, d] = value.split('-').map(Number);
  const current = new Date(y!, m! - 1, d!);

  return (
    <DateTimePicker
      value={current}
      mode="date"
      display={Platform.OS === 'ios' ? 'spinner' : 'default'}
      maximumDate={new Date()}
      onChange={handleChange}
    />
  );
}

// ── Row ──────────────────────────────────────────────────────────────────────

interface SummaryRowProps {
  row: DailySummaryRow;
  onPress: () => void;
}

function SummaryRow({ row, onPress }: SummaryRowProps) {
  const vitalsSummary = useMemo(() => buildVitalsSummary(row), [row]);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open visit ${row.visit_code ?? ''} for ${row.patient_name}`}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <View style={styles.rowHeader}>
        <Text style={styles.patientName} numberOfLines={1}>
          {row.patient_name}
        </Text>
        <View style={styles.rowHeaderRight}>
          {row.has_abnormal ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>!</Text>
            </View>
          ) : null}
          <Text style={styles.time}>{formatTime(row.visit_date)}</Text>
        </View>
      </View>
      <Text style={styles.meta} numberOfLines={1}>
        {row.visit_code ?? '—'} · {row.chief_complaint?.trim() || 'No chief complaint'}
      </Text>
      {vitalsSummary ? (
        <Text
          style={[
            styles.vitals,
            row.has_abnormal ? styles.vitalsAbnormal : undefined,
          ]}
          numberOfLines={1}
        >
          {vitalsSummary}
        </Text>
      ) : null}
    </Pressable>
  );
}

function buildVitalsSummary(row: DailySummaryRow): string | null {
  const v = row.latest_vitals;
  if (!v) return null;
  const parts: string[] = [];
  if (v.systolic !== null || v.diastolic !== null) {
    parts.push(`BP ${formatBp(v.systolic, v.diastolic)}`);
  }
  if (v.pulse !== null) parts.push(`Pulse ${v.pulse}`);
  if (v.temperature_c !== null) parts.push(`${v.temperature_c} °C`);
  if (v.spo2 !== null) parts.push(`SpO₂ ${v.spo2}%`);
  return parts.length > 0 ? parts.join(' · ') : null;
}

// ── CSV ──────────────────────────────────────────────────────────────────────

function buildSummaryCsv(date: string, rows: DailySummaryRow[]): string {
  const headers = [
    'Date',
    'Visit code',
    'Visit time',
    'Patient code',
    'Patient name',
    'Chief complaint',
    'BP (mmHg)',
    'Pulse (bpm)',
    'Temperature (°C)',
    'SpO2 (%)',
    'Respiratory rate (/min)',
    'Weight (kg)',
    'Height (cm)',
    'Vitals notes',
    'Abnormal?',
  ];

  const data = rows.map((r) => {
    const v = r.latest_vitals;
    return [
      date,
      r.visit_code ?? '',
      formatTime(r.visit_date),
      r.patient_code ?? '',
      r.patient_name,
      r.chief_complaint ?? '',
      v ? formatBp(v.systolic, v.diastolic) : '',
      v?.pulse ?? '',
      v?.temperature_c ?? '',
      v?.spo2 ?? '',
      v?.respiratory_rate ?? '',
      v?.weight_kg ?? '',
      v?.height_cm ?? '',
      v?.notes ?? '',
      r.has_abnormal ? 'yes' : 'no',
    ];
  });

  return buildCsv(headers, data);
}

const styles = StyleSheet.create({
  toolbar: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.md,
    backgroundColor: colors.background,
  },
  dateRow: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: 2,
  },
  dateLabel: {
    ...typography.label,
    color: colors.textMuted,
  },
  dateValue: {
    ...typography.bodyBold,
    color: colors.text,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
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
  rowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rowHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  patientName: {
    ...typography.bodyBold,
    color: colors.text,
    flex: 1,
    marginRight: spacing.sm,
  },
  time: {
    ...typography.caption,
    color: colors.textMuted,
  },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    ...typography.caption,
    color: colors.textInverse,
    fontWeight: '700',
  },
  meta: {
    ...typography.caption,
    color: colors.textMuted,
  },
  vitals: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 2,
  },
  vitalsAbnormal: {
    color: colors.danger,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
});

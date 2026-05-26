import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, Card, Screen } from '../components';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';
import { patientService } from '../services';
import { useSync } from '../sync';
import type { RootStackScreenProps } from '../navigation/types';
import type { SyncState } from '../types';
import { colors, spacing, typography } from '../theme';
import { formatDateLong, todayIsoDate } from '../utils';
import { logger } from '../utils/logger';

type Props = RootStackScreenProps<'Home'>;

export function HomeScreen({ navigation }: Props) {
  const [patientCount, setPatientCount] = useState<number | null>(null);
  const { state, sync, refreshCounts } = useSync();

  const refreshCount = useCallback(() => {
    patientService
      .countActivePatients()
      .then(setPatientCount)
      .catch((err) => logger.error('countActivePatients failed', err));
  }, []);

  useEffect(() => {
    refreshCount();
  }, [refreshCount]);

  useFocusEffect(
    useCallback(() => {
      refreshCount();
      refreshCounts();
    }, [refreshCount, refreshCounts])
  );

  const syncInfo = describeSync(state);
  const isSyncing = state.kind === 'syncing';

  return (
    <Screen>
      <View style={styles.headerWrap}>
        <Text style={styles.title}>Welcome</Text>
        <Text style={styles.subtitle}>
          Offline-first clinic assistant for nurses.
        </Text>
      </View>

      <Card style={styles.statusCard}>
        <Text style={styles.statusLabel}>Sync status</Text>
        <Text style={[styles.statusValue, { color: syncInfo.color }]}>
          {syncInfo.headline}
        </Text>
        <Text style={styles.statusMeta}>{syncInfo.meta}</Text>
        <Button
          label={isSyncing ? 'Syncing…' : 'Sync now'}
          onPress={() => void sync()}
          loading={isSyncing}
          disabled={isSyncing}
          style={styles.syncBtn}
        />
      </Card>

      <Card style={styles.statusCard}>
        <Text style={styles.statusLabel}>Today's summary</Text>
        <Text style={[styles.statusValue, { color: colors.primary }]}>
          {formatDateLong(todayIsoDate())}
        </Text>
        <Text style={styles.statusMeta}>
          Visits, patients seen, and abnormal-vitals counts for today.
        </Text>
        <Button
          label="Open today's summary →"
          onPress={() => navigation.navigate('Reports', { date: todayIsoDate() })}
          style={styles.syncBtn}
        />
      </Card>

      <Card style={styles.statusCard}>
        <Text style={styles.statusLabel}>Database status</Text>
        <Text style={[styles.statusValue, { color: colors.success }]}>
          ● Database ready
        </Text>
        <Text style={styles.statusMeta}>
          {patientCount === null
            ? 'Counting patients…'
            : `Active patients on this device: ${patientCount}`}
        </Text>
      </Card>

      <Button
        label="View patients →"
        onPress={() => navigation.navigate('Patients')}
        style={styles.cta}
      />
    </Screen>
  );
}

interface SyncDescription {
  headline: string;
  meta: string;
  color: string;
}

function describeSync(state: SyncState): SyncDescription {
  if (state.kind === 'syncing') {
    return {
      headline: '● Syncing…',
      meta: state.progress
        ? `Pushing ${state.progress.table} (${state.progress.done}/${state.progress.total})`
        : 'Preparing to sync…',
      color: colors.primary,
    };
  }

  const lastLine = lastSyncedLine(state);

  if (state.kind === 'error') {
    return { headline: '● Sync failed', meta: state.message, color: colors.danger };
  }
  if (state.failed > 0) {
    return { headline: `● ${state.failed} failed`, meta: lastLine, color: colors.danger };
  }
  if (state.pending > 0) {
    return { headline: `● ${state.pending} pending`, meta: lastLine, color: colors.warning };
  }
  return { headline: '● All records synced', meta: lastLine, color: colors.success };
}

function lastSyncedLine(state: SyncState): string {
  const iso =
    state.kind === 'idle'
      ? state.lastSyncedAt
      : state.kind === 'success'
        ? state.lastSyncedAt
        : null;
  return iso ? `Last synced: ${formatRelative(iso)}` : 'Never synced.';
}

function formatRelative(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const diffMs = Date.now() - d.getTime();
  const sec = Math.floor(diffMs / 1000);
  if (sec < 60) return 'just now';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} min ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} hr ago`;
  return d.toLocaleString();
}

const styles = StyleSheet.create({
  headerWrap: {
    gap: spacing.xs,
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.h1,
    color: colors.text,
  },
  subtitle: {
    ...typography.body,
    color: colors.textMuted,
  },
  statusCard: {
    gap: spacing.xs,
    marginBottom: spacing.lg,
  },
  statusLabel: {
    ...typography.label,
    color: colors.textMuted,
  },
  statusValue: {
    ...typography.h3,
  },
  statusMeta: {
    ...typography.caption,
    color: colors.textMuted,
  },
  syncBtn: {
    marginTop: spacing.md,
  },
  cta: {
    marginTop: spacing.sm,
  },
});

import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  BpRow,
  Button,
  Card,
  ConfirmDialog,
  ErrorState,
  LoadingState,
  Screen,
  VitalRow,
} from '../components';
import { useVisit } from '../hooks';
import type { RootStackScreenProps } from '../navigation/types';
import { visitService } from '../services';
import { colors, spacing, typography } from '../theme';
import { logger } from '../utils/logger';
import type { Vitals } from '../types';

type Props = RootStackScreenProps<'VisitDetail'>;

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString();
}

export function VisitDetailScreen({ navigation, route }: Props) {
  const { id } = route.params;
  const { data, status, error, refresh } = useVisit(id);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (status === 'loading' || status === 'idle') return <LoadingState />;
  if (status === 'error' && error)
    return <ErrorState message={error.message} onRetry={refresh} />;
  if (status === 'not_found' || !data)
    return (
      <ErrorState
        title="Visit not found"
        message="This visit may have been deleted."
        onRetry={() => navigation.goBack()}
        retryLabel="Go back"
      />
    );

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await visitService.softDeleteVisit(data.id);
      setConfirmDelete(false);
      navigation.goBack();
    } catch (err) {
      const e = err instanceof Error ? err : new Error(String(err));
      logger.error('delete visit failed', e.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Screen padded={false}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.code}>{data.code ?? '—'}</Text>
          <Text style={styles.date}>{formatDateTime(data.visit_date)}</Text>
        </View>

        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Chief complaint</Text>
          <Text style={styles.body}>
            {data.chief_complaint && data.chief_complaint.length > 0
              ? data.chief_complaint
              : '—'}
          </Text>
        </Card>

        <View style={styles.vitalsSection}>
          <View style={styles.vitalsHeader}>
            <Text style={styles.sectionTitle}>Vitals</Text>
            <Text style={styles.vitalsCount}>
              {data.vitals.length} reading{data.vitals.length === 1 ? '' : 's'}
            </Text>
          </View>

          {data.vitals.length === 0 ? (
            <Card>
              <Text style={styles.emptyText}>
                No vitals recorded yet. Tap below to add the first reading.
              </Text>
            </Card>
          ) : (
            data.vitals.map((v) => (
              <VitalsCard
                key={v.id}
                vitals={v}
                onEdit={() =>
                  navigation.navigate('VitalsForm', { mode: 'edit', id: v.id })
                }
              />
            ))
          )}

          <Button
            label="+ Add vitals"
            variant="secondary"
            onPress={() =>
              navigation.navigate('VitalsForm', { mode: 'create', visitId: data.id })
            }
          />
        </View>

        {data.notes ? (
          <Card style={styles.section}>
            <Text style={styles.sectionTitle}>Notes</Text>
            <Text style={styles.body}>{data.notes}</Text>
          </Card>
        ) : null}

        <View style={styles.actions}>
          <Button
            label="Edit visit"
            onPress={() =>
              navigation.navigate('VisitForm', { mode: 'edit', id: data.id })
            }
          />
          <Button
            label="Delete visit"
            variant="danger"
            onPress={() => setConfirmDelete(true)}
          />
        </View>

        <Text style={styles.footer}>
          Last updated · {new Date(data.updated_at).toLocaleString()}
        </Text>
      </ScrollView>

      <ConfirmDialog
        visible={confirmDelete}
        title="Delete visit?"
        message="This visit and all its vitals will be archived. You can recover them later if needed."
        confirmLabel={deleting ? 'Deleting…' : 'Delete'}
        cancelLabel="Cancel"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </Screen>
  );
}

interface VitalsCardProps {
  vitals: Vitals;
  onEdit: () => void;
}

function VitalsCard({ vitals, onEdit }: VitalsCardProps) {
  return (
    <Card style={styles.vitalsCard}>
      <View style={styles.vitalsCardHeader}>
        <Text style={styles.vitalsTimestamp}>
          {formatDateTime(vitals.measured_at)}
        </Text>
        <Text style={styles.editLink} onPress={onEdit}>
          Edit
        </Text>
      </View>
      <BpRow systolic={vitals.systolic} diastolic={vitals.diastolic} />
      <VitalRow label="Pulse" metric="pulse" value={vitals.pulse} />
      <VitalRow
        label="Temperature"
        metric="temperature_c"
        value={vitals.temperature_c}
      />
      <VitalRow label="SpO₂" metric="spo2" value={vitals.spo2} />
      <VitalRow
        label="Respiratory rate"
        metric="respiratory_rate"
        value={vitals.respiratory_rate}
      />
      <VitalRow label="Weight" metric="weight_kg" value={vitals.weight_kg} />
      <VitalRow label="Height" metric="height_cm" value={vitals.height_cm} />
      {vitals.notes ? (
        <Text style={styles.vitalsNotes}>{vitals.notes}</Text>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  code: {
    ...typography.h2,
    color: colors.primary,
  },
  date: {
    ...typography.body,
    color: colors.textMuted,
  },
  section: {
    gap: spacing.xs,
  },
  sectionTitle: {
    ...typography.label,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  body: {
    ...typography.body,
    color: colors.text,
  },
  vitalsSection: {
    gap: spacing.md,
  },
  vitalsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  vitalsCount: {
    ...typography.caption,
    color: colors.textMuted,
  },
  vitalsCard: {
    gap: 0,
  },
  vitalsCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    marginBottom: spacing.xs,
  },
  vitalsTimestamp: {
    ...typography.bodyBold,
    color: colors.text,
  },
  editLink: {
    ...typography.label,
    color: colors.primary,
  },
  vitalsNotes: {
    ...typography.caption,
    color: colors.textMuted,
    paddingTop: spacing.sm,
    fontStyle: 'italic',
  },
  emptyText: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
  actions: {
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  footer: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.md,
  },
});

import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  Avatar,
  Button,
  Card,
  ConfirmDialog,
  DetailRow,
  ErrorState,
  LoadingState,
  Screen,
  VisitListItem,
} from '../components';
import { usePatient, useVisitsByPatient } from '../hooks';
import type { RootStackScreenProps } from '../navigation/types';
import { patientService, visitService } from '../services';
import { colors, spacing, typography } from '../theme';
import { ageFromDob } from '../utils/age';
import { formatDob } from '../utils/date';
import { logger } from '../utils/logger';

type Props = RootStackScreenProps<'PatientDetail'>;

const GENDER_LABEL: Record<'male' | 'female' | 'other', string> = {
  male: 'Male',
  female: 'Female',
  other: 'Other',
};

export function PatientDetailScreen({ navigation, route }: Props) {
  const { id } = route.params;
  const { data, status, error, refresh } = usePatient(id);
  const visits = useVisitsByPatient(id);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [quickVitalsBusy, setQuickVitalsBusy] = useState(false);

  if (status === 'loading' || status === 'idle') return <LoadingState />;
  if (status === 'error' && error)
    return <ErrorState message={error.message} onRetry={refresh} />;
  if (status === 'not_found' || !data)
    return (
      <ErrorState
        title="Patient not found"
        message="This patient may have been deleted."
        onRetry={() => navigation.goBack()}
        retryLabel="Go back"
      />
    );

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await patientService.softDeletePatient(data.id);
      setConfirmDelete(false);
      navigation.goBack();
    } catch (err) {
      const e = err instanceof Error ? err : new Error(String(err));
      logger.error('delete patient failed', e.message);
    } finally {
      setDeleting(false);
    }
  };

  const handleQuickVitals = async () => {
    setQuickVitalsBusy(true);
    try {
      const visit = await visitService.createQuickVitalsVisit(data.id);
      navigation.navigate('VitalsForm', { mode: 'create', visitId: visit.id });
    } catch (err) {
      const e = err instanceof Error ? err : new Error(String(err));
      logger.error('quick vitals failed', e.message);
    } finally {
      setQuickVitalsBusy(false);
    }
  };

  return (
    <Screen padded={false}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Avatar name={data.full_name} size={64} />
          <View style={styles.headerText}>
            <Text style={styles.name}>{data.full_name}</Text>
            <Text style={styles.meta}>
              {data.code ?? '—'} · {GENDER_LABEL[data.gender]} · {ageFromDob(data.dob)}
            </Text>
          </View>
        </View>

        <Card style={styles.card}>
          <DetailRow label="Patient code" value={data.code} />
          <DetailRow label="Gender" value={GENDER_LABEL[data.gender]} />
          <DetailRow label="Date of birth" value={formatDob(data.dob)} />
          <DetailRow label="Phone" value={data.phone} />
          <DetailRow label="Address" value={data.address} />
        </Card>

        <View style={styles.visitsSection}>
          <Text style={styles.sectionTitle}>Visits</Text>
          {visits.status === 'loading' && visits.data.length === 0 ? (
            <Card>
              <Text style={styles.placeholderText}>Loading visits…</Text>
            </Card>
          ) : visits.status === 'error' && visits.error ? (
            <Card>
              <Text style={[styles.placeholderText, { color: colors.danger }]}>
                {visits.error.message}
              </Text>
            </Card>
          ) : visits.data.length === 0 ? (
            <Card>
              <Text style={styles.placeholderText}>
                No visits yet. Start with a new visit or quick vitals below.
              </Text>
            </Card>
          ) : (
            <Card style={styles.visitsCard}>
              {visits.data.map((v) => (
                <VisitListItem
                  key={v.id}
                  visit={v}
                  onPress={() =>
                    navigation.navigate('VisitDetail', { id: v.id })
                  }
                />
              ))}
            </Card>
          )}

          <View style={styles.visitActions}>
            <Button
              label="New visit"
              style={styles.visitActionButton}
              onPress={() =>
                navigation.navigate('VisitForm', {
                  mode: 'create',
                  patientId: data.id,
                })
              }
            />
            <Button
              label="Quick vitals"
              variant="secondary"
              loading={quickVitalsBusy}
              style={styles.visitActionButton}
              onPress={handleQuickVitals}
            />
          </View>
        </View>

        <View style={styles.patientActions}>
          <Button
            label="Edit patient"
            variant="secondary"
            onPress={() =>
              navigation.navigate('PatientForm', { mode: 'edit', id: data.id })
            }
          />
          <Button
            label="Delete patient"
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
        title="Delete patient?"
        message={`"${data.full_name}" will be archived. You can recover it later if needed.`}
        confirmLabel={deleting ? 'Deleting…' : 'Delete'}
        cancelLabel="Cancel"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </Screen>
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
    alignItems: 'center',
    gap: spacing.md,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  name: {
    ...typography.h2,
    color: colors.text,
  },
  meta: {
    ...typography.body,
    color: colors.textMuted,
  },
  card: {
    gap: 0,
  },
  sectionTitle: {
    ...typography.label,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },
  visitsSection: {
    gap: spacing.md,
  },
  visitsCard: {
    padding: 0,
  },
  placeholderText: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
  visitActions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  visitActionButton: {
    flex: 1,
  },
  patientActions: {
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  footer: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.md,
  },
});

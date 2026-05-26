import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import {
  Button,
  DateField,
  ErrorState,
  Input,
  LoadingState,
  Screen,
} from '../components';
import { visitService } from '../services';
import type { RootStackScreenProps } from '../navigation/types';
import { colors, spacing } from '../theme';
import { nowIso } from '../utils/date';
import { logger } from '../utils/logger';

type Props = RootStackScreenProps<'VisitForm'>;

interface FormState {
  visit_date: string;
  chief_complaint: string;
  notes: string;
}

const EMPTY: FormState = {
  visit_date: nowIso(),
  chief_complaint: '',
  notes: '',
};

export function VisitFormScreen({ navigation, route }: Props) {
  const params = route.params;
  const isEdit = params.mode === 'edit';
  const visitId = isEdit ? params.id : null;
  const patientId = !isEdit ? params.patientId : null;

  const [values, setValues] = useState<FormState>(EMPTY);
  const [dateError, setDateError] = useState<string | undefined>();
  const [loadStatus, setLoadStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>(
    isEdit ? 'loading' : 'ready'
  );
  const [loadError, setLoadError] = useState<Error | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    navigation.setOptions({ title: isEdit ? 'Edit visit' : 'New visit' });
  }, [navigation, isEdit]);

  useEffect(() => {
    if (!visitId) return;
    let cancelled = false;
    visitService
      .getVisitById(visitId)
      .then((v) => {
        if (cancelled) return;
        if (!v) {
          setLoadError(new Error('Visit not found'));
          setLoadStatus('error');
          return;
        }
        setValues({
          visit_date: v.visit_date,
          chief_complaint: v.chief_complaint ?? '',
          notes: v.notes ?? '',
        });
        setLoadStatus('ready');
      })
      .catch((err) => {
        if (cancelled) return;
        const e = err instanceof Error ? err : new Error(String(err));
        logger.error('load visit failed', e.message);
        setLoadError(e);
        setLoadStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [visitId]);

  const handleSubmit = async () => {
    if (new Date(values.visit_date).getTime() > Date.now()) {
      setDateError('Visit date cannot be in the future');
      return;
    }
    setDateError(undefined);
    setSaving(true);
    try {
      if (isEdit && visitId) {
        await visitService.updateVisit(visitId, {
          visit_date: values.visit_date,
          chief_complaint: values.chief_complaint.trim() || null,
          notes: values.notes.trim() || null,
        });
      } else if (patientId) {
        await visitService.createVisit({
          patient_id: patientId,
          visit_date: values.visit_date,
          chief_complaint: values.chief_complaint.trim() || null,
          notes: values.notes.trim() || null,
        });
      }
      navigation.goBack();
    } catch (err) {
      const e = err instanceof Error ? err : new Error(String(err));
      logger.error('save visit failed', e.message);
      setLoadError(e);
    } finally {
      setSaving(false);
    }
  };

  if (loadStatus === 'loading') return <LoadingState label="Loading visit…" />;
  if (loadStatus === 'error' && loadError)
    return (
      <ErrorState
        message={loadError.message}
        onRetry={() => navigation.goBack()}
        retryLabel="Go back"
      />
    );

  return (
    <Screen padded={false}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <DateField
          label="Visit date"
          value={values.visit_date}
          onChange={(d) => setValues((p) => ({ ...p, visit_date: d ?? nowIso() }))}
          error={dateError}
        />
        <Input
          label="Chief complaint"
          value={values.chief_complaint}
          onChangeText={(text) =>
            setValues((p) => ({ ...p, chief_complaint: text }))
          }
          placeholder="e.g. Headache, fever for 2 days"
          multiline
          numberOfLines={2}
        />
        <Input
          label="Notes"
          value={values.notes}
          onChangeText={(text) => setValues((p) => ({ ...p, notes: text }))}
          placeholder="History, plan, anything else worth recording"
          multiline
          numberOfLines={4}
        />
        <View style={styles.submitRow}>
          <Button
            label={isEdit ? 'Save changes' : 'Save visit'}
            onPress={handleSubmit}
            loading={saving}
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    backgroundColor: colors.background,
  },
  submitRow: {
    marginTop: spacing.sm,
  },
});

import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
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
import { colors, spacing, typography } from '../theme';
import { nowIso } from '../utils/date';
import { logger } from '../utils/logger';

type Props = RootStackScreenProps<'VitalsForm'>;

interface FormState {
  measured_at: string;
  systolic: string;
  diastolic: string;
  pulse: string;
  temperature_c: string;
  spo2: string;
  respiratory_rate: string;
  weight_kg: string;
  height_cm: string;
  notes: string;
}

const EMPTY: FormState = {
  measured_at: nowIso(),
  systolic: '',
  diastolic: '',
  pulse: '',
  temperature_c: '',
  spo2: '',
  respiratory_rate: '',
  weight_kg: '',
  height_cm: '',
  notes: '',
};

type NumericField =
  | 'systolic'
  | 'diastolic'
  | 'pulse'
  | 'temperature_c'
  | 'spo2'
  | 'respiratory_rate'
  | 'weight_kg'
  | 'height_cm';

const MAX_VALUES: Record<NumericField, number> = {
  systolic: 260,
  diastolic: 200,
  pulse: 250,
  temperature_c: 45,
  spo2: 100,
  respiratory_rate: 80,
  weight_kg: 400,
  height_cm: 260,
};

function parseNumber(input: string): number | null {
  if (!input.trim()) return null;
  const n = Number(input);
  if (!Number.isFinite(n)) return null;
  return n;
}

export function VitalsFormScreen({ navigation, route }: Props) {
  const params = route.params;
  const isEdit = params.mode === 'edit';
  const vitalsId = isEdit ? params.id : null;
  const visitId = !isEdit ? params.visitId : null;

  const [values, setValues] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<NumericField, string>>>({});
  const [loadStatus, setLoadStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>(
    isEdit ? 'loading' : 'ready'
  );
  const [loadError, setLoadError] = useState<Error | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    navigation.setOptions({ title: isEdit ? 'Edit vitals' : 'New vitals' });
  }, [navigation, isEdit]);

  useEffect(() => {
    if (!vitalsId) return;
    let cancelled = false;
    visitService
      .getVitalsById(vitalsId)
      .then((row) => {
        if (cancelled) return;
        if (!row) {
          setLoadError(new Error('Vitals not found'));
          setLoadStatus('error');
          return;
        }
        setValues({
          measured_at: row.measured_at,
          systolic: row.systolic?.toString() ?? '',
          diastolic: row.diastolic?.toString() ?? '',
          pulse: row.pulse?.toString() ?? '',
          temperature_c: row.temperature_c?.toString() ?? '',
          spo2: row.spo2?.toString() ?? '',
          respiratory_rate: row.respiratory_rate?.toString() ?? '',
          weight_kg: row.weight_kg?.toString() ?? '',
          height_cm: row.height_cm?.toString() ?? '',
          notes: row.notes ?? '',
        });
        setLoadStatus('ready');
      })
      .catch((err) => {
        if (cancelled) return;
        const e = err instanceof Error ? err : new Error(String(err));
        logger.error('load vitals failed', e.message);
        setLoadError(e);
        setLoadStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [vitalsId]);

  const validateAndCollect = () => {
    const nextErrors: Partial<Record<NumericField, string>> = {};
    const collected: Record<NumericField, number | null> = {
      systolic: null,
      diastolic: null,
      pulse: null,
      temperature_c: null,
      spo2: null,
      respiratory_rate: null,
      weight_kg: null,
      height_cm: null,
    };

    (Object.keys(MAX_VALUES) as NumericField[]).forEach((field) => {
      const raw = values[field];
      if (!raw.trim()) {
        collected[field] = null;
        return;
      }
      const n = parseNumber(raw);
      if (n === null) {
        nextErrors[field] = 'Enter a valid number';
        return;
      }
      if (n <= 0) {
        nextErrors[field] = 'Must be greater than 0';
        return;
      }
      if (n > MAX_VALUES[field]) {
        nextErrors[field] = `Looks too high (max ${MAX_VALUES[field]})`;
        return;
      }
      collected[field] = n;
    });

    return { errors: nextErrors, collected };
  };

  const handleSubmit = async () => {
    const { errors: nextErrors, collected } = validateAndCollect();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      if (isEdit && vitalsId) {
        await visitService.updateVitals(vitalsId, {
          measured_at: values.measured_at,
          ...collected,
          notes: values.notes.trim() || null,
        });
      } else if (visitId) {
        await visitService.createVitals({
          visit_id: visitId,
          measured_at: values.measured_at,
          ...collected,
          notes: values.notes.trim() || null,
        });
      }
      navigation.goBack();
    } catch (err) {
      const e = err instanceof Error ? err : new Error(String(err));
      logger.error('save vitals failed', e.message);
      setLoadError(e);
    } finally {
      setSaving(false);
    }
  };

  if (loadStatus === 'loading') return <LoadingState label="Loading vitals…" />;
  if (loadStatus === 'error' && loadError)
    return (
      <ErrorState
        message={loadError.message}
        onRetry={() => navigation.goBack()}
        retryLabel="Go back"
      />
    );

  const renderNumericField = (
    field: NumericField,
    label: string,
    placeholder: string
  ) => (
    <Input
      key={field}
      label={label}
      value={values[field]}
      onChangeText={(text) => setValues((p) => ({ ...p, [field]: text }))}
      error={errors[field]}
      placeholder={placeholder}
      keyboardType="numeric"
    />
  );

  return (
    <Screen padded={false}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <DateField
          label="Measured at"
          value={values.measured_at}
          onChange={(d) => setValues((p) => ({ ...p, measured_at: d ?? nowIso() }))}
        />

        <Text style={styles.sectionTitle}>Blood pressure</Text>
        <View style={styles.row}>
          <View style={styles.col}>
            {renderNumericField('systolic', 'Systolic (mmHg)', '120')}
          </View>
          <View style={styles.col}>
            {renderNumericField('diastolic', 'Diastolic (mmHg)', '80')}
          </View>
        </View>

        <Text style={styles.sectionTitle}>Other vitals</Text>
        {renderNumericField('pulse', 'Pulse (bpm)', '72')}
        {renderNumericField('temperature_c', 'Temperature (°C)', '36.8')}
        {renderNumericField('spo2', 'SpO₂ (%)', '98')}
        {renderNumericField('respiratory_rate', 'Respiratory rate (/min)', '16')}

        <Text style={styles.sectionTitle}>Anthropometry</Text>
        <View style={styles.row}>
          <View style={styles.col}>
            {renderNumericField('weight_kg', 'Weight (kg)', '70')}
          </View>
          <View style={styles.col}>
            {renderNumericField('height_cm', 'Height (cm)', '170')}
          </View>
        </View>

        <Input
          label="Notes"
          value={values.notes}
          onChangeText={(text) => setValues((p) => ({ ...p, notes: text }))}
          placeholder="Optional"
          multiline
          numberOfLines={3}
        />

        <View style={styles.submitRow}>
          <Button
            label={isEdit ? 'Save changes' : 'Save vitals'}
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
  sectionTitle: {
    ...typography.label,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  col: {
    flex: 1,
  },
  submitRow: {
    marginTop: spacing.sm,
  },
});

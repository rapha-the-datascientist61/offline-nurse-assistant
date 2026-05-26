import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import {
  Button,
  ConfirmDialog,
  DateField,
  ErrorState,
  GenderPicker,
  Input,
  LoadingState,
  Screen,
} from '../components';
import { patientService } from '../services';
import type { RootStackScreenProps } from '../navigation/types';
import { colors, spacing } from '../theme';
import type { Gender } from '../types';
import { logger } from '../utils/logger';
import { type FieldErrors, validatePatientForm } from '../utils/validate';

type Props = RootStackScreenProps<'PatientForm'>;

interface FormState {
  full_name: string;
  gender: Gender | '';
  dob: string | null;
  phone: string | null;
  address: string | null;
}

const EMPTY: FormState = {
  full_name: '',
  gender: '',
  dob: null,
  phone: null,
  address: null,
};

export function PatientFormScreen({ navigation, route }: Props) {
  const params = route.params;
  const isEdit = params.mode === 'edit';
  const patientId = isEdit ? params.id : null;

  const [values, setValues] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [loadStatus, setLoadStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>(
    isEdit ? 'loading' : 'ready'
  );
  const [loadError, setLoadError] = useState<Error | null>(null);
  const [saving, setSaving] = useState(false);
  const [dupVisible, setDupVisible] = useState(false);

  useEffect(() => {
    navigation.setOptions({ title: isEdit ? 'Edit patient' : 'New patient' });
  }, [navigation, isEdit]);

  useEffect(() => {
    if (!patientId) return;
    let cancelled = false;
    patientService
      .getPatientById(patientId)
      .then((p) => {
        if (cancelled) return;
        if (!p) {
          setLoadError(new Error('Patient not found'));
          setLoadStatus('error');
          return;
        }
        setValues({
          full_name: p.full_name,
          gender: p.gender,
          dob: p.dob,
          phone: p.phone,
          address: p.address,
        });
        setLoadStatus('ready');
      })
      .catch((err) => {
        if (cancelled) return;
        const e = err instanceof Error ? err : new Error(String(err));
        logger.error('load patient failed', e.message);
        setLoadError(e);
        setLoadStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [patientId]);

  const updateField = <K extends keyof FormState>(key: K, next: FormState[K]) => {
    setValues((prev) => ({ ...prev, [key]: next }));
    if (errors[key]) {
      setErrors((prev) => {
        const { [key]: _removed, ...rest } = prev;
        return rest;
      });
    }
  };

  const performSave = async () => {
    setSaving(true);
    try {
      if (!values.gender) return; // already covered by validation
      const payload = {
        full_name: values.full_name.trim(),
        gender: values.gender,
        dob: values.dob,
        phone: values.phone?.trim() || null,
        address: values.address?.trim() || null,
      };
      if (isEdit && patientId) {
        await patientService.updatePatient(patientId, payload);
        navigation.goBack();
      } else {
        await patientService.createPatient(payload);
        navigation.goBack();
      }
    } catch (err) {
      const e = err instanceof Error ? err : new Error(String(err));
      logger.error('save patient failed', e.message);
      setLoadError(e);
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async () => {
    const result = validatePatientForm(values);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});

    if (!isEdit) {
      const existing = await patientService.findByName(values.full_name.trim());
      if (existing.length > 0) {
        setDupVisible(true);
        return;
      }
    }
    await performSave();
  };

  if (loadStatus === 'loading') return <LoadingState label="Loading patient…" />;
  if (loadStatus === 'error' && loadError)
    return <ErrorState message={loadError.message} onRetry={() => navigation.goBack()} retryLabel="Go back" />;

  return (
    <Screen padded={false}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Input
          label="Full name"
          value={values.full_name}
          onChangeText={(text) => updateField('full_name', text)}
          error={errors.full_name}
          placeholder="e.g. Jane Doe"
          autoCapitalize="words"
        />
        <GenderPicker
          value={values.gender}
          onChange={(g) => updateField('gender', g)}
          error={errors.gender}
        />
        <DateField
          label="Date of birth"
          value={values.dob}
          onChange={(d) => updateField('dob', d)}
          error={errors.dob}
        />
        <Input
          label="Phone"
          value={values.phone ?? ''}
          onChangeText={(text) => updateField('phone', text)}
          error={errors.phone}
          keyboardType="phone-pad"
          placeholder="optional"
        />
        <Input
          label="Address"
          value={values.address ?? ''}
          onChangeText={(text) => updateField('address', text)}
          error={errors.address}
          multiline
          numberOfLines={3}
          placeholder="optional"
        />

        <View style={styles.submitRow}>
          <Button
            label={isEdit ? 'Save changes' : 'Save patient'}
            onPress={handleSubmit}
            loading={saving}
          />
        </View>
      </ScrollView>

      <ConfirmDialog
        visible={dupVisible}
        title="Duplicate name"
        message={`A patient named "${values.full_name.trim()}" already exists. Add another with the same name?`}
        confirmLabel="Add anyway"
        cancelLabel="Cancel"
        onConfirm={async () => {
          setDupVisible(false);
          await performSave();
        }}
        onCancel={() => setDupVisible(false)}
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
  submitRow: {
    marginTop: spacing.sm,
  },
});

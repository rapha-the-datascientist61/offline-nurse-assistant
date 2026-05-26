import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { colors, radius, spacing, typography, minTouchTarget } from '../theme';
import { formatDob } from '../utils/date';

interface DateFieldProps {
  label: string;
  value: string | null;          // ISO string or null
  onChange: (next: string | null) => void;
  error?: string;
  maximumDate?: Date;
}

export function DateField({ label, value, onChange, error, maximumDate }: DateFieldProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const currentDate = value ? new Date(value) : new Date(2000, 0, 1);

  const handleChange = (event: DateTimePickerEvent, selected?: Date) => {
    // On Android the dialog is auto-dismissed.
    if (Platform.OS === 'android') setPickerOpen(false);

    if (event.type === 'dismissed') return;
    if (selected) {
      onChange(selected.toISOString());
    }
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        onPress={() => setPickerOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}, currently ${value ? formatDob(value) : 'not set'}`}
        style={[styles.field, error ? styles.fieldError : null]}
      >
        <Text style={value ? styles.value : styles.placeholder}>
          {value ? formatDob(value) : 'Tap to select'}
        </Text>
        {value ? (
          <Pressable onPress={() => onChange(null)} hitSlop={12}>
            <Text style={styles.clear}>✕</Text>
          </Pressable>
        ) : null}
      </Pressable>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      {pickerOpen ? (
        <DateTimePicker
          value={currentDate}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          maximumDate={maximumDate ?? new Date()}
          onChange={handleChange}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.xs,
  },
  label: {
    ...typography.label,
    color: colors.text,
  },
  field: {
    minHeight: minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  fieldError: {
    borderColor: colors.danger,
  },
  value: {
    ...typography.body,
    color: colors.text,
  },
  placeholder: {
    ...typography.body,
    color: colors.textMuted,
  },
  clear: {
    ...typography.bodyBold,
    color: colors.textMuted,
    paddingHorizontal: spacing.xs,
  },
  errorText: {
    ...typography.caption,
    color: colors.danger,
  },
});

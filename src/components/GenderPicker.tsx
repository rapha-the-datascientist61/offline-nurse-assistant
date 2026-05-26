import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography, minTouchTarget } from '../theme';
import type { Gender } from '../types';

interface GenderPickerProps {
  value: Gender | '';
  onChange: (next: Gender) => void;
  error?: string;
}

const OPTIONS: { value: Gender; label: string }[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
];

export function GenderPicker({ value, onChange, error }: GenderPickerProps) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>Gender</Text>
      <View style={[styles.row, error ? styles.rowError : null]}>
        {OPTIONS.map((opt) => {
          const active = value === opt.value;
          return (
            <Pressable
              key={opt.value}
              onPress={() => onChange(opt.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              accessibilityLabel={opt.label}
              style={[styles.option, active && styles.optionActive]}
            >
              <Text style={[styles.optionLabel, active && styles.optionLabelActive]}>
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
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
  row: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  rowError: {
    borderColor: colors.danger,
  },
  option: {
    flex: 1,
    minHeight: minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  optionActive: {
    backgroundColor: colors.primary,
  },
  optionLabel: {
    ...typography.bodyBold,
    color: colors.text,
  },
  optionLabelActive: {
    color: colors.textInverse,
  },
  errorText: {
    ...typography.caption,
    color: colors.danger,
  },
});

import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, radius, typography } from '../theme';

interface FABProps {
  onPress: () => void;
  label?: string;
  accessibilityLabel: string;
}

export function FAB({ onPress, label = '+', accessibilityLabel }: FABProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.fab, pressed && styles.pressed]}
    >
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const SIZE = 56;

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: SIZE,
    height: SIZE,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 6,
    elevation: 6,
  },
  pressed: {
    opacity: 0.85,
  },
  label: {
    ...typography.h1,
    color: colors.textInverse,
    lineHeight: 32,
  },
});

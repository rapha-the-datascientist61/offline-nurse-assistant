import { StyleSheet, View, type ViewStyle } from 'react-native';
import { colors } from '../theme';
import type { SyncStatus } from '../types';

interface SyncDotProps {
  status: SyncStatus;
  style?: ViewStyle;
}

export function SyncDot({ status, style }: SyncDotProps) {
  if (status === 'synced') return null;

  const backgroundColor = status === 'failed' ? colors.danger : colors.warning;

  return (
    <View
      style={[styles.dot, { backgroundColor }, style]}
      accessibilityLabel={status === 'failed' ? 'Sync failed' : 'Pending sync'}
    />
  );
}

const styles = StyleSheet.create({
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});

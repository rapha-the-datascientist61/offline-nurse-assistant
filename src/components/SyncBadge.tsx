import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';
import { colors, radius, spacing, typography } from '../theme';
import { useSync } from '../sync';

export function SyncBadge() {
  const { state, sync, refreshCounts } = useSync();

  // Re-read pending/failed counts whenever the screen this badge is on
  // gets focused — so writes elsewhere (form saves, deletes) show up.
  useFocusEffect(
    useCallback(() => {
      void refreshCounts();
    }, [refreshCounts])
  );

  const isSyncing = state.kind === 'syncing';

  let dotColor: string | null = null;
  let label = '';

  if (state.kind === 'syncing') {
    label = 'Syncing…';
  } else if (state.kind === 'error') {
    dotColor = colors.danger;
    label = state.failed > 0 ? `${state.failed} failed` : 'Sync failed';
  } else if (state.failed > 0) {
    dotColor = colors.danger;
    label = `${state.failed} failed`;
  } else if (state.pending > 0) {
    dotColor = colors.warning;
    label = `${state.pending} pending`;
  } else {
    dotColor = colors.success;
    label = 'Synced';
  }

  return (
    <Pressable
      onPress={() => {
        if (!isSyncing) void sync();
      }}
      disabled={isSyncing}
      accessibilityRole="button"
      accessibilityLabel={`Sync status: ${label}. Tap to sync now.`}
      style={({ pressed }) => [
        styles.badge,
        pressed && !isSyncing && styles.badgePressed,
      ]}
    >
      {isSyncing ? (
        <ActivityIndicator color={colors.textInverse} size="small" />
      ) : dotColor ? (
        <View style={[styles.dot, { backgroundColor: dotColor }]} />
      ) : null}
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    height: 32,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.18)',
    marginRight: spacing.xs,
  },
  badgePressed: {
    opacity: 0.7,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  label: {
    ...typography.caption,
    color: colors.textInverse,
    fontWeight: '600',
  },
});

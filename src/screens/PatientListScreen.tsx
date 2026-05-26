import { useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import {
  Avatar,
  EmptyState,
  ErrorState,
  FAB,
  LoadingState,
  Screen,
  SearchBar,
  SyncDot,
} from '../components';
import { useDebouncedValue, usePatients } from '../hooks';
import type { RootStackScreenProps } from '../navigation/types';
import { colors, radius, spacing, typography } from '../theme';
import type { Patient, PatientSortBy } from '../types';
import { ageFromDob } from '../utils/age';

type Props = RootStackScreenProps<'Patients'>;

const GENDER_LABEL: Record<Patient['gender'], string> = {
  male: 'M',
  female: 'F',
  other: '—',
};

export function PatientListScreen({ navigation }: Props) {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<PatientSortBy>('name');
  const debouncedSearch = useDebouncedValue(search, 250);

  const { data, status, error, refresh } = usePatients({
    query: debouncedSearch,
    sortBy,
  });

  const isEmpty = data.length === 0;
  const isSearching = debouncedSearch.trim().length > 0;

  return (
    <Screen padded={false}>
      <View style={styles.toolbar}>
        <SearchBar value={search} onChangeText={setSearch} />
        <View style={styles.sortRow}>
          <SortPill
            label="A–Z"
            active={sortBy === 'name'}
            onPress={() => setSortBy('name')}
          />
          <SortPill
            label="Recent"
            active={sortBy === 'recent'}
            onPress={() => setSortBy('recent')}
          />
        </View>
      </View>

      {status === 'error' && error ? (
        <ErrorState message={error.message} onRetry={refresh} />
      ) : status === 'loading' && isEmpty ? (
        <LoadingState label="Loading patients…" />
      ) : isEmpty ? (
        <EmptyState
          icon={isSearching ? '⌕' : '+'}
          title={isSearching ? 'No matches' : 'No patients yet'}
          hint={
            isSearching
              ? `Nothing matches "${debouncedSearch.trim()}". Try a different name.`
              : 'Tap the + button to register the first patient.'
          }
        />
      ) : (
        <FlatList
          data={data}
          keyExtractor={(p) => p.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={status === 'loading'}
              onRefresh={refresh}
              tintColor={colors.primary}
            />
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => navigation.navigate('PatientDetail', { id: item.id })}
              accessibilityRole="button"
              accessibilityLabel={`Open ${item.full_name}`}
              style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            >
              <View style={styles.avatarWrap}>
                <Avatar name={item.full_name} />
                <SyncDot status={item.sync_status} style={styles.avatarDot} />
              </View>
              <View style={styles.rowText}>
                <Text style={styles.name}>{item.full_name}</Text>
                <Text style={styles.meta}>
                  {item.code ?? '—'} · {ageFromDob(item.dob)} · {GENDER_LABEL[item.gender]}
                </Text>
              </View>
            </Pressable>
          )}
        />
      )}

      <FAB
        accessibilityLabel="Add patient"
        onPress={() => navigation.navigate('PatientForm', { mode: 'create' })}
      />
    </Screen>
  );
}

interface SortPillProps {
  label: string;
  active: boolean;
  onPress: () => void;
}

function SortPill({ label, active, onPress }: SortPillProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[styles.pill, active && styles.pillActive]}
    >
      <Text style={[styles.pillLabel, active && styles.pillLabelActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  toolbar: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.md,
    backgroundColor: colors.background,
  },
  sortRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  pill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  pillLabel: {
    ...typography.label,
    color: colors.text,
  },
  pillLabelActive: {
    color: colors.textInverse,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxxl * 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowPressed: {
    backgroundColor: colors.border,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatarDot: {
    position: 'absolute',
    top: -1,
    right: -1,
    borderWidth: 2,
    borderColor: colors.background,
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  name: {
    ...typography.bodyBold,
    color: colors.text,
  },
  meta: {
    ...typography.caption,
    color: colors.textMuted,
  },
});

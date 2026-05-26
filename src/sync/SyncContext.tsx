import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { syncService } from '../services';
import type { SyncState, SyncProgress } from '../types';
import { logger } from '../utils/logger';
import { runSync } from './syncEngine';

interface SyncContextValue {
  state: SyncState;
  sync: () => Promise<void>;
  refreshCounts: () => Promise<void>;
}

const SyncContext = createContext<SyncContextValue | null>(null);

const initialState: SyncState = {
  kind: 'idle',
  pending: 0,
  failed: 0,
  lastSyncedAt: null,
};

export function SyncProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SyncState>(initialState);
  // Prevent concurrent sync runs (e.g., user double-taps the badge).
  const runningRef = useRef(false);

  const refreshCounts = useCallback(async () => {
    try {
      const [counts, lastSyncedAt] = await Promise.all([
        syncService.getCounts(),
        syncService.getLastSyncedAt(),
      ]);
      setState((prev) =>
        prev.kind === 'syncing'
          ? { ...prev, pending: counts.pending, failed: counts.failed }
          : {
              kind: 'idle',
              pending: counts.pending,
              failed: counts.failed,
              lastSyncedAt,
            }
      );
    } catch (err) {
      logger.error('[sync] refreshCounts failed', err);
    }
  }, []);

  const sync = useCallback(async () => {
    if (runningRef.current) return;
    runningRef.current = true;

    const counts = await syncService.getCounts().catch(() => ({ pending: 0, failed: 0 }));
    setState({
      kind: 'syncing',
      pending: counts.pending,
      failed: counts.failed,
      progress: null,
    });

    const onProgress = (progress: SyncProgress) => {
      setState((prev) =>
        prev.kind === 'syncing' ? { ...prev, progress } : prev
      );
    };

    try {
      const report = await runSync(onProgress);
      const after = await syncService.getCounts();
      const allFailed =
        report.patients.some((o) => o.result === 'failed') ||
        report.visits.some((o) => o.result === 'failed') ||
        report.vitals.some((o) => o.result === 'failed');

      if (allFailed) {
        setState({
          kind: 'error',
          pending: after.pending,
          failed: after.failed,
          message: 'Some records failed to sync. Tap to retry.',
        });
      } else {
        setState({
          kind: 'success',
          pending: after.pending,
          failed: after.failed,
          lastSyncedAt: report.finishedAt,
        });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      logger.error('[sync] run failed', message);
      const after = await syncService.getCounts().catch(() => ({ pending: 0, failed: 0 }));
      setState({
        kind: 'error',
        pending: after.pending,
        failed: after.failed,
        message,
      });
    } finally {
      runningRef.current = false;
    }
  }, []);

  // Initial mount: load counts + last-synced time so the badge is accurate.
  useEffect(() => {
    refreshCounts();
  }, [refreshCounts]);

  const value = useMemo<SyncContextValue>(
    () => ({ state, sync, refreshCounts }),
    [state, sync, refreshCounts]
  );

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSync(): SyncContextValue {
  const ctx = useContext(SyncContext);
  if (!ctx) {
    throw new Error('useSync must be used inside <SyncProvider>');
  }
  return ctx;
}

export type SyncTable = 'patients' | 'visits' | 'vitals';

export interface SyncCounts {
  pending: number;
  failed: number;
}

export interface SyncProgress {
  table: SyncTable;
  done: number;
  total: number;
}

export type RowOutcome =
  | { id: string; result: 'synced' }
  | { id: string; result: 'pulled' }
  | { id: string; result: 'failed'; error: string };

export interface SyncRunReport {
  patients: RowOutcome[];
  visits: RowOutcome[];
  vitals: RowOutcome[];
  startedAt: string;
  finishedAt: string;
}

export type SyncState =
  | { kind: 'idle'; pending: number; failed: number; lastSyncedAt: string | null }
  | { kind: 'syncing'; pending: number; failed: number; progress: SyncProgress | null }
  | { kind: 'success'; pending: number; failed: number; lastSyncedAt: string }
  | { kind: 'error'; pending: number; failed: number; message: string };

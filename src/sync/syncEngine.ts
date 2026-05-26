import { syncService } from '../services';
import type {
  Patient,
  Visit,
  Vitals,
  RowOutcome,
  SyncProgress,
  SyncRunReport,
  SyncTable,
} from '../types';
import { logger } from '../utils/logger';
import { nowIso } from '../utils/date';
import { request } from './syncClient';

type Syncable = Patient | Visit | Vitals;

type ApplyRemote<T extends Syncable> = (row: T) => Promise<void>;

export type ProgressCallback = (progress: SyncProgress) => void;

export async function runSync(
  onProgress?: ProgressCallback
): Promise<SyncRunReport> {
  const startedAt = nowIso();
  logger.info('[sync] starting run');

  const [patientRows, visitRows, vitalsRows] = await Promise.all([
    syncService.listPendingPatients(),
    syncService.listPendingVisits(),
    syncService.listPendingVitals(),
  ]);

  const patients = await pushTable<Patient>(
    'patients',
    patientRows,
    syncService.applyRemotePatient,
    onProgress
  );
  const visits = await pushTable<Visit>(
    'visits',
    visitRows,
    syncService.applyRemoteVisit,
    onProgress
  );
  const vitals = await pushTable<Vitals>(
    'vitals',
    vitalsRows,
    syncService.applyRemoteVitals,
    onProgress
  );

  const finishedAt = nowIso();
  await syncService.setLastSyncedAt(finishedAt);

  logger.info(
    `[sync] done — patients ${summarise(patients)}, ` +
      `visits ${summarise(visits)}, vitals ${summarise(vitals)}`
  );

  return { patients, visits, vitals, startedAt, finishedAt };
}

async function pushTable<T extends Syncable>(
  table: SyncTable,
  rows: T[],
  applyRemote: ApplyRemote<T>,
  onProgress?: ProgressCallback
): Promise<RowOutcome[]> {
  const outcomes: RowOutcome[] = [];
  const total = rows.length;

  if (total > 0) onProgress?.({ table, done: 0, total });

  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i]!;
    try {
      const server = await request<T>('GET', `/${table}/${row.id}`);

      if (server === null) {
        // Not on server yet — create it (id is included in body).
        await request<T>('POST', `/${table}`, row);
        await syncService.markSynced(table, row.id);
        outcomes.push({ id: row.id, result: 'synced' });
      } else if (isNewer(server.updated_at, row.updated_at)) {
        // Server is newer — pull it down. LWW.
        await applyRemote(server);
        outcomes.push({ id: row.id, result: 'pulled' });
      } else {
        // We're newer (or tied) — push our version.
        await request<T>('PUT', `/${table}/${row.id}`, row);
        await syncService.markSynced(table, row.id);
        outcomes.push({ id: row.id, result: 'synced' });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      logger.error(`[sync] ${table}/${row.id} failed:`, message);
      try {
        await syncService.markFailed(table, row.id);
      } catch (markErr) {
        logger.error(`[sync] also failed to mark ${table}/${row.id}:`, markErr);
      }
      outcomes.push({ id: row.id, result: 'failed', error: message });
    }

    onProgress?.({ table, done: i + 1, total });
  }

  return outcomes;
}

function isNewer(a: string, b: string): boolean {
  // ISO-8601 strings sort lexicographically the same as chronologically,
  // so a plain `>` is correct here.
  return a > b;
}

function summarise(outcomes: RowOutcome[]): string {
  if (outcomes.length === 0) return '0';
  const synced = outcomes.filter((o) => o.result === 'synced').length;
  const pulled = outcomes.filter((o) => o.result === 'pulled').length;
  const failed = outcomes.filter((o) => o.result === 'failed').length;
  return `${synced} synced / ${pulled} pulled / ${failed} failed`;
}

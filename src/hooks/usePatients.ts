import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { patientService } from '../services';
import type { ListPatientsOptions, Patient } from '../types';
import { logger } from '../utils/logger';

type Status = 'idle' | 'loading' | 'ready' | 'error';

interface UsePatientsResult {
  data: Patient[];
  status: Status;
  error: Error | null;
  refresh: () => Promise<void>;
}

export function usePatients(opts: ListPatientsOptions): UsePatientsResult {
  const { query, sortBy } = opts;
  const [data, setData] = useState<Patient[]>([]);
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<Error | null>(null);

  const load = useCallback(async () => {
    setStatus((s) => (s === 'ready' ? 'ready' : 'loading'));
    setError(null);
    try {
      const rows = await patientService.listPatients({ query, sortBy });
      setData(rows);
      setStatus('ready');
    } catch (err) {
      const e = err instanceof Error ? err : new Error(String(err));
      logger.error('usePatients failed', e.message);
      setError(e);
      setStatus('error');
    }
  }, [query, sortBy]);

  useEffect(() => {
    load();
  }, [load]);

  // Re-query when returning from form / detail screens.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return { data, status, error, refresh: load };
}

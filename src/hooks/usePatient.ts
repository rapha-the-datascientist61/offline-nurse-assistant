import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { patientService } from '../services';
import type { Patient } from '../types';
import { logger } from '../utils/logger';

type Status = 'idle' | 'loading' | 'ready' | 'error' | 'not_found';

interface UsePatientResult {
  data: Patient | null;
  status: Status;
  error: Error | null;
  refresh: () => Promise<void>;
}

export function usePatient(id: string): UsePatientResult {
  const [data, setData] = useState<Patient | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<Error | null>(null);

  const load = useCallback(async () => {
    setStatus((s) => (s === 'ready' ? 'ready' : 'loading'));
    setError(null);
    try {
      const row = await patientService.getPatientById(id);
      if (!row) {
        setData(null);
        setStatus('not_found');
        return;
      }
      setData(row);
      setStatus('ready');
    } catch (err) {
      const e = err instanceof Error ? err : new Error(String(err));
      logger.error('usePatient failed', e.message);
      setError(e);
      setStatus('error');
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return { data, status, error, refresh: load };
}

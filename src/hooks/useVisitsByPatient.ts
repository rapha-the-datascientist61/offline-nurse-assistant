import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { visitService } from '../services';
import type { VisitWithVitals } from '../types';
import { logger } from '../utils/logger';

type Status = 'idle' | 'loading' | 'ready' | 'error';

interface UseVisitsByPatientResult {
  data: VisitWithVitals[];
  status: Status;
  error: Error | null;
  refresh: () => Promise<void>;
}

export function useVisitsByPatient(patientId: string): UseVisitsByPatientResult {
  const [data, setData] = useState<VisitWithVitals[]>([]);
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<Error | null>(null);

  const load = useCallback(async () => {
    setStatus((s) => (s === 'ready' ? 'ready' : 'loading'));
    setError(null);
    try {
      const rows = await visitService.listVisitsByPatient(patientId);
      setData(rows);
      setStatus('ready');
    } catch (err) {
      const e = err instanceof Error ? err : new Error(String(err));
      logger.error('useVisitsByPatient failed', e.message);
      setError(e);
      setStatus('error');
    }
  }, [patientId]);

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

import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { visitService } from '../services';
import type { VisitWithVitals } from '../types';
import { logger } from '../utils/logger';

type Status = 'idle' | 'loading' | 'ready' | 'error' | 'not_found';

interface UseVisitResult {
  data: VisitWithVitals | null;
  status: Status;
  error: Error | null;
  refresh: () => Promise<void>;
}

export function useVisit(id: string): UseVisitResult {
  const [data, setData] = useState<VisitWithVitals | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<Error | null>(null);

  const load = useCallback(async () => {
    setStatus((s) => (s === 'ready' ? 'ready' : 'loading'));
    setError(null);
    try {
      const row = await visitService.getVisitById(id);
      if (!row) {
        setData(null);
        setStatus('not_found');
        return;
      }
      setData(row);
      setStatus('ready');
    } catch (err) {
      const e = err instanceof Error ? err : new Error(String(err));
      logger.error('useVisit failed', e.message);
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

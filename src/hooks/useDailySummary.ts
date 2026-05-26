import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { reportService } from '../services';
import type { DailySummary } from '../services/reportService';
import { logger } from '../utils/logger';

type Status = 'idle' | 'loading' | 'ready' | 'error';

interface UseDailySummaryResult {
  data: DailySummary | null;
  status: Status;
  error: Error | null;
  refresh: () => Promise<void>;
}

export function useDailySummary(date: string): UseDailySummaryResult {
  const [data, setData] = useState<DailySummary | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<Error | null>(null);

  const load = useCallback(async () => {
    setStatus((s) => (s === 'ready' ? 'ready' : 'loading'));
    setError(null);
    try {
      const summary = await reportService.getDailySummary(date);
      setData(summary);
      setStatus('ready');
    } catch (err) {
      const e = err instanceof Error ? err : new Error(String(err));
      logger.error('useDailySummary failed', e.message);
      setError(e);
      setStatus('error');
    }
  }, [date]);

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

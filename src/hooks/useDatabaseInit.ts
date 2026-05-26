import { useCallback, useEffect, useState } from 'react';
import { initDatabase } from '../database';
import type { DbStatus } from '../types';
import { logger } from '../utils/logger';

interface UseDatabaseInitResult {
  status: DbStatus;
  error: Error | null;
  retry: () => void;
}

export function useDatabaseInit(): UseDatabaseInitResult {
  const [status, setStatus] = useState<DbStatus>('idle');
  const [error, setError] = useState<Error | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setStatus('initializing');
    setError(null);

    initDatabase()
      .then(() => {
        if (cancelled) return;
        setStatus('ready');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const e = err instanceof Error ? err : new Error(String(err));
        logger.error('DB init failed:', e.message);
        setError(e);
        setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return { status, error, retry };
}

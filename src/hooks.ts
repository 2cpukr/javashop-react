import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useRef, useState } from 'react';
import { ApiError } from './api/client';

/** Loads what a screen shows each time it comes into view; {@code reload} reads it again. */
export function useLoad<T>(load: () => Promise<T>, keys: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const loadRef = useRef(load);
  loadRef.current = load;
  const reload = useCallback(async () => {
    try {
      setData(await loadRef.current());
      setError(null);
    } catch (problem) {
      setError(messageOf(problem));
    }
  }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useFocusEffect(useCallback(() => { reload(); }, [reload, ...keys]));
  return { data, setData, error, reload };
}

export function messageOf(problem: unknown): string {
  return problem instanceof ApiError ? problem.message : '잠시 뒤 다시 해 주세요.';
}

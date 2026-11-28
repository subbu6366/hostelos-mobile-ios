import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { api, NETWORK_MSG } from '../api/client';
import { useAuth } from '../store/auth';

/**
 * GET helper with the same shape as the web hook, plus mobile behaviour:
 *  - `reload()` refreshes silently (keeps the current content on screen; drives pull-to-refresh)
 *  - data is silently refreshed whenever the screen regains focus (tabs / back navigation)
 */
export function useFetch<T = any>(url: string | null, deps: any[] = []) {
  const propertyId = useAuth((s) => s.propertyId);
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(!!url);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const alive = useRef(true);
  const seq = useRef(0);

  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const load = useCallback(async (silent = false) => {
    if (!url) return;
    const mine = ++seq.current;
    if (silent) setRefreshing(true); else setLoading(true);
    setError('');
    try {
      const r = await api.get(url);
      if (alive.current && mine === seq.current) setData(r.data);
    } catch (e: any) {
      if (alive.current && mine === seq.current) setError(e?.response?.data?.error || (e?.response ? 'Could not load this' : NETWORK_MSG));
    } finally {
      if (alive.current && mine === seq.current) { setLoading(false); setRefreshing(false); }
    }
  }, [url, propertyId]);

  useEffect(() => { void load(); }, [load, ...deps]);

  const first = useRef(true);
  useFocusEffect(useCallback(() => {
    if (first.current) { first.current = false; return; }
    void load(true);
  }, [load]));

  const reload = useCallback(() => load(true), [load]);
  return { data, loading, refreshing, error, reload };
}

import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

/** Runs `fn` every `ms` while the app is in the foreground (replaces document.visibilityState checks on the web). */
export function usePolling(fn: () => void, ms: number, enabled = true) {
  const saved = useRef(fn);
  saved.current = fn;
  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setInterval> | null = null;
    const start = () => { if (!timer) timer = setInterval(() => saved.current(), ms); };
    const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
    if (AppState.currentState === 'active') start();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') { saved.current(); start(); } else stop();
    });
    return () => { stop(); sub.remove(); };
  }, [ms, enabled]);
}

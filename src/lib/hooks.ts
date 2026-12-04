import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useReducedMotion } from 'motion/react';
import { useStore } from '@/store/useStore';
import { nowMinutes, today } from './date';

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query);
      mq.addEventListener('change', cb);
      return () => mq.removeEventListener('change', cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** Re-renders every `ms` so clocks, "now" lines and greetings stay current. */
export function useNow(ms = 30_000): { date: string; minutes: number } {
  const [state, setState] = useState(() => ({ date: today(), minutes: nowMinutes() }));
  useEffect(() => {
    const update = () => setState({ date: today(), minutes: nowMinutes() });
    const onVisibility = () => { if (document.visibilityState === 'visible') update(); };
    const id = window.setInterval(update, ms);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pageshow', update);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pageshow', update);
    };
  }, [ms]);
  return state;
}

export function useReducedMotionPref(): boolean {
  const system = useReducedMotion() ?? false;
  const pref = useStore((s) => s.settings.motion);
  return pref === 'reduced' || (pref === 'system' && system);
}

export function useDebouncedCallback<A extends unknown[]>(fn: (...args: A) => void, ms: number) {
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (...args: A) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => fnRef.current(...args), ms);
  };
}

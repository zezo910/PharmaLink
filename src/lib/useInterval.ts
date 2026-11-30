import { useEffect, useRef } from 'react';

/**
 * Calls `callback` every `ms` milliseconds while the component is on screen.
 * Used to refresh reservations every 10 s, so changes show up without reloading (NFR-03).
 */
export function useInterval(callback: () => void, ms: number | null) {
  const saved = useRef(callback);

  useEffect(() => {
    saved.current = callback;
  }, [callback]);

  useEffect(() => {
    if (ms === null) return;
    const id = window.setInterval(() => saved.current(), ms);
    return () => window.clearInterval(id);
  }, [ms]);
}

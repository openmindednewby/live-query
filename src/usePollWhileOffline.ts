import { useEffect, useRef } from 'react';

/** Calls back every `ms` only while the live socket is down; stops as soon as it is live. */
export function usePollWhileOffline(callback: () => void, ms: number, isLive: boolean): void {
  const ref = useRef(callback);
  ref.current = callback;
  useEffect(() => {
    if (isLive) return undefined;
    const timer = setInterval(() => ref.current(), ms);
    return () => clearInterval(timer);
  }, [isLive, ms]);
}

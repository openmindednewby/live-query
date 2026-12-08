import { useCallback, useEffect, useRef, useState } from 'react';

import type { LiveTransport } from './types';

export const DEFAULT_POLL_MS = 30_000;

export interface UseLiveQueryOptions<T> {
  topic: string;
  fetcher: (signal: AbortSignal) => Promise<T>;
  transport?: LiveTransport | null;
  pollIntervalMs?: number;
  enabled?: boolean;
}

export interface LiveQueryResult<T> {
  data: T | undefined;
  error: unknown;
  isLoading: boolean;
  isLive: boolean;
  refresh: () => void;
}

/** Fetches once and again on each reconnect, then takes pushed payloads; polls while down unless pollIntervalMs is 0. */
export function useLiveQuery<T>(options: UseLiveQueryOptions<T>): LiveQueryResult<T> {
  const { topic, fetcher, transport = null, pollIntervalMs = DEFAULT_POLL_MS, enabled = true } = options;
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<unknown>(undefined);
  const [isLoading, setIsLoading] = useState(enabled);
  const [isLive, setIsLive] = useState(false);
  const fetcherRef = useRef(fetcher);
  const wasLiveRef = useRef(false);
  const hasConnectedRef = useRef(false);
  const controllerRef = useRef<AbortController | null>(null);
  fetcherRef.current = fetcher;

  const refresh = useCallback(() => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    fetcherRef.current(controller.signal).then(
      (value) => {
        if (controller.signal.aborted) return;
        setData(value);
        setError(undefined);
        setIsLoading(false);
      },
      (reason: unknown) => {
        if (controller.signal.aborted) return;
        setError(reason);
        setIsLoading(false);
      },
    );
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    refresh();
    return () => controllerRef.current?.abort();
  }, [enabled, topic, refresh]);

  useEffect(() => {
    if (!enabled || transport === null) return undefined;
    return transport.subscribe(
      topic,
      (payload) => {
        setData(payload as T);
        setError(undefined);
        setIsLoading(false);
      },
      (live) => {
        if (live && !wasLiveRef.current && hasConnectedRef.current) refresh();
        if (live) hasConnectedRef.current = true;
        wasLiveRef.current = live;
        setIsLive(live);
      },
    );
  }, [enabled, transport, topic, refresh]);

  useEffect(() => {
    if (!enabled || isLive || pollIntervalMs <= 0) return undefined;
    const timer = setInterval(refresh, pollIntervalMs);
    return () => clearInterval(timer);
  }, [enabled, isLive, pollIntervalMs, refresh]);

  return { data, error, isLoading, isLive: enabled && isLive, refresh };
}

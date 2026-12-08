import { useEffect, useMemo, useRef } from 'react';

import { digestKeys, finishedKeys, stateByKey, type DigestReaders, type LiveDigest } from './liveDigest';
import { useLiveQuery } from './useLiveQuery';

import type { LiveTransport } from './types';

export interface UseLiveProcessingOptions<TItem, TState> extends DigestReaders<TItem, TState> {
  topic: string;
  fetcher: (signal: AbortSignal) => Promise<LiveDigest<TItem>>;
  transport?: LiveTransport | null;
  enabled?: boolean;
  onFinished?: (keys: string[]) => void;
}

/** The live digest: socket state, state per row key and the in-flight count. */
export interface LiveProcessing<TState> {
  isLive: boolean;
  byKey: ReadonlyMap<string, TState>;
  inProgress: number;
}

/** Follows a digest over the socket only: one snapshot on (re)connect, no polling; reports keys that finished. */
export function useLiveProcessing<TItem, TState>(options: UseLiveProcessingOptions<TItem, TState>): LiveProcessing<TState> {
  const { topic, fetcher, transport = null, enabled = true, onFinished, keyOf, toState } = options;
  const { data, isLive } = useLiveQuery<LiveDigest<TItem>>({ topic, fetcher, transport, enabled, pollIntervalMs: 0 });
  const previous = useRef<Set<string> | null>(null);
  const finishedRef = useRef(onFinished);
  const readersRef = useRef<DigestReaders<TItem, TState>>({ keyOf, toState });
  finishedRef.current = onFinished;
  readersRef.current = { keyOf, toState };
  useEffect(() => {
    if (data === undefined) return;
    const keys = digestKeys(data, readersRef.current.keyOf);
    const before = previous.current;
    previous.current = keys;
    if (before === null) return;
    const done = finishedKeys(before, keys);
    if (done.length > 0) finishedRef.current?.(done);
  }, [data]);
  const byKey = useMemo(() => stateByKey(data, readersRef.current), [data]);
  return { isLive, byKey, inProgress: data?.items.length ?? 0 };
}

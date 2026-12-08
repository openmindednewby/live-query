import { useEffect, useMemo, useRef, useState } from 'react';

import { useLiveProcessing, type LiveProcessing, type UseLiveProcessingOptions } from './useLiveProcessing';

export const HIGHLIGHT_MS = 2_000;

const NO_KEYS: ReadonlySet<string> = new Set();

export interface UseLiveRowsOptions<TItem, TState> extends Omit<UseLiveProcessingOptions<TItem, TState>, 'onFinished'> {
  reload: () => void;
  highlightMs?: number;
}

/** What a list's rows read: the live state per key and the keys that just finished. */
export interface LiveRowsValue<TState> {
  byKey: ReadonlyMap<string, TState>;
  highlighted: ReadonlySet<string>;
}

/** A list's live state: row states, rows that just finished, and the keys behind an "N updated" pill. */
export interface LiveRows<TState> {
  live: LiveProcessing<TState>;
  context: LiveRowsValue<TState>;
  updated: string[];
  clearUpdated: () => void;
}

/** Live list rows: a finished row reloads the list, is highlighted for a moment and is counted for the pill. */
export function useLiveRows<TItem, TState>(options: UseLiveRowsOptions<TItem, TState>): LiveRows<TState> {
  const { reload, highlightMs = HIGHLIGHT_MS, ...processing } = options;
  const reloadRef = useRef(reload);
  reloadRef.current = reload;
  const [highlighted, setHighlighted] = useState<ReadonlySet<string>>(NO_KEYS);
  const [updated, setUpdated] = useState<string[]>([]);
  const live = useLiveProcessing<TItem, TState>({
    ...processing,
    onFinished: (keys) => {
      reloadRef.current();
      setHighlighted(new Set(keys));
      setUpdated((shown) => [...shown, ...keys.filter((key) => !shown.includes(key))]);
    },
  });
  useEffect(() => {
    if (highlighted.size === 0) return undefined;
    const timer = setTimeout(() => setHighlighted(NO_KEYS), highlightMs);
    return () => clearTimeout(timer);
  }, [highlighted, highlightMs]);
  const context = useMemo(() => ({ byKey: live.byKey, highlighted }), [live.byKey, highlighted]);
  return { live, context, updated, clearUpdated: () => setUpdated([]) };
}

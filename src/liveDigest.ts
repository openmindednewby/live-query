/** A digest of in-flight work: every item still running; an item that leaves it has finished. */
export interface LiveDigest<TItem> {
  items: readonly TItem[];
}

/** How a digest item maps to its row key and to the state shown for that row. */
export interface DigestReaders<TItem, TState> {
  keyOf: (item: TItem) => string;
  toState: (item: TItem) => TState;
}

/** The keys of every row with in-flight work. */
export function digestKeys<TItem>(digest: LiveDigest<TItem> | null | undefined, keyOf: (item: TItem) => string): Set<string> {
  return new Set((digest?.items ?? []).map(keyOf));
}

/** The first in-flight item per row key, as row states. */
export function stateByKey<TItem, TState>(digest: LiveDigest<TItem> | null | undefined, readers: DigestReaders<TItem, TState>): Map<string, TState> {
  const byKey = new Map<string, TState>();
  (digest?.items ?? []).forEach((item) => {
    const key = readers.keyOf(item);
    if (!byKey.has(key)) byKey.set(key, readers.toState(item));
  });
  return byKey;
}

/** Keys that had in-flight work before and have none now. */
export function finishedKeys(before: ReadonlySet<string>, after: ReadonlySet<string>): string[] {
  return [...before].filter((key) => !after.has(key));
}

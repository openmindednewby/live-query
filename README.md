# @dloizides/live-query

Live data in one hook: fetch once, take pushed updates over a SignalR WebSocket topic, poll while the socket is down.

```ts
import { createSignalRTransport, useLiveQuery } from '@dloizides/live-query';

const transport = createSignalRTransport({ url: '/api/live' });

const { data, error, isLoading, isLive, refresh } = useLiveQuery({
  topic: 'dashboard.stats',
  fetcher: (signal) => fetch('/api/stats', { signal }).then((r) => r.json()),
  transport,
  pollIntervalMs: 30_000,
});
```

- `transport` is optional; without one the hook only polls.
- One socket per transport, shared by every hook that uses it; it closes when the last hook unmounts.
- The server side is `Dloizides.Realtime.AspNetCore` (messages `{ topic, payload }` on method `live`).

## Digest hooks

A digest is `{ items }` of in-flight work; an item that leaves it has finished. `keyOf` maps an item to its row key, `toState` to the state a row shows.

```ts
const live = useLiveProcessing({ topic: 'work.digest', fetcher, transport, keyOf, toState, onFinished: (keys) => {} });
const { context, updated, clearUpdated } = useLiveRows({ topic: 'work.digest', fetcher, transport, keyOf, toState, reload });
usePollWhileOffline(reload, 60_000, live.isLive);
```

- `useLiveProcessing` follows the socket only: one snapshot on (re)connect, no polling; `byKey`, `inProgress`, `isLive`.
- `useLiveRows` reloads the list when a row finishes, highlights it for `highlightMs` (default `HIGHLIGHT_MS`) and collects it in `updated`.
- `usePollWhileOffline` calls back every `ms` only while the socket is down.

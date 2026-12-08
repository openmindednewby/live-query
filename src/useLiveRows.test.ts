import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FakeTransport } from './fakeTransport.test-support';
import { TOPIC, digest, item, keyOf, toState } from './liveHooks.test-support';
import { HIGHLIGHT_MS, useLiveRows } from './useLiveRows';

describe('useLiveRows', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => vi.useRealTimers());

  it('when a row finishes, reloads the list, highlights the row and counts it for the pill', async () => {
    const transport = new FakeTransport();
    const reload = vi.fn();
    const fetcher = vi.fn().mockResolvedValue(digest(item('x-1', 'running')));
    const { result } = renderHook(() => useLiveRows({ topic: TOPIC, fetcher, transport, keyOf, toState, reload }));
    await waitFor(() => expect(result.current.live.inProgress).toBe(1));

    act(() => transport.push(TOPIC, digest()));

    expect({ reloads: reload.mock.calls.length, lit: result.current.context.highlighted.has('x-1'), updated: result.current.updated }).toEqual({ reloads: 1, lit: true, updated: ['x-1'] });
  });

  it('after the highlight time, the finished row is no longer highlighted', async () => {
    const transport = new FakeTransport();
    const fetcher = vi.fn().mockResolvedValue(digest(item('x-1', 'running')));
    const { result } = renderHook(() => useLiveRows({ topic: TOPIC, fetcher, transport, keyOf, toState, reload: vi.fn() }));
    await waitFor(() => expect(result.current.live.inProgress).toBe(1));
    act(() => transport.push(TOPIC, digest()));

    act(() => vi.advanceTimersByTime(HIGHLIGHT_MS));

    expect(result.current.context.highlighted.size).toBe(0);
  });
});

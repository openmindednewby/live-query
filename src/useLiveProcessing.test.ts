import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FakeTransport } from './fakeTransport.test-support';
import { TOPIC, digest, item, keyOf, toState } from './liveHooks.test-support';
import { useLiveProcessing } from './useLiveProcessing';

describe('useLiveProcessing', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => vi.useRealTimers());

  it('with a pushed digest, shows the pushed state for the key', async () => {
    const transport = new FakeTransport();
    const fetcher = vi.fn().mockResolvedValue(digest(item('x-1', 'queued')));
    const { result } = renderHook(() => useLiveProcessing({ topic: TOPIC, fetcher, transport, keyOf, toState }));
    await waitFor(() => expect(result.current.byKey.get('x-1')).toBe('queued'));

    act(() => transport.push(TOPIC, digest(item('x-1', 'running'))));

    expect(result.current.byKey.get('x-1')).toBe('running');
  });

  it('when a key leaves the digest, reports it as finished', async () => {
    const transport = new FakeTransport();
    const onFinished = vi.fn();
    const fetcher = vi.fn().mockResolvedValue(digest(item('x-1', 'queued')));
    const { result } = renderHook(() => useLiveProcessing({ topic: TOPIC, fetcher, transport, keyOf, toState, onFinished }));
    await waitFor(() => expect(result.current.inProgress).toBe(1));

    act(() => transport.push(TOPIC, digest()));

    expect(onFinished).toHaveBeenCalledWith(['x-1']);
  });

  it('with the socket down for two minutes, reads no further snapshot', async () => {
    const transport = new FakeTransport();
    const fetcher = vi.fn().mockResolvedValue(digest());
    renderHook(() => useLiveProcessing({ topic: TOPIC, fetcher, transport, keyOf, toState }));
    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(1));

    act(() => vi.advanceTimersByTime(120_000));

    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});

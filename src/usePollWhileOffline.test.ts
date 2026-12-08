import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { usePollWhileOffline } from './usePollWhileOffline';

describe('usePollWhileOffline', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('while the socket is live, never polls', () => {
    const poll = vi.fn();
    renderHook(() => usePollWhileOffline(poll, 60_000, true));

    vi.advanceTimersByTime(180_000);

    expect(poll).not.toHaveBeenCalled();
  });

  it('when the socket connects, stops the running poll', () => {
    const poll = vi.fn();
    const { rerender } = renderHook(({ live }: { live: boolean }) => usePollWhileOffline(poll, 60_000, live), { initialProps: { live: false } });
    vi.advanceTimersByTime(60_000);
    rerender({ live: true });

    vi.advanceTimersByTime(180_000);

    expect(poll).toHaveBeenCalledTimes(1);
  });
});

import { describe, expect, it } from 'vitest';

import { digestKeys, finishedKeys, stateByKey } from './liveDigest';
import { digest, item, keyOf, toState } from './liveHooks.test-support';

describe('finishedKeys', () => {
  it('with a key gone from the new digest, returns that key only', () => {
    const before = digestKeys(digest(item('x-1', 'running'), item('x-2', 'queued')), keyOf);

    const done = finishedKeys(before, digestKeys(digest(item('x-2', 'running')), keyOf));

    expect(done).toEqual(['x-1']);
  });
});

describe('stateByKey', () => {
  it('with two items for one key, keeps the first as the row state', () => {
    const twice = digest(item('x-1', 'retrying'), item('x-1', 'queued'));

    const byKey = stateByKey(twice, { keyOf, toState });

    expect(byKey.get('x-1')).toBe('retrying');
  });
});

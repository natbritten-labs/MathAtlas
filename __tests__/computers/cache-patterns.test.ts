import { describe, expect, it } from 'vitest';
import { GRID, interleavedTrace, patternTrace, runTrace } from '@/lib/computers/cache-patterns';

const SMALL = { sets: 16, ways: 1, blockSize: 16, policy: 'LRU' as const };

describe('access patterns', () => {
  it('rows hit three times in four; columns never', () => {
    const rows = runTrace(SMALL, patternTrace('rows')).cache;
    expect(rows.hits).toBe(192);
    expect(rows.misses).toBe(64);
    expect(runTrace(SMALL, patternTrace('columns')).cache.hits).toBe(0);
  });
  it('columns fit once the cache holds a whole column of blocks', () => {
    // 16 rows × 1 block each, per column of blocks: 16 lines suffice if they do not conflict (fully associative).
    const full = runTrace({ sets: 1, ways: 16, blockSize: 16, policy: 'LRU' }, patternTrace('columns')).cache;
    expect(full.hitRate).toBeCloseTo(0.75);
  });
  it('a shuffled linked list misses every time; the same nodes in order are an array', () => {
    expect(runTrace(SMALL, patternTrace('list')).cache.hits).toBe(0);
    expect(runTrace(SMALL, patternTrace('array')).cache.hitRate).toBeCloseTo(0.75);
    expect(
      patternTrace('list')
        .map((a) => a.element)
        .sort((x, y) => x - y),
    ).toEqual(Array.from({ length: GRID * GRID }, (_, i) => i));
  });
  it('two arrays a cache-size apart thrash a direct-mapped cache but not a 2-way one', () => {
    const trace = interleavedTrace(2, 64, 256);
    expect(runTrace(SMALL, trace).cache.hits).toBe(0);
    expect(runTrace({ sets: 8, ways: 2, blockSize: 16, policy: 'LRU' }, trace).cache.hitRate).toBeCloseTo(0.75);
    const three = interleavedTrace(3, 64, 256);
    expect(runTrace({ sets: 8, ways: 2, blockSize: 16, policy: 'LRU' }, three).cache.hits).toBe(0);
    expect(runTrace({ sets: 4, ways: 4, blockSize: 16, policy: 'LRU' }, three).cache.hitRate).toBeCloseTo(0.75);
  });
});

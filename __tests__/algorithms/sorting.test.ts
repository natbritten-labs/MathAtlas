import { describe, expect, it } from 'vitest';
import { countInversions, INPUT_SHAPES, makeArray, seededRng, shuffled } from '@/lib/algorithms/core/random';
import { isSorted, replay, runSort, type PivotRule, type SortAlgorithm } from '@/lib/algorithms/core/sorting';

const ALGS: SortAlgorithm[] = ['insertion', 'selection', 'bubble', 'merge', 'quick'];
const reference = (a: number[]) => a.slice().sort((x, y) => x - y);

describe('instrumented sorts', () => {
  it('agree with Array.prototype.sort on random, adversarial and edge-case arrays', () => {
    const rng = seededRng(42);
    const inputs: number[][] = [[], [5], [2, 1], [1, 1, 1], [3, -1, 2, -1, 0]];
    for (let t = 0; t < 40; t++) inputs.push(Array.from({ length: Math.floor(rng() * 60) }, () => Math.floor(rng() * 20) - 10));
    for (const shape of INPUT_SHAPES) inputs.push(makeArray(97, shape.value, 3));
    for (const alg of ALGS)
      for (const input of inputs) {
        if (alg === 'quick') {
          for (const pivot of ['first', 'last', 'median3', 'random'] as PivotRule[])
            for (const scheme of ['lomuto', 'hoare'] as const) expect(runSort(alg, input, { pivot, scheme }).output).toEqual(reference(input));
        } else expect(runSort(alg, input).output).toEqual(reference(input));
      }
  });

  it('does not change its input', () => {
    const a = [3, 1, 2];
    runSort('merge', a);
    expect(a).toEqual([3, 1, 2]);
  });

  it('insertion sort makes exactly one swap per inversion, and n − 1 + inversions comparisons at most', () => {
    const rng = seededRng(7);
    for (let t = 0; t < 30; t++) {
      const a = shuffled(Array.from({ length: 40 }, (_, i) => i), rng);
      const r = runSort('insertion', a);
      const inv = countInversions(a);
      expect(r.swaps).toBe(inv);
      expect(r.comparisons).toBeLessThanOrEqual(a.length - 1 + inv);
      expect(r.comparisons).toBeGreaterThanOrEqual(inv);
    }
  });

  it('counts the known closed forms', () => {
    const n = 50;
    const sorted = makeArray(n, 'sorted', 1);
    const reversed = makeArray(n, 'reversed', 1);
    expect(runSort('insertion', sorted).comparisons).toBe(n - 1);
    expect(runSort('insertion', reversed).comparisons).toBe((n * (n - 1)) / 2);
    expect(runSort('selection', sorted).comparisons).toBe((n * (n - 1)) / 2);
    expect(runSort('selection', reversed).swaps).toBeLessThanOrEqual(n - 1);
    expect(runSort('bubble', sorted).comparisons).toBe(n - 1);
    expect(runSort('quick', sorted, { pivot: 'first' }).comparisons).toBe((n * (n - 1)) / 2);
    expect(runSort('quick', sorted, { pivot: 'last' }).comparisons).toBe((n * (n - 1)) / 2);
  });

  it('merge sort stays within n⌈log₂ n⌉ − 2^⌈log₂ n⌉ + 1 comparisons', () => {
    for (const n of [1, 2, 3, 7, 8, 100, 1000]) {
      const k = Math.ceil(Math.log2(Math.max(1, n)));
      const bound = n * k - 2 ** k + 1;
      for (const shape of INPUT_SHAPES) expect(runSort('merge', makeArray(n, shape.value, 9)).comparisons).toBeLessThanOrEqual(bound);
    }
  });

  it('random-pivot quicksort averages about 2n ln n comparisons', () => {
    const n = 2000;
    let total = 0;
    const trials = 20;
    for (let s = 0; s < trials; s++) total += runSort('quick', makeArray(n, 'random', s), { pivot: 'random', seed: s + 100 }).comparisons;
    const expected = 2 * (n + 1) * [...Array(n)].reduce((h, _, i) => h + 1 / (i + 1), 0) - 4 * n;
    expect(total / trials / expected).toBeGreaterThan(0.9);
    expect(total / trials / expected).toBeLessThan(1.1);
  });

  it('replays recorded events to the sorted array', () => {
    for (const alg of ALGS) {
      const input = makeArray(30, 'random', 5);
      const run = runSort(alg, input, { record: true, pivot: 'median3', scheme: 'hoare' });
      const end = replay(input, run.events, run.events.length);
      expect(end.values).toEqual(run.output);
      expect(end.comparisons).toBe(run.comparisons);
      expect(end.settled.every(Boolean)).toBe(true);
      expect(isSorted(end.values)).toBe(true);
    }
  });

  it('caps the event list but keeps counting', () => {
    const run = runSort('insertion', makeArray(200, 'reversed', 1), { record: true, maxEvents: 100 });
    expect(run.events.length).toBe(100);
    expect(run.truncated).toBe(true);
    expect(run.comparisons).toBe((200 * 199) / 2);
  });

  it('quicksort on sorted input with a first-element pivot recurses n deep without overflowing', () => {
    const r = runSort('quick', makeArray(20000, 'sorted', 1), { pivot: 'first' });
    expect(isSorted(r.output)).toBe(true);
    expect(r.depth).toBe(19999);
  });
});

describe('random arrays and inversions', () => {
  it('counts inversions like the quadratic definition', () => {
    const rng = seededRng(3);
    for (let t = 0; t < 20; t++) {
      const a = Array.from({ length: 30 }, () => Math.floor(rng() * 10));
      let brute = 0;
      for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] > a[j]) brute++;
      expect(countInversions(a)).toBe(brute);
    }
  });

  it('builds arrays of the requested length and shape', () => {
    for (const shape of INPUT_SHAPES) expect(makeArray(25, shape.value, 1)).toHaveLength(25);
    expect(makeArray(5, 'sorted', 1)).toEqual([1, 2, 3, 4, 5]);
    expect(makeArray(5, 'reversed', 1)).toEqual([5, 4, 3, 2, 1]);
    expect(makeArray(6, 'organ-pipe', 1)).toEqual([1, 3, 5, 6, 4, 2]);
    expect(makeArray(0, 'random', 1)).toEqual([]);
    expect(makeArray(10, 'random', 4)).toEqual(makeArray(10, 'random', 4));
  });
});

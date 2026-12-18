import { describe, expect, it } from 'vitest';
import { masterTheorem, recursionLevels, solveExactly, unevenSplit } from '@/lib/algorithms/core/recurrence';
import { adversaryAnswer, buildDecisionTree, comparisonLowerBound, countingSort, fordJohnsonWorstCase, permutations, radixSort, startAdversary, treeStats } from '@/lib/algorithms/core/lower-bound';
import { makeArray, seededRng } from '@/lib/algorithms/core/random';
import { runSort } from '@/lib/algorithms/core/sorting';

describe('recurrences', () => {
  it('solves known recurrences exactly at powers of b', () => {
    // T(n) = 2T(n/2) + n, T(1) = 1  ⇒  T(2^k) = 2^k (k + 1).
    for (let k = 0; k <= 20; k++) expect(solveExactly({ a: 2, b: 2, d: 1 }, 2 ** k)).toBe(2 ** k * (k + 1));
    // T(n) = T(n/2) + 1  ⇒  log₂ n + 1.
    expect(solveExactly({ a: 1, b: 2, d: 0 }, 1024)).toBe(11);
    // T(n) = 4T(n/2) + n  ⇒  2n² − n.
    expect(solveExactly({ a: 4, b: 2, d: 1 }, 256)).toBe(2 * 256 ** 2 - 256);
  });

  it('level sums add up to the exact solution', () => {
    for (const rec of [
      { a: 2, b: 2, d: 1 },
      { a: 3, b: 2, d: 1 },
      { a: 1, b: 2, d: 1 },
      { a: 8, b: 2, d: 2 },
    ]) {
      const n = 4096;
      const total = recursionLevels(rec, n).reduce((s, l) => s + l.work, 0);
      expect(total).toBeCloseTo(solveExactly(rec, n), 6);
    }
  });

  it('classifies the three cases, and T(n)/prediction settles to a constant', () => {
    expect(masterTheorem({ a: 2, b: 2, d: 1 })).toMatchObject({ case: 'balanced', growth: 'n log n' });
    expect(masterTheorem({ a: 3, b: 2, d: 1 })).toMatchObject({ case: 'leaves', growth: 'n^1.58' });
    expect(masterTheorem({ a: 1, b: 2, d: 1 })).toMatchObject({ case: 'root', growth: 'n' });
    expect(masterTheorem({ a: 1, b: 2, d: 0 })).toMatchObject({ case: 'balanced', growth: 'log n' });
    for (const rec of [
      { a: 2, b: 2, d: 1 },
      { a: 3, b: 2, d: 1 },
      { a: 1, b: 2, d: 1 },
      { a: 7, b: 2, d: 2 },
    ]) {
      const v = masterTheorem(rec);
      const r1 = solveExactly(rec, 2 ** 16) / v.predict(2 ** 16);
      const r2 = solveExactly(rec, 2 ** 20) / v.predict(2 ** 20);
      expect(Math.abs(r2 / r1 - 1)).toBeLessThan(0.08);
    }
  });

  it('measured merge sort comparisons sit under the balanced-case recurrence', () => {
    for (const n of [64, 1024, 8192]) {
      const c = runSort('merge', makeArray(n, 'random', 1)).comparisons;
      expect(c).toBeLessThanOrEqual(solveExactly({ a: 2, b: 2, d: 1 }, n));
      expect(c / (n * Math.log2(n))).toBeGreaterThan(0.75);
    }
  });

  it('any fixed split fraction still gives n log n, and α = 0 gives n²/2', () => {
    const n = 1 << 15;
    expect(unevenSplit(0, 1000)).toBe((1000 * 999) / 2);
    for (const alpha of [0.5, 0.25, 0.1]) {
      const c = unevenSplit(alpha, n) / (n * Math.log2(n));
      // The constant is 1 / H(α), H the binary entropy.
      const H = -alpha * Math.log2(alpha) - (1 - alpha) * Math.log2(1 - alpha);
      expect(c * H).toBeGreaterThan(0.75);
      expect(c * H).toBeLessThan(1.05);
    }
  });
});

describe('the comparison lower bound', () => {
  it('builds a decision tree with one leaf per ordering, never shallower than ⌈log₂ n!⌉', () => {
    for (const alg of ['insertion', 'selection', 'bubble', 'merge'] as const)
      for (let n = 1; n <= 6; n++) {
        const s = treeStats(buildDecisionTree(alg, n));
        expect(s.leaves).toBe(permutations(n).length);
        expect(s.height).toBeGreaterThanOrEqual(comparisonLowerBound(n));
        expect(s.averageDepth).toBeGreaterThanOrEqual(Math.log2(s.leaves) - 1e-9);
      }
  });

  it('matches the worst-case counts of each sort', () => {
    expect(treeStats(buildDecisionTree('insertion', 5)).height).toBe(10);
    expect(treeStats(buildDecisionTree('merge', 4)).height).toBe(5);
    expect(treeStats(buildDecisionTree('selection', 4)).height).toBe(6);
    // Selection sort asks questions whose answers it could have known: wasted branches.
    expect(treeStats(buildDecisionTree('selection', 4)).deadEnds).toBeGreaterThan(0);
  });

  it('knows the bound and merge insertion', () => {
    expect([1, 2, 3, 4, 5, 6, 12].map(comparisonLowerBound)).toEqual([0, 1, 3, 5, 7, 10, 29]);
    expect([1, 2, 3, 4, 5, 6, 12].map(fordJohnsonWorstCase)).toEqual([0, 1, 3, 5, 7, 10, 30]);
  });

  it('the adversary forces at least ⌈log₂ n!⌉ questions from any strategy', () => {
    const rng = seededRng(5);
    for (let n = 2; n <= 6; n++) {
      let s = startAdversary(n);
      let questions = 0;
      while (s.alive.length > 1) {
        const i = Math.floor(rng() * n);
        let j = Math.floor(rng() * (n - 1));
        if (j >= i) j++;
        s = adversaryAnswer(s, i, j);
        questions++;
      }
      expect(questions).toBeGreaterThanOrEqual(comparisonLowerBound(n));
      expect(s.alive).toHaveLength(1);
    }
  });

  it('counting sort and radix sort sort without comparing', () => {
    const rng = seededRng(2);
    const a = Array.from({ length: 500 }, () => Math.floor(rng() * 1000));
    const sorted = a.slice().sort((x, y) => x - y);
    expect(countingSort(a, 1000).output).toEqual(sorted);
    expect(radixSort(a, 10).output).toEqual(sorted);
    expect(radixSort(a, 10).passes).toHaveLength(3);
    expect(radixSort(a, 2).output).toEqual(sorted);
    expect(radixSort([0, 0], 10).passes).toHaveLength(1);
    expect(() => countingSort([5], 3)).toThrow();
    const c = countingSort([2, 0, 2, 1], 3);
    expect(c.counts).toEqual([1, 1, 2]);
    expect(c.starts).toEqual([0, 1, 2]);
  });
});

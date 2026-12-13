import { describe, expect, it } from 'vitest';
import { boxCounts, ceilDiv, dirichletBoxes, equalSumSubsets, parseNumberList, parseReal, randomTwoDigit, spreadEvenly, MAX_DIRICHLET_N } from '@/lib/proofs/pigeonhole';
import { chain, extremalSequence, guaranteedRun, labels, longestMonotone, randomSequence, MAX_SEQUENCE } from '@/lib/proofs/erdosSzekeres';

describe('generalised pigeonhole', () => {
  it('the fullest box holds at least ⌈n/k⌉, and the even spread attains it', () => {
    for (let k = 1; k <= 12; k++)
      for (let n = 0; n <= 40; n++) {
        const counts = boxCounts(spreadEvenly(n, k), k);
        expect(counts.reduce((a, b) => a + b, 0)).toBe(n);
        expect(Math.max(...counts)).toBe(ceilDiv(n, k));
      }
    expect(ceilDiv(13, 4)).toBe(4);
    expect(ceilDiv(12, 4)).toBe(3);
  });

  it('ignores out-of-range boxes', () => {
    expect(boxCounts([0, 1, 5, -1, 1], 2)).toEqual([1, 2]);
  });
});

describe('parsing lists and reals', () => {
  it('accepts lists and refuses bad ones with a message', () => {
    expect(parseNumberList('12, 34 56', { min: 10, max: 99, maxCount: 14 })).toEqual({ ok: true, values: [12, 34, 56] });
    for (const bad of ['', 'abc', '1e9', '5', '12 12', '3.5', Array(20).fill('11').join(' ')]) {
      const r = parseNumberList(bad, { min: 10, max: 99, maxCount: 14, distinct: true });
      expect(r.ok).toBe(false);
    }
  });

  it('reads decimals and fractions, refusing division by zero and huge values', () => {
    expect(parseReal('22/7')).toEqual({ ok: true, value: 22 / 7 });
    expect(parseReal('−0.5')).toEqual({ ok: true, value: -0.5 });
    expect(parseReal('.25')).toEqual({ ok: true, value: 0.25 });
    for (const bad of ['', '1/0', 'abc', '1e9', '()', '√2', '99999999999999999999']) expect(parseReal(bad).ok).toBe(false);
  });
});

describe('equal-sum subsets (IMO 1972, Problem 1)', () => {
  it('always finds two disjoint non-empty subsets with equal sums among ten two-digit numbers', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const nums = randomTwoDigit(seed);
      expect(new Set(nums).size).toBe(10);
      const r = equalSumSubsets(nums);
      expect(r.subsets).toBe(1023);
      expect(r.maxSum).toBeLessThanOrEqual(945);
      expect(r.pair).not.toBeNull();
      const { a, b, sum } = r.pair!;
      expect(a.length).toBeGreaterThan(0);
      expect(b.length).toBeGreaterThan(0);
      expect(a.filter((i) => b.includes(i))).toEqual([]);
      expect(a.reduce((s, i) => s + nums[i], 0)).toBe(sum);
      expect(b.reduce((s, i) => s + nums[i], 0)).toBe(sum);
    }
  });

  it('can miss for powers of two, where every subset sum is different', () => {
    const r = equalSumSubsets([1, 2, 4, 8, 16, 32, 64]);
    expect(r.pair).toBeNull();
    expect(r.distinctSums).toBe(127);
  });
});

describe('Dirichlet’s approximation theorem', () => {
  it('finds q ≤ N with |qα − p| < 1/N for many α and N', () => {
    const alphas = [Math.SQRT2, Math.PI, Math.E, (1 + Math.sqrt(5)) / 2, 0.5, -3.3, 1e6 - 0.123, 22 / 7, 0];
    for (const alpha of alphas)
      for (const N of [1, 2, 3, 7, 10, 50, MAX_DIRICHLET_N]) {
        const d = dirichletBoxes(alpha, N);
        expect(d.points).toHaveLength(d.N + 1);
        expect(d.q).toBeGreaterThanOrEqual(1);
        expect(d.q).toBeLessThanOrEqual(d.N);
        expect(d.error).toBeLessThan(1 / d.N + 1e-9);
        expect(d.best.error).toBeLessThanOrEqual(d.error + 1e-12);
      }
  });

  it('recovers 355/113 for π', () => {
    const d = dirichletBoxes(Math.PI, 120);
    expect(d.best).toMatchObject({ q: 113, p: 355 });
  });

  it('clamps N', () => {
    expect(dirichletBoxes(Math.PI, 0).N).toBe(1);
    expect(dirichletBoxes(Math.PI, 1e9).N).toBe(MAX_DIRICHLET_N);
  });
});

describe('Erdős–Szekeres', () => {
  it('labels are distinct for distinct terms, and the monotone run is genuine', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const len = 1 + (seed % MAX_SEQUENCE);
      const seq = randomSequence(len, seed);
      const { inc, dec, incPrev, decPrev } = labels(seq);
      const pairs = new Set(inc.map((x, i) => `${x},${dec[i]}`));
      expect(pairs.size).toBe(len);
      const run = longestMonotone(seq)!;
      expect(run.indices.length).toBeGreaterThanOrEqual(guaranteedRun(len));
      for (let k = 1; k < run.indices.length; k++) {
        const [i, j] = [run.indices[k - 1], run.indices[k]];
        expect(i).toBeLessThan(j);
        expect(run.kind === 'increasing' ? seq[i] < seq[j] : seq[i] > seq[j]).toBe(true);
      }
      const end = inc.indexOf(Math.max(...inc));
      expect(chain(incPrev, end)).toHaveLength(inc[end]);
      expect(chain(decPrev, 0)).toEqual([0]);
    }
  });

  it('n² terms are not enough: the block sequence has no run longer than n', () => {
    for (let n = 1; n <= 7; n++) {
      const s = extremalSequence(n);
      expect(s).toHaveLength(n * n);
      expect(longestMonotone(s)!.indices).toHaveLength(n);
      expect(guaranteedRun(n * n + 1)).toBe(n + 1);
      expect(guaranteedRun(n * n)).toBe(n);
    }
    expect(guaranteedRun(0)).toBe(0);
    expect(guaranteedRun(1)).toBe(1);
    expect(guaranteedRun(2)).toBe(2);
    expect(longestMonotone([])).toBeNull();
  });
});

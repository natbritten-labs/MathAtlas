import { describe, expect, it } from 'vitest';
import {
  GAMES,
  bernoulliCertaintyEquivalent,
  collectCoupons,
  couponDistribution,
  couponExpected,
  couponVariance,
  derangements,
  expectedValue,
  matchProbability,
  playGame,
  randomMatches,
  stPetersburg,
  stPetersburgCapped,
} from '@/lib/probability/expectation';
import { TAIL_CASES, binomialDeviation, chebyshevBound, exactTail, moments, sumDistribution, varianceOfSum } from '@/lib/probability/variance';
import { mulberry32 } from '@/lib/probability/random';
import { factorial } from '@/lib/probability/counting';

describe('expected value', () => {
  it('long-run averages approach the expected value', () => {
    const rng = mulberry32(2);
    for (const g of GAMES) {
      expect(g.probs.reduce((a, b) => a + b, 0), g.id).toBeCloseTo(1, 12);
      let s = 0;
      const n = 200_000;
      for (let i = 0; i < n; i++) s += playGame(rng, g);
      const sd = moments(g.values, g.probs).sd;
      expect(Math.abs(s / n - expectedValue(g.values, g.probs)), g.id).toBeLessThan((5 * sd) / Math.sqrt(n));
    }
    expect(expectedValue([1, -1], [18 / 37, 19 / 37])).toBeCloseTo(-1 / 37, 12);
  });
});

describe('hat check', () => {
  it('derangements', () => {
    expect([0, 1, 2, 3, 4, 5, 6].map(derangements)).toEqual([1, 0, 1, 2, 9, 44, 265]);
    expect(derangements(10)).toBe(1_334_961);
  });

  it('match probabilities sum to 1, have mean 1, and approach Poisson(1)', () => {
    for (const n of [1, 2, 5, 12, 60]) {
      const ps = Array.from({ length: n + 1 }, (_, k) => matchProbability(n, k));
      expect(ps.reduce((a, b) => a + b, 0), String(n)).toBeCloseTo(1, 10);
      expect(ps.reduce((s, p, k) => s + k * p, 0), String(n)).toBeCloseTo(1, 10);
    }
    expect(matchProbability(8, 0)).toBeCloseTo(derangements(8) / factorial(8), 14);
    expect(matchProbability(60, 0)).toBeCloseTo(Math.exp(-1), 12);
    expect(matchProbability(60, 2)).toBeCloseTo(Math.exp(-1) / 2, 12);
  });

  it('simulated permutations average one match', () => {
    const rng = mulberry32(8);
    let s = 0;
    for (let i = 0; i < 40_000; i++) s += randomMatches(rng, 20);
    expect(Math.abs(s / 40_000 - 1)).toBeLessThan(0.025);
  });
});

describe('coupon collector', () => {
  it('n H(n) and the exact distribution agree', () => {
    expect(couponExpected(6)).toBeCloseTo(14.7, 12);
    for (const n of [2, 6, 20]) {
      const d = couponDistribution(n, 2000);
      expect(d.reduce((a, b) => a + b, 0), String(n)).toBeCloseTo(1, 9);
      const mean = d.reduce((s, p, t) => s + t * p, 0);
      const v = d.reduce((s, p, t) => s + (t - mean) ** 2 * p, 0);
      expect(mean, String(n)).toBeCloseTo(couponExpected(n), 6);
      expect(v / couponVariance(n), String(n)).toBeCloseTo(1, 4);
    }
  });

  it('simulation agrees', () => {
    const rng = mulberry32(50);
    let s = 0;
    for (let i = 0; i < 4000; i++) s += collectCoupons(rng, 50).at(-1)!;
    expect(Math.abs(s / 4000 - couponExpected(50)) / couponExpected(50)).toBeLessThan(0.02);
    const firsts = collectCoupons(rng, 10);
    expect(firsts.length).toBe(10);
    expect(firsts[0]).toBe(1);
  });
});

describe('St Petersburg', () => {
  it('a capped bank gives a price that grows like log₂ of the cap', () => {
    expect(stPetersburgCapped(2)).toBeCloseTo(2, 12);
    expect(stPetersburgCapped(2 ** 10)).toBeCloseTo(11, 12);
    expect(stPetersburgCapped(2 ** 20)).toBeCloseTo(21, 12);
    expect(stPetersburgCapped(1e6)).toBeGreaterThan(20);
    expect(stPetersburgCapped(1e6)).toBeLessThan(22);
  });

  it('payouts are powers of two, half of them 2', () => {
    const rng = mulberry32(3);
    const xs = Array.from({ length: 20_000 }, () => stPetersburg(rng));
    expect(xs.every((x) => Math.log2(x) % 1 === 0 && x >= 2)).toBe(true);
    expect(Math.abs(xs.filter((x) => x === 2).length / xs.length - 0.5)).toBeLessThan(0.015);
  });

  it('log utility values the game modestly', () => {
    expect(bernoulliCertaintyEquivalent(0)).toBeCloseTo(4, 9);
    expect(bernoulliCertaintyEquivalent(1000)).toBeGreaterThan(10);
    expect(bernoulliCertaintyEquivalent(1000)).toBeLessThan(12);
  });
});

describe('variance and Chebyshev', () => {
  it('moments of a die', () => {
    const m = moments([1, 2, 3, 4, 5, 6], Array(6).fill(1 / 6));
    expect(m.mean).toBeCloseTo(3.5, 12);
    expect(m.variance).toBeCloseTo(35 / 12, 12);
  });

  it('every exact tail is under the bound, and the worst case meets it', () => {
    for (const c of TAIL_CASES)
      for (let k = 1; k <= 4; k += 0.25) expect(exactTail(c.id, k), `${c.id} ${k}`).toBeLessThanOrEqual(chebyshevBound(k) + 1e-12);
    expect(exactTail('extreme', 2)).toBeCloseTo(chebyshevBound(2), 12);
    expect(exactTail('normal', 2)).toBeCloseTo(0.0455, 4);
    expect(exactTail('uniform', 2)).toBe(0);
    expect(exactTail('exponential', 2)).toBeCloseTo(Math.exp(-3), 12);
  });

  it('variances of independent sums add', () => {
    for (const n of [1, 2, 5, 10]) {
      const d = sumDistribution([1, 2, 3, 4, 5, 6], Array(6).fill(1 / 6), n);
      const m = moments([...d.keys()], [...d.values()]);
      expect(m.mean).toBeCloseTo(3.5 * n, 9);
      expect(m.variance).toBeCloseTo((35 / 12) * n, 9);
    }
    expect(sumDistribution([1, 2, 3, 4, 5, 6], Array(6).fill(1 / 6), 2).get(7)).toBeCloseTo(6 / 36, 12);
    expect(varianceOfSum(1, 1, -1)).toBe(0);
    expect(varianceOfSum(3, 4, 0)).toBe(25);
  });

  it('binomial deviations shrink and obey Chebyshev', () => {
    const a = binomialDeviation(100, 0.5, 0.1);
    const b = binomialDeviation(1000, 0.5, 0.1);
    expect(b).toBeLessThan(a / 100);
    expect(a).toBeLessThanOrEqual(0.25 / (100 * 0.01));
    expect(binomialDeviation(10, 0.5, 0)).toBe(1);
    // P(|S/4 − 1/2| ≥ 1/4) = P(S ≤ 1) + P(S ≥ 3) = 10/16
    expect(binomialDeviation(4, 0.5, 0.25)).toBeCloseTo(10 / 16, 12);
  });
});

describe('tail cases and linked dice', () => {
  it('tail-case samplers are standardised and match the exact tails', async () => {
    const { sampleTailCase, linkedDiceSum, sampleLinkedDice } = await import('@/lib/probability/variance');
    const rng = mulberry32(17);
    for (const c of TAIL_CASES) {
      const xs = Array.from({ length: 100_000 }, () => sampleTailCase(rng, c.id));
      const m = xs.reduce((a, b) => a + b, 0) / xs.length;
      const v = xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length;
      expect(Math.abs(m), c.id).toBeLessThan(0.02);
      expect(v, c.id).toBeCloseTo(1, 1);
      for (const k of [1.5, 2]) {
        const share = xs.filter((x) => Math.abs(x) >= k - 1e-12).length / xs.length;
        expect(Math.abs(share - exactTail(c.id, k)), `${c.id} ${k}`).toBeLessThan(0.006);
      }
    }
    for (const linking of ['independent', 'copies', 'opposites'] as const)
      for (const n of [1, 2, 5, 6]) {
        const d = linkedDiceSum(n, linking);
        const m = moments([...d.keys()], [...d.values()]);
        const expected = linking === 'independent' ? n * 35 / 12 : linking === 'copies' ? n * n * 35 / 12 : (n % 2) * 35 / 12;
        expect(m.variance, `${linking} ${n}`).toBeCloseTo(expected, 9);
        expect(m.mean).toBeCloseTo(3.5 * n, 9);
        const x = sampleLinkedDice(rng, n, linking);
        expect(d.has(x)).toBe(true);
      }
  });
});

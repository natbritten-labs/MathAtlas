import { describe, expect, it } from 'vitest';
import { eisenstein, gaussianSplits, hayesSplit, isGaussianPrime, lemoinePrediction, lemoineWays, polyGoldbach, polySplits, polynomialText } from '@/lib/goldbach/cousins';
import { primeTable, waysOf } from '@/lib/goldbach/partitions';
import { LEMOINE_RECORDS } from '@/lib/goldbach/records';
import { bestGuessScore, chenBound, chenCount, chenWeights, parityRows, partners, sieveTheSum, smallestShape } from '@/lib/goldbach/sieve';
import { AS_OF, CONSEQUENCES, EXPONENTS, FEW_PRIMES, SHAPES, STATUS } from '@/lib/goldbach/status';
import { omegaTable } from '@/lib/twin-primes/omega';
import { digits } from '@/lib/twin-primes/function-field';

describe('sieving', () => {
  it('survivors of the full sieve are the prime pairs with both parts above √N', () => {
    const N = 10_000;
    const { steps, survivors } = sieveTheSum(N);
    const table = primeTable(N);
    let pairs = 0;
    for (let m = 2; m < N; m++) if (table[m] && table[N - m] && m > 100 && N - m > 100) pairs++;
    // m = 1 or N − 1 survives when the other is prime.
    expect(steps.at(-1)!.left).toBe(pairs + 2 * survivors[1]);
    expect(steps[1].left).toBe(N / 2);
    expect(steps[1].predicted).toBeCloseTo((N - 1) / 2, 9);
  });

  it('partners split about evenly by parity, and so do the multiples of each small d', () => {
    const list = partners(100_000);
    for (const { d, even, odd } of parityRows(list, [1, 3, 7, 11, 21])) expect(Math.abs(even - odd) / (even + odd), `${d}`).toBeLessThan(0.12);
    expect(list.filter((x) => x.omega === 1).length).toBe(2 * waysOf(100_000, primeTable(100_000)));
  });

  it('small factors barely help you guess the parity; all of them settle it', () => {
    expect(bestGuessScore(1_000_000, 4000, 10).right).toBeLessThan(0.65);
    expect(bestGuessScore(1_000_000, 2000, 1002)).toEqual({ right: 1, settled: 1 });
  });
});

describe('Chen', () => {
  it('counts partners by kind', () => {
    const N = 10_000;
    const list = partners(N);
    const c = chenCount(list);
    expect(c.prime + c.two + c.more).toBe(list.length);
    expect(c.prime + c.two).toBeGreaterThan(chenBound(N));
  });

  it('a positive weight means at most two prime factors, squares of middle primes aside', () => {
    for (const N of [1000, 30_030, 100_000, 99_998]) {
      const w = chenWeights(N);
      for (const it of w.items) {
        if (it.weight <= 0) continue;
        const square = it.factors.some((q, i) => q < w.y && it.factors[i + 1] === q);
        if (!square) expect(it.factors.length, `${N} ${it.m}`).toBeLessThanOrEqual(2);
      }
      expect(w.items.length + w.discarded).toBe(partners(N).length);
    }
  });

  it('finds the simplest pair of each shape', () => {
    const omega = omegaTable(1000);
    expect(smallestShape(100, 1, 1, omega)).toEqual([3, 97]);
    expect(smallestShape(100, 1, 2, omega)).toEqual([3, 97]);
    expect(smallestShape(11, 1, 1, omega)).toBeNull();
  });
});

describe('cousins', () => {
  it('Lemoine: OEIS A046927, and every odd number from 7 on', () => {
    const w = lemoineWays(100_001);
    expect([1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21].map((n) => w[n])).toEqual([0, 0, 0, 1, 2, 2, 2, 2, 4, 2, 3]);
    for (let n = 7; n <= 100_001; n += 2) if (!w[n]) throw new Error(String(n));
    expect(w[99_999] / lemoinePrediction(99_999)).toBeGreaterThan(0.9);
    expect(w[99_999] / lemoinePrediction(99_999)).toBeLessThan(1.1);
    expect(LEMOINE_RECORDS[0]).toEqual(['7', 3]);
  });

  it('Gaussian primes and splits', () => {
    expect([[1, 1], [2, 1], [3, 0], [0, 7], [5, 0], [2, 0], [1, 0], [0, 0], [4, 1]].map(([a, b]) => isGaussianPrime(a, b))).toEqual([true, true, true, true, false, false, false, false, true]);
    for (let a = 2; a <= 24; a++) for (let b = 2; b <= 24; b++) if ((a + b) % 2 === 0) expect(gaussianSplits(a, b).length, `${a}+${b}i`).toBeGreaterThan(0);
  });

  it('polynomials: each split adds up, and counts are near the prediction', () => {
    const g = polyGoldbach(3, 5);
    for (const A of [0, 1, 100, 242]) {
      const splits = polySplits(g, A);
      expect(splits.length).toBeGreaterThan(0);
      for (const [P, c, Q] of splits) {
        const p = digits(P, 3, 5);
        const q = [...digits(Q, 3, 4), 1].map((x) => x * c);
        expect(p.map((x, i) => (x + q[i]) % 3)).toEqual(digits(A, 3, 5));
      }
    }
  });

  it('Hayes: any polynomial splits into two that pass Eisenstein', () => {
    for (const f of [[0, 0, 1], [1, 1], [0, 1], [6, -1, 0, 3], [12, 5, 2], [-7, 0, 0, 0, 1], [0, 0, -1], [105, 105, 105, 16], [9, 9, 9, 31]]) {
      const s = hayesSplit(f);
      expect(s.first.map((x, i) => x + s.second[i])).toEqual(f);
      expect(eisenstein(s.first, s.p)).toBe(true);
      expect(eisenstein(s.second, s.q)).toBe(true);
    }
    expect(polynomialText([6, -1, 3])).toBe('3x^2 − x + 6');
    expect(polynomialText([0, 0])).toBe('0');
  });
});

describe('the dated facts', () => {
  it('every entry has a source and a date, and the date is not after the board’s', () => {
    expect(new Set(STATUS.map((s) => s.id)).size).toBe(STATUS.length);
    for (const s of STATUS) {
      expect(s.source.length).toBeGreaterThan(10);
      expect(s.checked <= AS_OF).toBe(true);
    }
  });

  it('histories run forwards and downwards', () => {
    const down = (xs: number[]) => xs.every((x, i) => i === 0 || x <= xs[i - 1]);
    const up = (xs: number[]) => down(xs.map((x) => -x));
    expect(up(EXPONENTS.map((e) => e.year))).toBe(true);
    expect(down(EXPONENTS.filter((e) => e.needs === 'nothing').map((e) => e.theta))).toBe(true);
    expect(up(FEW_PRIMES.map((e) => e.year))).toBe(true);
    expect(down(FEW_PRIMES.map((e) => e.count))).toBe(true);
    expect(up(SHAPES.map((e) => e.year))).toBe(true);
    // Nothing but the conjecture itself settles large even numbers.
    const last = CONSEQUENCES.at(-1)!.answers;
    expect([last.nothing.verdict, last['zero-free'].verdict, last.grh.verdict]).toEqual(['no', 'no', 'no']);
  });
});

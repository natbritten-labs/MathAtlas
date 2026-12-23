import { describe, expect, it } from 'vitest';
import { IRREGULAR_SHARE, bernoulliModP, evenBernoulli, expectedIndexShare, irregularIndices, vonStaudtDenominator } from '@/lib/fermat/bernoulli';
import { MILESTONES, coverage, reduceExponent, settledTable } from '@/lib/fermat/exponents';
import { primesUpTo } from '@/lib/langlands/arith';

const B = (n: number | string) => BigInt(n);

describe('Bernoulli numbers', () => {
  const table = evenBernoulli(60);
  it('matches known values and von Staudt–Clausen denominators', () => {
    expect(table[1]).toEqual({ num: B(1), den: B(6) });
    expect(table[6]).toEqual({ num: B(-691), den: B(2730) });
    expect(table[16]).toEqual({ num: B('-7709321041217'), den: B(510) });
    for (let k = 1; k <= 60; k++) expect(table[k].den).toBe(vonStaudtDenominator(2 * k));
  });

  it('satisfies the defining recurrence Σ C(m+1, j) B_j = 0 modulo a large prime', () => {
    const q = B(1_000_000_007);
    const pow = (b: bigint, e: bigint) => { let r = B(1); let x = ((b % q) + q) % q; for (let k = e; k > B(0); k >>= B(1)) { if (k & B(1)) r = (r * x) % q; x = (x * x) % q; } return r; };
    const val = table.map(({ num, den }) => (((num % q) + q) % q) * pow(den, q - B(2)) % q);
    const half = pow(B(2), q - B(2));
    for (const m of [10, 24, 51]) {
      let sum = B(0);
      let c = B(1);
      for (let j = 0; j <= m; j++) {
        const b = j === 1 ? q - half : j % 2 ? B(0) : val[j / 2];
        sum = (sum + (c % q) * b) % q;
        c = (c * B(m + 1 - j)) / B(j + 1);
      }
      expect(sum).toBe(B(0));
    }
  });

  it('agrees with the exact numerators modulo p', () => {
    for (const p of [5, 7, 37, 59, 101, 113]) {
      const mod = bernoulliModP(p);
      mod.forEach((r, i) => {
        const { num, den } = table[i + 1];
        expect((((num - B(r) * den) % B(p)) + B(p)) % B(p)).toBe(B(0));
      });
    }
  });
});

describe('regular primes', () => {
  it('finds the published irregular primes below 300 and their pairs', () => {
    const irregular = primesUpTo(300).filter((p) => p > 2 && irregularIndices(p).length);
    expect(irregular).toEqual([37, 59, 67, 101, 103, 131, 149, 157, 233, 257, 263, 271, 283, 293]);
    expect(irregularIndices(37)).toEqual([32]);
    expect(irregularIndices(59)).toEqual([44]);
    expect(irregularIndices(67)).toEqual([58]);
    expect(irregularIndices(157)).toEqual([62, 110]);
    expect(irregularIndices(691)).toEqual([12, 200]);
    expect(irregularIndices(3)).toEqual([]);
  });

  it('the heuristic shares add up', () => {
    let sum = 0;
    for (let r = 0; r < 12; r++) sum += expectedIndexShare(r);
    expect(sum).toBeCloseTo(1, 10);
    expect(1 - expectedIndexShare(0)).toBeCloseTo(IRREGULAR_SHARE, 12);
  });
});

describe('exponents', () => {
  it('every n ≥ 3 has a divisor that is 4 or an odd prime', () => {
    for (let n = 3; n <= 3000; n++) {
      const r = reduceExponent(n);
      expect(r.divisors.length).toBeGreaterThan(0);
      for (const d of r.divisors) expect(n % d).toBe(0);
    }
  });

  it('dates the exponents', () => {
    const year = (n: number) => reduceExponent(n).first!.milestone.year;
    expect([4, 3, 5, 14, 7, 11, 37, 101, 74].map(year)).toEqual([1640, 1770, 1825, 1832, 1839, 1850, 1857, 1937, 1857]);
    expect(year(4_000_037)).toBe(1995);
    expect(year(1024)).toBe(1640);
    const years = MILESTONES.map((m) => m.year);
    expect([...years].sort((a, b) => a - b)).toEqual(years);
    expect(settledTable(100)).toHaveLength(98);
  });

  it('coverage approaches the product density', () => {
    const c = coverage([4, 3, 5, 7], 200_000);
    expect(c.density).toBeCloseTo(1 - (3 / 4) * (2 / 3) * (4 / 5) * (6 / 7), 12);
    expect(c.covered / c.total).toBeCloseTo(c.density, 3);
    expect(coverage([], 100).covered).toBe(0);
  });
});

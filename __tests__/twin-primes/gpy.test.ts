import { describe, expect, it } from 'vitest';
import {
  MAX_ZHANG_K,
  bestOneDimensionalM,
  besselJ,
  besselZero,
  createPrimeTuple,
  evalWeight,
  gpyLeftSide,
  optimiseOneDimensional,
  primeTupleWidth,
  smallestBesselK,
  smallestGpyK,
  stepPrimeTuple,
} from '@/lib/twin-primes/gpy';
import { isAdmissible } from '@/lib/twin-primes/admissible';
import { primesUpTo } from '@/lib/abc/factor';

describe('the GPY condition (3.4)', () => {
  it('reproduces the table of C(θ) in Goldston–Pintz–Yıldırım, Primes in Tuples I', () => {
    const table: [number, number, number][] = [
      [1, 7, 1],
      [0.95, 8, 1],
      [0.9, 9, 1],
      [0.85, 11, 1],
      [0.8, 16, 1],
      [0.75, 21, 2],
      [0.7, 31, 2],
      [0.65, 51, 3],
      [0.6, 111, 5],
      [0.55, 421, 10],
    ];
    for (const [theta, k, ell] of table) expect(smallestGpyK(theta), `θ = ${theta}`).toEqual({ k, ell });
  });

  it('fails exactly at θ = 1/2, the Bombieri–Vinogradov level', () => {
    expect(smallestGpyK(0.5)).toBeNull();
    expect(smallestGpyK(0.3)).toBeNull();
    expect(smallestGpyK(Number.NaN)).toBeNull();
    // The left side approaches 2θ = 1 but never reaches it.
    for (const [k, ell] of [[100, 5], [10_000, 50], [1e8, 5000]]) expect(gpyLeftSide(0.5, k, ell)).toBeLessThan(1);
    expect(gpyLeftSide(1, 6, 1)).toBe(1); // k = 6 just fails with ℓ = 1
  });

  it('reproduces Polymath8a Table 3, Theorem 2.6 (real ℓ ≥ 1), from Zhang’s ϖ = 1/1168', () => {
    expect(smallestGpyK(0.5 + 2 / 4, true)!.k).toBe(7);
    expect(smallestGpyK(0.5 + 2 / 168, true)!.k).toBe(7140);
    const zhang = smallestGpyK(0.5 + 2 / 1168, true)!;
    expect(zhang.k).toBe(341_640);
    expect(Math.abs(zhang.ell - 291.8)).toBeLessThan(0.1);
    // (Table 3’s row for ϖ = 7/600 lists 3461 under Theorem 2.6, which the theorem’s inequality does not
    // give at that ϖ; its Theorem 2.12 entry, 630, is reproduced below.)
  });
});

describe('Bessel functions', () => {
  it('has the standard first zeros', () => {
    expect(besselZero(0)).toBeCloseTo(2.404825557695773, 10);
    expect(besselZero(1)).toBeCloseTo(3.831705970207512, 10);
    expect(besselZero(2)).toBeCloseTo(5.135622301840683, 10);
    expect(besselZero(10)).toBeCloseTo(14.4755006865545, 9);
    expect(besselJ(0, 1)).toBeCloseTo(0.7651976865579666, 13);
    expect(besselJ(1, 30)).toBeCloseTo(-0.11875106261662, 11);
    expect(besselJ(5, 20)).toBeCloseTo(0.15116976798239, 10);
  });

  it('switches to Olver’s expansion smoothly for large orders', () => {
    // The recurrence-based zero at 1499 and the asymptotic one at 1500 differ by about one spacing in ν.
    const a = besselZero(1499);
    const b = besselZero(1500);
    expect(b - a).toBeGreaterThan(1);
    expect(b - a).toBeLessThan(1.01);
  });

  it('gives the one-dimensional optimum 4k(k − 1)/j²_{k−2}, always below 4', () => {
    expect(bestOneDimensionalM(2)).toBeCloseTo(8 / 2.404825557695773 ** 2, 12);
    let prev = 0;
    for (const k of [2, 3, 6, 10, 100, 1000, 1e5, 1e7]) {
      const M = bestOneDimensionalM(k);
      expect(M).toBeGreaterThan(prev);
      expect(M).toBeLessThan(4);
      prev = M;
    }
    expect(bestOneDimensionalM(1)).toBe(0);
  });

  it('reproduces Polymath8a Table 3, Theorem 2.12', () => {
    expect(smallestBesselK(1 / 4)).toBe(6);
    expect(smallestBesselK(7 / 600)).toBe(630);
    expect(smallestBesselK(1 / 168)).toBe(1781);
    expect(smallestBesselK(1 / 1168)).toBe(34_429);
    expect(smallestBesselK(0)).toBeNull();
  });
});

describe('optimising the weight with polynomials', () => {
  it('converges to the Bessel optimum as the degree grows', () => {
    for (const k of [2, 3, 6, 10, 20]) {
      const exact = bestOneDimensionalM(k);
      let prev = 0;
      for (const d of [0, 1, 2, 4, 6, 8]) {
        const { M } = optimiseOneDimensional(k, d);
        expect(M).toBeGreaterThanOrEqual(prev - 1e-9);
        expect(M).toBeLessThanOrEqual(exact + 1e-7);
        prev = M;
      }
      expect(prev / exact).toBeGreaterThan(0.99999);
    }
  });

  it('gives GPY’s ratio for the single weight (1 − x)^ℓ', () => {
    // With only (1 − x)^ℓ the ratio is 2k(2ℓ + 1)/((ℓ + 1)(k + 2ℓ + 1)), twice GPY’s left side at θ = 1.
    // Degree 0 is f = 1, that is ℓ = 0.
    for (const k of [3, 7, 20]) expect(optimiseOneDimensional(k, 0).M).toBeCloseTo(2 * gpyLeftSide(1, k, 0), 10);
  });

  it('normalises f(0) = 1 and stays finite at the slider extremes', () => {
    for (const [k, d] of [[2, 0], [2, 10], [200, 10], [5000, 10], [1, 3], [1e9, 99]]) {
      const fit = optimiseOneDimensional(k, d);
      expect(Number.isFinite(fit.M)).toBe(true);
      expect(evalWeight(fit.coeffs, 0)).toBeCloseTo(1, 9);
      expect(fit.coeffs.every(Number.isFinite)).toBe(true);
    }
  });
});

describe('Zhang’s tuple', () => {
  it('recomputes Trudgian’s width 59,874,594 for k₀ = 3,500,000 (under Zhang’s 70 million)', () => {
    const r = primeTupleWidth(3_500_000);
    expect(r.width).toBe(59_874_594);
    expect(r.first).toBe(3_500_017);
  }, 60_000);

  it('builds admissible tuples from the primes above k', () => {
    for (const k of [6, 10, 50, 632]) {
      const ps = primesUpTo(20 * k + 100).filter((p) => p > k).slice(0, k);
      expect(isAdmissible(ps)).toBe(true);
      expect(primeTupleWidth(k).width).toBe(ps[ps.length - 1] - ps[0]);
    }
    expect(primeTupleWidth(632).width).toBe(5028);
  });

  it('runs in slices and clamps k', () => {
    const t = createPrimeTuple(200_000);
    let slices = 0;
    while (stepPrimeTuple(t, 0)) slices++;
    expect(slices).toBeGreaterThan(5);
    expect(t.found).toBe(200_000);
    expect(createPrimeTuple(1e12).k).toBe(MAX_ZHANG_K);
    expect(createPrimeTuple(-4).k).toBe(1);
  });
});

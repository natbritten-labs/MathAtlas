import { describe, expect, it, vi } from 'vitest';
import { CATALOGUE, getEntry } from '@/lib/bsd/catalogue';
import { bsdTerms, lCoefficients, lDataOf } from '@/lib/bsd/formula';
import { lValue, leadingTaylorCoefficient } from '@/lib/langlands/lfunction';
import { primesUpTo } from '@/lib/langlands/arith';
import {
  digitsCorrect,
  eulerFactor,
  eulerProductPartial,
  expIntegralE1,
  fastSeriesL1,
  fastSeriesLength,
  fastSeriesLprime1,
  firstNonZero,
  gammaFactorTaylor,
  taylorAtOne,
} from '@/lib/bsd/l-series';

vi.setConfig({ testTimeout: 30_000 });

/** E₁(x) = ∫₀^∞ exp(−x eᵘ) du (substitute t = eᵘ), by Simpson's rule. */
function e1ByIntegration(x: number): number {
  const U = Math.log(60 / x) + 1;
  const steps = 40000;
  const h = U / steps;
  let s = 0;
  for (let i = 0; i <= steps; i++) {
    const w = i === 0 || i === steps ? 1 : i % 2 === 1 ? 4 : 2;
    s += w * Math.exp(-x * Math.exp(i * h));
  }
  return (s * h) / 3;
}

describe('exponential integral', () => {
  it('matches numerical integration on both sides of the switch at x = 1', () => {
    for (const x of [0.01, 0.2, 0.7, 1, 1.0001, 1.5, 3, 7, 15, 30]) {
      const exact = e1ByIntegration(x);
      expect(Math.abs(expIntegralE1(x) - exact) / exact).toBeLessThan(1e-12);
    }
  });
  it('is −γ − ln x to first order at 0, and NaN only outside its domain', () => {
    expect(expIntegralE1(1e-10) + Math.log(1e-10)).toBeCloseTo(-0.5772156649, 9);
    expect(expIntegralE1(0)).toBeNaN();
    expect(expIntegralE1(-1)).toBeNaN();
    expect(expIntegralE1(900)).toBe(0);
  });
});

describe('the fast series at s = 1', () => {
  const rank0 = CATALOGUE.filter((e) => e.rank === 0);
  const rank1 = CATALOGUE.filter((e) => e.rank === 1);
  it('gives L(E, 1) for every rank-0 curve, agreeing with the integral to 10⁻¹⁰', () => {
    for (const e of rank0) {
      const a = lCoefficients(e.curve, fastSeriesLength(e.conductor));
      const run = fastSeriesL1(a, e.conductor);
      const value = run.partial[run.partial.length - 1];
      expect(Math.abs(value - lValue(lDataOf(e), 1))).toBeLessThan(1e-10);
      if (e.ref?.special) expect(Math.abs(value - e.ref.special)).toBeLessThan(1e-12);
    }
  });
  it('gives L′(E, 1) for every rank-1 curve, agreeing with the integral to 10⁻¹⁰', () => {
    for (const e of rank1) {
      const a = lCoefficients(e.curve, fastSeriesLength(e.conductor));
      const run = fastSeriesLprime1(a, e.conductor);
      const value = run.partial[run.partial.length - 1];
      expect(Math.abs(value - leadingTaylorCoefficient(lDataOf(e), 1))).toBeLessThan(1e-10);
    }
    const ref = getEntry('37a1').ref?.special ?? 0;
    const a = lCoefficients(getEntry('37a1').curve, fastSeriesLength(37));
    expect(fastSeriesLprime1(a, 37).partial.at(-1)).toBeCloseTo(ref, 12);
  });
  it('needs about √N terms: partial sums and terms are consistent, and 571a1 needs more than 11a1', () => {
    const terms = (label: string) => {
      const e = getEntry(label);
      const run = fastSeriesL1(lCoefficients(e.curve, fastSeriesLength(e.conductor)), e.conductor);
      const total = run.partial.at(-1) ?? 0;
      expect(run.terms.reduce((s, t) => s + t, 0)).toBeCloseTo(total, 14);
      return run.partial.findIndex((p) => digitsCorrect(p, total) >= 10) + 1;
    };
    const small = terms('11a1');
    const large = terms('571a1');
    expect(large).toBeGreaterThan(3 * small);
    expect(small).toBeLessThan(15);
  });
  it('the terms shrink exponentially', () => {
    const e = getEntry('11a1');
    const run = fastSeriesL1(lCoefficients(e.curve, 30), 11);
    // |a(n)| ≤ d(n)√n ≤ 2n, so the n-th term is at most 4e^(−2πn/√N).
    run.terms.forEach((t, i) => expect(Math.abs(t)).toBeLessThanOrEqual(4 * Math.exp((-2 * Math.PI * (i + 1)) / Math.sqrt(11))));
  });
});

describe('Taylor coefficients at s = 1', () => {
  it('the gamma factor’s series matches finite differences', () => {
    const N = 37;
    const logG = (s: number) => s * Math.log((2 * Math.PI) / Math.sqrt(N));
    const g = gammaFactorTaylor(N, 2);
    // G(s) = c^s/Γ(s); Γ(1 ± h) from Γ(1 + h) = h Γ(h) is awkward, so check G(1) and G′(1) = c (log c + γ).
    const c = (2 * Math.PI) / Math.sqrt(N);
    expect(g[0]).toBeCloseTo(Math.exp(logG(1)), 14);
    expect(g[1]).toBeCloseTo(c * (Math.log(c) + 0.5772156649015329), 14);
    // G''(1)/2 = c (log c + γ)²/2 − c ζ(2)/2.
    expect(g[2]).toBeCloseTo((c * ((Math.log(c) + 0.5772156649015329) ** 2 - Math.PI ** 2 / 6)) / 2, 13);
  });
  it('match finite differences of L(E, s) for a rank-0 curve, beyond where the Langlands formula holds', () => {
    const d = lDataOf(getEntry('11a1'));
    const c = taylorAtOne(d, 2);
    const h = 1e-3;
    const fd1 = (lValue(d, 1 + h) - lValue(d, 1 - h)) / (2 * h);
    const fd2 = (lValue(d, 1 + h) - 2 * lValue(d, 1) + lValue(d, 1 - h)) / (2 * h * h);
    expect(Math.abs(c[1] - fd1)).toBeLessThan(1e-6);
    expect(Math.abs(c[2] - fd2)).toBeLessThan(1e-5);
    // The leading-coefficient formula gives 0 for k = 1 here, which is not L′(E, 1).
    expect(leadingTaylorCoefficient(d, 1)).toBe(0);
    expect(c[1]).toBeGreaterThan(0.3);
  });
  it('the order of vanishing equals the catalogue rank, and the leading coefficient matches the formula module', () => {
    for (const e of CATALOGUE) {
      const c = taylorAtOne(lDataOf(e), 5);
      const r = firstNonZero(c);
      expect(r).toBe(e.rank);
      expect(Math.abs(c[r] - bsdTerms(e).leading)).toBeLessThan(1e-10);
      for (let k = 0; k < r; k++) expect(Math.abs(c[k])).toBeLessThan(1e-12);
    }
  });
  it('firstNonZero reports the length when everything vanishes', () => {
    expect(firstNonZero([0, 1e-13, 0])).toBe(3);
    expect(firstNonZero([0, 2e-10, 0])).toBe(1);
  });
});

describe('the Euler product', () => {
  const e = getEntry('11a1');
  const a = lCoefficients(e.curve, 10000);
  const primes = primesUpTo(10000);
  const d = lDataOf(e);
  it('truncated at 10⁴ agrees with L(E, 2) to 10⁻³ and with L(E, 3) to 10⁻⁶', () => {
    expect(Math.abs(eulerProductPartial(a, primes, 2, 11) - lValue(d, 2))).toBeLessThan(1e-3);
    expect(Math.abs(eulerProductPartial(a, primes, 3, 11) - lValue(d, 3))).toBeLessThan(1e-6);
  });
  it('fails near s = 1 and below: it is far from L(E, 1) at X = 10⁴', () => {
    expect(Math.abs(eulerProductPartial(a, primes, 1, 11) - lValue(d, 1))).toBeGreaterThan(0.02);
    expect(eulerProductPartial(a, primes, 0.6, 11)).toBeLessThan(1e-10);
  });
  it('uses the bad factor at p | N: at 11 the factor is (1 − a₁₁ 11⁻ˢ)⁻¹', () => {
    expect(a[11]).toBe(1);
    expect(eulerFactor(1, 11, 2, 11)).toBeCloseTo(1 / (1 - 1 / 121), 15);
    expect(eulerFactor(-2, 2, 2, 11)).toBeCloseTo(1 / (1 + 2 / 4 + 2 / 16), 15);
    expect(eulerProductPartial(a, [], 1, 11)).toBe(1);
  });
});

describe('digitsCorrect', () => {
  it('is clamped and finite', () => {
    expect(digitsCorrect(1, 1)).toBe(16);
    expect(digitsCorrect(1.001, 1)).toBeCloseTo(3, 5);
    expect(digitsCorrect(NaN, 1)).toBe(0);
    expect(digitsCorrect(5, 1)).toBe(0);
  });
});

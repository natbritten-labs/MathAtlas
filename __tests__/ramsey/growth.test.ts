import { describe, it, expect } from 'vitest';
import {
  logFactorial,
  log10ClassicalUpperBound,
  log10ExponentialLowerBound,
  log10AstraExplicitBound,
  astraBoundBecomesMeaningfulAt,
  kthRootGrowthShape,
  log10ThetaShape,
} from '@/lib/ramsey/growth';
import {
  ASTRA_EXPLICIT_CONSTANT,
  classicalMulticolourUpperBound,
  MULTICOLOUR_TRIANGLE,
} from '@/lib/ramsey/constants';

describe('log factorial', () => {
  it('matches small factorials', () => {
    expect(Math.exp(logFactorial(5))).toBeCloseTo(120, 6);
    expect(Math.exp(logFactorial(10))).toBeCloseTo(3628800, 2);
  });

  it('survives where the factorial itself overflows', () => {
    expect(Number.isFinite(logFactorial(100000))).toBe(true);
  });
});

describe('the classical upper bound', () => {
  it('agrees with the closed form on small k', () => {
    // The closed form floors before adding one, so the smooth version sits a
    // little above it — 1.8% at k = 3, and shrinking fast after that.
    const tolerances: Array<[number, number]> = [
      [3, 0.02],
      [4, 0.005],
      [5, 0.002],
      [6, 0.001],
      [10, 0.001],
    ];
    for (const [k, tolerance] of tolerances) {
      const direct = classicalMulticolourUpperBound(k);
      const ratio = 10 ** log10ClassicalUpperBound(k) / direct;
      expect(ratio).toBeGreaterThan(1 - tolerance);
      expect(ratio).toBeLessThan(1 + tolerance);
    }
  });

  it('dominates every known lower bound', () => {
    for (const record of MULTICOLOUR_TRIANGLE) {
      if (record.colours < 2) continue;
      expect(log10ClassicalUpperBound(record.colours)).toBeGreaterThan(
        Math.log10(record.lower) - 1e-9,
      );
    }
  });

  it('eventually outruns any exponential', () => {
    // The whole point: factorial beats c^k, so the pre-2026 gap widened forever.
    const k = 500;
    expect(log10ClassicalUpperBound(k)).toBeGreaterThan(log10ExponentialLowerBound(k));
    const ratioAt100 = log10ClassicalUpperBound(100) - log10ExponentialLowerBound(100);
    const ratioAt500 = log10ClassicalUpperBound(500) - log10ExponentialLowerBound(500);
    expect(ratioAt500).toBeGreaterThan(ratioAt100);
  });
});

describe("Astra's explicit bound", () => {
  it('uses the constant from the Lean certificate', () => {
    expect(ASTRA_EXPLICIT_CONSTANT).toBeCloseTo(5.232e-18, 21);
  });

  it('is vacuous for every k anyone will ever compute', () => {
    // A negative log10 means the bound is a positive number below 1, which is
    // true and says nothing. This is the honesty guard: no demo may present
    // this curve as a usable numeric bound at small k.
    for (const k of [10, 100, 1000, 1e6, 1e12]) {
      expect(log10AstraExplicitBound(k)).toBeLessThan(0);
    }
  });

  it('only starts saying anything past 10^58', () => {
    const threshold = astraBoundBecomesMeaningfulAt();
    expect(Math.log10(threshold)).toBeGreaterThan(57);
    expect(Math.log10(threshold)).toBeLessThan(59);
    // Just past the threshold the bound finally becomes non-trivial.
    expect(log10AstraExplicitBound(threshold * 10)).toBeGreaterThan(0);
  });

  it('stays finite where the raw expression would overflow', () => {
    expect(Number.isFinite(log10AstraExplicitBound(1e20))).toBe(true);
    expect(Number.isFinite(log10ThetaShape(1e20))).toBe(true);
  });
});

describe('Erdos Problem 183', () => {
  it('has a k-th root that diverges', () => {
    // Erdos offered $100 for a proof that this limit is finite. It is not:
    // R_k(3)^(1/k) grows like k^(1/3)/log k.
    const samples = [10, 1e3, 1e6, 1e12, 1e24].map(kthRootGrowthShape);
    for (let i = 1; i < samples.length; i++) {
      expect(samples[i]).toBeGreaterThan(samples[i - 1]);
    }
    expect(kthRootGrowthShape(1e24)).toBeGreaterThan(100);
  });

  it('grows slowly enough that the divergence is easy to miss', () => {
    // At a million colours the k-th root is still only about 7, which is why
    // an exponential answer looked plausible for so long.
    expect(kthRootGrowthShape(1e6)).toBeGreaterThan(5);
    expect(kthRootGrowthShape(1e6)).toBeLessThan(10);
  });

  it('puts the truth at k^Theta(k), matching the classical ceiling in shape', () => {
    // log R_k(3) = Theta(k log k), so log10 R_k(3) and log10(e*k!) agree to
    // within a constant factor rather than diverging.
    const ratio = (k: number) => log10ThetaShape(k) / log10ClassicalUpperBound(k);
    expect(ratio(1000)).toBeGreaterThan(0.5);
    expect(ratio(1000)).toBeLessThan(2);
    expect(ratio(100000)).toBeGreaterThan(0.5);
    expect(ratio(100000)).toBeLessThan(2);
  });
});

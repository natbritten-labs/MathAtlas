import { describe, it, expect } from 'vitest';
import {
  laguerre,
  evaluateF,
  evaluateFHat,
  checkLP,
  hasViableLeadingTerm,
  optimalTwoTermCoefficients,
  twoTermBound,
  defaultCoefficients,
} from '@/lib/sphere-packing/lpbound';
import { PACKING_RECORDS } from '@/lib/sphere-packing/constants';

const truth = (n: number) =>
  PACKING_RECORDS.find((r) => r.dimension === n)!.density;

describe('Laguerre polynomials', () => {
  it('matches the closed forms', () => {
    // L_0 = 1, L_1^a(x) = 1 + a - x, L_2^a(x) = x^2/2 - (a+2)x + (a+1)(a+2)/2
    expect(laguerre(0, 3, 1.7)).toBeCloseTo(1, 12);
    expect(laguerre(1, 3, 1.7)).toBeCloseTo(1 + 3 - 1.7, 12);
    const a = 3;
    const x = 1.7;
    expect(laguerre(2, a, x)).toBeCloseTo(
      (x * x) / 2 - (a + 2) * x + ((a + 1) * (a + 2)) / 2,
      10,
    );
  });
});

describe('the Fourier pair', () => {
  it('makes the Gaussian self-dual', () => {
    // c = [1] is exp(-pi r^2), which is its own transform in every dimension.
    for (const n of [1, 2, 8, 24]) {
      for (const r of [0, 0.3, 1, 2.5]) {
        expect(evaluateFHat([1], n, r)).toBeCloseTo(evaluateF([1], n, r), 12);
      }
    }
  });

  it('flips the sign of odd terms', () => {
    const coefficients = [0, 1, 0, 1];
    for (const r of [0, 0.4, 1.2]) {
      expect(evaluateFHat(coefficients, 8, r)).toBeCloseTo(
        -evaluateF(coefficients, 8, r),
        12,
      );
    }
  });
});

describe('viability of the leading term', () => {
  it('requires an odd leading index with a positive coefficient', () => {
    expect(hasViableLeadingTerm([1, 0.5])).toBe(true);
    expect(hasViableLeadingTerm([1, -0.5])).toBe(false);
    // Even leading index cannot satisfy both sign conditions at once.
    expect(hasViableLeadingTerm([1, 0.5, 0.2])).toBe(false);
    expect(hasViableLeadingTerm([1, 0.5, -0.2])).toBe(false);
    expect(hasViableLeadingTerm([0])).toBe(false);
  });

  it('agrees with the full check', () => {
    // Anything the leading-term rule rejects must fail the real check too.
    for (const coefficients of [
      [1, 0.5, 0.2],
      [1, 0.5, -0.2],
      [1, -0.62, 0.12],
    ]) {
      expect(hasViableLeadingTerm(coefficients)).toBe(false);
      expect(checkLP(coefficients, 8).bound).toBeNull();
    }
  });
});

describe('the certified bound', () => {
  it('produces a valid bound in every tested dimension', () => {
    for (const n of [1, 2, 3, 8, 24]) {
      const result = checkLP(optimalTwoTermCoefficients(n), n);
      expect(result.fConditionHolds).toBe(true);
      expect(result.fHatConditionHolds).toBe(true);
      expect(result.bound).not.toBeNull();
    }
  });

  it('never certifies a bound below the true density', () => {
    // An upper bound that sits below a packing that demonstrably exists would
    // be flatly wrong, and is the one failure mode that matters here.
    for (const n of [1, 2, 3, 8, 24]) {
      const bound = twoTermBound(n)!;
      expect(bound).toBeGreaterThan(truth(n));
    }
  });

  it('is optimal within the two-term family', () => {
    // Perturbing the analytic optimum in either direction must not do better.
    for (const n of [2, 3, 8, 24]) {
      const best = twoTermBound(n)!;
      for (const delta of [-0.02, -0.005, 0.005, 0.02]) {
        const [c0, c1] = optimalTwoTermCoefficients(n);
        const perturbed = checkLP([c0, c1 + delta], n).bound;
        if (perturbed !== null) {
          expect(perturbed).toBeGreaterThan(best * 0.999);
        }
      }
    }
  });

  it('loses accuracy as the dimension climbs', () => {
    // Within 10% in the plane, off by a factor of ~20 by dimension 24. That
    // widening gap is the work Viazovska's functions actually do.
    expect(twoTermBound(2)! / truth(2)).toBeLessThan(1.15);
    expect(twoTermBound(8)! / truth(8)).toBeGreaterThan(1.8);
    expect(twoTermBound(24)! / truth(24)).toBeGreaterThan(10);
  });

  it('ships a usable default', () => {
    for (const n of [2, 8, 24]) {
      expect(checkLP(defaultCoefficients(n), n).bound).not.toBeNull();
    }
  });
});

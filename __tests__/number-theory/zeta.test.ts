import { describe, it, expect } from 'vitest';
import {
  zetaReal,
  zetaComplex,
  eulerProduct,
  eulerProductSteps,
  hardyZFunction,
  logIntegral,
  explicitFormulaPartialSum,
  ZETA_ZEROS,
} from '@/lib/number-theory/zeta';

describe('zetaReal', () => {
  it('approximates ζ(2) = π²/6', () => {
    const expected = Math.PI ** 2 / 6;
    expect(zetaReal(2)).toBeCloseTo(expected, 2);
  });

  it('approximates ζ(4) = π⁴/90', () => {
    const expected = Math.PI ** 4 / 90;
    expect(zetaReal(4)).toBeCloseTo(expected, 2);
  });

  it('ζ(s) approaches 1 as s → ∞', () => {
    expect(zetaReal(20)).toBeCloseTo(1, 4);
  });
});

describe('zetaComplex', () => {
  it('agrees with zetaReal on the real axis', () => {
    const real = zetaReal(2, 80);
    const complex = zetaComplex({ re: 2, im: 0 }, 80);
    expect(complex.re).toBeCloseTo(real, 1);
    expect(complex.im).toBeCloseTo(0, 1);
  });

  it('has conjugate symmetry: ζ(s̄) = ζ(s)̄', () => {
    const s = { re: 2, im: 3 };
    const z1 = zetaComplex(s, 80);
    const z2 = zetaComplex({ re: s.re, im: -s.im }, 80);
    expect(z2.re).toBeCloseTo(z1.re, 5);
    expect(z2.im).toBeCloseTo(-z1.im, 5);
  });

  it('returns NaN near the pole at s=1', () => {
    const z = zetaComplex({ re: 1, im: 0 }, 80);
    expect(z.re).toBeNaN();
  });
});

describe('eulerProduct', () => {
  it('approximates ζ(2) from the product side', () => {
    const expected = Math.PI ** 2 / 6;
    expect(eulerProduct(2)).toBeCloseTo(expected, 1);
  });

  it('approximates ζ(3) reasonably', () => {
    const directSum = zetaReal(3, 1000);
    expect(eulerProduct(3)).toBeCloseTo(directSum, 1);
  });
});

describe('eulerProductSteps', () => {
  it('returns steps with increasing partial products', () => {
    const steps = eulerProductSteps(2, 10);
    expect(steps).toHaveLength(10);
    expect(steps[0].prime).toBe(2);
    // Partial products should increase monotonically for s > 1
    for (let i = 1; i < steps.length; i++) {
      expect(steps[i].partialProduct).toBeGreaterThan(steps[i - 1].partialProduct);
    }
  });
});

describe('hardyZFunction', () => {
  it('returns a finite number for moderate t', () => {
    const z = hardyZFunction(10);
    expect(Number.isFinite(z)).toBe(true);
  });

  it('is real-valued (returns a number)', () => {
    expect(typeof hardyZFunction(5)).toBe('number');
    expect(typeof hardyZFunction(15)).toBe('number');
  });
});

describe('logIntegral', () => {
  it('returns 0 for x <= 2', () => {
    expect(logIntegral(1)).toBe(0);
    expect(logIntegral(2)).toBe(0);
  });

  it('approximates Li(10) ≈ 5.12', () => {
    expect(logIntegral(10)).toBeCloseTo(5.12, 0);
  });

  it('approximates Li(100) ≈ 29.08', () => {
    expect(logIntegral(100)).toBeCloseTo(29.08, 0);
  });
});

describe('explicitFormulaPartialSum', () => {
  it('returns 0 for x <= 1', () => {
    expect(explicitFormulaPartialSum(0, 5)).toBe(0);
    expect(explicitFormulaPartialSum(1, 5)).toBe(0);
  });

  it('approximates π(x) roughly', () => {
    // π(100) = 25; the explicit formula should be in the right ballpark
    const approx = explicitFormulaPartialSum(100, 10);
    expect(approx).toBeGreaterThan(15);
    expect(approx).toBeLessThan(35);
  });
});

describe('ZETA_ZEROS', () => {
  it('has 30 entries', () => {
    expect(ZETA_ZEROS).toHaveLength(30);
  });

  it('first zero is approximately 14.1347', () => {
    expect(ZETA_ZEROS[0]).toBeCloseTo(14.1347, 3);
  });

  it('zeros are in ascending order', () => {
    for (let i = 1; i < ZETA_ZEROS.length; i++) {
      expect(ZETA_ZEROS[i]).toBeGreaterThan(ZETA_ZEROS[i - 1]);
    }
  });
});

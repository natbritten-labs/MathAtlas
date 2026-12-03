import { describe, expect, it } from 'vitest';
import {
  DOUBLINGS,
  dartsToReach,
  empiricalOrder,
  errorSeries,
  monteCarloStandardError,
  parabolaThrough,
  quadrature,
} from '@/lib/calculus/quadrature';

describe('quadrature', () => {
  it('finds the textbook orders on a smooth function', () => {
    const exact = Math.E - 1;
    const order = (rule: Parameters<typeof errorSeries>[4]) =>
      empiricalOrder(DOUBLINGS, errorSeries(Math.exp, 0, 1, exact, rule));
    expect(order('left')).toBeCloseTo(1, 1);
    expect(order('right')).toBeCloseTo(1, 1);
    expect(order('midpoint')).toBeCloseTo(2, 1);
    expect(order('trapezoid')).toBeCloseTo(2, 1);
    expect(order('simpson')).toBeCloseTo(4, 0);
  });

  it('loses Simpson’s advantage on √x, whose derivative blows up at 0', () => {
    const errs = errorSeries(Math.sqrt, 0, 1, 2 / 3, 'simpson');
    expect(empiricalOrder(DOUBLINGS, errs)).toBeCloseTo(1.5, 1);
  });

  it('falls back to second order across the kink of |x − 0.3|', () => {
    const f = (x: number) => Math.abs(x - 0.3);
    const errs = errorSeries(f, 0, 1, 0.29, 'simpson');
    expect(empiricalOrder(DOUBLINGS, errs)).toBeCloseTo(2, 0);
    // a kink at ⅓ would be a fluke: for n = 2ᵏ it always sits where Simpson happens to be exact
    expect(Math.max(...errorSeries((x) => Math.abs(x - 1 / 3), 0, 1, 5 / 18, 'simpson'))).toBeLessThan(1e-15);
  });

  it('is spectrally accurate for the trapezoid rule over a full period', () => {
    // ∫₀^{2π} e^{sin x} dx = 2π·I₀(1)
    const exact = 2 * Math.PI * 1.2660658777520082;
    const f = (x: number) => Math.exp(Math.sin(x));
    expect(Math.abs(quadrature(f, 0, 2 * Math.PI, 16, 'trapezoid') - exact)).toBeLessThan(1e-12);
    expect(Math.abs(quadrature(f, 0, 2 * Math.PI, 16, 'left') - exact)).toBeLessThan(1e-12);
  });

  it('interpolates exactly and integrates cubics exactly with Simpson', () => {
    const q = (x: number) => 3 * x * x - 2 * x + 1;
    const p = parabolaThrough(0, q(0), 0.5, q(0.5), 2, q(2));
    expect(p(1.3)).toBeCloseTo(q(1.3), 12);
    expect(quadrature((x) => x ** 3 - x, 0, 2, 2, 'simpson')).toBeCloseTo(2, 12);
  });

  it('shrinks Monte Carlo error like 1/√N', () => {
    const p = Math.PI / 4;
    expect(monteCarloStandardError(4, p, 400) / monteCarloStandardError(4, p, 1600)).toBeCloseTo(2, 12);
    const n = dartsToReach(4, p, 0.01);
    expect(monteCarloStandardError(4, p, n)).toBeLessThanOrEqual(0.01);
    expect(monteCarloStandardError(4, p, n - 2)).toBeGreaterThan(0.01);
  });
});

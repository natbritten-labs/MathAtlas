import { describe, expect, it } from 'vitest';
import {
  arcLength,
  bisection,
  derivative,
  findCriticalPoints,
  findRoots,
  gaussLegendre,
  hessian,
  integrate,
  integrate2,
  newton,
  riemannSum,
  sampleCurve,
} from '@/lib/calculus/numeric';

describe('numeric calculus', () => {
  it('differentiates', () => {
    expect(derivative(Math.sin, 1)).toBeCloseTo(Math.cos(1), 10);
    const [[fxx, fxy], [, fyy]] = hessian((x, y) => x * x * y + y * y * y, 1, 2);
    expect(fxx).toBeCloseTo(4, 4);
    expect(fxy).toBeCloseTo(2, 4);
    expect(fyy).toBeCloseTo(12, 4);
  });

  it('integrates', () => {
    expect(integrate(Math.sin, 0, Math.PI)).toBeCloseTo(2, 10);
    expect(integrate((x) => Math.exp(-x * x), -8, 8)).toBeCloseTo(Math.sqrt(Math.PI), 9);
    expect(integrate2((x, y) => x * y, 0, 1, 0, 2)).toBeCloseTo(1, 10);
    const { weights } = gaussLegendre(10);
    expect(weights.reduce((a, b) => a + b, 0)).toBeCloseTo(2, 12);
  });

  it('has Riemann sums converging at the textbook rates', () => {
    const exact = 2;
    const err = (rule: Parameters<typeof riemannSum>[4], n: number) => Math.abs(riemannSum(Math.sin, 0, Math.PI, n, rule) - exact);
    expect(err('midpoint', 20) / err('midpoint', 40)).toBeCloseTo(4, 1);
    expect(err('trapezoid', 20) / err('trapezoid', 40)).toBeCloseTo(4, 1);
    expect(err('simpson', 20) / err('simpson', 40)).toBeCloseTo(16, 0);
    expect(riemannSum((x) => x, 0, 1, 4, 'upper')).toBeCloseTo(0.625);
    expect(riemannSum((x) => x, 0, 1, 4, 'lower')).toBeCloseTo(0.375);
  });

  it('finds roots', () => {
    expect(bisection((x) => x * x - 2, 0, 2, 60).root).toBeCloseTo(Math.SQRT2, 12);
    const it = newton((x) => x * x - 2, (x) => 2 * x, 1);
    expect(it[it.length - 1]).toBeCloseTo(Math.SQRT2, 14);
    expect(it.length).toBeLessThan(8);
    expect(findRoots(Math.sin, -1, 7)).toHaveLength(3);
    // 1/x changes sign at 0 but has no root there
    expect(findRoots((x) => 1 / x, -1, 1.1)).toHaveLength(0);
    expect(findCriticalPoints((x) => x * x * x - 3 * x, -3, 3).map((x) => Math.round(x * 1e6) / 1e6)).toEqual([-1, 1]);
  });

  it('breaks curves at poles', () => {
    expect(sampleCurve(Math.tan, -3, 3, 600, 20).length).toBe(3);
    expect(sampleCurve((x) => x * x, -3, 3, 600, 20).length).toBe(1);
    expect(sampleCurve((x) => Math.sqrt(x), -1, 1).length).toBe(1);
  });

  it('measures arc length', () => {
    expect(arcLength((x) => Math.sqrt(1 - x * x), -1, 1, 20000)).toBeCloseTo(Math.PI, 3);
  });
});

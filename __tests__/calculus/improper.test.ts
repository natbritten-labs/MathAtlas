import { describe, expect, it } from 'vitest';
import { integrate } from '@/lib/calculus/numeric';
import {
  gaussianDiscVolume,
  gaussianShellSum,
  gaussianSliceSum,
  hornSurface,
  hornSurfaceTable,
  hornVolume,
  pIntegralNearZero,
  pIntegralTail,
  pNearZeroLimit,
  pTailLimit,
} from '@/lib/calculus/improper';

describe('improper integrals', () => {
  it('evaluates the p-integrals and their limits', () => {
    expect(pIntegralTail(2, 1e8)).toBeCloseTo(1 - 1e-8, 12);
    expect(pIntegralTail(1, 1e8)).toBeCloseTo(Math.log(1e8), 12);
    expect(pIntegralTail(0.5, 100)).toBeCloseTo(18, 12);
    expect(pIntegralTail(3, 7)).toBeCloseTo(integrate((x) => x ** -3, 1, 7), 10);
    // continuous through p = 1
    expect(pIntegralTail(1 + 1e-9, 1e4)).toBeCloseTo(Math.log(1e4), 6);
    expect(pTailLimit(1.5)).toBe(2);
    expect(pTailLimit(1)).toBe(Infinity);
    expect(pIntegralNearZero(0.5, 1e-12)).toBeCloseTo(2, 5);
    expect(pIntegralNearZero(1, 1e-3)).toBeCloseTo(Math.log(1000), 12);
    expect(pNearZeroLimit(0.5)).toBe(2);
    expect(pNearZeroLimit(2)).toBe(Infinity);
  });

  it('gives Gabriel’s horn a finite volume and an unbounded surface', () => {
    expect(hornVolume(1e9)).toBeCloseTo(Math.PI, 8);
    for (const L of [2, 10, 100, 1e4]) expect(hornSurface(L)).toBeGreaterThan(2 * Math.PI * Math.log(L));
    // the excess over 2π ln L converges, so the area grows like 2π ln L
    const excess = (L: number) => hornSurface(L) - 2 * Math.PI * Math.log(L);
    expect(Math.abs(excess(1e4) - excess(1e3))).toBeLessThan(1e-6);
    const table = hornSurfaceTable(50, 100);
    expect(table.area[100]).toBeCloseTo(hornSurface(50), 9);
    expect(table.x[100]).toBeCloseTo(50, 9);
  });

  it('computes the Gaussian integral by shells and by slices', () => {
    expect(gaussianShellSum(400, 6)).toBeCloseTo(Math.PI, 3);
    expect(gaussianShellSum(4000, 6)).toBeCloseTo(Math.PI, 5);
    expect(gaussianDiscVolume(1)).toBeCloseTo(Math.PI * (1 - Math.exp(-1)), 14);
    const I = gaussianSliceSum(200, 6);
    expect(I).toBeCloseTo(Math.sqrt(Math.PI), 10);
    expect(I * I).toBeCloseTo(gaussianShellSum(2000, 6), 5);
  });
});

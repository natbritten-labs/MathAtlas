import { describe, expect, it } from 'vitest';
import {
  ECONOMIES,
  fitGravity,
  gravityFlow,
  greatCircleKm,
  greatCirclePath,
  illustrativeTrade,
  leastSquares,
} from '@/lib/economics/economic-geography/gravity';

describe('distances', () => {
  it('measure a quarter of the equator as πR/2', () => {
    expect(greatCircleKm(0, 0, 0, 90)).toBeCloseTo((Math.PI * 6371) / 2, 6);
    expect(greatCircleKm(90, 0, -90, 0)).toBeCloseTo(Math.PI * 6371, 6);
  });

  it('put London about 340 km from Paris', () => {
    const uk = ECONOMIES.find((e) => e.short === 'UK')!;
    const fr = ECONOMIES.find((e) => e.short === 'FR')!;
    const d = greatCircleKm(uk.lat, uk.lon, fr.lat, fr.lon);
    expect(d).toBeGreaterThan(320);
    expect(d).toBeLessThan(360);
  });

  it('draws arcs that start and end at the two places and stay on the great circle', () => {
    const path = greatCirclePath(0, 0, 0, 90, 10);
    expect(path[0][1]).toBeCloseTo(0, 12);
    expect(path[10][1]).toBeCloseTo(90, 12);
    expect(path[5][0]).toBeCloseTo(0, 12);
    expect(path[5][1]).toBeCloseTo(45, 12);
  });
});

describe('the gravity equation', () => {
  it('scales with both sizes and falls with distance', () => {
    expect(gravityFlow(2, 3, 1, 1)).toBe(6);
    expect(gravityFlow(4, 3, 1, 1)).toBe(12);
    expect(gravityFlow(2, 3, 2, 1)).toBe(3);
    expect(gravityFlow(2, 3, 2, 2)).toBe(1.5);
    expect(gravityFlow(2, 3, 5, 0)).toBe(6);
  });
});

describe('fitting', () => {
  it('solves least squares exactly for consistent data', () => {
    // y = 1 + 2x − 3z
    const X = [[1, 0, 0], [1, 1, 0], [1, 0, 1], [1, 2, 3], [1, -1, 2]];
    const y = X.map(([, x, z]) => 1 + 2 * x - 3 * z);
    const b = leastSquares(X, y);
    expect(b[0]).toBeCloseTo(1, 10);
    expect(b[1]).toBeCloseTo(2, 10);
    expect(b[2]).toBeCloseTo(-3, 10);
  });

  it('recovers the gravity coefficients exactly without noise', () => {
    const fit = fitGravity(illustrativeTrade(1.2, 0, 1));
    expect(fit.theta).toBeCloseTo(1.2, 8);
    expect(fit.size).toBeCloseTo(1, 8);
    expect(fit.r2).toBeCloseTo(1, 8);
  });

  it('recovers them approximately through noise', () => {
    const pairs = illustrativeTrade(1, 0.5, 42);
    expect(pairs.length).toBe((ECONOMIES.length * (ECONOMIES.length - 1)) / 2);
    const fit = fitGravity(pairs);
    expect(fit.theta).toBeGreaterThan(0.8);
    expect(fit.theta).toBeLessThan(1.2);
    expect(fit.r2).toBeGreaterThan(0.6);
    expect(fit.r2).toBeLessThan(1);
  });
});

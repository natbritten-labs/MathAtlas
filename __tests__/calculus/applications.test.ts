import { describe, expect, it } from 'vitest';
import {
  GRAVITY,
  TANKS,
  WATER_DENSITY,
  arcLengthIntegral,
  frustumArea,
  laminaInertia,
  laminaMoments,
  polylineLength,
  pumpingLayers,
  pumpingWork,
  springWork,
  surfaceOfRevolution,
} from '@/lib/calculus/applications';
import { washerVolume } from '@/lib/calculus/volumes';

describe('arc length', () => {
  it('matches closed forms', () => {
    // y = x^(3/2) on [0, 4]: (8/27)(10^(3/2) − 1)
    const exact = (8 / 27) * (10 ** 1.5 - 1);
    expect(arcLengthIntegral((x) => x ** 1.5, (x) => 1.5 * Math.sqrt(x), 0, 4)).toBeCloseTo(exact, 8);
    // the catenary: length of cosh on [0, 1] is sinh 1
    expect(arcLengthIntegral(Math.cosh, Math.sinh, 0, 1)).toBeCloseTo(Math.sinh(1), 9);
    // a quarter circle has a vertical tangent at x = 1, so the polyline fallback is used
    const circle = (x: number) => Math.sqrt(Math.max(0, 1 - x * x));
    const dcircle = (x: number) => -x / Math.sqrt(1 - x * x);
    expect(arcLengthIntegral(circle, dcircle, 0, 1)).toBeCloseTo(Math.PI / 2, 6);
  });

  it('inscribed polylines increase towards the length, with error ∝ 1/n²', () => {
    const exact = Math.sinh(2) - Math.sinh(-1);
    let prev = 0;
    for (const n of [1, 2, 4, 8, 16]) {
      const L = polylineLength(Math.cosh, -1, 2, n);
      expect(L).toBeGreaterThan(prev);
      expect(L).toBeLessThan(exact);
      prev = L;
    }
    const e1 = exact - polylineLength(Math.cosh, -1, 2, 64);
    const e2 = exact - polylineLength(Math.cosh, -1, 2, 128);
    expect(e1 / e2).toBeCloseTo(4, 1);
  });

  it('computes areas of surfaces of revolution', () => {
    // a sphere of radius 1: 4π
    const circle = (x: number) => Math.sqrt(Math.max(0, 1 - x * x));
    const dcircle = (x: number) => -x / Math.sqrt(1 - x * x);
    expect(surfaceOfRevolution(circle, dcircle, -1, 1)).toBeCloseTo(4 * Math.PI, 4);
    // a cone y = x on [0, 1]: π·r·slant = π√2, exact for the frusta
    expect(frustumArea((x) => x, 0, 1, 3)).toBeCloseTo(Math.PI * Math.SQRT2, 12);
  });
});

describe('centres of mass', () => {
  it('finds centroids of standard shapes', () => {
    // the triangle under y = x on [0, 1]: (2/3, 1/3)
    const t = laminaMoments((x) => x, () => 0, 0, 1);
    expect(t.xBar).toBeCloseTo(2 / 3, 10);
    expect(t.yBar).toBeCloseTo(1 / 3, 10);
    // a half-disc of radius 1: ȳ = 4/(3π)
    const half = laminaMoments((x) => Math.sqrt(Math.max(0, 1 - x * x)), () => 0, -1, 1);
    expect(half.xBar).toBeCloseTo(0, 8);
    expect(half.yBar).toBeCloseTo(4 / (3 * Math.PI), 6);
  });

  it('moves the balance point towards the heavy side', () => {
    // a unit square with density 1 + x: x̄ = (1/2 + 1/3)/(3/2) = 5/9
    const sq = laminaMoments(() => 1, () => 0, 0, 1, (x) => 1 + x);
    expect(sq.mass).toBeCloseTo(1.5, 10);
    expect(sq.xBar).toBeCloseTo(5 / 9, 10);
    expect(sq.yBar).toBeCloseTo(0.5, 10);
  });

  it('confirms Pappus: volume = area × distance travelled by the centroid', () => {
    const top = (x: number) => x;
    const bottom = (x: number) => x * x;
    const m = laminaMoments(top, bottom, 0, 1);
    expect(2 * Math.PI * m.yBar * m.area).toBeCloseTo(washerVolume({ top, bottom, a: 0, b: 1 }, 0), 9);
  });

  it('computes the moment of inertia of a rod-like plate', () => {
    // a unit square about its centre: (1 + 1)/12
    expect(laminaInertia(() => 1, () => 0, 0, 1, () => 1, 0.5, 0.5)).toBeCloseTo(1 / 6, 9);
  });
});

describe('pumping work', () => {
  it('matches the closed forms', () => {
    const rg = WATER_DENSITY * GRAVITY;
    // full cylinder pumped over the top: ρgπR²·H²/2
    expect(pumpingWork(TANKS.cylinder, 3, 3)).toBeCloseTo(rg * Math.PI * 2.25 * 4.5, 4);
    // full cone, point down, over the top: ρg·πH⁴/48 with H = 4
    expect(pumpingWork(TANKS.cone, 4, 4)).toBeCloseTo((rg * Math.PI * 256) / 48, 3);
    // a full sphere lifted to its top: the mass times the rise of its centre
    const sphereVolume = (4 / 3) * Math.PI * 1.5 ** 3;
    expect(pumpingWork(TANKS.sphere, 3, 3)).toBeCloseTo(rg * sphereVolume * 1.5, 3);
  });

  it('layer sums converge to the integral', () => {
    const exact = pumpingWork(TANKS.trough, 1.5, 2.5);
    const sum = pumpingLayers(TANKS.trough, 1.5, 2.5, 400).reduce((s, l) => s + l.work, 0);
    expect(sum / exact).toBeCloseTo(1, 5);
  });

  it('stores kx²/2 in a spring', () => {
    expect(springWork(200, 0.3)).toBeCloseTo(9, 12);
  });
});

import { describe, it, expect } from 'vitest';
import {
  growEllipsoid,
  sampleDensities,
  quadraticForm,
  ellipseArea,
  ellipseAxes,
  det2,
  latticePoints,
  ROGERS_CIRCLE_DENSITY,
} from '@/lib/sphere-packing/ellipsoid';
import { makeSeededRandom } from '@/lib/sphere-packing/pour';
import { HEXAGONAL_DENSITY } from '@/lib/sphere-packing/constants';

describe('ellipse helpers', () => {
  it('computes the area of the unit circle', () => {
    expect(ellipseArea({ a: 1, b: 0, c: 1 })).toBeCloseTo(Math.PI, 10);
  });

  it('scales area with the semi-axes', () => {
    // The ellipse x^2/4 + y^2/9 <= 1 has semi-axes 2 and 3, and area 6*pi.
    expect(ellipseArea({ a: 1 / 4, b: 0, c: 1 / 9 })).toBeCloseTo(6 * Math.PI, 10);
  });

  it('recovers axes and orientation', () => {
    const axes = ellipseAxes({ a: 1 / 4, b: 0, c: 1 / 9 });
    expect(axes.major).toBeCloseTo(3, 10);
    expect(axes.minor).toBeCloseTo(2, 10);
  });

  it('finds axes of a rotated ellipse', () => {
    // Rotate the 3-by-1 ellipse by 45 degrees.
    const t = Math.PI / 4;
    const cos = Math.cos(t);
    const sin = Math.sin(t);
    const l1 = 1 / 9;
    const l2 = 1;
    const A = {
      a: l1 * cos * cos + l2 * sin * sin,
      b: (l1 - l2) * cos * sin,
      c: l1 * sin * sin + l2 * cos * cos,
    };
    const axes = ellipseAxes(A);
    expect(axes.major).toBeCloseTo(3, 8);
    expect(axes.minor).toBeCloseTo(1, 8);
    expect(Math.abs(Math.tan(axes.angle))).toBeCloseTo(1, 6);
  });

  it('enumerates lattice points without the origin', () => {
    const points = latticePoints(2);
    expect(points).not.toContainEqual([0, 0]);
    expect(points[0][0] ** 2 + points[0][1] ** 2).toBe(1);
    // Sorted by increasing norm.
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1][0] ** 2 + points[i - 1][1] ** 2;
      const b = points[i][0] ** 2 + points[i][1] ** 2;
      expect(a).toBeLessThanOrEqual(b);
    }
  });
});

describe('growEllipsoid', () => {
  it('never leaves a lattice point strictly inside the final ellipse', () => {
    // This is the packing condition. If it ever fails, the demo is lying.
    for (let seed = 1; seed <= 200; seed++) {
      const result = growEllipsoid(makeSeededRandom(seed * 7919));
      for (const p of latticePoints(16)) {
        const value = quadraticForm(result.finalA, p[0], p[1]);
        expect(value).toBeGreaterThan(1 - 1e-9);
      }
    }
  });

  it('leaves captured points exactly on the boundary', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const result = growEllipsoid(makeSeededRandom(seed * 104729));
      for (const p of result.boundaryPoints) {
        expect(quadraticForm(result.finalA, p[0], p[1])).toBeCloseTo(1, 8);
      }
    }
  });

  it('keeps the quadratic form positive definite', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const result = growEllipsoid(makeSeededRandom(seed * 15485863));
      expect(det2(result.finalA)).toBeGreaterThan(0);
      expect(result.finalA.a).toBeGreaterThan(0);
    }
  });

  it('captures two boundary points in the plane', () => {
    // A third orthogonality constraint would leave no growth direction free.
    for (let seed = 1; seed <= 50; seed++) {
      const result = growEllipsoid(makeSeededRandom(seed * 32452843));
      expect(result.boundaryPoints.length).toBe(2);
      expect(result.steps.length).toBe(2);
    }
  });

  it('grows monotonically', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const result = growEllipsoid(makeSeededRandom(seed * 49979687));
      for (let i = 1; i < result.steps.length; i++) {
        expect(result.steps[i].area).toBeGreaterThanOrEqual(result.steps[i - 1].area - 1e-9);
      }
    }
  });
});

describe('the point of the lesson', () => {
  const sample = sampleDensities(2000, makeSeededRandom(987654321));

  it('never beats the proven optimum for the plane', () => {
    // No construction can exceed pi/sqrt(12). A demo that did would be wrong.
    expect(sample.best).toBeLessThanOrEqual(HEXAGONAL_DENSITY + 1e-9);
  });

  it('never does worse than the deterministic circle', () => {
    expect(sample.worst).toBeGreaterThanOrEqual(ROGERS_CIRCLE_DENSITY - 1e-9);
  });

  it('beats the deterministic circle on average', () => {
    // The whole thesis: randomising the growth direction wins.
    expect(sample.mean).toBeGreaterThan(ROGERS_CIRCLE_DENSITY);
    expect(sample.mean).toBeGreaterThan(0.8);
  });

  it('comes within a fraction of a percent of the hexagonal optimum', () => {
    // The optimum is a supremum the process approaches rather than attains:
    // hitting it needs the random direction to land exactly right. Over a few
    // thousand runs the best gets within about 0.02%.
    expect(sample.best).toBeGreaterThan(HEXAGONAL_DENSITY * 0.999);
  });
});

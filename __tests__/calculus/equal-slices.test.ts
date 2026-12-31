import { describe, expect, it } from 'vitest';
import { discArea, openRing, ringArea, sliceAt, sliceMiddle, SPHERE_VOLUME, stackVolume } from '@/lib/calculus/equal-slices';
import { integrate } from '@/lib/calculus/numeric';
import { cylinderMinusConeSliceArea } from '@/lib/calculus/volumes';

const heights = Array.from({ length: 201 }, (_, i) => -1 + i / 100);

describe('a slice on its way from the sphere to the bored cylinder', () => {
  it('starts as a disc whose edge is on the sphere and ends as a ring from |h| to 1', () => {
    for (const h of heights) {
      const [none, edge] = openRing(h, 0);
      expect(none).toBe(0);
      expect(edge * edge + h * h).toBeCloseTo(1, 12);
      const [inner, outer] = openRing(h, 1);
      expect(inner).toBeCloseTo(Math.abs(h), 12);
      expect(outer).toBeCloseTo(1, 12);
    }
  });

  it('keeps its area all the way, at every height', () => {
    for (const h of heights) for (let s = 0; s <= 1; s += 0.05) {
      expect(ringArea(openRing(h, s))).toBeCloseTo(Math.PI * (1 - h * h), 11);
    }
  });

  it('agrees with the lesson’s own slices of the hemisphere and the cylinder', () => {
    for (const h of heights) expect(discArea(h)).toBeCloseTo(cylinderMinusConeSliceArea(1, Math.abs(h)), 12);
  });

  it('has the area that counting points in the plane gives', () => {
    const [h, s, step] = [0.6, 0.55, 0.002];
    const [inner, outer] = openRing(h, s);
    let count = 0;
    for (let x = -1 + step / 2; x < 1; x += step) for (let y = -1 + step / 2; y < 1; y += step) {
      const r = Math.hypot(x, y);
      if (r > inner && r < outer) count++;
    }
    expect(count * step * step).toBeCloseTo(Math.PI * 0.64, 2);
  });
});

describe('stacks of straight-sided slices', () => {
  it('add up to (4π/3)(1 + 1/(2n²))', () => {
    // Σ hᵢ² over the middles is (n/3)(1 − 1/n²), which gives the closed form
    for (const n of [1, 2, 3, 4, 7, 16, 64, 501]) {
      const exact = ((4 * Math.PI) / 3) * (1 + 1 / (2 * n * n));
      expect(stackVolume(n)).toBeCloseTo(exact, 11);
      expect(stackVolume(n, 1)).toBeCloseTo(exact, 11);
      expect(stackVolume(n, 0.37)).toBeCloseTo(exact, 11);
    }
  });

  it('close in on the sphere at second order: twice the slices, a quarter of the error', () => {
    for (const n of [4, 8, 16, 32]) {
      expect((stackVolume(n) - SPHERE_VOLUME) / (stackVolume(2 * n) - SPHERE_VOLUME)).toBeCloseTo(4, 6);
    }
  });

  it('have the limit that integrating the sphere’s shells gives', () => {
    expect(SPHERE_VOLUME).toBeCloseTo(integrate((r) => 4 * Math.PI * r * r, 0, 1, 1e-12), 10);
  });
});

describe('the cylinder', () => {
  const cylinder = 2 * Math.PI;
  it('is one third cones and two thirds sphere', () => {
    // Shells of a cone of radius and height 1: at distance r from the axis it is 1 − r high
    const cones = 2 * integrate((r) => 2 * Math.PI * r * (1 - r), 0, 1, 1e-12);
    expect(cones / cylinder).toBeCloseTo(1 / 3, 10);
    expect(SPHERE_VOLUME / cylinder).toBeCloseTo(2 / 3, 12);
    expect(SPHERE_VOLUME + cones).toBeCloseTo(cylinder, 10);
  });
});

describe('finding a slice', () => {
  it('gives the one whose middle is nearest', () => {
    for (const n of [2, 4, 10, 64]) {
      for (let i = 0; i < n; i++) expect(sliceAt(sliceMiddle(i, n), n)).toBe(i);
      expect(sliceAt(-1, n)).toBe(0);
      expect(sliceAt(1, n)).toBe(n - 1);
    }
  });
});

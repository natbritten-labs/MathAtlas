import { describe, expect, it } from 'vitest';
import { unionArea } from '@/lib/kakeya/geometry';
import { elementaryTriangles, perronTriangles } from '@/lib/kakeya/perron';
import {
  PerronSweep,
  clampAlpha,
  clampDepth,
  countCoveredDirections,
  countFanDirections,
  coverSegment,
  hullArea,
  insideConvex,
  reduceDirection,
  slidTriangles,
  twoTreeCover,
} from '@/lib/kakeya/besicovitch';

describe('sliding the slivers', () => {
  it('starts from the original triangle and ends at the Perron tree', () => {
    expect(slidTriangles(4, 0.8, 0)).toEqual(elementaryTriangles(4));
    expect(slidTriangles(4, 0.8, 1)).toEqual(perronTriangles({ k: 4, alpha: 0.8 }));
    expect(unionArea(slidTriangles(5, 0.8, 0))).toBeCloseTo(1, 12);
  });

  it('clamps depth, α and the slide fraction', () => {
    expect(clampDepth(99)).toBe(9);
    expect(clampDepth(-1)).toBe(0);
    expect(clampDepth(Number.NaN)).toBe(0);
    expect(clampAlpha(0)).toBe(0.5);
    expect(clampAlpha(5)).toBe(0.99);
    expect(slidTriangles(3, 0.8, Number.NaN)).toEqual(slidTriangles(3, 0.8, 1));
    expect(slidTriangles(3, 0.8, -2)).toEqual(slidTriangles(3, 0.8, 0));
  });
});

describe('two trees cover every direction', () => {
  it('reduces directions to [45°, 225°)', () => {
    expect(reduceDirection(0)).toBeCloseTo(Math.PI, 12);
    expect(reduceDirection(Math.PI / 2)).toBeCloseTo(Math.PI / 2, 12);
    expect(reduceDirection(-Math.PI / 2)).toBeCloseTo(Math.PI / 2, 12);
  });

  it('finds a unit segment inside one triangle for every direction', () => {
    for (const k of [0, 3, 6]) {
      const cover = twoTreeCover(k, 0.8, [0.3, -0.2]);
      expect(countCoveredDirections(cover, 720)).toBe(720);
      for (let i = 0; i < 50; i++) {
        const angle = (2 * Math.PI * i) / 50;
        const hit = coverSegment(cover, angle)!;
        const [p, q] = hit.segment;
        expect(Math.hypot(q[0] - p[0], q[1] - p[1])).toBeCloseTo(1, 12);
        // The segment is parallel to the requested direction (up to reversal).
        const cross = Math.cos(angle) * (q[1] - p[1]) - Math.sin(angle) * (q[0] - p[0]);
        expect(Math.abs(cross)).toBeLessThan(1e-9);
        expect(cover.copies[hit.copy].some((t) => insideConvex(t, p) && insideConvex(t, q))).toBe(true);
      }
    }
  });

  it('has a union no larger than the two trees and a hull at least as large', () => {
    const cover = twoTreeCover(4, 0.8);
    const u = unionArea(cover.triangles);
    const one = unionArea(cover.copies[0]);
    expect(u).toBeLessThanOrEqual(2 * one + 1e-12);
    expect(u).toBeGreaterThanOrEqual(one - 1e-12);
    expect(hullArea(cover.triangles)).toBeGreaterThanOrEqual(u);
  });
});

describe('the area sweep', () => {
  it('computes exact areas for each depth at fixed α', () => {
    const sweep = new PerronSweep(5, 0.8);
    while (sweep.step(1e9));
    expect(sweep.points.map((p) => p.k)).toEqual([0, 1, 2, 3, 4, 5]);
    sweep.points.forEach((p) => expect(p.area).toBeCloseTo(unionArea(perronTriangles({ k: p.k, alpha: 0.8 })), 12));
    expect(sweep.progress).toBe(1);
  });

  it('optimises α per depth, never doing worse than the fixed choices', () => {
    const sweep = new PerronSweep(6, 0.8, true);
    while (sweep.step(1e9));
    expect(sweep.points).toHaveLength(7);
    // Depth 1 has area α² + 2(1 − α)², least (2/3) at α = 2/3.
    expect(sweep.points[1].area).toBeCloseTo(2 / 3, 9);
    for (const p of sweep.points.slice(2)) {
      for (const a of [0.6, 0.7, 0.8, 0.9]) {
        expect(p.area).toBeLessThanOrEqual(unionArea(perronTriangles({ k: p.k, alpha: a })) + 0.01);
      }
    }
    // Areas fall with depth.
    for (let i = 1; i < sweep.points.length; i++) expect(sweep.points[i].area).toBeLessThan(sweep.points[i - 1].area);
  });

  it('caps the depth', () => {
    expect(new PerronSweep(50, 0.8).maxDepth).toBe(9);
    expect(new PerronSweep(50, 0.8, true).maxDepth).toBe(8);
  });
});

describe('a single tree', () => {
  it('covers every direction of its fan at every depth and α', () => {
    for (const k of [0, 4, 9]) for (const a of [0.5, 0.8, 0.99]) expect(countFanDirections(perronTriangles({ k, alpha: a }), 360)).toBe(360);
    expect(countFanDirections([], 10)).toBe(0);
  });
});

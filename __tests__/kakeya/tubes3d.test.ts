import { describe, expect, it } from 'vitest';
import {
  bush,
  direction,
  distanceSqToSegment,
  hairbrush,
  hemisphereDirections,
  momentEigenvalues,
  norm,
  plany,
  scattered,
  twoScale,
  voxelize,
} from '@/lib/kakeya/tubes3d';

describe('tube families in R³', () => {
  it('spreads directions over the upper hemisphere', () => {
    const dirs = hemisphereDirections(200);
    for (const d of dirs) {
      expect(norm(d)).toBeCloseTo(1, 12);
      expect(d[2]).toBeGreaterThanOrEqual(0);
    }
    const [e0, e1, e2] = momentEigenvalues(dirs);
    // Nearly isotropic: every eigenvalue close to 1/3.
    for (const e of [e0, e1, e2]) expect(Math.abs(e - 1 / 3)).toBeLessThan(0.03);
  });

  it('builds unit segments for every family', () => {
    for (const fam of [bush(30), hairbrush(4, 6), scattered(30, 0.4), plany(20, 0.1), twoScale(6, 5, 0.15, true), twoScale(6, 5, 0.15, false)]) {
      for (const t of fam) {
        const d = [t.b[0] - t.a[0], t.b[1] - t.a[1], t.b[2] - t.a[2]] as const;
        expect(norm(d)).toBeCloseTo(1, 12);
      }
    }
  });

  it('detects plany directions', () => {
    const [small] = momentEigenvalues(plany(60, 0.05).map(direction));
    expect(small).toBeLessThan(0.002);
  });

  it('measures distance to a segment', () => {
    expect(distanceSqToSegment([0, 1, 0], [-1, 0, 0], [1, 0, 0])).toBeCloseTo(1, 14);
    expect(distanceSqToSegment([2, 0, 0], [-1, 0, 0], [1, 0, 0])).toBeCloseTo(1, 14);
  });

  it('voxelizes one tube close to its true volume', () => {
    const r = 0.1;
    const res = voxelize([{ a: [-0.5, 0, 0], b: [0.5, 0, 0] }], r, 96);
    const exact = Math.PI * r * r + (4 / 3) * Math.PI * r ** 3;
    expect(Math.abs(res.volume - exact) / exact).toBeLessThan(0.05);
    expect(res.maxMultiplicity).toBe(1);
    expect(res.sumVolumes).toBeCloseTo(res.volume, 12);
  });

  it('finds a bush far more compressed than a scattered family', () => {
    const r = 0.04;
    const b = voxelize(bush(80), r, 64);
    const s = voxelize(scattered(80, 0.6, 3), r, 64);
    expect(b.maxMultiplicity).toBeGreaterThan(20);
    expect(b.volume).toBeLessThan(s.volume);
    expect(b.histogram.reduce((x, y) => x + y, 0)).toBe(b.covered);
  });

  it('clamps the grid size', () => {
    expect(voxelize(bush(3), 0.1, 1000).n).toBe(96);
    expect(voxelize(bush(3), 0.1, 1).n).toBe(8);
    expect(voxelize([], 0.1, 32).covered).toBe(0);
  });
});

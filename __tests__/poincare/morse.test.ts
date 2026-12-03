import { describe, expect, it, vi } from 'vitest';
import {
  alternatingSum,
  criticalPoints,
  handleName,
  implicitSurface,
  levelSet,
  meshEuler,
  morseIndex,
  SPHERE_RADIUS,
  TORUS_CRITICAL_HEIGHTS,
  triangulate,
  type SurfaceName,
} from '@/lib/poincare/morse';

vi.setConfig({ testTimeout: 30_000 });

const EULER: Record<SurfaceName, number> = { sphere: 2, torus: 0, genus2: -2 };

describe('critical points of height', () => {
  it('finds the torus’s minimum, two saddles and maximum at the exact heights ∓(R ± r)', () => {
    const cps = criticalPoints(implicitSurface('torus'));
    expect(cps.map((c) => c.index)).toEqual([0, 1, 1, 2]);
    cps.forEach((c, k) => expect(c.z).toBeCloseTo(TORUS_CRITICAL_HEIGHTS[k], 6));
    expect(alternatingSum(cps)).toBe(0);
  });

  it('finds the sphere’s two poles', () => {
    const cps = criticalPoints(implicitSurface('sphere'));
    expect(cps.map((c) => c.index)).toEqual([0, 2]);
    expect(cps[0].z).toBeCloseTo(-SPHERE_RADIUS, 6);
    expect(cps[1].z).toBeCloseTo(SPHERE_RADIUS, 6);
  });

  it('finds 1 minimum, 4 saddles and 1 maximum on the genus-2 surface', () => {
    const cps = criticalPoints(implicitSurface('genus2'));
    expect(cps.map((c) => c.index)).toEqual([0, 1, 1, 1, 1, 2]);
  });

  it('gives Σ(−1)^index = χ = 2 − 2g for every surface', () => {
    for (const name of ['sphere', 'torus', 'genus2'] as const) {
      const s = implicitSurface(name);
      expect(alternatingSum(criticalPoints(s))).toBe(EULER[name]);
      expect(2 - 2 * s.genus).toBe(EULER[name]);
    }
  });

  it('puts every critical point on the surface with a horizontal tangent plane', () => {
    const s = implicitSurface('genus2');
    for (const c of criticalPoints(s)) expect(Math.abs(s.f(c.x, c.y, c.z))).toBeLessThan(1e-8);
  });

  it('reports no index at a point where the surface is vertical', () => {
    const s = implicitSurface('sphere');
    expect(morseIndex(s, SPHERE_RADIUS, 0, 0)).toBeNull();
  });

  it('names the handles', () => {
    expect(handleName(0)).toMatch(/disc/);
    expect(handleName(1)).toMatch(/band/);
    expect(handleName(2)).toMatch(/cap/);
  });
});

describe('level sets', () => {
  it('counts torus slices: none below, one circle, two between the saddles, one, none above', () => {
    const s = implicitSurface('torus');
    expect(levelSet(s, -1.65).components).toBe(0);
    expect(levelSet(s, -1.0).components).toBe(1);
    expect(levelSet(s, 0).components).toBe(2);
    expect(levelSet(s, 1.0).components).toBe(1);
    expect(levelSet(s, 1.65).components).toBe(0);
  });

  it('gives the sphere’s equator as a circle of the right radius', () => {
    const { curves } = levelSet(implicitSurface('sphere'), 0);
    expect(curves).toHaveLength(1);
    for (const [x, y] of curves[0]) expect(Math.hypot(x, y)).toBeCloseTo(SPHERE_RADIUS, 2);
  });

  for (const name of ['sphere', 'torus', 'genus2'] as const) {
    it(`${name}: the number of circles changes exactly at the critical heights`, () => {
      const s = implicitSurface(name);
      const critical = criticalPoints(s).map((c) => c.z);
      const changes: number[] = [];
      let prev = levelSet(s, s.bounds[2][0]).components;
      const step = 0.01;
      for (let c = s.bounds[2][0] + step; c <= s.bounds[2][1]; c += step) {
        const k = levelSet(s, c, 100).components;
        if (k !== prev) changes.push(c - step / 2);
        prev = k;
      }
      expect(changes).toHaveLength(critical.length);
      changes.forEach((c, i) => expect(Math.abs(c - critical[i])).toBeLessThan(0.03));
    });
  }

  it('returns an empty level set for a height that is not a number', () => {
    expect(levelSet(implicitSurface('torus'), Number.NaN)).toEqual({ curves: [], components: 0 });
  });
});

describe('triangle meshes', () => {
  for (const name of ['sphere', 'torus', 'genus2'] as const) {
    it(`${name}: V − E + F of the marching-tetrahedra mesh is χ = ${EULER[name]}`, () => {
      const mesh = triangulate(implicitSurface(name), 36);
      expect(mesh.indices.length).toBeGreaterThan(1000);
      expect(meshEuler(mesh)).toBe(EULER[name]);
      expect(mesh.positions.every(Number.isFinite)).toBe(true);
    });
  }

  it('winds triangles outwards (the sphere’s normals point away from the centre)', () => {
    const { positions: p, indices } = triangulate(implicitSurface('sphere'), 20);
    let outward = 0;
    for (let t = 0; t < indices.length; t += 3) {
      const [a, b, c] = [indices[t], indices[t + 1], indices[t + 2]].map((i) => [p[3 * i], p[3 * i + 1], p[3 * i + 2]]);
      const u = b.map((v, k) => v - a[k]);
      const w = c.map((v, k) => v - a[k]);
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      if (n[0] * a[0] + n[1] * a[1] + n[2] * a[2] > 0) outward++;
    }
    expect(outward).toBe(indices.length / 3);
  });
});

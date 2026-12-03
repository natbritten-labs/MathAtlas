import { describe, expect, it } from 'vitest';
import {
  type Vec3,
  angleBetween,
  clipLineToCube,
  cross,
  distanceToLine,
  dot,
  footOnPlane,
  linePlaneIntersection,
  norm,
  planeBasis,
  planeEquation,
  projection,
  rejection,
  scalarProjection,
  signedDistanceToPlane,
  tripleProduct,
} from '@/lib/calculus/vectors';

const close = (a: Vec3, b: Vec3, digits = 10) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i], digits));

describe('dot product', () => {
  it('equals |u||v| cos θ', () => {
    const u: Vec3 = [1, 2, -2];
    const v: Vec3 = [3, 0, 4];
    expect(dot(u, v)).toBe(-5);
    expect(norm(u) * norm(v) * Math.cos(angleBetween(u, v))).toBeCloseTo(-5, 12);
  });

  it('measures the classic angles', () => {
    expect(angleBetween([1, 0, 0], [1, 1, 0])).toBeCloseTo(Math.PI / 4, 12);
    expect(angleBetween([1, 0, 0], [0, 0, 3])).toBeCloseTo(Math.PI / 2, 12);
    expect(angleBetween([1, 1, 1], [-2, -2, -2])).toBeCloseTo(Math.PI, 12);
    // the angle between cube diagonals, arccos(1/3)
    expect(angleBetween([1, 1, 1], [1, 1, -1])).toBeCloseTo(Math.acos(1 / 3), 12);
  });

  it('splits v into a shadow on u and a perpendicular part', () => {
    const u: Vec3 = [2, 1, 0];
    const v: Vec3 = [1, 3, 2];
    const p = projection(v, u);
    const r = rejection(v, u);
    close([p[0] + r[0], p[1] + r[1], p[2] + r[2]], v);
    expect(dot(r, u)).toBeCloseTo(0, 12);
    expect(scalarProjection(v, u)).toBeCloseTo(5 / Math.sqrt(5), 12);
    expect(norm(p)).toBeCloseTo(Math.abs(scalarProjection(v, u)), 12);
  });
});

describe('cross product', () => {
  it('follows the right-hand rule on the axes', () => {
    close(cross([1, 0, 0], [0, 1, 0]), [0, 0, 1]);
    close(cross([0, 1, 0], [0, 0, 1]), [1, 0, 0]);
    close(cross([0, 0, 1], [1, 0, 0]), [0, 1, 0]);
  });

  it('is perpendicular to both, anticommutative, with length |u||v| sin θ', () => {
    const u: Vec3 = [1, -2, 3];
    const v: Vec3 = [4, 0.5, -1];
    const w = cross(u, v);
    expect(dot(w, u)).toBeCloseTo(0, 12);
    expect(dot(w, v)).toBeCloseTo(0, 12);
    close(cross(v, u), [-w[0], -w[1], -w[2]]);
    expect(norm(w)).toBeCloseTo(norm(u) * norm(v) * Math.sin(angleBetween(u, v)), 12);
  });

  it('gives the volume of a box as a triple product', () => {
    expect(tripleProduct([2, 0, 0], [0, 3, 0], [0, 0, 4])).toBe(24);
    expect(tripleProduct([0, 3, 0], [2, 0, 0], [0, 0, 4])).toBe(-24);
    // coplanar vectors span no volume
    expect(tripleProduct([1, 2, 3], [4, 5, 6], [7, 8, 9])).toBeCloseTo(0, 12);
  });

  it('builds an orthonormal right-handed basis for any plane', () => {
    for (const n of [[0, 0, 1], [1, 1, 1], [0.2, -3, 0.1], [1, 0, 0]] as Vec3[]) {
      const [e1, e2] = planeBasis(n);
      expect(norm(e1)).toBeCloseTo(1, 12);
      expect(norm(e2)).toBeCloseTo(1, 12);
      expect(dot(e1, e2)).toBeCloseTo(0, 12);
      expect(dot(e1, n)).toBeCloseTo(0, 12);
      expect(tripleProduct(e1, e2, n)).toBeGreaterThan(0);
    }
  });
});

describe('lines and planes', () => {
  const p0: Vec3 = [1, 2, 3];
  const n: Vec3 = [1, 1, 1];

  it('writes the plane as ax + by + cz = d', () => {
    expect(planeEquation(p0, n)).toEqual({ a: 1, b: 1, c: 1, d: 6 });
  });

  it('measures distance to a plane by |n·(X − P₀)|/|n|', () => {
    expect(signedDistanceToPlane([0, 0, 0], p0, n)).toBeCloseTo(-6 / Math.sqrt(3), 12);
    const foot = footOnPlane([0, 0, 0], p0, n);
    close(foot, [2, 2, 2]);
    expect(signedDistanceToPlane(foot, p0, n)).toBeCloseTo(0, 12);
  });

  it('finds where a line pierces a plane', () => {
    const hit = linePlaneIntersection([0, 0, 0], [1, 0, 0], p0, n);
    expect(hit.kind).toBe('point');
    if (hit.kind === 'point') {
      expect(hit.t).toBeCloseTo(6, 12);
      close(hit.point, [6, 0, 0]);
    }
  });

  it('recognises parallel and contained lines', () => {
    expect(linePlaneIntersection([0, 0, 0], [1, -1, 0], p0, n).kind).toBe('parallel');
    expect(linePlaneIntersection([6, 0, 0], [1, -1, 0], p0, n).kind).toBe('contained');
  });

  it('measures distance to a line and clips a line to a cube', () => {
    expect(distanceToLine([0, 3, 4], [0, 0, 0], [2, 0, 0])).toBeCloseTo(5, 12);
    expect(clipLineToCube([0, 0, 0], [1, 0, 0], 2)).toEqual([-2, 2]);
    expect(clipLineToCube([0, 5, 0], [1, 0, 0], 2)).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import { seededRng } from '@/lib/crypto/random';
import {
  COMPLEXES,
  CONE_APEX,
  GRAPHS,
  HEMISPHERES,
  TOUCH_VERTEX,
  complexVerdict,
  graphVerdict,
  verdictFromEdgeDegree,
  edgeCrossings,
  edgeDegree,
  eulerCharacteristic,
  fromHemisphereChart,
  fromLatLon,
  hemispheresContaining,
  latLon,
  mapCoverage,
  nearestImage,
  northChart,
  northInverse,
  northStretch,
  northToSouth,
  onNorthMap,
  onSouthMap,
  southChart,
  southInverse,
  toHemisphereChart,
  verdictFromDegree,
  verdictFromLink,
  vertexDegree,
  vertexLink,
  walkUnwrapped,
  worldDistance,
  wrap,
  type FlatWorld,
  type V2,
  type V3,
} from '@/lib/poincare/charts';

const WORLDS: FlatWorld[] = ['plane', 'cylinder', 'torus', 'klein', 'projective'];
const close2 = (a: V2, b: V2, eps = 1e-9) => {
  expect(a[0]).toBeCloseTo(b[0], -Math.log10(eps));
  expect(a[1]).toBeCloseTo(b[1], -Math.log10(eps));
};
const close3 = (a: V3, b: V3, digits = 9) => a.forEach((x, k) => expect(x).toBeCloseTo(b[k], digits));

describe('flat worlds', () => {
  it('wrapping is idempotent', () => {
    const rng = seededRng(7);
    for (const world of WORLDS) {
      for (let n = 0; n < 200; n++) {
        const P: V2 = [(rng() - 0.5) * 12, world === 'cylinder' ? rng() : (rng() - 0.5) * 12];
        const once = wrap(world, P, [0.6, 0.8]);
        const twice = wrap(world, once.p, once.h);
        close2(twice.p, once.p);
        close2(twice.h, once.h);
        expect(twice.mirrored).toBe(false);
        if (world !== 'plane') {
          expect(once.p[0]).toBeGreaterThanOrEqual(0);
          expect(once.p[0]).toBeLessThan(1);
        }
      }
    }
  });

  it('preserves distances locally, across glued edges too', () => {
    const rng = seededRng(11);
    for (const world of WORLDS) {
      for (let n = 0; n < 300; n++) {
        const P: V2 = [(rng() - 0.5) * 8, world === 'cylinder' ? 0.2 + 0.6 * rng() : (rng() - 0.5) * 8];
        const angle = rng() * 2 * Math.PI;
        const r = 0.15 * rng();
        const Q: V2 = [P[0] + r * Math.cos(angle), P[1] + r * Math.sin(angle)];
        // The flat projective plane's two corner points are cone points (total angle 180°), where a
        // shortcut round the corner is shorter; away from them it is flat.
        if (world === 'projective' && Math.hypot(P[0] - Math.round(P[0]), P[1] - Math.round(P[1])) < r) continue;
        const d = worldDistance(world, wrap(world, P).p, wrap(world, Q).p);
        expect(d).toBeCloseTo(r, 9);
      }
    }
  });

  it('torus walks never mirror; one crossing of the Klein bottle’s twisted edge mirrors, two restore', () => {
    const torus = wrap('torus', [3.4, -2.2]);
    expect(torus.mirrored).toBe(false);
    const once = wrap('klein', [1.3, 0.4], [1, 0.5]);
    expect(once.mirrored).toBe(true);
    close2(once.p, [0.3, 0.6]);
    close2(once.h, [1, -0.5]);
    const twice = wrap('klein', [2.3, 0.4], [1, 0.5]);
    expect(twice.mirrored).toBe(false);
    close2(twice.p, [0.3, 0.4]);
    // the Klein bottle's straight edge (top and bottom) never mirrors
    expect(wrap('klein', [0.3, 5.4]).mirrored).toBe(false);
  });

  it('the projective plane mirrors after one flip, and two different flips make a half turn', () => {
    expect(wrap('projective', [1.2, 0.3]).mirrored).toBe(true);
    expect(wrap('projective', [0.2, 1.3]).mirrored).toBe(true);
    const both = wrap('projective', [1.2, 1.3], [1, 0]);
    expect(both.mirrored).toBe(false);
    close2(both.p, [0.8, 0.7]);
    close2(both.h, [-1, 0]);
  });

  it('the flat projective plane has a shortcut round its corners', () => {
    // Two points 0.1 from the corner (1, 1), on opposite sides of it, are 0.2 apart in the unwrapped
    // plane, but the corner's copies are turned half round, so they are really the same point.
    expect(worldDistance('projective', wrap('projective', [0.9, 0.9]).p, wrap('projective', [1.1, 1.1]).p)).toBeCloseTo(0, 9);
  });

  it('nearest copies agree with wrapping, and the plane has only one copy', () => {
    const P: V2 = [2.95, 0.5];
    const q = wrap('torus', [3.05, 0.5]).p;
    const near = nearestImage('torus', P, q);
    close2(near.point, [3.05, 0.5]);
    expect(near.distance).toBeCloseTo(0.1, 9);
    expect(nearestImage('plane', [5, 5], [0.5, 0.5]).cell).toEqual([0, 0]);
    expect(worldDistance('plane', [0.05, 0.5], [0.95, 0.5])).toBeCloseTo(0.9, 9);
    expect(worldDistance('cylinder', [0.05, 0.5], [0.95, 0.5])).toBeCloseTo(0.1, 9);
    expect(worldDistance('cylinder', [0.5, 0.02], [0.5, 0.98])).toBeCloseTo(0.96, 9);
  });

  it('counts edge crossings and keeps the cylinder walker between its walls', () => {
    expect(edgeCrossings('torus', [0.5, 0.5], [2.5, -0.5])).toBe(3);
    expect(edgeCrossings('cylinder', [0.5, 0.5], [2.5, 0.5])).toBe(2);
    expect(edgeCrossings('plane', [0.5, 0.5], [2.5, 0.5])).toBe(0);
    const P = walkUnwrapped('cylinder', [0.5, 0.9], [0, 1], 3);
    close2(P, [0.5, 1]);
    close2(walkUnwrapped('torus', [0.5, 0.5], [1, 0], Number.NaN), [0.5, 0.5]);
  });
});

describe('charts on the sphere', () => {
  const rng = seededRng(3);
  const randomPoint = (): V3 => fromLatLon(Math.asin(2 * rng() - 1), 2 * Math.PI * rng());

  it('stereographic charts invert each other', () => {
    for (let n = 0; n < 200; n++) {
      const p = randomPoint();
      close3(northInverse(northChart(p) as V2), p, 8);
      close3(southInverse(southChart(p) as V2), p, 8);
    }
    const u: V2 = [0.3, -1.7];
    close2(northChart(northInverse(u)) as V2, u);
  });

  it('the transition map is inversion u/|u|² (z ↦ 1/z̄) and composes with its inverse to the identity', () => {
    for (let n = 0; n < 200; n++) {
      const p = randomPoint();
      const N = northChart(p) as V2;
      const S = southChart(p) as V2;
      close2(northToSouth(N) as V2, S, 1e-8);
      close2(northToSouth(northToSouth(N) as V2) as V2, N, 1e-8);
      // as complex numbers, S = 1 / conj(N)
      const r2 = N[0] ** 2 + N[1] ** 2;
      close2(S, [N[0] / r2, N[1] / r2], 1e-8);
    }
    expect(northToSouth([0, 0])).toBeNull();
  });

  it('each map misses exactly its own pole, where its scale blows up', () => {
    expect(northChart([0, 0, 1])).toBeNull();
    expect(southChart([0, 0, -1])).toBeNull();
    expect(northStretch([0, 0, 1])).toBeNull();
    expect(northStretch([0, 0, -1])).toBeCloseTo(0.5, 12);
    expect(northStretch([1, 0, 0])).toBeCloseTo(1, 12);
    // the equator lands on the unit circle of both maps
    expect(Math.hypot(...(northChart([0.6, 0.8, 0]) as V2))).toBeCloseTo(1, 12);
  });

  it('maps drawn to radius R overlap within asin((R² − 1)/(R² + 1)) of the equator', () => {
    expect(mapCoverage(1).covers).toBe(false);
    expect(mapCoverage(1).overlapDeg).toBe(0);
    expect(mapCoverage(Math.sqrt(3)).overlapDeg).toBeCloseTo(30, 9);
    expect(mapCoverage(1 / Math.sqrt(3)).gapDeg).toBeCloseTo(30, 9);
    expect(mapCoverage(Number.NaN).covers).toBe(false);
    const R = 2;
    const { c } = mapCoverage(R);
    expect(onNorthMap([Math.sqrt(1 - (c - 1e-6) ** 2), 0, c - 1e-6], R)).toBe(true);
    expect(onNorthMap([Math.sqrt(1 - (c + 1e-6) ** 2), 0, c + 1e-6], R)).toBe(false);
    expect(onSouthMap([Math.sqrt(1 - c * c), 0, -c + 1e-6], R)).toBe(true);
  });

  it('latitude and longitude round-trip', () => {
    const { lat, lon } = latLon(fromLatLon(0.4, -2));
    expect(lat).toBeCloseTo(0.4, 12);
    expect(lon).toBeCloseTo(-2, 12);
  });

  it('six hemisphere charts cover the sphere, each inverting the other', () => {
    for (let n = 0; n < 300; n++) {
      const p = randomPoint();
      const ks = hemispheresContaining(p);
      expect(ks.length).toBeGreaterThanOrEqual(1);
      expect(ks.length).toBeLessThanOrEqual(3);
      for (const k of ks) {
        const u = toHemisphereChart(HEMISPHERES[k], p) as V2;
        expect(Math.hypot(u[0], u[1])).toBeLessThan(1);
        close3(fromHemisphereChart(HEMISPHERES[k], u) as V3, p, 9);
      }
    }
    expect(hemispheresContaining([0, 0, 1])).toEqual([4]);
    expect(toHemisphereChart(HEMISPHERES[4], [0, 0, -1])).toBeNull();
    expect(fromHemisphereChart(HEMISPHERES[0], [0.8, 0.6])).toBeNull();
  });
});

describe('is it a manifold here?', () => {
  it('finds branch points and ends in graphs', () => {
    expect([0, 1, 2].map((v) => vertexDegree(GRAPHS.circle, v))).toEqual([2, 2, 2]);
    expect(vertexDegree(GRAPHS.figureEight, 0)).toBe(4);
    expect(vertexDegree(GRAPHS.letterT, 0)).toBe(3);
    expect(vertexDegree(GRAPHS.letterT, 2)).toBe(1);
    expect(verdictFromDegree(4)).toEqual({ kind: 'singular', dimension: null });
    expect(verdictFromDegree(3).dimension).toBeNull();
    expect(verdictFromDegree(2)).toEqual({ kind: 'interior', dimension: 1 });
    expect(verdictFromDegree(1)).toEqual({ kind: 'boundary', dimension: 1 });
  });

  it('every vertex of the sphere, torus and cone is a surface point', () => {
    for (const c of [COMPLEXES.sphere, COMPLEXES.torus, COMPLEXES.cone]) {
      for (let v = 0; v < c.vertices; v++) expect(verdictFromLink(vertexLink(c, v))).toEqual({ kind: 'interior', dimension: 2 });
    }
    expect(verdictFromLink(vertexLink(COMPLEXES.cone, CONE_APEX)).dimension).toBe(2);
  });

  it('Euler characteristics: sphere and cone 2, torus 0, two touching spheres 3', () => {
    expect(eulerCharacteristic(COMPLEXES.sphere)).toBe(2);
    expect(eulerCharacteristic(COMPLEXES.cone)).toBe(2);
    expect(eulerCharacteristic(COMPLEXES.torus)).toBe(0);
    expect(eulerCharacteristic(COMPLEXES.touchingSpheres)).toBe(3);
  });

  it('the point where two spheres touch has a link of two circles: not a manifold', () => {
    const link = vertexLink(COMPLEXES.touchingSpheres, TOUCH_VERTEX);
    expect(link).toEqual({ circles: 2, paths: 0, branched: false });
    expect(verdictFromLink(link).kind).toBe('singular');
    expect(verdictFromLink(vertexLink(COMPLEXES.touchingSpheres, 0)).kind).toBe('interior');
  });

  it('a disc’s rim is boundary and three sheets along an edge are branched', () => {
    const disc = { vertices: 4, triangles: [[0, 1, 2], [0, 2, 3]] as [number, number, number][] };
    expect(verdictFromLink(vertexLink(disc, 1))).toEqual({ kind: 'boundary', dimension: 2 });
    expect(edgeDegree(disc, 0, 2)).toBe(2);
    expect(edgeDegree(disc, 0, 1)).toBe(1);
    const book = { vertices: 5, triangles: [[0, 1, 2], [0, 1, 3], [0, 1, 4]] as [number, number, number][] };
    expect(edgeDegree(book, 0, 1)).toBe(3);
    expect(verdictFromLink(vertexLink(book, 0)).kind).toBe('singular');
    // every edge of the torus lies in exactly two triangles
    const t = COMPLEXES.torus;
    for (const [a, b] of [[0, 1], [0, 2], [0, 3]]) expect(edgeDegree(t, a, b)).toBe(2);
  });

  it('judges whole shapes: circle closed, segment with boundary, figure eight and T not manifolds', () => {
    expect(graphVerdict(GRAPHS.circle)).toEqual({ manifold: true, boundary: false, badVertices: [] });
    expect(graphVerdict(GRAPHS.segment)).toEqual({ manifold: true, boundary: true, badVertices: [] });
    expect(graphVerdict(GRAPHS.figureEight).badVertices).toEqual([0]);
    expect(graphVerdict(GRAPHS.letterT)).toEqual({ manifold: false, boundary: true, badVertices: [0] });
    expect(complexVerdict(COMPLEXES.sphere).manifold).toBe(true);
    expect(complexVerdict(COMPLEXES.torus)).toEqual({ manifold: true, boundary: false, badVertices: [] });
    expect(complexVerdict(COMPLEXES.cone).manifold).toBe(true);
    expect(complexVerdict(COMPLEXES.touchingSpheres).badVertices).toEqual([TOUCH_VERTEX]);
    expect(verdictFromEdgeDegree(2).dimension).toBe(2);
    expect(verdictFromEdgeDegree(1).kind).toBe('boundary');
    expect(verdictFromEdgeDegree(3).kind).toBe('singular');
  });
});

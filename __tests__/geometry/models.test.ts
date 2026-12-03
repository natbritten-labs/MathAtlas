import { describe, expect, it } from 'vitest';
import { type Vec, DEG, angleAt, dist, vec } from '@/lib/geometry/core';
import {
  arctanK,
  fromConformal,
  inModel,
  modelAngle,
  modelDistance,
  saccheri,
  saccheriFromCorner,
  tanK,
  toConformal,
  twoLines,
} from '@/lib/geometry/models';
import { centralAngle, fromGnomonic, sphericalAngle, sphericalTriangle } from '@/lib/geometry/sphere';

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** A sphere of radius R in the gnomonic picture is the unit sphere's picture scaled by R. */
const toUnitSphere = (p: Vec, kappa: number) => {
  const R = 1 / Math.sqrt(kappa);
  return fromGnomonic({ x: p.x / R, y: p.y / R });
};

/** The hyperboloid t² − x² − y² = R² (R = 1/√−κ) point for a Klein drawing point. */
function lift(p: Vec, kappa: number): [number, number, number] {
  const R = 1 / Math.sqrt(-kappa);
  const k = R / Math.sqrt(R * R - p.x * p.x - p.y * p.y);
  return [k * p.x, k * p.y, k * R];
}
const mink = (u: number[], v: number[]) => u[2] * v[2] - u[0] * v[0] - u[1] * v[1];

describe('tan_κ and its inverse', () => {
  it('round-trip in all three geometries', () => {
    for (const kappa of [-2, -0.3, -1e-14, 0, 1e-14, 0.4, 1]) {
      for (const d of [0, 0.1, 0.7, 1.2]) {
        const r = tanK(d, kappa);
        expect(r).not.toBeNull();
        expect(arctanK(r!, kappa)).toBeCloseTo(d, 10);
      }
    }
    expect(tanK(Math.PI / 2, 1)).toBeNull();
    expect(arctanK(1, -1)).toBeNull();
    expect(tanK(NaN, 0)).toBeNull();
  });
});

describe('the gnomonic picture of the sphere', () => {
  it('measures distances as the sphere does', () => {
    const r = rng(1);
    for (const kappa of [1, 0.25, 0.01]) {
      for (let i = 0; i < 100; i++) {
        const p = vec(4 * r() - 2, 4 * r() - 2);
        const q = vec(4 * r() - 2, 4 * r() - 2);
        const onSphere = centralAngle(toUnitSphere(p, kappa), toUnitSphere(q, kappa)) / Math.sqrt(kappa);
        expect(modelDistance(p, q, kappa)!).toBeCloseTo(onSphere, 9);
      }
    }
  });

  it('measures angles as the sphere does', () => {
    const r = rng(2);
    for (const kappa of [1, 0.3]) {
      for (let i = 0; i < 200; i++) {
        const [a, v, b] = [0, 1, 2].map(() => vec(3 * r() - 1.5, 3 * r() - 1.5));
        if (dist(a, v) < 0.05 || dist(b, v) < 0.05) continue;
        const onSphere = sphericalAngle(toUnitSphere(v, kappa), toUnitSphere(a, kappa), toUnitSphere(b, kappa))!;
        expect(modelAngle(a, v, b, kappa)!).toBeCloseTo(onSphere, 8);
      }
    }
  });

  it('draws angles true only at the centre', () => {
    expect(modelAngle(vec(1, 0), vec(0, 0), vec(0, 1), 1)!).toBeCloseTo(Math.PI / 2, 12);
    // at (1, 1) the drawn right angle between a horizontal and a vertical line is not a right angle
    expect(Math.abs(modelAngle(vec(2, 1), vec(1, 1), vec(1, 2), 1)! - Math.PI / 2)).toBeGreaterThan(0.1);
  });
});

describe('the Beltrami–Klein picture of the hyperbolic plane', () => {
  it('measures distances as the hyperboloid does', () => {
    const r = rng(3);
    for (const kappa of [-1, -0.25]) {
      const R = 1 / Math.sqrt(-kappa);
      for (let i = 0; i < 100; i++) {
        const pick = () => {
          const rr = R * Math.sqrt(r()) * 0.98;
          const t = 2 * Math.PI * r();
          return vec(rr * Math.cos(t), rr * Math.sin(t));
        };
        const p = pick();
        const q = pick();
        const cosh = mink(lift(p, kappa), lift(q, kappa)) / (R * R);
        expect(modelDistance(p, q, kappa)!).toBeCloseTo(R * Math.acosh(Math.max(1, cosh)), 6);
      }
    }
  });

  it('measures angles as the hyperboloid does', () => {
    const r = rng(4);
    const kappa = -1;
    for (let i = 0; i < 200; i++) {
      const pick = () => {
        const rr = Math.sqrt(r()) * 0.95;
        const t = 2 * Math.PI * r();
        return vec(rr * Math.cos(t), rr * Math.sin(t));
      };
      const [a, v, b] = [pick(), pick(), pick()];
      if (dist(a, v) < 0.05 || dist(b, v) < 0.05) continue;
      // tangent directions at V on the hyperboloid towards A and B: the parts of A and B Minkowski-square to V
      const V = lift(v, kappa);
      const A = lift(a, kappa);
      const B = lift(b, kappa);
      const vv = mink(V, V);
      const tA = A.map((x, k) => x - (mink(A, V) / vv) * V[k]);
      const tB = B.map((x, k) => x - (mink(B, V) / vv) * V[k]);
      // tangent vectors are spacelike: −⟨t, t⟩ > 0
      const cos = -mink(tA, tB) / Math.sqrt(mink(tA, tA) * mink(tB, tB));
      expect(modelAngle(a, v, b, kappa)!).toBeCloseTo(Math.acos(Math.max(-1, Math.min(1, cos))), 7);
    }
  });

  it('has nothing outside the disc', () => {
    expect(inModel(vec(1, 0), -1)).toBe(false);
    expect(inModel(vec(0.9, 0), -1)).toBe(true);
    expect(modelDistance(vec(0, 0), vec(1.2, 0), -1)).toBeNull();
    expect(modelAngle(vec(0, 0), vec(2, 0), vec(0, 1), -1)).toBeNull();
    expect(toConformal(vec(2, 0), -1)).toBeNull();
  });
});

describe('the flat plane', () => {
  it('is drawn as itself, and the formulas are smooth as κ → 0', () => {
    const p = vec(0.3, -1.1);
    const q = vec(1.7, 0.4);
    const a = vec(2, 2);
    expect(modelDistance(p, q, 0)!).toBeCloseTo(dist(p, q), 12);
    expect(modelAngle(a, p, q, 0)!).toBeCloseTo(angleAt(a, p, q), 12);
    for (const kappa of [1e-6, -1e-6, 1e-10, -1e-10]) {
      expect(modelDistance(p, q, kappa)!).toBeCloseTo(dist(p, q), 4);
      expect(modelAngle(a, p, q, kappa)!).toBeCloseTo(angleAt(a, p, q), 4);
    }
  });
});

describe('the conformal pictures', () => {
  it('round-trip, and have nothing beyond their edge', () => {
    const r = rng(7);
    for (const kappa of [1, 0.2, 0, -0.2, -1]) {
      for (let i = 0; i < 50; i++) {
        const lim = kappa < 0 ? 0.7 / Math.sqrt(-kappa) : 3;
        const p = vec((2 * r() - 1) * lim, (2 * r() - 1) * lim);
        const back = fromConformal(toConformal(p, kappa)!, kappa)!;
        expect(back.x).toBeCloseTo(p.x, 9);
        expect(back.y).toBeCloseTo(p.y, 9);
      }
    }
    expect(fromConformal(vec(2, 0), 1)).toBeNull(); // the equator, at infinity in the straight-line picture
    expect(fromConformal(vec(2, 0), -1)).toBeNull(); // the edge of the Poincaré disc
    expect(fromConformal(vec(NaN, 0), 0)).toBeNull();
  });

  it('draw angles true', () => {
    const r = rng(5);
    for (const kappa of [1, 0.5, 0, -0.5, -1]) {
      for (let i = 0; i < 60; i++) {
        const lim = kappa < 0 ? 0.9 / Math.sqrt(-kappa) / Math.SQRT2 : 1.5;
        const [a, v, b] = [0, 1, 2].map(() => vec((2 * r() - 1) * lim, (2 * r() - 1) * lim));
        if (dist(a, v) < 0.1 || dist(b, v) < 0.1) continue;
        // the picture of the line from v towards a leaves conformal(v) in the direction of conformal(v + h(a − v))
        const h = 1e-6;
        const cv = toConformal(v, kappa)!;
        const ca = toConformal(vec(v.x + h * (a.x - v.x), v.y + h * (a.y - v.y)), kappa)!;
        const cb = toConformal(vec(v.x + h * (b.x - v.x), v.y + h * (b.y - v.y)), kappa)!;
        expect(angleAt(ca, cv, cb)).toBeCloseTo(modelAngle(a, v, b, kappa)!, 5);
      }
    }
  });
});

describe('Saccheri’s quadrilateral', () => {
  it('has right base angles and equal legs in every geometry', () => {
    for (const kappa of [-1, -0.4, 0, 0.4, 1]) {
      const s = saccheri(1.6, 1, kappa)!;
      expect(s.angleA).toBeCloseTo(Math.PI / 2, 10);
      expect(s.angleB).toBeCloseTo(Math.PI / 2, 10);
      expect(s.base).toBeCloseTo(1.6, 10);
      expect(s.legA).toBeCloseTo(1, 10);
      expect(s.legB).toBeCloseTo(1, 10);
      expect(s.angleC).toBeCloseTo(s.angleD, 10);
    }
  });

  it('has obtuse, right or acute top angles with the sign of the curvature', () => {
    for (const [base, leg] of [
      [0.5, 0.5],
      [1, 1.2],
      [2, 0.6],
    ]) {
      for (const kappa of [0.05, 0.5, 1]) {
        const s = saccheri(base, leg, kappa)!;
        expect(s.angleD).toBeGreaterThan(Math.PI / 2);
        expect(s.top).toBeLessThan(s.base);
      }
      const flat = saccheri(base, leg, 0)!;
      expect(flat.angleD).toBeCloseTo(Math.PI / 2, 12);
      expect(flat.top).toBeCloseTo(base, 12);
      for (const kappa of [-0.05, -0.5, -1]) {
        const s = saccheri(base, leg, kappa)!;
        expect(s.angleD).toBeLessThan(Math.PI / 2);
        expect(s.top).toBeGreaterThan(s.base);
      }
    }
  });

  it('agrees with the same quadrilateral carried onto the unit sphere', () => {
    const s = saccheri(1.2, 0.9, 1)!;
    const [A, B, C, D] = [s.A, s.B, s.C, s.D].map((p) => toUnitSphere(p, 1));
    expect(sphericalAngle(D, A, C)!).toBeCloseTo(s.angleD, 10);
    // and its area (the excess over 360°) is the sum of the two triangles' excesses
    const t1 = sphericalTriangle(A, B, D)!;
    const t2 = sphericalTriangle(B, C, D)!;
    expect(s.angleA + s.angleB + s.angleC + s.angleD - 2 * Math.PI).toBeCloseTo(t1.excess + t2.excess, 10);
  });

  it('cuts off a triangle whose angles add to more than, exactly or less than 180°', () => {
    for (const kappa of [0.3, 1]) expect(saccheri(1.4, 1, kappa)!.triangle.sum).toBeGreaterThan(Math.PI);
    expect(saccheri(1.4, 1, 0)!.triangle.sum).toBeCloseTo(Math.PI, 12);
    for (const kappa of [-0.3, -1]) expect(saccheri(1.4, 1, kappa)!.triangle.sum).toBeLessThan(Math.PI);
    // and on the sphere it is Girard's excess of the same triangle
    const s = saccheri(1.4, 1, 1)!;
    const t = sphericalTriangle(toUnitSphere(s.A, 1), toUnitSphere(s.B, 1), toUnitSphere(s.D, 1))!;
    expect(s.triangle.sum).toBeCloseTo(t.angleSum, 10);
  });

  it('round-trips through its top-left corner', () => {
    for (const kappa of [-1, -0.2, 0, 0.2, 1]) {
      const s = saccheri(1.3, 0.8, kappa)!;
      const back = saccheriFromCorner(s.D, kappa)!;
      expect(back.base).toBeCloseTo(1.3, 9);
      expect(back.leg).toBeCloseTo(0.8, 9);
    }
    expect(saccheriFromCorner(vec(0.5, 1), 0)).toBeNull();
    expect(saccheriFromCorner(vec(-0.9, 0.9), -1)).toBeNull();
  });

  it('gives null rather than NaN for figures that do not fit', () => {
    expect(saccheri(0, 1, 0)).toBeNull();
    expect(saccheri(1, 0, 0)).toBeNull();
    expect(saccheri(3.2, 1, 1)).toBeNull(); // half the base reaches a quarter of a great circle
    expect(saccheri(1, 1.6, 1)).toBeNull();
    // on the extremes of the demo's sliders every number is finite
    for (const kappa of [-1, -0.5, 0, 0.5, 1])
      for (const base of [0.4, 2])
        for (const leg of [0.4, 1.2]) {
          const s = saccheri(base, leg, kappa)!;
          expect(s).not.toBeNull();
          for (const v of [s.angleC, s.angleD, s.top, s.triangle.sum, s.C.x, s.C.y]) expect(Number.isFinite(v)).toBe(true);
        }
  });
});

describe('two lines and a transversal', () => {
  const P = vec(0, 1);
  const Q = vec(0, -1);
  const right = vec(1, 0);

  it('meet on the side where the interior angles add to less than 180°', () => {
    const r = rng(6);
    for (let i = 0; i < 300; i++) {
      const tP = Math.PI * r();
      const tQ = Math.PI * r();
      const dP = vec(Math.cos(tP), 1 - Math.sin(tP)); // a second point on the line through P
      const dQ = vec(Math.cos(tQ), -1 + Math.sin(tQ));
      const t = twoLines(P, dP, Q, dQ, right);
      if (!t || t.crossing === null) continue;
      if (t.sum < Math.PI - 1e-6) expect(t.meets).toBe('this');
      if (t.sum > Math.PI + 1e-6) expect(t.meets).toBe('other');
      // the triangle P, Q, crossing has angles adding to 180°: the third is π − sum (or sum − π on the other side)
      const third = angleAt(P, t.crossing, Q);
      expect(third).toBeCloseTo(Math.abs(Math.PI - t.sum), 6);
      expect(t.distance).toBeCloseTo(dist(P, t.crossing), 12);
    }
  });

  it('are parallel exactly when the sum is 180°', () => {
    const t = twoLines(P, vec(1, 1.3), Q, vec(1, -0.7), right)!;
    expect(t.sum).toBeCloseTo(Math.PI, 12);
    expect(t.crossing).toBeNull();
    expect(t.meets).toBeNull();
    const near = twoLines(P, vec(1, 1), Q, vec(1, -1 + Math.tan(0.5 * DEG)), right)!;
    expect(near.meets).toBe('this');
    expect(near.distance!).toBeGreaterThan(200);
    // with a tolerance, nearly parallel counts as parallel
    expect(twoLines(P, vec(1, 1), Q, vec(1, -1 + 1e-6), right, 1e-4)!.crossing).toBeNull();
  });

  it('reads the angles on the chosen side whichever way the direction points were dragged', () => {
    const a = twoLines(P, vec(1, 1.5), Q, vec(1, -1.2), right)!;
    const b = twoLines(P, vec(-1, 0.5), Q, vec(-1, -0.8), right)!;
    expect(b.angleP).toBeCloseTo(a.angleP, 12);
    expect(b.angleQ).toBeCloseTo(a.angleQ, 12);
    const left = twoLines(P, vec(1, 1.5), Q, vec(1, -1.2), vec(-1, 0))!;
    expect(left.sum).toBeCloseTo(2 * Math.PI - a.sum, 12);
  });

  it('gives null for degenerate input', () => {
    expect(twoLines(P, P, Q, vec(1, -1), right)).toBeNull();
    expect(twoLines(P, vec(1, 1), P, vec(1, -1), right)).toBeNull();
    expect(twoLines(P, vec(1, 1), Q, vec(1, -1), vec(0, 3))).toBeNull();
  });
});

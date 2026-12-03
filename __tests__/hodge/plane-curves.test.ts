import { describe, expect, it } from 'vitest';
import {
  CURVE_FAMILIES,
  familyView,
  QUARTIC_SINGULAR_T,
  boundarySignChanges,
  conicCurve,
  cubicCurve,
  cubicDiscriminant,
  gradient,
  lineCurve,
  minGradientOnCurve,
  quarticCurve,
  quinticCurve,
  quinticSingularT,
  smoothPlaneCurveGenus,
  starCriticalPoint,
  starCriticalValue,
  traceCurve,
  type CurveView,
  type PlaneCurve,
} from '@/lib/hodge/plane-curves';

const VIEW: CurveView = { xMin: -3, xMax: 3, yMin: -3, yMax: 3 };

/** The number of sign changes of f along the ray from the origin at angle θ, out to radius R. */
function rayCrossings(f: PlaneCurve, theta: number, R = 3, samples = 6000): number {
  let count = 0;
  let prev = f(0, 0);
  for (let k = 1; k <= samples; k++) {
    const r = (R * k) / samples;
    const v = f(r * Math.cos(theta), r * Math.sin(theta));
    if ((v >= 0) !== (prev >= 0)) count++;
    prev = v;
  }
  return count;
}

describe('traceCurve: ovals and branches', () => {
  it('a circle is one oval with no branches', () => {
    const t = traceCurve((x, y) => x * x + y * y - 1, VIEW);
    expect(t.ovals).toBe(1);
    expect(t.branches).toBe(0);
  });

  it('a hyperbola has two branches and no ovals', () => {
    const t = traceCurve(conicCurve(1, -1), VIEW);
    expect(t.ovals).toBe(0);
    expect(t.branches).toBe(2);
    expect(boundarySignChanges(conicCurve(1, -1), VIEW)).toBe(4);
  });

  it('a line is one branch with two ends', () => {
    const f = lineCurve(0.7, 0.4);
    const t = traceCurve(f, VIEW);
    expect([t.ovals, t.branches]).toEqual([0, 1]);
    expect(boundarySignChanges(f, VIEW)).toBe(2);
  });

  it('y² = x³ − x has an oval and a branch; y² = x³ + 1 only a branch', () => {
    const view = CURVE_FAMILIES.cubic.view;
    const two = traceCurve(cubicCurve(-1, 0), view);
    expect([two.ovals, two.branches]).toEqual([1, 1]);
    const one = traceCurve(cubicCurve(0, 1), view);
    expect([one.ovals, one.branches]).toEqual([0, 1]);
    // Two real pieces exactly when 4a³ + 27b² < 0.
    expect(cubicDiscriminant(-1, 0)).toBeLessThan(0);
    expect(cubicDiscriminant(0, 1)).toBeGreaterThan(0);
  });

  it('the cubic has two real pieces exactly when its discriminant is negative, over a grid of (a, b)', () => {
    const view = CURVE_FAMILIES.cubic.view;
    for (let a = -3; a <= 3; a += 0.75)
      for (let b = -3; b <= 3; b += 0.75) {
        const D = cubicDiscriminant(a, b);
        if (Math.abs(D) < 0.5) continue; // near-singular: the oval may be thinner than a grid cell
        const t = traceCurve(cubicCurve(a, b), view);
        expect(t.branches).toBe(1);
        expect(t.ovals).toBe(D < 0 ? 1 : 0);
      }
  });

  it('every vertex of every polyline lies on the curve, to within the grid', () => {
    const cases: [PlaneCurve, CurveView][] = [
      [cubicCurve(-1, 0), CURVE_FAMILIES.cubic.view],
      [quarticCurve(0.25), CURVE_FAMILIES.quartic.view],
      [quinticCurve(-0.4), CURVE_FAMILIES.quintic.view],
      [conicCurve(1.6, 1), VIEW],
    ];
    for (const [f, view] of cases) {
      const res = 200;
      const h = (view.xMax - view.xMin) / res;
      const t = traceCurve(f, view, res);
      expect(t.polylines.length).toBeGreaterThan(0);
      for (const line of t.polylines)
        for (const [x, y] of line.points) {
          const [gx, gy] = gradient(f, x, y);
          // Linear interpolation along an edge of length h misses by about h²·|f″|; bound it by the gradient times h.
          expect(Math.abs(f(x, y))).toBeLessThan(Math.max(1e-9, Math.hypot(gx, gy) * h));
          expect(x).toBeGreaterThanOrEqual(view.xMin);
          expect(x).toBeLessThanOrEqual(view.xMax);
        }
    }
  });

  it('the number of ends found by tracing equals the sign changes round the edge of the view', () => {
    for (const id of Object.keys(CURVE_FAMILIES) as (keyof typeof CURVE_FAMILIES)[]) {
      const fam = CURVE_FAMILIES[id];
      const p = Object.fromEntries(fam.parameters.map((q) => [q.key, q.initial]));
      const f = fam.curve(p);
      expect(2 * traceCurve(f, fam.view).branches).toBe(boundarySignChanges(f, fam.view));
    }
  });
});

describe('the quartic (x²/4 + y² − 1)(x² + y²/4 − 1) + t', () => {
  const view = CURVE_FAMILIES.quartic.view;
  // Found by tracing, and checked by an independent count of crossings along rays from the origin:
  //   t < −1:      one oval (each ray crosses once)
  //   −1 < t < 0:  two nested ovals (each ray crosses twice)
  //   0 < t < 9/16: four ovals in the lunes between the ellipses (axis rays cross twice, diagonals not at all)
  //   t > 9/16:    no real points
  const cases: { t: number; ovals: number; axis: number; diagonal: number }[] = [
    { t: -1.4, ovals: 1, axis: 1, diagonal: 1 },
    { t: -0.5, ovals: 2, axis: 2, diagonal: 2 },
    { t: 0.25, ovals: 4, axis: 2, diagonal: 0 },
    { t: 0.8, ovals: 0, axis: 0, diagonal: 0 },
  ];
  for (const c of cases)
    it(`t = ${c.t}: ${c.ovals} ovals`, () => {
      const f = quarticCurve(c.t);
      const tr = traceCurve(f, view);
      expect(tr.ovals).toBe(c.ovals);
      expect(tr.branches).toBe(0);
      for (const theta of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) expect(rayCrossings(f, theta)).toBe(c.axis);
      for (const theta of [Math.PI / 4, (3 * Math.PI) / 4]) expect(rayCrossings(f, theta)).toBe(c.diagonal);
    });

  it('the singular values of t are where the gradient of the product vanishes', () => {
    const F = quarticCurve(0);
    const critical: [number, number][] = [
      [0, 0],
      [2 / Math.sqrt(5), 2 / Math.sqrt(5)],
      [Math.sqrt(5 / 2), 0],
      [0, -Math.sqrt(5 / 2)],
    ];
    for (const [x, y] of critical) expect(Math.hypot(...gradient(F, x, y))).toBeLessThan(1e-8);
    // The diagonal point is a crossing of the ellipses; the two axis points are minima of the same value.
    const values = critical.map(([x, y]) => -F(x, y));
    expect(values[0]).toBeCloseTo(QUARTIC_SINGULAR_T[0], 12);
    expect(values[1]).toBeCloseTo(QUARTIC_SINGULAR_T[1], 12);
    expect(values[2]).toBeCloseTo(QUARTIC_SINGULAR_T[2], 12);
    expect(values[3]).toBeCloseTo(QUARTIC_SINGULAR_T[2], 12);
  });

  it('flags its singular values and nothing between them', () => {
    const fam = CURVE_FAMILIES.quartic;
    for (const t of QUARTIC_SINGULAR_T) expect(fam.singular({ t })).toBe(true);
    for (const t of [-1.2, -0.5, 0.3, 0.9]) expect(fam.singular({ t })).toBe(false);
  });
});

describe('the quintic: five pentagon lines times each other, plus t', () => {
  const view = CURVE_FAMILIES.quintic.view;

  it('the star points have a critical value of exactly 1, at distance 2 from the centre', () => {
    const [x, y] = starCriticalPoint();
    expect(x).toBeCloseTo(0, 9);
    expect(y).toBeCloseTo(2, 6);
    expect(starCriticalValue()).toBeCloseTo(1, 10);
    expect(Math.hypot(...gradient(quinticCurve(0), x, y))).toBeLessThan(1e-6);
    // The pentagon centre: g = −1 and the gradient vanishes there by symmetry.
    expect(quinticCurve(0)(0, 0)).toBeCloseTo(-1, 12);
    expect(Math.hypot(...gradient(quinticCurve(0), 0, 0))).toBeLessThan(1e-9);
    expect(quinticSingularT().map((v) => Math.round(v * 1e9) / 1e9)).toEqual([-1, 0, 1]);
  });

  it('has five ovals in the star points for −1 < t < 0, one in the pentagon for 0 < t < 1, and always five branches', () => {
    const counts = (t: number) => {
      const tr = traceCurve(quinticCurve(t), view);
      return [tr.ovals, tr.branches];
    };
    expect(counts(-1.3)).toEqual([0, 5]);
    expect(counts(-0.4)).toEqual([5, 5]);
    expect(counts(0.4)).toEqual([1, 5]);
    expect(counts(1.3)).toEqual([0, 5]);
    expect(boundarySignChanges(quinticCurve(0.4), view)).toBe(10);
  });
});

describe('smoothness and genus', () => {
  it('the genus of a smooth plane curve of degree 1…6 is 0, 0, 1, 3, 6, 10', () => {
    expect([1, 2, 3, 4, 5, 6].map(smoothPlaneCurveGenus)).toEqual([0, 0, 1, 3, 6, 10]);
    expect(smoothPlaneCurveGenus(0)).toBeNull();
    expect(smoothPlaneCurveGenus(2.5)).toBeNull();
  });

  it('near-singular curves report a small minimum gradient, smooth ones a large one', () => {
    const view = CURVE_FAMILIES.cubic.view;
    const smooth = cubicCurve(-1, 0);
    const smoothMin = minGradientOnCurve(smooth, traceCurve(smooth, view))!;
    expect(smoothMin).toBeGreaterThan(0.5);
    // The cusp y² = x³ and a node y² = x³ − 3x + 2 (discriminant zero) both come close to a zero gradient.
    const cusp = cubicCurve(0, 0);
    expect(minGradientOnCurve(cusp, traceCurve(cusp, view))!).toBeLessThan(0.05);
    const nearNode = cubicCurve(-3, 2.02);
    expect(minGradientOnCurve(nearNode, traceCurve(nearNode, view))!).toBeLessThan(0.3);
    expect(CURVE_FAMILIES.cubic.singular({ a: -3, b: 2 })).toBe(true);
    expect(CURVE_FAMILIES.cubic.singular({ a: 0, b: 0 })).toBe(true);
    expect(CURVE_FAMILIES.cubic.singular({ a: -1, b: 0 })).toBe(false);
    expect(CURVE_FAMILIES.conic.singular({ a: 1, s: 0 })).toBe(true);
    expect(CURVE_FAMILIES.line.singular({ theta: 0, c: 0 })).toBe(false);
  });

  it('degenerate inputs give empty results, not NaN', () => {
    const constant = traceCurve(() => 1, VIEW);
    expect(constant).toEqual({ polylines: [], ovals: 0, branches: 0 });
    expect(minGradientOnCurve(() => 1, constant)).toBeNull();
    expect(traceCurve((x, y) => x * x + y * y - 1, { xMin: 1, xMax: 1, yMin: 0, yMax: 2 }).polylines).toEqual([]);
    expect(traceCurve((x, y) => x * x + y * y - 1, { xMin: 0, xMax: NaN, yMin: 0, yMax: 2 }).polylines).toEqual([]);
    expect(traceCurve((x, y) => x - y, VIEW, 1).polylines).toEqual([]);
    expect(traceCurve(() => NaN, VIEW).polylines).toEqual([]);
    expect(boundarySignChanges((x) => x, { xMin: 0, xMax: 0, yMin: 0, yMax: 1 })).toBe(0);
    // An empty quartic (t > 9/16) has no points, so no gradient.
    const empty = quarticCurve(0.9);
    expect(minGradientOnCurve(empty, traceCurve(empty, CURVE_FAMILIES.quartic.view))).toBeNull();
  });

  it('every family gives finite counts and gradients at the ends of its sliders', () => {
    for (const fam of Object.values(CURVE_FAMILIES)) {
      const ends = fam.parameters.map((p) => [p.min, p.initial, p.max]);
      const combos: number[][] = ends.length === 1 ? ends[0].map((v) => [v]) : ends[0].flatMap((u) => ends[1].map((v) => [u, v]));
      for (const values of combos) {
        const p = Object.fromEntries(fam.parameters.map((q, i) => [q.key, values[i]]));
        const f = fam.curve(p);
        const tr = traceCurve(f, fam.view);
        expect(Number.isInteger(tr.ovals) && Number.isInteger(tr.branches)).toBe(true);
        const g = minGradientOnCurve(f, tr);
        if (g !== null) expect(Number.isFinite(g)).toBe(true);
        for (const line of tr.polylines) for (const [x, y] of line.points) expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
      }
    }
  });

  it('widens the conic view so a long ellipse stays one closed oval at every positive s on the slider', () => {
    const fam = CURVE_FAMILIES.conic;
    for (const sv of [0.05, 0.1, 0.15, 0.5, 2]) {
      const p = { a: 2.5, s: sv };
      const t = traceCurve(fam.curve(p), familyView(fam, p), 220);
      expect(t.ovals).toBe(1);
      expect(t.branches).toBe(0);
    }
    expect(familyView(CURVE_FAMILIES.cubic, { a: 0, b: 0 })).toBe(CURVE_FAMILIES.cubic.view);
  });
});

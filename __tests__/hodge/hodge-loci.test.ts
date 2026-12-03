import { describe, expect, it } from 'vitest';
import {
  classResidual,
  cmPointInSlice,
  cmPointOf,
  DIAGONAL,
  distanceToHyperbola,
  distanceToRay,
  exactRankAtCM,
  findDips,
  GRAPH_OF_I,
  nearestExtraRelation,
  nearestPathParameter,
  nearestSliceCurve,
  nearLocusFraction,
  pathPoint,
  PRESET_PATHS,
  rationalsUpTo,
  samplePath,
  sliceCurves,
  slicePoint,
  smallCMPoints,
  snappedRelations,
  snapToLocus,
  type TauPath,
} from '@/lib/hodge/hodge-loci';
import { cabs, cx, gcd, nearestRelation, pairing, quadraticToComplex, rankOf, relationsNear } from '@/lib/hodge/lattice';
import { seededRandom } from '@/lib/hodge/dec';

const close = (a: { re: number; im: number }, b: { re: number; im: number }) => Math.hypot(a.re - b.re, a.im - b.im);

describe('residuals along a path of E_τ × E_τ', () => {
  it('the diagonal has residual exactly 0 at every τ on every path', () => {
    const rand = seededRandom(3);
    const paths: TauPath[] = [PRESET_PATHS.vertical, PRESET_PATHS.arc, { kind: 'segment', from: cx(-0.7, 0.4), to: cx(0.9, 2.1) }];
    for (const path of paths)
      for (let k = 0; k < 200; k++) {
        const tau = pathPoint(path, rand());
        expect(classResidual(DIAGONAL, tau, tau)).toBe(0);
      }
  });

  it('the graph of multiplication by i, 1 + τ₁τ₂ = 0, vanishes only at τ = i', () => {
    for (const path of [PRESET_PATHS.vertical, PRESET_PATHS.arc]) {
      const samples = samplePath(path, [DIAGONAL, GRAPH_OF_I], 400);
      for (const s of samples) {
        const expected = cabs(cx(1 + s.tau.re ** 2 - s.tau.im ** 2, 2 * s.tau.re * s.tau.im)) / Math.SQRT2;
        expect(s.classes[1]).toBeCloseTo(expected, 12);
        if (close(s.tau, cx(0, 1)) > 0.01) expect(s.classes[1]).toBeGreaterThan(0.005);
      }
    }
    expect(classResidual(GRAPH_OF_I, cx(0, 1), cx(0, 1))).toBe(0);
    expect(classResidual([0, 0, 0, 0], cx(0, 1), cx(0, 1))).toBeNull();
  });

  it('the nearest extra relation never picks the diagonal and dips at CM points only', () => {
    expect(nearestExtraRelation(cx(0, Math.SQRT2)).residual).toBeLessThan(1e-15);
    expect(nearestExtraRelation(cx(0.1234, 1.3579)).residual).toBeGreaterThan(1e-4);
    const r = nearestExtraRelation(cx(-0.5, Math.sqrt(3) / 2));
    expect(r.coefficients).toEqual([1, 1, 0, 1]);
  });

  it('finds the dips at i, i√2, i√3 on the vertical line and i, e^{2πi/3} on the arc', () => {
    const vertical = findDips(PRESET_PATHS.vertical, samplePath(PRESET_PATHS.vertical, [], 240));
    for (const target of [cx(0, 1), cx(0, Math.SQRT2), cx(0, Math.sqrt(3)), cx(0, Math.SQRT1_2)])
      expect(vertical.some((d) => close(d.tau, target) < 1e-9 && d.residual < 1e-14)).toBe(true);
    const arc = findDips(PRESET_PATHS.arc, samplePath(PRESET_PATHS.arc, [], 240));
    for (const target of [cx(0, 1), cx(-0.5, Math.sqrt(3) / 2)]) expect(arc.some((d) => close(d.tau, target) < 1e-9)).toBe(true);
    // Every dip is a genuine CM point: the exact quadratic agrees with the refined point and the rank is 4.
    for (const d of [...vertical, ...arc]) {
      expect(close(quadraticToComplex(d.exact), d.tau)).toBeLessThan(1e-9);
      expect(exactRankAtCM(d.exact)).toBe(4);
      expect(cabs(pairing(d.coefficients, d.tau, d.tau))).toBeLessThan(1e-13);
    }
    // On the vertical line all CM points have B = 0: τ² = −A/C.
    for (const d of vertical) expect(d.coefficients[1]).toBe(0);
  });

  it('a segment through generic points crosses no CM point exactly', () => {
    const path: TauPath = { kind: 'segment', from: cx(0.1111, 1.2345), to: cx(0.3333, 1.9876) };
    expect(findDips(path, samplePath(path, [], 240))).toEqual([]);
  });

  it('turns classes into exact CM points and rejects real roots', () => {
    expect(cmPointOf([1, 0, 0, 1])).toEqual({ a: 0, b: 1, c: 1, D: 1 });
    expect(cmPointOf([1, 1, 0, 1])).toEqual({ a: -1, b: 1, c: 2, D: 3 });
    expect(cmPointOf([-1, 0, 0, 1])).toBeNull();
    expect(cmPointOf([1, 2, 0, 0])).toBeNull();
    expect(cmPointOf([-2, 0, 0, -1])).toEqual({ a: 0, b: 1, c: 1, D: 2 });
    for (const p of smallCMPoints(4, 1.2, 2.6)) {
      expect(p.tau.im).toBeGreaterThan(0);
      expect(nearestExtraRelation(p.tau).residual).toBeLessThan(1e-14);
    }
  });

  it('projects onto a path', () => {
    expect(nearestPathParameter(PRESET_PATHS.vertical, cx(0.3, 1.5))).toBeCloseTo(0.5, 8);
    expect(nearestPathParameter(PRESET_PATHS.arc, cx(2 * Math.cos((7 * Math.PI) / 12), 2 * Math.sin((7 * Math.PI) / 12)))).toBeCloseTo(0.5, 6);
    expect(nearestPathParameter(PRESET_PATHS.arc, cx(-2, 2))).toBe(1);
    expect(pathPoint(PRESET_PATHS.vertical, NaN)).toEqual(cx(0, 0.6));
  });
});

describe('the Hodge locus in the slice τ₁ = i·y₁, τ₂ = i·y₂', () => {
  it('lists rationals in lowest terms by height', () => {
    const r = rationalsUpTo(3, 0, 10);
    expect(r.map((x) => `${x.p}/${x.q}`)).toEqual(['1/1', '1/2', '2/1', '1/3', '2/3', '3/2', '3/1']);
    for (const x of rationalsUpTo(12, 0.1, 10)) expect(gcd(x.p, x.q)).toBe(1);
  });

  it('a point on y₂ = (3/2)·y₁ has exactly one relation and rank 3', () => {
    const y1 = 1.2345;
    const [t1, t2] = slicePoint(y1, 1.5 * y1);
    const { relations, rank } = snappedRelations({ y1, y2: 1.5 * y1, ray: { p: 3, q: 2 }, hyperbola: null });
    expect(rank).toBe(3);
    expect(relations).toEqual([[0, 2, -3, 0]]);
    expect(cabs(pairing(relations[0], t1, t2))).toBeLessThan(1e-14);
    expect(relationsNear(t1, t2, 6, 1e-9).length).toBe(1);
  });

  it('a point on y₁y₂ = 2 has rank 3', () => {
    const y1 = 0.9876;
    const [t1, t2] = slicePoint(y1, 2 / y1);
    const { relations, rank } = snappedRelations({ y1, y2: 2 / y1, ray: null, hyperbola: { p: 2, q: 1 } });
    expect(rank).toBe(3);
    expect(cabs(pairing(relations[0], t1, t2))).toBeLessThan(1e-14);
    expect(relationsNear(t1, t2, 6, 1e-9).length).toBe(1);
  });

  it('their intersection has rank 4, with y₁² = 4/3', () => {
    const [y1, y2] = cmPointInSlice({ p: 3, q: 2 }, { p: 2, q: 1 });
    expect(y1 * y1).toBeCloseTo(4 / 3, 14);
    expect(y2 / y1).toBeCloseTo(1.5, 14);
    const snapped = snapToLocus(y1 + 0.01, y2 - 0.01, 3)!;
    expect(snapped.ray).toEqual({ p: 3, q: 2 });
    expect(snapped.hyperbola).toEqual({ p: 2, q: 1 });
    const { relations, rank } = snappedRelations(snapped);
    expect(rank).toBe(4);
    expect(rankOf(relations)).toBe(2);
    const [t1, t2] = slicePoint(snapped.y1, snapped.y2);
    expect(relationsNear(t1, t2, 6, 1e-9).length).toBe(2);
  });

  it('random points have rank 2 numerically, with residual above 10⁻⁶', () => {
    const rand = seededRandom(11);
    for (let k = 0; k < 20; k++) {
      const y1 = 0.5 + 2.5 * rand();
      const y2 = 0.5 + 2.5 * rand();
      const [t1, t2] = slicePoint(y1, y2);
      expect(relationsNear(t1, t2, 4, 1e-9).length).toBe(0);
      expect(nearestRelation(t1, t2, 4).residual).toBeGreaterThan(1e-6);
    }
  });

  it('measures distances to rays and hyperbolas correctly', () => {
    expect(distanceToRay(1, 0, 1)).toBeCloseTo(Math.SQRT1_2, 14);
    // The nearest point of y₁y₂ = 1 to (2, 2) is (1, 1).
    expect(distanceToHyperbola(2, 2, 1)).toBeCloseTo(Math.SQRT2, 10);
    expect(distanceToHyperbola(1, 1, 1)).toBeLessThan(1e-9);
    // Brute force against a dense parametrisation.
    const rand = seededRandom(5);
    for (let k = 0; k < 30; k++) {
      const y1 = 0.5 + 2.5 * rand();
      const y2 = 0.5 + 2.5 * rand();
      const r = 0.3 + 8 * rand();
      let brute = Infinity;
      for (let j = 0; j <= 20000; j++) {
        const x = Math.exp(-5 + (10 * j) / 20000);
        brute = Math.min(brute, Math.hypot(x - y1, r / x - y2));
      }
      expect(Math.abs(distanceToHyperbola(y1, y2, r) - brute)).toBeLessThan(1e-3);
    }
    expect(distanceToHyperbola(1, 1, 0)).toBeNaN();
  });

  it('finds the nearest curve, and snaps onto it', () => {
    const near = nearestSliceCurve(1.0, 2.05, sliceCurves(3))!;
    expect(near.curve).toEqual({ kind: 'hyperbola', value: { p: 2, q: 1 } });
    const s = snapToLocus(1.0, 2.4, 1)!;
    expect(s.ray === null || s.hyperbola === null).toBe(true);
    if (s.ray) expect(s.y2 / s.y1).toBeCloseTo(s.ray.p / s.ray.q, 12);
    if (s.hyperbola) expect(s.y1 * s.y2).toBeCloseTo(s.hyperbola.p / s.hyperbola.q, 12);
  });

  it('snaps only onto the parts of the curves inside the square, and calls single-curve counts lower bounds', () => {
    const rand = seededRandom(17);
    for (let k = 0; k < 60; k++) {
      const y1 = 0.5 + 2.5 * rand();
      const y2 = 0.5 + 2.5 * rand();
      const H = 1 + Math.floor(12 * rand());
      const s = snapToLocus(y1, y2, H)!;
      for (const v of [s.y1, s.y2]) {
        expect(v).toBeGreaterThanOrEqual(0.5 - 1e-12);
        expect(v).toBeLessThanOrEqual(3 + 1e-12);
      }
      const info = snappedRelations(s);
      const [t1, t2] = slicePoint(s.y1, s.y2);
      for (const n of info.relations) expect(cabs(pairing(n, t1, t2))).toBeLessThan(1e-13);
      // The search (entries up to H) finds at least the exact relations, and exactly them at a CM point.
      const found = relationsNear(t1, t2, Math.max(4, H), 1e-9).length;
      expect(found).toBeGreaterThanOrEqual(info.relations.length);
      expect(info.exact).toBe(info.relations.length === 2);
      if (info.exact) expect(found).toBe(2);
    }
    // The corner (½, ½) lies on y₂ = y₁ and on y₁y₂ = ¼: snapped at height 1 only the ray is known.
    const corner = snapToLocus(0.5, 0.5, 1)!;
    expect(snappedRelations(corner)).toMatchObject({ rank: 3, exact: false });
    expect(snappedRelations(snapToLocus(0.5, 0.5, 4)!)).toMatchObject({ rank: 4, exact: true });
  });

  it('the curves fill in as H grows, while the share near them shrinks with ε', () => {
    const counts = [1, 4, 8, 12].map((H) => sliceCurves(H));
    for (let k = 1; k < counts.length; k++) expect(counts[k].rays.length).toBeGreaterThan(counts[k - 1].rays.length);
    const eps = [0.02, 0.005, 0.001];
    const f4 = nearLocusFraction(4, eps, 100);
    const f12 = nearLocusFraction(12, eps, 100);
    for (const f of [f4, f12]) {
      expect(f[0]).toBeGreaterThan(f[1]);
      expect(f[1]).toBeGreaterThan(f[2]);
      for (const x of f) expect(x).toBeGreaterThanOrEqual(0);
    }
    for (let k = 0; k < 3; k++) expect(f12[k]).toBeGreaterThanOrEqual(f4[k]);
    expect(f4[2]).toBeLessThan(0.05);
  });
});

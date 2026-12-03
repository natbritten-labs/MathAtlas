import { describe, expect, it } from 'vitest';
import { seededRng } from '@/lib/crypto/random';
import { dot, fromColumns, norm } from '@/lib/linear-algebra/dense';
import { numericalRank } from '@/lib/linear-algebra/decompositions';
import {
  closestPointInSpan,
  combination,
  combine2,
  dependencies,
  describeDependency,
  evaluateDependency,
  snapCoefficients,
  snapToLine,
  spanBasis,
  spanDimension,
} from '@/lib/linear-algebra/span';

const rng = seededRng(20261130);
const r = (k = 5) => (rng() * 2 - 1) * k;
const halfStep = () => Math.round(r(3) * 2) / 2;

describe('combine2', () => {
  it('round-trips random u, v, t: a·u + b·v = t', () => {
    for (let i = 0; i < 500; i++) {
      const u = [r(), r()];
      const v = [r(), r()];
      const t = [r(10), r(10)];
      const c = combine2(u, v, t);
      if (c.span !== 'plane') continue;
      const back = combination(u, v, c.coeffs!.a, c.coeffs!.b);
      expect(back[0]).toBeCloseTo(t[0], 6);
      expect(back[1]).toBeCloseTo(t[1], 6);
      expect(c.det).toBeCloseTo(u[0] * v[1] - u[1] * v[0], 12);
    }
  });

  it('solves the standard basis exactly', () => {
    expect(combine2([1, 0], [0, 1], [3, -2]).coeffs).toEqual({ a: 3, b: -2 });
    expect(combine2([2, 1], [1, 3], [5, 10]).coeffs).toEqual({ a: 1, b: 3 });
  });

  it('parallel vectors span a line; a target on the line is reachable, one off it is not', () => {
    const on = combine2([1, 2], [-2, -4], [3, 6]);
    expect(on.coeffs).toBeNull();
    expect(on.span).toBe('line');
    expect(on.reachable).toBe(true);
    const ex = combination([1, 2], [-2, -4], on.example!.a, on.example!.b);
    expect(ex[0]).toBeCloseTo(3);
    expect(ex[1]).toBeCloseTo(6);
    const off = combine2([1, 2], [-2, -4], [3, 5]);
    expect(off.span).toBe('line');
    expect(off.reachable).toBe(false);
    expect(off.example).toBeNull();
  });

  it('one zero vector leaves a line along the other', () => {
    const c = combine2([0, 0], [1, 1], [2, 2]);
    expect(c.span).toBe('line');
    expect(c.reachable).toBe(true);
    expect(c.example!.a).toBe(0);
    expect(c.example!.b).toBeCloseTo(2, 12);
    expect(combine2([0, 0], [1, 1], [2, 1]).reachable).toBe(false);
  });

  it('two zero vectors span only the origin', () => {
    expect(combine2([0, 0], [0, 0], [0, 0])).toMatchObject({ span: 'point', reachable: true, coeffs: null });
    expect(combine2([0, 0], [0, 0], [1, 0])).toMatchObject({ span: 'point', reachable: false, example: null });
  });

  it('the origin is always reachable', () => {
    expect(combine2([1, 2], [2, 4], [0, 0]).reachable).toBe(true);
  });

  it('near-parallel: an angle of 1e-6 still gives a unique (large) answer; 1e-12 counts as parallel', () => {
    const u = [1, 0];
    const v = [Math.cos(1e-6), Math.sin(1e-6)];
    const c = combine2(u, v, [0, 1]);
    expect(c.span).toBe('plane');
    expect(Math.abs(c.coeffs!.b)).toBeGreaterThan(1e5);
    const back = combination(u, v, c.coeffs!.a, c.coeffs!.b);
    expect(back[1]).toBeCloseTo(1, 4);
    const w = [Math.cos(1e-12), Math.sin(1e-12)];
    expect(combine2(u, w, [0, 1]).span).toBe('line');
  });

  it('never returns NaN or Infinity', () => {
    const cases = [
      [[0, 0], [0, 0], [0, 0]],
      [[1e-300, 0], [0, 1e-300], [1, 1]],
      [[1e12, 1], [1, 1e-12], [3, 4]],
      [[3, 3], [3, 3], [1, 1]],
    ];
    for (const [u, v, t] of cases) {
      const c = combine2(u, v, t);
      const nums = [c.det, c.coeffs?.a, c.coeffs?.b, c.example?.a, c.example?.b].filter((x) => x !== undefined) as number[];
      for (const x of nums) expect(Number.isFinite(x)).toBe(true);
    }
  });
});

describe('snapping', () => {
  it('rounds coefficients to the step and never returns −0', () => {
    expect(snapCoefficients(1.26, -0.74)).toEqual({ a: 1.5, b: -0.5 });
    const z = snapCoefficients(-0.1, 0.2);
    expect(Object.is(z.a, 0)).toBe(true);
    expect(z.b).toBe(0);
    expect(snapCoefficients(1.26, 2.6, 1)).toEqual({ a: 1, b: 3 });
  });

  it('snaps a nearly aligned vector onto the line, either way along it', () => {
    const p = snapToLine([2, 0.05], [1, 0], 0.05);
    expect(p).toEqual([2, 0]);
    const q = snapToLine([-1, 1.05], [1, -1], 0.05);
    expect(q[0] + q[1]).toBeCloseTo(0, 12);
    expect(q[0]).toBeCloseTo(-1.025, 12);
    expect(q[0]).toBeLessThan(0);
    expect(snapToLine([1, 1], [1, 0], 0.05)).toEqual([1, 1]);
    expect(snapToLine([0, 0], [1, 0], 0.05)).toEqual([0, 0]);
    expect(snapToLine([1, 2], [0, 0], 0.05)).toEqual([1, 2]);
  });
});

describe('span in three dimensions', () => {
  it('three random vectors span all of ℝ³; their basis is orthonormal', () => {
    for (let i = 0; i < 50; i++) {
      const vs = [[r(), r(), r()], [r(), r(), r()], [r(), r(), r()]];
      const basis = spanBasis(vs);
      expect(basis.length).toBe(3);
      for (let a = 0; a < 3; a++)
        for (let b = 0; b < 3; b++) expect(dot(basis[a], basis[b])).toBeCloseTo(a === b ? 1 : 0, 9);
    }
  });

  it('three vectors in a plane span dimension 2 (two and their sum, or any mix)', () => {
    for (let i = 0; i < 100; i++) {
      const u = [r(), r(), r()];
      const v = [r(), r(), r()];
      const a = r();
      const b = r();
      expect(spanDimension([u, v, combination(u, v, a, b)])).toBe(2);
    }
  });

  it('vectors on a line span dimension 1; zero vectors span dimension 0', () => {
    expect(spanDimension([[1, 2, 3], [-2, -4, -6], [0.5, 1, 1.5]])).toBe(1);
    expect(spanDimension([[0, 0, 0]])).toBe(0);
    expect(spanDimension([[0, 0, 0], [0, 0, 0], [0, 0, 0]])).toBe(0);
    expect(spanDimension([[1, 0, 0], [0, 0, 0]])).toBe(1);
    expect(spanDimension([])).toBe(0);
  });

  it('agrees with numericalRank and with the exact rank on half-step inputs', () => {
    for (let i = 0; i < 300; i++) {
      const k = 1 + Math.floor(rng() * 3);
      const vs = Array.from({ length: k }, () => [halfStep(), halfStep(), halfStep()]);
      // Make dependence common: sometimes copy or sum.
      if (k === 3 && rng() < 0.4) vs[2] = combination(vs[0], vs[1], 1, rng() < 0.5 ? 1 : -2);
      if (k >= 2 && rng() < 0.15) vs[1] = vs[0].map((x) => 2 * x);
      const d = spanDimension(vs);
      expect(d).toBe(numericalRank(fromColumns(vs), 1e-9));
      expect(d).toBe(dependencies(vs).rank);
    }
  });

  it('tolerance: a nearly-in-plane vector counts as independent unless it is within the tolerance', () => {
    const u = [1, 0, 0];
    const v = [0, 1, 0];
    expect(spanDimension([u, v, [1, 1, 1e-6]])).toBe(3);
    expect(spanDimension([u, v, [1, 1, 1e-13]])).toBe(2);
  });
});

describe('closestPointInSpan', () => {
  it('the gap is perpendicular to every spanning vector, and the point is the nearest one', () => {
    for (let i = 0; i < 200; i++) {
      const u = [r(), r(), r()];
      const v = [r(), r(), r()];
      const plane = rng() < 0.5;
      const vs = plane ? [u, v, combination(u, v, r(), r())] : [u, u.map((x) => 3 * x)];
      const t = [r(), r(), r()];
      const p = closestPointInSpan(vs, t);
      expect(p.dimension).toBe(plane ? 2 : 1);
      for (const w of vs) expect(dot(p.gap, w)).toBeCloseTo(0, 8);
      expect(p.distance).toBeCloseTo(norm(p.gap), 12);
      // Moving along the span never gets closer.
      const moved = p.point.map((x, j) => x + 0.01 * u[j]);
      expect(norm(t.map((x, j) => x - moved[j]))).toBeGreaterThanOrEqual(p.distance - 1e-12);
    }
  });

  it('a line: the projection of (1, 1, 0) onto the x-axis is (1, 0, 0), at distance 1', () => {
    const p = closestPointInSpan([[2, 0, 0]], [1, 1, 0]);
    expect(p.point[0]).toBeCloseTo(1, 12);
    expect(p.point[1]).toBeCloseTo(0, 12);
    expect(p.distance).toBeCloseTo(1, 12);
  });

  it('a target already in the span has gap exactly 0; all of space has gap 0; the zero span gives the origin', () => {
    const p = closestPointInSpan([[1, 2, 3], [0, 1, 0]], [2, 7, 6]);
    expect(p.distance).toBe(0);
    expect(p.point).toEqual([2, 7, 6]);
    expect(closestPointInSpan([[1, 0, 0], [0, 1, 0], [0, 0, 1]], [3, -1, 2]).distance).toBe(0);
    const z = closestPointInSpan([[0, 0, 0]], [3, 4, 0]);
    expect(z.point).toEqual([0, 0, 0]);
    expect(z.distance).toBeCloseTo(5, 12);
  });
});

describe('dependencies', () => {
  const names = ['u', 'v', 'w'];

  it('independent vectors have no dependencies', () => {
    const d = dependencies([[1, 0, 0], [1, 1, 0], [1, 1, 1]]);
    expect(d).toMatchObject({ rank: 3, independent: true, pivots: [0, 1, 2], dependencies: [] });
  });

  it('finds w = 1·u + 1·v for w = u + v', () => {
    const d = dependencies([[1, 0, 2], [0, 1, 1], [1, 1, 3]]);
    expect(d.rank).toBe(2);
    expect(d.independent).toBe(false);
    expect(describeDependency(d.dependencies[0], names)).toBe('w = 1·u + 1·v');
  });

  it('writes negative and fractional coefficients with − signs', () => {
    const d = dependencies([[2, 0, 0], [0, 1, 0], [1, -3, 0]]);
    expect(describeDependency(d.dependencies[0], names)).toBe('w = 1/2·u − 3·v');
    const e = dependencies([[2, 4, 6], [-1, -2, -3]]);
    expect(describeDependency(e.dependencies[0], names)).toBe('v = −1/2·u');
  });

  it('vectors on a line: two dependencies; a zero vector is "= 0"', () => {
    const d = dependencies([[1, 2, 3], [2, 4, 6], [-1, -2, -3]]);
    expect(d.rank).toBe(1);
    expect(d.dependencies.map((x) => describeDependency(x, names))).toEqual(['v = 2·u', 'w = −1·u']);
    const z = dependencies([[0, 0, 0], [1, 0, 0], [0, 1, 0]]);
    expect(z.pivots).toEqual([1, 2]);
    expect(describeDependency(z.dependencies[0], names)).toBe('u = 0');
    const z2 = dependencies([[1, 0, 0], [0, 1, 0], [0, 0, 0]]);
    expect(describeDependency(z2.dependencies[0], names)).toBe('w = 0');
  });

  it('every dependency evaluates back to the vector it describes (random half-step inputs)', () => {
    for (let i = 0; i < 200; i++) {
      const u = [halfStep(), halfStep(), halfStep()];
      const v = rng() < 0.3 ? u.map((x) => -1.5 * x) : [halfStep(), halfStep(), halfStep()];
      const w = combination(u, v, Math.round(r(2) * 2) / 2, Math.round(r(2) * 2) / 2);
      const vs = [u, v, w];
      const d = dependencies(vs);
      for (const dep of d.dependencies) {
        const back = evaluateDependency(dep, vs);
        back.forEach((x, j) => expect(x).toBeCloseTo(vs[dep.index][j], 9));
      }
    }
  });

  it('handles no vectors', () => {
    expect(dependencies([])).toMatchObject({ rank: 0, independent: true });
  });
});

/** Cubics through eight points, and the ninth point they all share. Exact fractions throughout. */
import { toBPoly, resultantY } from './bivariate';
import { add, coefficient, degree, diff, homogenize, isZero, make, mul, scale, sub, substitute, variable, constant, type Poly } from './poly';
import { q, Q0, Q1, qadd, qdiv, qmul, qneg, qnum, qsub, qzero, type Q } from './rational';

export const CUBIC_TERMS: readonly (readonly [number, number])[] = [[3, 0], [2, 1], [1, 2], [0, 3], [2, 0], [1, 1], [0, 2], [1, 0], [0, 1], [0, 0]];
const power = (v: Q, n: number) => Array.from({ length: n }).reduce<Q>((r) => qmul(r, v), Q1);

/** A basis of the solutions of a homogeneous system, in fractions. */
export function kernel(rows: Q[][], n: number): Q[][] {
  const m = rows.map((r) => [...r]);
  const pivots: number[] = [];
  let r = 0;
  for (let c = 0; c < n && r < m.length; c++) {
    const k = m.findIndex((row, i) => i >= r && !qzero(row[c]));
    if (k < 0) continue;
    [m[r], m[k]] = [m[k], m[r]];
    const p = m[r][c];
    m[r] = m[r].map((v) => (qzero(v) ? v : qdiv(v, p)));
    for (let i = 0; i < m.length; i++) if (i !== r && !qzero(m[i][c])) {
      const f = m[i][c];
      m[i] = m[i].map((v, j) => (qzero(m[r][j]) ? v : qsub(v, qmul(f, m[r][j]))));
    }
    pivots.push(c);
    r++;
  }
  return Array.from({ length: n }, (_, i) => i).filter((c) => !pivots.includes(c)).map((free) => {
    const v = Array.from({ length: n }, () => Q0);
    v[free] = Q1;
    pivots.forEach((c, i) => (v[c] = qneg(m[i][free])));
    return v;
  });
}
export type Spot = readonly [Q, Q];
export const cubicsThrough = (points: readonly Spot[]): Poly[] =>
  kernel(points.map(([x, y]) => CUBIC_TERMS.map(([i, j]) => qmul(power(x, i), power(y, j)))), 10).map((v) => make(2, v.map((c, i) => ({ e: [...CUBIC_TERMS[i]], c }))));

export type Ninth =
  | { kind: 'point'; at: [Q, Q] }
  /** The ninth point is at infinity, in this direction. */
  | { kind: 'infinity' }
  /** The cubics share a whole line or conic. */
  | { kind: 'shared' }
  /** Eight points that leave more than a pencil of cubics. */
  | { kind: 'loose' };
/** The last meeting of two cubics that pass through eight known points. */
export function ninthPoint(points: readonly Spot[]): { pencil: Poly[]; ninth: Ninth } {
  const pencil = cubicsThrough(points);
  if (pencil.length !== 2) return { pencil, ninth: { kind: 'loose' } };
  const [f, g] = pencil;
  // tilt so that no meeting is hidden straight up at infinity: look at x + s·y for a small whole s
  for (const s of [0, 1, -1, 2, -2, 3]) {
    const tilt = (p: Poly) => substitute(p, [sub(variable(2, 0), scale(variable(2, 1), q(s))), variable(2, 1)]);
    const [F, G] = [toBPoly(tilt(f)), toBPoly(tilt(g))];
    if (F.length < 4 || G.length < 4) continue;
    const r = resultantY(F, G);
    if (!r.length) return { pencil, ninth: { kind: 'shared' } };
    if (r.length === 9) return { pencil, ninth: { kind: 'infinity' } };
    if (r.length !== 10) return { pencil, ninth: { kind: 'shared' } };
    const last = (k: number) => points.reduce((v, [x, y]) => qsub(v, qadd(x, qmul(q(k), y))), q(-r[8], r[9]));
    const X = last(s);
    // the same sum along a second tilt gives y
    for (const t of [s + 1, s + 2, s + 3, s - 1]) {
      const tilt2 = (p: Poly) => substitute(p, [sub(variable(2, 0), scale(variable(2, 1), q(t))), variable(2, 1)]);
      const [F2, G2] = [toBPoly(tilt2(f)), toBPoly(tilt2(g))];
      if (F2.length < 4 || G2.length < 4) continue;
      const r2 = resultantY(F2, G2);
      if (r2.length !== 10) continue;
      const X2 = points.reduce((v, [x, y]) => qsub(v, qadd(x, qmul(q(t), y))), q(-r2[8], r2[9]));
      const y = qdiv(qsub(X2, X), q(t - s));
      return { pencil, ninth: { kind: 'point', at: [qsub(X, qmul(q(s), y)), y] } };
    }
  }
  return { pencil, ninth: { kind: 'shared' } };
}

/** The Hessian of a plane cubic: where it meets the cubic, the cubic has an inflection or a singular point. */
export function hessian(f: Poly): Poly {
  const F = homogenize(f);
  const d = [0, 1, 2].map((i) => [0, 1, 2].map((j) => diff(diff(F, i), j)));
  const minor = (a: number, b: number) => sub(mul(d[1][a], d[2][b]), mul(d[1][b], d[2][a]));
  const det = add(sub(mul(d[0][0], minor(1, 2)), mul(d[0][1], minor(0, 2))), mul(d[0][2], minor(0, 1)));
  return isZero(det) ? make(2, []) : substitute(det, [variable(2, 0), variable(2, 1), constant(2, 1)]);
}
export const evaluateAt = (f: Poly, x: Q, y: Q) => coefficient(substitute(f, [constant(2, x), constant(2, y)]), [0, 0]);
export const asNumbers = (f: Poly) => CUBIC_TERMS.map((e) => qnum(coefficient(f, e)));
export const isCubic = (f: Poly) => degree(f) === 3;

/** Curves given by a moving point: sweeping lines round a point, and cubic Bézier curves. */
import { add, constant, degree, make, mul, sub, substitute, terms, variable, type Poly } from './poly';
import { Q0, q, qadd, qdiv, qmul, qneg, qnum, qsub, qzero, type Q } from './rational';

/** f(a + s, b + t·s) sorted by powers of s: entry k is a polynomial in t. */
export function sweep(f: Poly, a: Q, b: Q): Poly[] {
  // variables: t, s
  const [T, S] = [variable(2, 0), variable(2, 1)];
  const g = substitute(f, [add(constant(2, a), S), add(constant(2, b), mul(T, S))]);
  return Array.from({ length: degree(f) + 1 }, (_, k) => make(1, terms(g).filter((t) => t.e[1] === k).map((t) => ({ e: [t.e[0]], c: t.c }))));
}
export function evaluate(p: Poly, x: readonly Q[]): Q {
  let s = Q0;
  for (const { e, c } of p.t.values()) {
    let m = c;
    e.forEach((k, i) => {
      for (let j = 0; j < k; j++) m = qmul(m, x[i]);
    });
    s = qadd(s, m);
  }
  return s;
}
/**
 * The second meeting point of the curve with the line of slope t through a point where it has multiplicity d − 1.
 * Every such point has x = a + s, y = b + ts with s = −A(t)/B(t), a formula in fractions.
 */
export function secondPoint(parts: readonly Poly[], a: Q, b: Q, t: Q): { x: Q; y: Q } | null {
  const d = parts.length - 1;
  const [A, B] = [evaluate(parts[d - 1], [t]), evaluate(parts[d], [t])];
  if (qzero(B)) return null;
  const s = qneg(qdiv(A, B));
  return { x: qadd(a, s), y: qadd(b, qmul(t, s)) };
}

export type ExactPoint = readonly [Q, Q];
/** Coefficients of 1, t, t², t³ for a cubic Bézier curve with these control points. */
export function bezierPowers(p: readonly ExactPoint[]): [Q[], Q[]] {
  const side = (i: 0 | 1) => {
    const [a, b, c, d] = p.map((v) => v[i]);
    const three = q(3);
    return [a, qmul(three, qsub(b, a)), qmul(three, qadd(qsub(a, qmul(q(2), b)), c)), qadd(qsub(d, a), qmul(three, qsub(b, c)))];
  };
  return [side(0), side(1)];
}
/** The equation of the curve (x(t), y(t)) for cubics x and y: Bézout's 3 × 3 determinant of x(t) − X and y(t) − Y. */
export function implicitCubic(x: readonly Q[], y: readonly Q[]): Poly {
  const [X, Y] = [variable(2, 0), variable(2, 1)];
  const a = x.map((c, i) => (i ? constant(2, c) : sub(constant(2, c), X)));
  const b = y.map((c, i) => (i ? constant(2, c) : sub(constant(2, c), Y)));
  const pair = (i: number, j: number) => sub(mul(a[i], b[j]), mul(a[j], b[i]));
  const m = [
    [pair(1, 0), pair(2, 0), pair(3, 0)],
    [pair(2, 0), add(pair(3, 0), pair(2, 1)), pair(3, 1)],
    [pair(3, 0), pair(3, 1), pair(3, 2)],
  ];
  const minor = (r: number, s: number, c: number, d: number) => sub(mul(m[r][c], m[s][d]), mul(m[r][d], m[s][c]));
  return add(sub(mul(m[0][0], minor(1, 2, 1, 2)), mul(m[0][1], minor(1, 2, 0, 2))), mul(m[0][2], minor(1, 2, 0, 1)));
}
export interface DoublePoint {
  /** Where the curve passes twice: real times for a crossing, complex ones for an isolated point. */
  kind: 'crossing' | 'cusp' | 'isolated' | 'at infinity' | 'none';
  times?: [number, number];
  at?: [number, number];
}
export const cubicAt = (c: readonly number[], t: number) => ((c[3] * t + c[2]) * t + c[1]) * t + c[0];
/** The one double point of a cubic (x(t), y(t)), from the two equations x(s) = x(t), y(s) = y(t) divided by s − t. */
export function doublePoint(x: readonly Q[], y: readonly Q[]): DoublePoint {
  // without cubic terms the curve is a parabola or a line
  if (qzero(x[3]) && qzero(y[3])) return { kind: 'none' };
  const det = (i: number, j: number) => qsub(qmul(x[i], y[j]), qmul(x[j], y[i]));
  const D = det(3, 2);
  if (qzero(D)) return { kind: qzero(det(3, 1)) && qzero(det(2, 1)) ? 'none' : 'at infinity' };
  // unknowns u = s² + st + t² and v = s + t
  const u = qdiv(det(2, 1), D);
  const v = qneg(qdiv(det(3, 1), D));
  const product = qsub(qmul(v, v), u);
  const disc = qsub(qmul(v, v), qmul(q(4), product));
  const [nx, ny] = [x.map(qnum), y.map(qnum)];
  const [vn, r] = [qnum(v), qnum(disc)];
  if (qzero(disc)) return { kind: 'cusp', times: [vn / 2, vn / 2], at: [cubicAt(nx, vn / 2), cubicAt(ny, vn / 2)] };
  if (r > 0) {
    const [s, t] = [(vn - Math.sqrt(r)) / 2, (vn + Math.sqrt(r)) / 2];
    return { kind: 'crossing', times: [s, t], at: [cubicAt(nx, s), cubicAt(ny, s)] };
  }
  // complex times m ± ih: both give the same real point
  const [m, h2] = [vn / 2, -r / 4];
  const real = (c: number[]) => c[0] + c[1] * m + c[2] * (m * m - h2) + c[3] * (m * m * m - 3 * m * h2);
  return { kind: 'isolated', at: [real(nx), real(ny)] };
}

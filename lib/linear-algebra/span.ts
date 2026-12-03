/**
 * Linear combinations and span, for the "Vectors and Space" lesson.
 *
 *  - `combine2(u, v, t)`: the coefficients a, b with a·u + b·v = t in ℝ², or, when u and v are parallel,
 *    what their span has collapsed to (a line or the single point 0) and whether t is still on it.
 *  - `spanBasis(vectors)`: an orthonormal basis of the span of a few vectors (from the SVD), so its
 *    length is the dimension of the span; `closestPointInSpan` projects a target onto that span.
 *  - `dependencies(vectors)`: for dependent vectors, each redundant vector written exactly in terms of
 *    the earlier independent ones (from the reduced row echelon form of the matrix with those columns).
 *  - `snapCoefficients` and `snapToLine`: the snapping the demos offer.
 */
import { type Vec, dot, fromColumns, norm, vSub } from './dense';
import { svd } from './decompositions';
import { fFormat, fToNumber, type Fraction } from './fraction';
import { rref, toFractions } from './elimination';

/**
 * Two vectors count as parallel when the sine of the angle between them is below this (relative to
 * their lengths); a vector shorter than ZERO_LENGTH counts as the zero vector.
 */
const PARALLEL_TOL = 1e-9;
const ZERO_LENGTH = 1e-12;

type SpanShape = 'plane' | 'line' | 'point';

export interface Combination2 {
  /** a and b with a·u + b·v = t, or null when u and v are parallel (the answer is then not unique, or does not exist). */
  coeffs: { a: number; b: number } | null;
  /** What u and v span: the whole plane, a line through 0, or only the point 0. */
  span: SpanShape;
  /** Whether t lies in the span (always true for the plane). */
  reachable: boolean;
  /** When the span is a line and t is on it, one way to reach t (using the longer vector alone). */
  example: { a: number; b: number } | null;
  /** The determinant u₁v₂ − u₂v₁ (signed area of the parallelogram on u and v). */
  det: number;
}

const len2 = (p: readonly number[]) => Math.hypot(p[0], p[1]);

/** Express t as a·u + b·v in ℝ² by Cramer’s rule, or explain why that is impossible or not unique. */
export function combine2(u: readonly number[], v: readonly number[], t: readonly number[]): Combination2 {
  const det = u[0] * v[1] - u[1] * v[0];
  const lu = len2(u);
  const lv = len2(v);
  const lt = len2(t);
  if (lu > ZERO_LENGTH && lv > ZERO_LENGTH && Math.abs(det) > PARALLEL_TOL * lu * lv) {
    const a = (t[0] * v[1] - t[1] * v[0]) / det;
    const b = (u[0] * t[1] - u[1] * t[0]) / det;
    return { coeffs: { a, b }, span: 'plane', reachable: true, example: null, det };
  }
  if (lu <= ZERO_LENGTH && lv <= ZERO_LENGTH) {
    const reachable = lt <= ZERO_LENGTH;
    return { coeffs: null, span: 'point', reachable, example: reachable ? { a: 0, b: 0 } : null, det: 0 };
  }
  // A line: the direction is the longer of the two vectors.
  const useU = lu >= lv;
  const d = useU ? u : v;
  const ld = useU ? lu : lv;
  const crossDT = d[0] * t[1] - d[1] * t[0];
  const reachable = lt <= ZERO_LENGTH || Math.abs(crossDT) <= PARALLEL_TOL * ld * Math.max(lt, 1);
  let example: { a: number; b: number } | null = null;
  if (reachable) {
    const k = (d[0] * t[0] + d[1] * t[1]) / (ld * ld);
    example = useU ? { a: k, b: 0 } : { a: 0, b: k };
  }
  return { coeffs: null, span: 'line', reachable, example, det };
}

/**
 * Round a and b to the nearest multiples of `step` (so the target sits on a crossing of the skewed grid).
 * Returns −0 as 0.
 */
export function snapCoefficients(a: number, b: number, step = 0.5): { a: number; b: number } {
  const r = (x: number) => {
    if (!Number.isFinite(x) || !(step > 0)) return x;
    const y = Math.round(x / step) * step;
    return y === 0 ? 0 : y;
  };
  return { a: r(a), b: r(b) };
}

/**
 * If p points within `maxAngle` radians of the line through 0 and d (either way along it), move p onto
 * that line (to its foot, the nearest point of the line); otherwise return p unchanged. Used to let a dragged vector click into
 * line with another one. A zero p or d is returned unchanged.
 */
export function snapToLine(p: readonly number[], d: readonly number[], maxAngle: number): [number, number] {
  const lp = len2(p);
  const ld = len2(d);
  if (lp <= ZERO_LENGTH || ld <= ZERO_LENGTH) return [p[0], p[1]];
  const cos = (p[0] * d[0] + p[1] * d[1]) / (lp * ld);
  const sin = (d[0] * p[1] - d[1] * p[0]) / (lp * ld);
  const angle = Math.atan2(Math.abs(sin), Math.abs(cos));
  if (angle > maxAngle) return [p[0], p[1]];
  const s = (p[0] * d[0] + p[1] * d[1]) / (ld * ld);
  return [d[0] * s, d[1] * s];
}

/**
 * An orthonormal basis of the span of `vectors` (all the same length n), taken from the left singular
 * vectors whose singular value exceeds tol × max(σ₁, 1). Its length is the dimension of the span, and
 * agrees with `numericalRank` of the matrix with these columns at the same tolerance.
 */
export function spanBasis(vectors: readonly Vec[], tol = 1e-9): Vec[] {
  if (vectors.length === 0) return [];
  const A = fromColumns(vectors);
  const { U, S } = svd(A);
  const smax = S[0] ?? 0;
  const keep: Vec[] = [];
  S.forEach((s, j) => {
    if (s > tol * Math.max(smax, 1)) keep.push(U.map((row) => row[j]));
  });
  return keep;
}

/** The dimension of the span of `vectors`: 0 (only the zero vector), 1 (a line), 2 (a plane), … */
export function spanDimension(vectors: readonly Vec[], tol = 1e-9): number {
  return spanBasis(vectors, tol).length;
}

export interface Projection {
  /** The point of the span nearest the target. */
  point: Vec;
  /** target − point: perpendicular to the span. */
  gap: Vec;
  /** The length of the gap: the distance from the target to the span. */
  distance: number;
  dimension: number;
  /** The orthonormal basis of the span that was used. */
  basis: Vec[];
}

/** The closest point of span(vectors) to `target` (the orthogonal projection), and how far away it is. */
export function closestPointInSpan(vectors: readonly Vec[], target: Vec, tol = 1e-9): Projection {
  const basis = spanBasis(vectors, tol);
  let point = target.map(() => 0);
  for (const q of basis) {
    const c = dot(q, target);
    point = point.map((x, i) => x + c * q[i]);
  }
  // Clean floating-point dust when the target is (almost exactly) in the span.
  const gap = vSub(target, point);
  const distance = norm(gap);
  if (distance <= 1e-12 * Math.max(1, norm(target))) {
    return { point: target.slice(), gap: target.map(() => 0), distance: 0, dimension: basis.length, basis };
  }
  return { point, gap, distance, dimension: basis.length, basis };
}

export interface Dependency {
  /** The index of the redundant vector. */
  index: number;
  /** It equals Σ coefficients[k] · vectors[pivots[k]]. */
  pivots: number[];
  coefficients: Fraction[];
}

export interface Independence {
  /** The dimension of the span, found exactly. */
  rank: number;
  independent: boolean;
  /** The vectors that form a basis of the span (the first of each new direction). */
  pivots: number[];
  /** Each other vector written in terms of the pivot vectors before it. */
  dependencies: Dependency[];
}

/**
 * Exact independence check: row-reduce the matrix whose columns are `vectors` (entries read as exact
 * decimals with up to 6 places). Each non-pivot column is a combination of the pivot columns to its left,
 * with the coefficients read off the reduced row echelon form.
 */
export function dependencies(vectors: readonly Vec[]): Independence {
  if (vectors.length === 0) return { rank: 0, independent: true, pivots: [], dependencies: [] };
  const A = toFractions(fromColumns(vectors));
  const { rref: R, pivots, rank } = rref(A);
  const deps: Dependency[] = [];
  for (let j = 0; j < vectors.length; j++) {
    if (pivots.includes(j)) continue;
    const before = pivots.filter((p) => p < j);
    deps.push({ index: j, pivots: before, coefficients: before.map((_, k) => R[k][j]) });
  }
  return { rank, independent: rank === vectors.length, pivots, dependencies: deps };
}

/**
 * A dependency as text, such as "w = 1·u + 1·v", "w = 2·u − 1/2·v" or "u = 0". Terms with coefficient 0
 * are left out; a vector with no terms is the zero vector.
 */
export function describeDependency(dep: Dependency, names: readonly string[]): string {
  const terms: string[] = [];
  dep.pivots.forEach((p, k) => {
    const c = dep.coefficients[k];
    if (fToNumber(c) === 0) return;
    const negative = fToNumber(c) < 0;
    const mag = fFormat(c).replace(/^−/, '');
    const term = `${mag}·${names[p]}`;
    if (terms.length === 0) terms.push(negative ? `−${term}` : term);
    else terms.push(negative ? `− ${term}` : `+ ${term}`);
  });
  return `${names[dep.index]} = ${terms.length === 0 ? '0' : terms.join(' ')}`;
}

/** The vector Σ coefficients[k]·vectors[pivots[k]] in floating point (to draw or check a dependency). */
export function evaluateDependency(dep: Dependency, vectors: readonly Vec[]): Vec {
  const n = vectors[0]?.length ?? 0;
  let out: Vec = new Array(n).fill(0);
  dep.pivots.forEach((p, k) => {
    const c = fToNumber(dep.coefficients[k]);
    out = out.map((x, i) => x + c * vectors[p][i]);
  });
  return out;
}

/** a·u + b·v (any length). */
export function combination(u: readonly number[], v: readonly number[], a: number, b: number): Vec {
  return u.map((x, i) => a * x + b * v[i]);
}

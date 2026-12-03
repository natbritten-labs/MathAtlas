/**
 * Eigenvectors and eigenvalues, for the demos of the Eigenvectors lesson.
 *
 *  - 2 × 2 in closed form: the characteristic polynomial p(λ) = det(A − λI) = λ² − (tr A)λ + det A,
 *    its discriminant (tr A)² − 4 det A, and a classification by that sign: two real eigenvalues,
 *    one repeated eigenvalue (with two eigenvector directions when A = λI, or only one, as for a shear),
 *    or a complex-conjugate pair a ± bi.
 *  - The "turn" of a direction: how far A swings the line through v away from itself. It is zero exactly
 *    on the eigen-directions, which is what the first demo's sweep plot shows.
 *  - n × n (used for 3 × 3): the eigenvalues from the characteristic polynomial and, for each real
 *    one, a basis of its eigenspace (the numerical null space of A − λI).
 *  - Repeated multiplication x ↦ Ax, and the long-run behaviour it shows (sink, source, saddle, spirals).
 */

import { eigenvalues, eigenvectorsFor, type Complex } from './decompositions';
import type { Matrix, Vec } from './dense';

// ---------------------------------------------------------------------------------------------
// 2 × 2 in closed form

type EigenKind = 'distinct' | 'repeated-full' | 'repeated-defective' | 'complex';

export interface Eigen2 {
  trace: number;
  det: number;
  /** (tr A)² − 4 det A, with rounding dust set to exactly 0. */
  discriminant: number;
  kind: EigenKind;
  /**
   * Real eigenvalues in decreasing order (both entries equal when repeated); a complex pair as
   * a + bi then a − bi with b > 0.
   */
  values: [Complex, Complex];
  /**
   * Unit eigenvectors, one per eigen-direction: two for distinct real eigenvalues (matching `values`),
   * e₁ and e₂ when A = λI (every direction is one), one for a defective repeated eigenvalue, none for
   * a complex pair. Sign convention: the x-coordinate is positive, or y is when x is 0.
   */
  vectors: Vec[];
}

/** Scale of a matrix for relative tolerances: its largest entry (1 for the zero matrix). */
const scaleOf = (a: Matrix) => Math.max(...a.flat().map(Math.abs)) || 1;

/** Clean a number for display and comparison: tiny values relative to `scale` become exactly 0. */
const clean = (x: number, scale: number) => (Math.abs(x) <= 1e-12 * scale ? 0 : x);

/** Fix the sign of a direction: x > 0, or y > 0 when x is 0. Returns a unit vector, or null for 0. */
export function canonicalDirection(v: Vec): Vec | null {
  const len = Math.hypot(v[0], v[1]);
  if (!(len > 1e-300) || !Number.isFinite(len)) return null;
  let x = v[0] / len;
  let y = v[1] / len;
  if (Math.abs(x) < 1e-12) x = 0;
  if (Math.abs(y) < 1e-12) y = 0;
  if (x < 0 || (x === 0 && y < 0)) {
    x = -x;
    y = -y;
  }
  return [x === 0 ? 0 : x, y === 0 ? 0 : y];
}

/** A unit vector spanning the null space of a rank-one 2 × 2 matrix: perpendicular to its largest row. */
function nullDirection(m: Matrix): Vec | null {
  const r0 = Math.hypot(m[0][0], m[0][1]);
  const r1 = Math.hypot(m[1][0], m[1][1]);
  const row = r0 >= r1 ? m[0] : m[1];
  return canonicalDirection([-row[1], row[0]]);
}

/** Eigenvalues, eigenvectors and the classification of a 2 × 2 matrix. */
export function eigen2(a: Matrix): Eigen2 {
  const [[p, q], [r, s]] = a;
  const scale = scaleOf(a);
  const trace = clean(p + s, scale);
  const det = clean(p * s - q * r, scale * scale);
  // (p − s)² + 4qr equals tr² − 4det but loses less to cancellation.
  const raw = (p - s) * (p - s) + 4 * q * r;
  const discriminant = Math.abs(raw) <= 1e-10 * scale * scale ? 0 : raw;
  const half = trace / 2;

  if (discriminant < 0) {
    const b = Math.sqrt(-discriminant) / 2;
    return {
      trace,
      det,
      discriminant,
      kind: 'complex',
      values: [
        { re: half, im: b },
        { re: half, im: -b },
      ],
      vectors: [],
    };
  }

  if (discriminant === 0) {
    const lambda = half;
    const m: Matrix = [
      [p - lambda, q],
      [r, s - lambda],
    ];
    const full = Math.max(...m.flat().map(Math.abs)) <= 1e-9 * scale;
    const value = { re: clean(lambda, scale), im: 0 };
    if (full) return { trace, det, discriminant, kind: 'repeated-full', values: [value, value], vectors: [[1, 0], [0, 1]] };
    const v = nullDirection(m);
    return { trace, det, discriminant, kind: 'repeated-defective', values: [value, value], vectors: v ? [v] : [] };
  }

  // Two real eigenvalues. The larger-magnitude root first, then the other from the product (stable).
  const root = Math.sqrt(discriminant);
  const big = trace >= 0 ? (trace + root) / 2 : (trace - root) / 2;
  const other = big === 0 ? -root / 2 : det / big;
  const l1 = clean(Math.max(big, other), scale);
  const l2 = clean(Math.min(big, other), scale);
  const vectors: Vec[] = [];
  for (const lambda of [l1, l2]) {
    const v = nullDirection([
      [p - lambda, q],
      [r, s - lambda],
    ]);
    vectors.push(v ?? [1, 0]);
  }
  return {
    trace,
    det,
    discriminant,
    kind: 'distinct',
    values: [
      { re: l1, im: 0 },
      { re: l2, im: 0 },
    ],
    vectors,
  };
}

/** The characteristic polynomial of a 2 × 2 matrix at λ: det(A − λI) = λ² − (tr A)λ + det A. */
export function charPoly2(a: Matrix, lambda: number): number {
  return (a[0][0] - lambda) * (a[1][1] - lambda) - a[0][1] * a[1][0];
}

/** A − λI. */
export function shift(a: Matrix, lambda: number): Matrix {
  return a.map((row, i) => row.map((x, j) => (i === j ? x - lambda : x)));
}

/**
 * How far A turns the line through the unit vector (cos θ, sin θ), in radians, in (−π/2, π/2]: the
 * signed angle from v to Av, folded so that Av pointing the opposite way (a negative eigenvalue) also
 * counts as 0. Returns null when Av = 0 (v is in the null space: an eigenvector with λ = 0).
 */
export function turnAngle(a: Matrix, theta: number): number | null {
  const vx = Math.cos(theta);
  const vy = Math.sin(theta);
  const ax = a[0][0] * vx + a[0][1] * vy;
  const ay = a[1][0] * vx + a[1][1] * vy;
  if (Math.hypot(ax, ay) <= 1e-9 * scaleOf(a)) return null;
  let t = Math.atan2(vx * ay - vy * ax, vx * ax + vy * ay);
  if (t > Math.PI / 2) t -= Math.PI;
  if (t <= -Math.PI / 2) t += Math.PI;
  if (Math.abs(Math.abs(t) - Math.PI / 2) < 1e-9) t = Math.PI / 2;
  return Math.abs(t) < 1e-12 ? 0 : t;
}

/** The angle in [0, π) of the line through a direction. */
export function lineAngle(v: Vec): number {
  let t = Math.atan2(v[1], v[0]);
  if (t < 0) t += Math.PI;
  if (t >= Math.PI - 1e-12) t = 0;
  return t;
}

// ---------------------------------------------------------------------------------------------
// n × n (3 × 3 in practice)

export interface EigenLine {
  value: Complex;
  /** A basis of the eigenspace (unit vectors); empty for a complex eigenvalue. */
  vectors: Vec[];
}

/**
 * The eigenvalues of a square matrix (n ≤ 6), each distinct one once, with a basis of its real
 * eigenspace. Real values come first, decreasing; complex ones after (they have no real eigenvectors).
 *
 * The roots of the characteristic polynomial are found numerically, and a root of multiplicity m is
 * only accurate to about (machine precision)^(1/m): a triple root comes back as three values a few
 * millionths apart, two of them slightly complex. So roots closer than `cluster` (relative to the size
 * of A) are merged into their average, and an imaginary part below that is treated as rounding.
 */
export function eigenLines(a: Matrix, cluster = 1e-4): EigenLine[] {
  const scale = scaleOf(a);
  const tol = cluster * scale;
  const groups: Complex[][] = [];
  for (const value of eigenvalues(a)) {
    const group = groups.find((g) => Math.abs(g[0].re - value.re) <= tol && Math.abs(g[0].im - value.im) <= tol);
    if (group) group.push(value);
    else groups.push([value]);
  }
  const out: EigenLine[] = groups.map((g) => {
    const re = clean(g.reduce((s, v) => s + v.re, 0) / g.length, scale);
    const im = g.reduce((s, v) => s + v.im, 0) / g.length;
    const real = Math.abs(im) <= tol;
    return { value: { re, im: real ? 0 : im }, vectors: real ? eigenvectorsFor(a, re, 1e-6) : [] };
  });
  return [...out.filter((e) => e.value.im === 0).sort((x, y) => y.value.re - x.value.re), ...out.filter((e) => e.value.im !== 0)];
}

// ---------------------------------------------------------------------------------------------
// Repeated multiplication

/** x₀, Ax₀, A²x₀, … (up to `steps` products), stopping early once a point leaves |x| ≤ cap. */
export function orbit(a: Matrix, x0: Vec, steps: number, cap = 1e4): Vec[] {
  const out: Vec[] = [[x0[0], x0[1]]];
  let [x, y] = x0;
  for (let k = 0; k < steps; k++) {
    const nx = a[0][0] * x + a[0][1] * y;
    const ny = a[1][0] * x + a[1][1] * y;
    if (!Number.isFinite(nx) || !Number.isFinite(ny)) break;
    x = nx;
    y = ny;
    out.push([x, y]);
    if (Math.hypot(x, y) > cap) break;
  }
  return out;
}

export type OrbitType =
  | 'sink'
  | 'source'
  | 'saddle'
  | 'spiral-in'
  | 'spiral-out'
  | 'centre'
  | 'neutral';

/**
 * Where repeated multiplication takes points, judged by the sizes of the eigenvalues: everything
 * shrinks into 0 when every |λ| < 1, grows when every |λ| > 1, and a saddle does one along each
 * eigenvector. A complex pair turns as well, so orbits spiral (or go round when |λ| = 1). `neutral`
 * covers a real eigenvalue of size exactly 1, where points along that line neither grow nor shrink.
 */
export function orbitType(a: Matrix, tol = 1e-9): OrbitType {
  const e = eigen2(a);
  const m1 = Math.hypot(e.values[0].re, e.values[0].im);
  const m2 = Math.hypot(e.values[1].re, e.values[1].im);
  if (e.kind === 'complex') {
    if (Math.abs(m1 - 1) <= tol) return 'centre';
    return m1 < 1 ? 'spiral-in' : 'spiral-out';
  }
  const unit = (m: number) => Math.abs(m - 1) <= tol;
  if (unit(m1) || unit(m2)) return 'neutral';
  if (m1 < 1 && m2 < 1) return 'sink';
  if (m1 > 1 && m2 > 1) return 'source';
  return 'saddle';
}

/** Rotation by θ scaled by r: the matrix [[a, −b], [b, a]] with a = r cos θ, b = r sin θ (eigenvalues a ± bi). */
export function rotationScaling(r: number, theta: number): Matrix {
  const c = Math.abs(Math.cos(theta)) < 1e-15 ? 0 : Math.cos(theta);
  const s = Math.abs(Math.sin(theta)) < 1e-15 ? 0 : Math.sin(theta);
  return [
    [r * c, -r * s],
    [r * s, r * c],
  ];
}

/** The matrix with eigenvalue l1 along u and l2 along w: V diag(l1, l2) V⁻¹ with V = [u w]. Null if u ∥ w. */
export function withEigen(l1: number, l2: number, u: Vec, w: Vec): Matrix | null {
  const d = u[0] * w[1] - w[0] * u[1];
  if (Math.abs(d) < 1e-12) return null;
  // V⁻¹ = (1/d) [[w₁, −w₀], [−u₁, u₀]]
  const inv = [
    [w[1] / d, -w[0] / d],
    [-u[1] / d, u[0] / d],
  ];
  const vd = [
    [u[0] * l1, w[0] * l2],
    [u[1] * l1, w[1] * l2],
  ];
  const m = [
    [vd[0][0] * inv[0][0] + vd[0][1] * inv[1][0], vd[0][0] * inv[0][1] + vd[0][1] * inv[1][1]],
    [vd[1][0] * inv[0][0] + vd[1][1] * inv[1][0], vd[1][0] * inv[0][1] + vd[1][1] * inv[1][1]],
  ];
  return m.map((row) => row.map((x) => (Math.abs(x) < 1e-13 ? 0 : x)));
}

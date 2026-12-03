/**
 * Dense real matrices and vectors in ordinary floating point: the arithmetic every lesson shares.
 *
 * A Matrix is an array of rows (row-major): m[i][j] is row i, column j. A Vec is a plain array.
 * Nothing here mutates its arguments. Functions that can fail (a singular inverse, mismatched
 * shapes) return null rather than throwing, so a demo can show "—" and say why.
 */

export type Vec = number[];
export type Matrix = number[][];

/** Default tolerance for "is this zero?" on matrices with entries of order 1. */
const EPS = 1e-10;

export function rows(a: Matrix): number {
  return a.length;
}

export function cols(a: Matrix): number {
  return a.length === 0 ? 0 : a[0].length;
}


export function identity(n: number): Matrix {
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
}

export function clone(a: Matrix): Matrix {
  return a.map((r) => r.slice());
}

/** The matrix whose columns are the given vectors (all the same length). */
export function fromColumns(columns: readonly Vec[]): Matrix {
  if (columns.length === 0) return [];
  return columns[0].map((_, i) => columns.map((c) => c[i]));
}

export function column(a: Matrix, j: number): Vec {
  return a.map((r) => r[j]);
}

export function columns(a: Matrix): Vec[] {
  return Array.from({ length: cols(a) }, (_, j) => column(a, j));
}

export function transpose(a: Matrix): Matrix {
  return Array.from({ length: cols(a) }, (_, j) => a.map((r) => r[j]));
}

/** A·B, or null when the inner sizes differ. */
export function matMul(a: Matrix, b: Matrix): Matrix | null {
  if (cols(a) !== rows(b)) return null;
  const n = cols(b);
  return a.map((r) => Array.from({ length: n }, (_, j) => r.reduce((s, x, k) => s + x * b[k][j], 0)));
}

/** A·v, or null when the sizes differ. */
export function matVec(a: Matrix, v: Vec): Vec | null {
  if (cols(a) !== v.length) return null;
  return a.map((r) => r.reduce((s, x, k) => s + x * v[k], 0));
}


export function matSub(a: Matrix, b: Matrix): Matrix {
  return a.map((r, i) => r.map((x, j) => x - b[i][j]));
}


export function vAdd(a: Vec, b: Vec): Vec {
  return a.map((x, i) => x + b[i]);
}

export function vSub(a: Vec, b: Vec): Vec {
  return a.map((x, i) => x - b[i]);
}

export function vScale(a: Vec, s: number): Vec {
  return a.map((x) => x * s);
}

export function dot(a: Vec, b: Vec): number {
  return a.reduce((s, x, i) => s + x * b[i], 0);
}

/** Euclidean length (scaled to avoid overflow for huge entries). */
export function norm(a: Vec): number {
  const m = a.reduce((s, x) => Math.max(s, Math.abs(x)), 0);
  if (m === 0) return 0;
  return m * Math.sqrt(a.reduce((s, x) => s + (x / m) * (x / m), 0));
}

/** a / |a|, or null for the zero vector. */
export function normalize(a: Vec): Vec | null {
  const n = norm(a);
  return n < 1e-300 ? null : vScale(a, 1 / n);
}

export function cross(a: Vec, b: Vec): Vec {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}


export function trace(a: Matrix): number {
  return a.reduce((s, r, i) => s + r[i], 0);
}

/** The Frobenius norm: square root of the sum of squared entries. */
export function frobenius(a: Matrix): number {
  return norm(a.flat());
}

/** Largest absolute entry. */
export function maxAbs(a: Matrix): number {
  return a.reduce((s, r) => r.reduce((t, x) => Math.max(t, Math.abs(x)), s), 0);
}

/** True when every entry differs by at most tol. */
export function approxEqual(a: Matrix, b: Matrix, tol = 1e-9): boolean {
  if (rows(a) !== rows(b) || cols(a) !== cols(b)) return false;
  return a.every((r, i) => r.every((x, j) => Math.abs(x - b[i][j]) <= tol));
}

export function vApproxEqual(a: Vec, b: Vec, tol = 1e-9): boolean {
  return a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) <= tol);
}

/**
 * LU factorisation with partial pivoting, PA = LU, for a square matrix. Returns the permutation as
 * a row order (P·A takes row perm[i] of A as row i), L unit lower triangular, U upper triangular,
 * and the sign of the permutation. A zero pivot column is skipped (U gets a zero on the diagonal),
 * so singular matrices factor too.
 */
export function lu(a: Matrix): { perm: number[]; L: Matrix; U: Matrix; sign: number } {
  const n = rows(a);
  const U = clone(a);
  const L = identity(n);
  const perm = Array.from({ length: n }, (_, i) => i);
  let sign = 1;
  for (let k = 0; k < n; k++) {
    let p = k;
    for (let i = k + 1; i < n; i++) if (Math.abs(U[i][k]) > Math.abs(U[p][k])) p = i;
    if (p !== k) {
      [U[p], U[k]] = [U[k], U[p]];
      [perm[p], perm[k]] = [perm[k], perm[p]];
      for (let j = 0; j < k; j++) [L[p][j], L[k][j]] = [L[k][j], L[p][j]];
      sign = -sign;
    }
    if (U[k][k] === 0) continue;
    for (let i = k + 1; i < n; i++) {
      const f = U[i][k] / U[k][k];
      L[i][k] = f;
      for (let j = k; j < n; j++) U[i][j] -= f * U[k][j];
      U[i][k] = 0;
    }
  }
  return { perm, L, U, sign };
}

/** The determinant of a square matrix (by LU). */
export function det(a: Matrix): number {
  const n = rows(a);
  if (n === 0) return 1;
  if (n === 1) return a[0][0];
  if (n === 2) return a[0][0] * a[1][1] - a[0][1] * a[1][0];
  const { U, sign } = lu(a);
  return U.reduce((s, r, i) => s * r[i], sign);
}

/** Solve A x = b for square A by LU with partial pivoting, or null when A is singular to within tol. */
export function solve(a: Matrix, b: Vec, tol = EPS): Vec | null {
  const n = rows(a);
  if (n !== cols(a) || b.length !== n) return null;
  const { perm, L, U } = lu(a);
  const scale = Math.max(maxAbs(a), 1e-300);
  if (U.some((r, i) => Math.abs(r[i]) <= tol * scale)) return null;
  const y = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let s = b[perm[i]];
    for (let j = 0; j < i; j++) s -= L[i][j] * y[j];
    y[i] = s;
  }
  const x = new Array<number>(n);
  for (let i = n - 1; i >= 0; i--) {
    let s = y[i];
    for (let j = i + 1; j < n; j++) s -= U[i][j] * x[j];
    x[i] = s / U[i][i];
  }
  return x;
}

/** The inverse of a square matrix, or null when it is singular to within tol. */
export function inverse(a: Matrix, tol = EPS): Matrix | null {
  const n = rows(a);
  if (n !== cols(a)) return null;
  const inv: Vec[] = [];
  for (let j = 0; j < n; j++) {
    const e = new Array<number>(n).fill(0);
    e[j] = 1;
    const x = solve(a, e, tol);
    if (!x) return null;
    inv.push(x);
  }
  return fromColumns(inv);
}

/** Aᵏ for square A and k ≥ 0, by repeated squaring. */
export function matPow(a: Matrix, k: number): Matrix {
  let result = identity(rows(a));
  let base = a;
  let e = Math.floor(k);
  while (e > 0) {
    if (e & 1) result = matMul(result, base) as Matrix;
    base = matMul(base, base) as Matrix;
    e >>= 1;
  }
  return result;
}

/** A number for display: rounded to `digits` decimal places, −0 shown as 0, minus as U+2212. */
export function fmt(x: number, digits = 3): string {
  if (!Number.isFinite(x)) return '—';
  const r = Number(x.toFixed(digits));
  const v = Object.is(r, -0) || Math.abs(r) < 0.5 * 10 ** -digits ? 0 : r;
  return v < 0 ? `−${-v}` : `${v}`;
}

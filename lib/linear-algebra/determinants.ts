/**
 * Determinants four ways, and the geometry that explains them.
 *
 *  - Area and volume: the shoelace formula gives the signed area of any polygon, so the area of
 *    A·(polygon) can be measured and compared with det A × (area of the polygon); the triple
 *    product u · (v × w) is the signed volume of the box on u, v, w.
 *  - Cofactor (Laplace) expansion along the first row, as a tree of minors, with an honest count of
 *    the multiplications it performs.
 *  - The Leibniz formula: a sum over all n! permutations, each term a product of one entry from
 *    every row and every column (a "rook placement") with the sign of the permutation.
 *  - Elimination with partial pivoting in exact fractions: det is the product of the pivots, with
 *    one sign change for every row swap. About 2n³/3 operations instead of n!.
 */

import { seededRng } from '@/lib/crypto/random';
import { cross, dot, type Matrix, type Vec } from './dense';
import { F_ONE, F_ZERO, fCompare, fDiv, fIsZero, fMul, fNeg, type Fraction } from './fraction';
import { applyRowOp, type FMatrix, type RowOp } from './elimination';

// ---------------------------------------------------------------------------------------------
// Area and volume

export type Point2 = readonly [number, number];

/** Signed area of a polygon by the shoelace formula: positive when the vertices run anticlockwise. */
export function shoelace(poly: readonly Point2[]): number {
  const n = poly.length;
  if (n < 3) return 0;
  let s = 0;
  for (let i = 0; i < n; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % n];
    s += x1 * y2 - x2 * y1;
  }
  return s / 2;
}

/** The image of a polygon under a 2 × 2 matrix. */
export function mapPolygon(a: Matrix, poly: readonly Point2[]): [number, number][] {
  return poly.map(([x, y]) => [a[0][0] * x + a[0][1] * y, a[1][0] * x + a[1][1] * y]);
}

/**
 * The measured area ratio: signed area of A·(polygon) over signed area of the polygon, or null when
 * the polygon encloses (almost) no area, so the ratio means nothing.
 */
export function areaRatio(a: Matrix, poly: readonly Point2[]): number | null {
  const before = shoelace(poly);
  if (!(Math.abs(before) > 1e-9)) return null;
  return shoelace(mapPolygon(a, poly)) / before;
}

/** The triple product u · (v × w): the signed volume of the parallelepiped on u, v, w. */
export function tripleProduct(u: Vec, v: Vec, w: Vec): number {
  return dot(u, cross(v, w));
}

export type Handedness = 'right' | 'left' | 'flat';

/**
 * Whether the columns of a 3 × 3 matrix (in order) form a right-handed or left-handed frame, or
 * lie in a plane. `tol` is relative to the product of the column lengths, so tiny matrices are judged
 * by their shape, not their size.
 */
export function handedness(a: Matrix, tol = 1e-9): Handedness {
  const cols = [0, 1, 2].map((j) => [a[0][j], a[1][j], a[2][j]]);
  const v = tripleProduct(cols[0], cols[1], cols[2]);
  const scale = cols.reduce((s, c) => s * Math.hypot(c[0], c[1], c[2]), 1);
  if (!(scale > 0) || Math.abs(v) <= tol * scale) return 'flat';
  return v > 0 ? 'right' : 'left';
}

// ---------------------------------------------------------------------------------------------
// Counting

/** n! as a floating-point number (exact up to 18!, within rounding beyond). */
export function factorial(n: number): number {
  let f = 1;
  for (let k = 2; k <= n; k++) f *= k;
  return f;
}

/**
 * Multiplications done by cofactor expansion all the way down to 1 × 1 minors:
 * M(1) = 0 and M(n) = n·(M(n − 1) + 1), since each of the n entries of the first row multiplies the
 * determinant of its minor. M(2) = 2, M(3) = 9, M(4) = 40; it grows like (e − 1)·n!.
 */
export function cofactorMultiplications(n: number): number {
  let m = 0;
  for (let k = 2; k <= n; k++) m = k * (m + 1);
  return m;
}

/**
 * Arithmetic operations (each +, −, ×, ÷ counts one) for the determinant by elimination with no row
 * swaps needed: clearing column k below the pivot costs, for each of the m = n − 1 − k rows beneath,
 * one division for the multiplier and m multiplications and m subtractions; then the n pivots are
 * multiplied together (n − 1 multiplications). The total is (n − 1)n(4n + 1)/6 + (n − 1), about 2n³/3.
 */
export function eliminationOperations(n: number): number {
  if (n <= 1) return 0;
  return ((n - 1) * n * (4 * n + 1)) / 6 + (n - 1);
}

/** A large count written for people: "5,149" or "2.4 × 10¹⁸". */
export function formatCount(x: number): string {
  if (!Number.isFinite(x) || x < 0) return '—';
  if (x < 1e7) return Math.round(x).toLocaleString('en-GB');
  const e = Math.floor(Math.log10(x));
  let m = x / 10 ** e;
  let exp = e;
  if (Number(m.toFixed(1)) >= 10) {
    m /= 10;
    exp += 1;
  }
  const sup = String(exp)
    .split('')
    .map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)])
    .join('');
  return `${m.toFixed(1)} × 10${sup}`;
}

// ---------------------------------------------------------------------------------------------
// Cofactor expansion

/** The matrix with row i and column j removed. */
export function minor(a: Matrix, i: number, j: number): Matrix {
  return a.filter((_, r) => r !== i).map((row) => row.filter((_, c) => c !== j));
}

export interface CofactorNode {
  matrix: Matrix;
  value: number;
  /** One child per entry of the first row (none for a matrix of size `leafSize` or less). */
  children: { column: number; sign: 1 | -1; entry: number; node: CofactorNode }[];
}

/**
 * The tree of minors of cofactor expansion along the first row:
 * det A = Σⱼ (−1)ʲ a₀ⱼ det(minor(A, 0, j)). Matrices of size ≤ `leafSize` are evaluated directly
 * (1 × 1: the entry; 2 × 2: ad − bc) and have no children.
 */
export function cofactorTree(a: Matrix, leafSize = 2): CofactorNode {
  const n = a.length;
  if (n === 0) return { matrix: a, value: 1, children: [] };
  if (n <= Math.max(1, leafSize)) {
    const value = n === 1 ? a[0][0] : n === 2 ? a[0][0] * a[1][1] - a[0][1] * a[1][0] : cofactorDet(a).value;
    return { matrix: a, value, children: [] };
  }
  const children = a[0].map((entry, j) => ({
    column: j,
    sign: (j % 2 === 0 ? 1 : -1) as 1 | -1,
    entry,
    node: cofactorTree(minor(a, 0, j), leafSize),
  }));
  const value = children.reduce((s, c) => s + c.sign * c.entry * c.node.value, 0);
  return { matrix: a, value, children };
}

/**
 * The determinant by full cofactor expansion along the first row (down to 1 × 1), counting the
 * multiplications actually performed and the number of products of n entries it adds up (n!).
 */
export function cofactorDet(a: Matrix): { value: number; multiplications: number; terms: number } {
  const n = a.length;
  let multiplications = 0;
  const rec = (m: Matrix): number => {
    if (m.length === 0) return 1;
    if (m.length === 1) return m[0][0];
    let s = 0;
    for (let j = 0; j < m.length; j++) {
      const sub = rec(minor(m, 0, j));
      multiplications += 1;
      s += (j % 2 === 0 ? 1 : -1) * m[0][j] * sub;
    }
    return s;
  };
  const value = rec(a);
  return { value, multiplications, terms: factorial(n) };
}

// ---------------------------------------------------------------------------------------------
// The Leibniz formula

export interface LeibnizTerm {
  /** perm[i] is the column chosen in row i. */
  perm: number[];
  /** Pairs of rows whose chosen columns are out of order. */
  inversions: number;
  sign: 1 | -1;
  /** a[i][perm[i]] for each row i. */
  factors: number[];
  product: number;
}

/** Every permutation of 0 … n − 1, in lexicographic order. */
function permutations(n: number): number[][] {
  const out: number[][] = [];
  const cur: number[] = [];
  const used = new Array<boolean>(n).fill(false);
  const rec = () => {
    if (cur.length === n) {
      out.push(cur.slice());
      return;
    }
    for (let c = 0; c < n; c++) {
      if (used[c]) continue;
      used[c] = true;
      cur.push(c);
      rec();
      cur.pop();
      used[c] = false;
    }
  };
  rec();
  return out;
}

/**
 * The n! terms of the Leibniz formula det A = Σ_σ sgn(σ) a₀σ(0) a₁σ(1) ⋯, in lexicographic order of
 * σ, with the sign from the number of inversions. Returns null for n > 8 (40,320 terms is the most
 * worth listing).
 */
export function leibnizTerms(a: Matrix): LeibnizTerm[] | null {
  const n = a.length;
  if (n > 8) return null;
  return permutations(n).map((perm) => {
    let inversions = 0;
    for (let i = 0; i < n; i++) for (let k = i + 1; k < n; k++) if (perm[i] > perm[k]) inversions++;
    const factors = perm.map((c, i) => a[i][c]);
    return { perm, inversions, sign: inversions % 2 === 0 ? 1 : -1, factors, product: factors.reduce((p, x) => p * x, 1) };
  });
}

/** The determinant as the Leibniz sum, or null for n > 8. */
export function leibnizDet(a: Matrix): number | null {
  const terms = leibnizTerms(a);
  return terms ? terms.reduce((s, t) => s + t.sign * t.product, 0) : null;
}

// ---------------------------------------------------------------------------------------------
// Elimination

interface DeterminantStep {
  op: RowOp;
  /** The matrix after this operation. */
  matrix: FMatrix;
  /** The pivot position this step works on. */
  pivot: [number, number];
  /** (−1)^(swaps so far). */
  sign: 1 | -1;
}

export interface DeterminantTrace {
  start: FMatrix;
  steps: DeterminantStep[];
  /** The pivots found, in order (fewer than n when a column has none). */
  pivots: Fraction[];
  swaps: { i: number; j: number }[];
  /** The first column with no pivot, or null. Then det = 0. */
  emptyColumn: number | null;
  det: Fraction;
}

const fAbsCompare = (a: Fraction, b: Fraction) => fCompare(a.n < BigInt(0) ? fNeg(a) : a, b.n < BigInt(0) ? fNeg(b) : b);

/**
 * Row-reduce to upper triangular form in exact fractions with partial pivoting (the largest entry in
 * absolute value at or below the diagonal becomes the pivot, as in floating-point LU), recording each
 * swap and each "add a multiple of one row to another". Adding a multiple leaves det unchanged and a
 * swap flips its sign, so det = (−1)^swaps × the product of the pivots. A column with no non-zero
 * entry at or below the diagonal means det = 0.
 */
export function determinantTrace(a: FMatrix): DeterminantTrace {
  const n = a.length;
  let cur = a.map((r) => r.slice());
  const steps: DeterminantStep[] = [];
  const pivots: Fraction[] = [];
  const swaps: { i: number; j: number }[] = [];
  let sign: 1 | -1 = 1;
  for (let c = 0; c < n; c++) {
    let p = -1;
    for (let i = c; i < n; i++) {
      if (fIsZero(cur[i][c])) continue;
      if (p < 0 || fAbsCompare(cur[i][c], cur[p][c]) > 0) p = i;
    }
    if (p < 0) return { start: a, steps, pivots, swaps, emptyColumn: c, det: F_ZERO };
    if (p !== c) {
      const op: RowOp = { kind: 'swap', i: c, j: p };
      cur = applyRowOp(cur, op);
      sign = sign === 1 ? -1 : 1;
      swaps.push({ i: c, j: p });
      steps.push({ op, matrix: cur, pivot: [c, c], sign });
    }
    pivots.push(cur[c][c]);
    for (let i = c + 1; i < n; i++) {
      if (fIsZero(cur[i][c])) continue;
      const factor = fNeg(fDiv(cur[i][c], cur[c][c]) as Fraction);
      const op: RowOp = { kind: 'add', target: i, source: c, factor };
      cur = applyRowOp(cur, op);
      steps.push({ op, matrix: cur, pivot: [c, c], sign });
    }
  }
  const product = pivots.reduce<Fraction>((s, x) => fMul(s, x), F_ONE);
  return { start: a, steps, pivots, swaps, emptyColumn: null, det: sign === 1 ? product : fNeg(product) };
}

// ---------------------------------------------------------------------------------------------
// Examples

/** A seeded n × n matrix of whole numbers in [−maxAbs, maxAbs]. */
export function randomIntegerMatrix(seed: number, n: number, maxAbs = 4): Matrix {
  const rng = seededRng(seed);
  return Array.from({ length: n }, () => Array.from({ length: n }, () => Math.floor(rng() * (2 * maxAbs + 1)) - maxAbs));
}

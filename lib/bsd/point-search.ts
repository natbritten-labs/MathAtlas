/**
 * Finding rational points, and writing each one in terms of generators.
 *
 * On an integral Weierstrass equation every rational point other than O has
 * x = u/v² in lowest terms (the denominator of x is a square), and its naive
 * height is h(P) = log H with H = max(|u|, v²). So "all points with H ≤ bound"
 * is the finite box
 *     |u| ≤ bound,   1 ≤ v ≤ ⌊√bound⌋,   gcd(u, v) = 1,
 * and for each x in it the y-values come from the quadratic
 *     y² + (a₁x + a₃)y − (x³ + a₂x² + a₄x + a₆) = 0,
 * whose discriminant is (4x³ + b₂x² + 2b₄x + b₆). Multiplied by v⁶ this is the
 * whole number N = 4u³ + b₂u²v² + 2b₄uv⁴ + b₆v⁶, and x gives rational points
 * exactly when N is a perfect square s², with y = (−(a₁u + a₃v²)v ± s)/(2v³).
 * The search is complete for the box: it finds every point of height at most
 * log(bound) and says nothing about points of larger height.
 *
 * `expressInBasis` writes a point as Σ nᵢGᵢ + T: the height pairing is an inner
 * product, so ⟨P, Gⱼ⟩ = Σ nᵢ⟨Gᵢ, Gⱼ⟩ is a linear system for the nᵢ (torsion
 * pairs to zero with everything). Solve it in floating point, round, and
 * confirm with exact arithmetic.
 */

import { addPoints, badPrimes, combination, invariants, negate, samePoint, type Curve, type RPoint } from './curve';
import { determinant, heightMatrix, heightPairing } from './heights';
import { q, sqrtExact, toNumber } from './rational';

/** A point found by the search, with its place in the box. */
export interface SearchHit {
  point: RPoint;
  /** x = u/v² in lowest terms (u = 0, v = 1 for O, which the search lists first). */
  u: number;
  v: number;
  /** H = max(|u|, v²), so the naive height is log H (H = 1 for O by convention, height 0). */
  H: number;
}

/** The congruent-number curve y² = x³ − 25x: 5 is the area of a right triangle with rational sides. */
export const CONGRUENT_5: Curve = { a1: 0, a2: 0, a3: 0, a4: -25, a6: 0 };

const SAFE = 2 ** 52;

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

/** The points with x = u/v² for one (u, v) in lowest terms (zero, one or two of them). */
function pointsAt(E: Curve, b: { b2: number; b4: number; b6: number }, u: number, v: number): RPoint[] {
  const v2 = v * v;
  const v4 = v2 * v2;
  // N = 4u³ + b₂u²v² + 2b₄uv⁴ + b₆v⁶ (= v⁶ × the discriminant of the quadratic in y).
  const terms = [4 * u * u * u, b.b2 * u * u * v2, 2 * b.b4 * u * v4, b.b6 * v4 * v2];
  let root: bigint | null;
  if (terms.every((t) => Math.abs(t) < SAFE / 8)) {
    // Every term and the sum are exact in floating point.
    const n = terms[0] + terms[1] + terms[2] + terms[3];
    if (n < 0) return [];
    const r = Math.round(Math.sqrt(n));
    root = r * r === n ? BigInt(r) : null;
  } else {
    const U = BigInt(u);
    const V2 = BigInt(v2);
    const N = BigInt(4) * U * U * U + BigInt(b.b2) * U * U * V2 + BigInt(2 * b.b4) * U * V2 * V2 + BigInt(b.b6) * V2 * V2 * V2;
    root = N < BigInt(0) ? null : sqrtExact(N);
  }
  if (root === null) return [];
  const S = BigInt(root);
  const x = q(u, v2);
  const V = BigInt(v);
  const base = -(BigInt(E.a1) * BigInt(u) + BigInt(E.a3) * BigInt(v2)) * V;
  const den = BigInt(2) * V * V * V;
  const lower = { x, y: q(base - S, den) };
  if (S === BigInt(0)) return [lower];
  return [lower, { x, y: q(base + S, den) }];
}

function compareHits(a: SearchHit, b: SearchHit): number {
  if (a.H !== b.H) return a.H - b.H;
  const ax = a.u / (a.v * a.v);
  const bx = b.u / (b.v * b.v);
  if (ax !== bx) return ax - bx;
  // Same x: the lower y first.
  const ay = a.point ? toNumber(a.point.y) : 0;
  const by = b.point ? toNumber(b.point.y) : 0;
  return ay - by;
}

/**
 * Every rational point with from < H ≤ to, where H = max(|u|, v²) for x = u/v².
 * O is not included (see `searchPoints`). Sorted by H, then x, then y.
 */
export function searchPointsInRange(E: Curve, from: number, to: number): SearchHit[] {
  const lo = Math.max(0, Math.floor(from));
  const hi = Math.floor(to);
  const hits: SearchHit[] = [];
  if (hi <= lo) return hits;
  const inv = invariants(E);
  const b = { b2: inv.b2, b4: inv.b4, b6: inv.b6 };
  for (let v = 1; v * v <= hi; v++) {
    const v2 = v * v;
    const visit = (u: number) => {
      if (gcd(u, v) !== 1) return;
      const H = Math.max(Math.abs(u), v2);
      if (H <= lo || H > hi) return;
      for (const point of pointsAt(E, b, u, v)) hits.push({ point, u, v, H });
    };
    if (v2 > lo) {
      for (let u = -hi; u <= hi; u++) visit(u);
    } else {
      // Only |u| > lo can be new.
      for (let u = lo + 1; u <= hi; u++) {
        visit(u);
        visit(-u);
      }
    }
  }
  return hits.sort(compareHits);
}

/**
 * Every rational point with H = max(|u|, v²) ≤ bound, that is, naive height at most
 * log(bound), O first, then sorted by height. The box searched is |u| ≤ bound,
 * 1 ≤ v ≤ ⌊√bound⌋. Points of larger height are not looked for.
 */
export function searchPoints(E: Curve, bound: number): SearchHit[] {
  return [{ point: null, u: 0, v: 1, H: 1 }, ...searchPointsInRange(E, 0, bound)];
}

/** How many (u, v) pairs in lowest terms the box for `bound` holds (the work the search does). */
export function boxSize(bound: number): number {
  let count = 0;
  const hi = Math.floor(bound);
  for (let v = 1; v * v <= hi; v++) for (let u = -hi; u <= hi; u++) if (gcd(u, v) === 1) count++;
  return count;
}

/** Solve the square system M n = b by Gaussian elimination with partial pivoting; null if singular. */
function solve(M: readonly (readonly number[])[], rhs: readonly number[]): number[] | null {
  const n = rhs.length;
  const a = M.map((row, i) => [...row, rhs[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    if (!(Math.abs(a[p][c]) > 1e-14)) return null;
    [a[p], a[c]] = [a[c], a[p]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = a[r][c] / a[c][c];
      for (let k = c; k <= n; k++) a[r][k] -= f * a[c][k];
    }
  }
  return a.map((row, i) => row[n] / row[i]);
}

export interface Expression {
  /** P = Σ coefficients[i]·generators[i] + torsion. */
  coefficients: number[];
  torsion: RPoint;
  /** The real solution of the height system before rounding (how close it was to whole numbers). */
  real: number[];
}

/**
 * Integers nᵢ and a torsion point T with P = Σ nᵢGᵢ + T, found from the height
 * pairing and confirmed exactly. `torsion` lists the torsion points (O included).
 * Null if no such expression with every |nᵢ| ≤ maxCoeff passes the exact check
 * (rounded solution and its neighbours at distance one are tried). `matrix`, the
 * height matrix of the generators, may be passed to save recomputing it.
 */
export function expressInBasis(
  E: Curve,
  P: RPoint,
  generators: readonly RPoint[],
  torsion: readonly RPoint[],
  maxCoeff: number,
  matrix: readonly (readonly number[])[] = heightMatrix(E, generators),
): Expression | null {
  const r = generators.length;
  const inTorsion = (R: RPoint) => torsion.find((T) => samePoint(T, R));
  if (r === 0) {
    const T = inTorsion(P);
    return T !== undefined ? { coefficients: [], torsion: T, real: [] } : null;
  }
  const primes = badPrimes(E);
  const rhs = generators.map((G) => heightPairing(E, P, G, primes));
  const real = solve(matrix, rhs);
  if (!real || real.some((x) => !Number.isFinite(x))) return null;
  const rounded = real.map((x) => Math.round(x) + 0); // + 0 turns −0 into 0
  const tryCoefficients = (n: number[]): Expression | null => {
    if (n.some((c) => Math.abs(c) > maxCoeff)) return null;
    const S = combination(E, n, generators);
    const T = inTorsion(addPoints(E, P, negate(E, S)));
    return T !== undefined ? { coefficients: n, torsion: T, real } : null;
  };
  const first = tryCoefficients(rounded);
  if (first) return first;
  // Rounding at a half-way value: try each neighbour at distance one.
  for (let i = 0; i < r; i++) {
    for (const d of [-1, 1]) {
      const n = rounded.slice();
      n[i] += d;
      const found = tryCoefficients(n);
      if (found) return found;
    }
  }
  return null;
}

export interface IndependenceResult {
  matrix: number[][];
  determinant: number;
  /** det / ∏ ĥ(Pᵢ): between 0 and 1 for a positive semidefinite matrix, and independent of scale. */
  normalised: number;
  /** True when the normalised determinant is above the threshold and no point has height zero. */
  independent: boolean;
}

/**
 * The points are independent (no nontrivial integer combination is torsion) exactly when
 * the determinant of their height matrix is non-zero. Numerically: dependent when some
 * point has ĥ < 10⁻¹⁰ (a torsion point) or det / ∏ ĥ(Pᵢ) < 10⁻⁸. The empty list is independent
 * with determinant 1.
 */
export const INDEPENDENCE_THRESHOLD = 1e-8;

export function independenceCheck(E: Curve, points: readonly RPoint[]): IndependenceResult {
  if (points.length === 0) return { matrix: [], determinant: 1, normalised: 1, independent: true };
  const matrix = heightMatrix(E, points);
  const det = determinant(matrix);
  const diag = matrix.map((row, i) => row[i]);
  const torsionLike = diag.some((h) => !(h > 1e-10));
  const product = diag.reduce((p, h) => p * h, 1);
  const normalised = torsionLike ? 0 : det / product;
  return {
    matrix,
    determinant: det,
    normalised,
    independent: !torsionLike && normalised > INDEPENDENCE_THRESHOLD,
  };
}

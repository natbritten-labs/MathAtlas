/**
 * Heights of rational points: how complicated a point is, and the canonical
 * version that turns the group of points into a lattice.
 *
 * The naive height of P = (a/d², b/d³) is h(P) = log max(|a|, d²), the log of
 * the size of the fraction x(P). Doubling a point roughly quadruples it, and
 * the limit ĥ(P) = lim h(2ⁿP)/4ⁿ is the canonical (Néron–Tate) height, a
 * quadratic form: ĥ(nP) = n²ĥ(P), and ĥ(P) = 0 exactly for points of finite
 * order. This is the normalisation of the LMFDB, Cremona's tables, and the
 * Birch and Swinnerton-Dyer formula as usually written (twice the "½ log"
 * normalisation in some books).
 *
 * The limit converges slowly, so `canonicalHeight` computes ĥ as a sum of
 * local heights instead (Silverman, "Computing heights on elliptic curves",
 * Math. Comp. 1988):
 *   ĥ(P) = 2(λ_∞(P) + log d(P))    for P reducing smoothly at every prime,
 * where λ_∞ is Tate's series
 *   λ_∞(P) = ½ log|x| + ⅛ Σₙ 4⁻ⁿ log|z(2ⁿP)|,   z = 1 − b₄t² − 2b₆t³ − b₈t⁴,  t = 1/x,
 * run after shifting x so the whole real curve has x ≥ 1 (then every term is
 * bounded and the series converges geometrically; the local height does not
 * depend on the shift). A point that meets a singular point modulo some bad
 * prime is first multiplied until it does not: ĥ(P) = ĥ(mP)/m². The equation
 * must be minimal. The tests check this against the slow limit and the LMFDB.
 */

import {
  addPoints,
  badPrimes,
  invariants,
  multiply,
  realRoots,
  reducesSmoothly,
  type Curve,
  type RPoint,
} from './curve';
import { logAbs, naiveHeight as naiveQ, sqrtExact, toNumber } from './rational';

/** The naive height h(P) = log max(|a|, d²) of x(P) = a/d² (0 for O). */
export function naiveHeight(P: RPoint): number {
  if (P === null) return 0;
  return naiveQ(P.x);
}

/** Tate's series for the archimedean local height, in the "½ log |x|" normalisation. */
function archimedeanHeight(E: Curve, x: number, terms = 40): number {
  const inv = invariants(E);
  const roots = realRoots(E);
  // Shift x by r so the leftmost real point sits at x = 1.
  const r = roots[0] - 1;
  const { b2, b4, b6, b8 } = inv;
  const B4 = b4 + r * b2 + 6 * r * r;
  const B6 = b6 + 2 * r * b4 + r * r * b2 + 4 * r * r * r;
  const B8 = b8 + 3 * r * b6 + 3 * r * r * b4 + r * r * r * b2 + 3 * r * r * r * r;
  const B2 = b2 + 12 * r;
  const X = x - r;
  if (!(X > 0)) return NaN;
  let t = 1 / X;
  let lambda = 0.5 * Math.log(X);
  let weight = 1 / 8;
  for (let n = 0; n < terms; n++) {
    const t2 = t * t;
    const w = 4 * t + B2 * t2 + 2 * B4 * t2 * t + B6 * t2 * t2;
    const z = 1 - B4 * t2 - 2 * B6 * t2 * t - B8 * t2 * t2;
    lambda += weight * Math.log(Math.abs(z));
    t = w / z;
    weight /= 4;
  }
  return lambda;
}

/**
 * The least m ≥ 1 for which mP reduces to a smooth point at every bad prime
 * (it divides the lcm of the Tamagawa numbers). Null for O or if none up to `limit`.
 */
export function smoothMultiplier(E: Curve, P: RPoint, primes: readonly number[] = badPrimes(E), limit = 60): number | null {
  if (P === null) return null;
  let R: RPoint = P;
  for (let m = 1; m <= limit; m++) {
    if (R === null) return null; // P has finite order
    if (primes.every((p) => reducesSmoothly(E, R, p))) return m;
    R = addPoints(E, R, P);
  }
  return null;
}

/** log d where x = a/d² in lowest terms. */
function logDenominatorRoot(P: NonNullable<RPoint>): number {
  const d = sqrtExact(P.x.den);
  // On an integral equation the denominator of x is always a square.
  return d === null ? 0.5 * logAbs(P.x.den) : logAbs(d);
}

/**
 * The canonical height ĥ(P) (LMFDB normalisation). Returns 0 for points of
 * finite order and for O.
 */
export function canonicalHeight(E: Curve, P: RPoint, primes: readonly number[] = badPrimes(E)): number {
  if (P === null) return 0;
  const m = smoothMultiplier(E, P, primes);
  if (m === null) return 0;
  const R = m === 1 ? P : multiply(E, m, P);
  if (R === null) return 0;
  const local = archimedeanHeight(E, toNumber(R.x)) + logDenominatorRoot(R);
  return (2 * local) / (m * m);
}

/**
 * The slow route: h(2ⁿP)/4ⁿ with exact doubling, the definition of ĥ. The error
 * is bounded by a constant over 4ⁿ; digits grow by a factor of four per step,
 * so keep n below about 8.
 */
export function heightByDoubling(E: Curve, P: RPoint, n: number): number {
  let R = P;
  for (let i = 0; i < n; i++) {
    if (R === null) return 0;
    R = addPoints(E, R, R);
  }
  return naiveHeight(R) / 4 ** n;
}

/** The height pairing ⟨P, Q⟩ = ½(ĥ(P + Q) − ĥ(P) − ĥ(Q)), so that ⟨P, P⟩ = ĥ(P). */
export function heightPairing(E: Curve, P: RPoint, Q2: RPoint, primes: readonly number[] = badPrimes(E)): number {
  const s = addPoints(E, P, Q2);
  return 0.5 * (canonicalHeight(E, s, primes) - canonicalHeight(E, P, primes) - canonicalHeight(E, Q2, primes));
}

/** The matrix of height pairings of a list of points. */
export function heightMatrix(E: Curve, points: readonly RPoint[]): number[][] {
  const primes = badPrimes(E);
  const diag = points.map((P) => canonicalHeight(E, P, primes));
  return points.map((P, i) =>
    points.map((Q2, j) => {
      if (i === j) return diag[i];
      return 0.5 * (canonicalHeight(E, addPoints(E, P, Q2), primes) - diag[i] - diag[j]);
    }),
  );
}

/** Determinant by Gaussian elimination with partial pivoting. */
export function determinant(m: readonly (readonly number[])[]): number {
  const n = m.length;
  if (n === 0) return 1;
  const a = m.map((row) => row.slice());
  let det = 1;
  for (let c = 0; c < n; c++) {
    let pivot = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[pivot][c])) pivot = r;
    if (a[pivot][c] === 0) return 0;
    if (pivot !== c) {
      [a[pivot], a[c]] = [a[c], a[pivot]];
      det = -det;
    }
    det *= a[c][c];
    for (let r = c + 1; r < n; r++) {
      const f = a[r][c] / a[c][c];
      for (let k = c; k < n; k++) a[r][k] -= f * a[c][k];
    }
  }
  return det;
}

/**
 * The regulator: the determinant of the height pairing on generators of the
 * free part, the squared covolume of the lattice of points. 1 for rank 0.
 */
export function regulator(E: Curve, generators: readonly RPoint[]): number {
  return determinant(heightMatrix(E, generators));
}

/** ĥ(Σ nᵢPᵢ) from the height matrix alone, as the quadratic form nᵀMn. */
export function quadraticForm(matrix: readonly (readonly number[])[], n: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < n.length; i++) for (let j = 0; j < n.length; j++) s += n[i] * matrix[i][j] * n[j];
  return s;
}


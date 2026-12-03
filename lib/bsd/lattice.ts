/**
 * The rational points of infinite order as a lattice, and how the height of a
 * point grows along its multiples.
 *
 * The canonical height ĥ is a positive definite quadratic form on E(ℚ) modulo
 * torsion: for generators P₁, …, P_r with height matrix M (Mᵢⱼ = ⟨Pᵢ, Pⱼ⟩),
 * the point n₁P₁ + … + n_rP_r has ĥ = nᵀMn. Factoring M = LLᵀ (Cholesky) gives
 * vectors v₁, …, v_r in ℝʳ with vᵢ·vⱼ = Mᵢⱼ, so the points can be drawn as a
 * genuine lattice: the length of a point is √ĥ, angles come from the pairing,
 * and one cell has volume √det M = √(regulator).
 *
 * A change of generators is an integer matrix U with det U = ±1; the new height
 * matrix is UMUᵀ, with the same determinant. For rank 2, Lagrange–Gauss
 * reduction finds the basis of shortest vectors.
 */

import { addPoints, type Curve, type RPoint } from './curve';
import { canonicalHeight, naiveHeight, quadraticForm } from './heights';
import { digitCount } from './rational';

export type Matrix = readonly (readonly number[])[];

/**
 * Vectors v₁…v_r (the rows of the Cholesky factor L, M = LLᵀ) with vᵢ·vⱼ = Mᵢⱼ.
 * Null if M is not symmetric positive definite (or empty rows mismatch).
 */
export function gramToBasis(M: Matrix): number[][] | null {
  const r = M.length;
  if (M.some((row) => row.length !== r)) return null;
  const L: number[][] = Array.from({ length: r }, () => new Array<number>(r).fill(0));
  for (let i = 0; i < r; i++) {
    for (let j = 0; j <= i; j++) {
      if (!Number.isFinite(M[i][j]) || Math.abs(M[i][j] - M[j][i]) > 1e-9 * (1 + Math.abs(M[i][j]))) return null;
      let s = M[i][j];
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      if (i === j) {
        if (!(s > 0)) return null;
        L[i][i] = Math.sqrt(s);
      } else {
        L[i][j] = s / L[j][j];
      }
    }
  }
  return L;
}

/** The inverse of a positive definite matrix, through its Cholesky factor. Null if M is not positive definite. */
function inverseSpd(M: Matrix): number[][] | null {
  const L = gramToBasis(M);
  if (L === null) return null;
  const r = M.length;
  // Solve L Lᵀ x = eₖ for every k.
  const inv: number[][] = Array.from({ length: r }, () => new Array<number>(r).fill(0));
  for (let k = 0; k < r; k++) {
    const y = new Array<number>(r).fill(0);
    for (let i = 0; i < r; i++) {
      let s = i === k ? 1 : 0;
      for (let j = 0; j < i; j++) s -= L[i][j] * y[j];
      y[i] = s / L[i][i];
    }
    const x = new Array<number>(r).fill(0);
    for (let i = r - 1; i >= 0; i--) {
      let s = y[i];
      for (let j = i + 1; j < r; j++) s -= L[j][i] * x[j];
      x[i] = s / L[i][i];
    }
    for (let i = 0; i < r; i++) inv[i][k] = x[i];
  }
  return inv;
}

export interface LatticePoint {
  /** Integer coefficients n, the point n₁P₁ + … + n_rP_r. */
  n: number[];
  /** ĥ from the quadratic form nᵀMn. */
  height: number;
}

/**
 * Every integer vector n with nᵀMn ≤ radius², sorted by height (the zero
 * vector first). Each |nᵢ| is at most radius·√((M⁻¹)ᵢᵢ), so the search box is
 * finite. Empty if M is not positive definite or the radius is not positive.
 * Stops after `maxCount` points.
 */
export function latticePoints(M: Matrix, radius: number, maxCount = 20000): LatticePoint[] {
  const r = M.length;
  if (!(radius >= 0) || !Number.isFinite(radius)) return [];
  if (r === 0) return [{ n: [], height: 0 }];
  const inv = inverseSpd(M);
  if (inv === null) return [];
  const bound = inv.map((row, i) => Math.floor(radius * Math.sqrt(Math.max(0, row[i])) + 1e-9));
  const limit = radius * radius * (1 + 1e-12);
  const out: LatticePoint[] = [];
  const n = bound.map((b) => 0 - b);
  for (;;) {
    const h = quadraticForm(M, n);
    if (h <= limit) {
      out.push({ n: n.slice(), height: Math.max(0, h) });
      if (out.length >= maxCount) break;
    }
    let i = 0;
    while (i < r) {
      if (n[i] < bound[i]) {
        n[i]++;
        break;
      }
      n[i] = 0 - bound[i];
      i++;
    }
    if (i === r) break;
  }
  return out.sort((a, b) => a.height - b.height);
}

/** The height matrix of a new basis: rows of U give the new generators in terms of the old, and the result is UMUᵀ. */
export function transformGram(M: Matrix, U: Matrix): number[][] {
  const r = U.length;
  const out: number[][] = Array.from({ length: r }, () => new Array<number>(r).fill(0));
  for (let i = 0; i < r; i++) {
    for (let j = 0; j < r; j++) {
      let s = 0;
      for (let k = 0; k < M.length; k++) for (let l = 0; l < M.length; l++) s += U[i][k] * M[k][l] * U[j][l];
      out[i][j] = s;
    }
  }
  return out;
}

/** The product UV of two integer matrices (apply V first, then U). */
export function multiplyInt(U: Matrix, V: Matrix): number[][] {
  return U.map((row) => V[0].map((_, j) => row.reduce((s, u, k) => s + u * V[k][j], 0)));
}

export interface GaussStep {
  /** The basis after this step, rows in terms of the starting basis. */
  U: number[][];
  /** Its height matrix. */
  gram: number[][];
  /** What was done: 'start', a reduction B₂ → B₂ − μB₁, or the swap (B₁, B₂) → (B₂, −B₁). */
  move: 'start' | 'reduce' | 'swap';
  /** For a reduction, the multiple μ subtracted. */
  mu?: number;
}

/**
 * Lagrange–Gauss reduction of a rank-2 lattice given by its height matrix:
 * subtract the nearest multiple of the shorter vector from the longer, swap
 * while that makes the first shorter, stop when it does not. Every step is in
 * SL₂(ℤ) (the swap is (B₁, B₂) → (B₂, −B₁)), so orientation and area are
 * kept. The end basis has |B₁| ≤ |B₂| ≤ |B₂ ± B₁|: B₁ is a shortest nonzero
 * vector of the lattice and B₂ a shortest one independent of it. Null if M
 * is not a positive definite 2 × 2 matrix.
 */
export function lllReduce2(M: Matrix): { U: number[][]; gram: number[][]; steps: GaussStep[] } | null {
  if (M.length !== 2 || gramToBasis(M) === null) return null;
  let U = [
    [1, 0],
    [0, 1],
  ];
  let G = transformGram(M, U);
  const steps: GaussStep[] = [{ U, gram: G, move: 'start' }];
  const tiny = 1e-12 * (G[0][0] + G[1][1]);
  if (G[1][1] < G[0][0] - tiny) {
    U = [U[1], [0 - U[0][0], 0 - U[0][1]]];
    G = transformGram(M, U);
    steps.push({ U, gram: G, move: 'swap' });
  }
  for (let guard = 0; guard < 200; guard++) {
    const mu = Math.round(G[0][1] / G[0][0]);
    if (mu !== 0) {
      U = [U[0], [U[1][0] - mu * U[0][0], U[1][1] - mu * U[0][1]]];
      G = transformGram(M, U);
      steps.push({ U, gram: G, move: 'reduce', mu });
    }
    if (G[1][1] < G[0][0] - tiny) {
      U = [U[1], [0 - U[0][0], 0 - U[0][1]]];
      G = transformGram(M, U);
      steps.push({ U, gram: G, move: 'swap' });
    } else {
      break;
    }
  }
  return { U, gram: G, steps };
}

export interface GrowthRow {
  n: number;
  /** nP, exactly. */
  point: RPoint;
  /** Digits in the numerator and denominator of x(nP) together. */
  digits: number;
  /** The naive height h(nP) = log max(|num|, den) of x(nP). */
  naive: number;
  /** n²ĥ(P), the canonical height of nP. */
  canonical: number;
  /** h(nP) − n²ĥ(P): bounded, whatever n is. */
  difference: number;
}

/**
 * For n = 1…nMax, the multiple nP (by repeated exact addition), its naive
 * height, n²ĥ(P), and their difference. Empty for P = O.
 */
export function heightGrowth(E: Curve, P: RPoint, nMax: number): GrowthRow[] {
  if (P === null || !(nMax >= 1)) return [];
  const h = canonicalHeight(E, P);
  const rows: GrowthRow[] = [];
  let R: RPoint = null;
  for (let n = 1; n <= nMax; n++) {
    R = addPoints(E, R, P);
    const naive = naiveHeight(R);
    const canonical = n * n * h;
    rows.push({ n, point: R, digits: R === null ? 0 : digitCount(R.x.num) + digitCount(R.x.den), naive, canonical, difference: naive - canonical });
  }
  return rows;
}

export interface DoublingRow {
  k: number;
  /** 2ᵏP, exactly. */
  point: RPoint;
  digits: number;
  /** h(2ᵏP)/4ᵏ, the k-th term of the defining limit of ĥ(P). */
  value: number;
}

/** h(2ᵏP)/4ᵏ for k = 0…kMax, doubling once per step (the same numbers as `heightByDoubling`, without starting over). */
export function doublingSequence(E: Curve, P: RPoint, kMax: number): DoublingRow[] {
  const rows: DoublingRow[] = [];
  let R = P;
  for (let k = 0; k <= kMax; k++) {
    if (k > 0) R = addPoints(E, R, R);
    rows.push({ k, point: R, digits: R === null ? 0 : digitCount(R.x.num) + digitCount(R.x.den), value: naiveHeight(R) / 4 ** k });
  }
  return rows;
}

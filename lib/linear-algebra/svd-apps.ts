/**
 * The singular value decomposition at work, for the SVD lesson:
 *  - the 2 × 2 SVD as rotate, stretch, rotate, with angles for the animation;
 *  - image compression by truncating the SVD (Eckart–Young), with storage and error counts;
 *  - principal component analysis of a data matrix through the SVD of its centred columns.
 *
 * Everything is built on `svd` and `lowRank` from decompositions.ts. Nothing here throws on a
 * degenerate input: a zero matrix, a singular matrix or a constant column give zeros and flags.
 */
import type { Matrix, Vec } from './dense';
import { svd, type SVD } from './decompositions';

// ---------------------------------------------------------------------------------------------
// The 2 × 2 SVD as rotate, stretch, rotate

export interface Svd2 {
  /** Singular values, σ₁ ≥ σ₂ ≥ 0; σ₂ is set to exactly 0 when it is rounding dust. */
  sigma1: number;
  sigma2: number;
  /** Right singular vectors (perpendicular unit vectors): A v₁ = σ₁ u₁, A v₂ = σ₂ u₂. */
  v1: Vec;
  v2: Vec;
  /** Left singular vectors (perpendicular unit vectors). */
  u1: Vec;
  u2: Vec;
  /** The angle of v₁ from the x-axis, radians, in (−π/2, π/2]. V is the rotation by this angle. */
  thetaV: number;
  /** The angle of u₁ from the x-axis, radians, in (−π, π]. */
  thetaU: number;
  /** True when U is a reflection (det U = −1), which happens exactly when det A < 0. */
  reflect: boolean;
  /** det A = ±σ₁σ₂ (sign from the reflection). */
  det: number;
  /** σ₁ / σ₂, or null when σ₂ = 0 (no inverse). */
  condition: number | null;
}

const rot = (theta: number): Matrix => [
  [Math.cos(theta), -Math.sin(theta)],
  [Math.sin(theta), Math.cos(theta)],
];

const mul2 = (a: Matrix, b: Matrix): Matrix => [
  [a[0][0] * b[0][0] + a[0][1] * b[1][0], a[0][0] * b[0][1] + a[0][1] * b[1][1]],
  [a[1][0] * b[0][0] + a[1][1] * b[1][0], a[1][0] * b[0][1] + a[1][1] * b[1][1]],
];

/**
 * The SVD of a 2 × 2 matrix in a form fit for animation. V is always a rotation (v₂ is v₁ turned a
 * quarter turn anticlockwise, v₁ points rightwards), so Vᵀ is a rotation by −θ_V. U is then a
 * rotation when det A ≥ 0 and a rotation times the flip diag(1, −1) when det A < 0. When σ₂ = 0
 * the direction u₂ is free and is chosen to make U a rotation; for the zero matrix U = V = I.
 */
export function svd2(a: Matrix): Svd2 {
  const scale = Math.max(Math.abs(a[0][0]), Math.abs(a[0][1]), Math.abs(a[1][0]), Math.abs(a[1][1]));
  if (!(scale > 0) || !Number.isFinite(scale)) {
    return { sigma1: 0, sigma2: 0, v1: [1, 0], v2: [0, 1], u1: [1, 0], u2: [0, 1], thetaV: 0, thetaU: 0, reflect: false, det: 0, condition: null };
  }
  const s = svd(a);
  const col = (m: Matrix, j: number): Vec => [m[0][j], m[1][j]];
  let v1 = col(s.V, 0);
  let u1 = col(s.U, 0);
  const sigma1 = s.S[0];
  let sigma2 = s.S[1];
  if (sigma2 <= 1e-12 * sigma1) sigma2 = 0;
  // v₁ may be negated together with u₁; make it point into the right half-plane.
  if (v1[0] < -1e-15 || (Math.abs(v1[0]) <= 1e-15 && v1[1] < 0)) {
    v1 = [-v1[0], -v1[1]];
    u1 = [-u1[0], -u1[1]];
  }
  const v2: Vec = [-v1[1], v1[0]];
  let u2: Vec;
  if (sigma2 === 0) {
    u2 = [-u1[1], u1[0]];
  } else {
    // A v₂ = σ₂ u₂ fixes u₂ once v₂ is fixed.
    u2 = [(a[0][0] * v2[0] + a[0][1] * v2[1]) / sigma2, (a[1][0] * v2[0] + a[1][1] * v2[1]) / sigma2];
    const len = Math.hypot(u2[0], u2[1]);
    u2 = [u2[0] / len, u2[1] / len];
  }
  const reflect = u1[0] * u2[1] - u1[1] * u2[0] < 0;
  const thetaV = Math.atan2(v1[1], v1[0]);
  const thetaU = Math.atan2(u1[1], u1[0]);
  return {
    sigma1,
    sigma2,
    v1,
    v2,
    u1,
    u2,
    thetaV,
    thetaU,
    reflect,
    det: sigma2 === 0 ? 0 : (reflect ? -1 : 1) * sigma1 * sigma2,
    condition: sigma2 === 0 ? null : sigma1 / sigma2,
  };
}

/** The three factors as matrices: A = U Σ Vᵀ. */
export function svd2Factors(s: Svd2): { U: Matrix; Sigma: Matrix; Vt: Matrix } {
  return {
    U: [
      [s.u1[0], s.u2[0]],
      [s.u1[1], s.u2[1]],
    ],
    Sigma: [
      [s.sigma1, 0],
      [0, s.sigma2],
    ],
    Vt: [
      [s.v1[0], s.v1[1]],
      [s.v2[0], s.v2[1]],
    ],
  };
}

/**
 * The map applied to the plane after `t` of the three stages (0 ≤ t ≤ 3): for t in [0, 1] a
 * partial rotation towards Vᵀ, then Σ grows from I, then U turns (and, if it is a reflection, flips
 * through diag(1, 1 − 2s)) into place. svdStage(s, 0) = I and svdStage(s, 3) = A.
 */
export function svdStage(s: Svd2, t: number): Matrix {
  const tt = Math.min(3, Math.max(0, t));
  const p1 = Math.min(1, tt);
  const p2 = Math.min(1, Math.max(0, tt - 1));
  const p3 = Math.min(1, Math.max(0, tt - 2));
  const vt = rot(-s.thetaV * p1);
  if (tt <= 1) return vt;
  const sigma: Matrix = [
    [1 + (s.sigma1 - 1) * p2, 0],
    [0, 1 + (s.sigma2 - 1) * p2],
  ];
  const sv = mul2(sigma, vt);
  if (tt <= 2) return sv;
  const flip: Matrix = [
    [1, 0],
    [0, s.reflect ? 1 - 2 * p3 : 1],
  ];
  return mul2(mul2(rot(s.thetaU * p3), flip), sv);
}

// ---------------------------------------------------------------------------------------------
// Image compression

/** Grey levels 0–255 (row by row) as an m × n matrix of brightnesses in [0, 1]. */
export function bytesToMatrix(bytes: ArrayLike<number>, width: number, height: number): Matrix {
  return Array.from({ length: height }, (_, i) => Array.from({ length: width }, (_, j) => bytes[i * width + j] / 255));
}

export interface Compression {
  k: number;
  /** Numbers stored for the rank-k version: k(m + n + 1). */
  stored: number;
  /** Numbers in the original: mn. */
  original: number;
  /** stored / original. */
  storageRatio: number;
  /** ‖A − A_k‖_F / ‖A‖_F = √(σ_{k+1}² + …) / √(σ₁² + …), by Eckart–Young (0 for a zero matrix). */
  relativeError: number;
  /** Fraction of ‖A‖_F² kept: (σ₁² + … + σ_k²) / (σ₁² + …). */
  energy: number;
}

/** Storage and error of keeping the k largest singular values of an m × n matrix. */
export function compression(S: readonly number[], k: number, m: number, n: number): Compression {
  const kk = Number.isFinite(k) ? Math.max(0, Math.min(S.length, Math.round(k))) : 0;
  const w = scaled(S);
  let total = 0;
  for (const s of w) total += s * s;
  let tail = 0;
  for (let i = kk; i < w.length; i++) tail += w[i] * w[i];
  const stored = kk * (m + n + 1);
  return {
    k: kk,
    stored,
    original: m * n,
    storageRatio: m * n === 0 ? 0 : stored / (m * n),
    relativeError: total > 0 ? Math.sqrt(Math.max(0, tail) / total) : 0,
    energy: total > 0 ? 1 - tail / total : 1,
  };
}

/** The relative Frobenius error of the best rank-k approximation for every k = 0 … r. */
export function errorCurve(S: readonly number[]): number[] {
  const w = scaled(S);
  let total = 0;
  for (const s of w) total += s * s;
  // Sum the tails from the small end, so late values are not lost to cancellation.
  const tails = new Array<number>(w.length + 1).fill(0);
  for (let k = w.length - 1; k >= 0; k--) tails[k] = tails[k + 1] + w[k] * w[k];
  return tails.map((tail) => (total > 0 ? Math.sqrt(tail / total) : 0));
}

/** Singular values divided by the largest, so squaring neither overflows nor underflows. */
function scaled(S: readonly number[]): number[] {
  let big = 0;
  for (const s of S) if (Number.isFinite(s)) big = Math.max(big, Math.abs(s));
  return big > 0 ? S.map((s) => (Number.isFinite(s) ? s / big : 0)) : S.map(() => 0);
}

/** The k-th rank-one layer σ_k u_k v_kᵀ (k counted from 1), or a zero matrix if k is out of range. */
export function rankOneLayer(d: SVD, k: number): Matrix {
  const m = d.U.length;
  const n = d.V.length;
  const out = Array.from({ length: m }, () => new Array<number>(n).fill(0));
  const l = k - 1;
  if (l < 0 || l >= d.S.length) return out;
  const s = d.S[l];
  for (let i = 0; i < m; i++) {
    const u = d.U[i][l] * s;
    for (let j = 0; j < n; j++) out[i][j] = u * d.V[j][l];
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Principal component analysis

export interface PCA {
  /** Column means. */
  mean: Vec;
  /** What each centred column was divided by: its standard deviation, or 1 when not standardising (or when it is constant). */
  scale: Vec;
  /** Loadings: column j is the j-th principal direction (a unit vector in measurement space). */
  components: Matrix;
  /** Variance along each principal direction, σ_j² / (n − 1), decreasing. */
  variances: number[];
  /** variances / their sum (all zero when the data have no spread). */
  ratios: number[];
  /** n × p scores: each row is a data point's coordinates along the principal directions. */
  scores: Matrix;
}

/** Sample standard deviation of each column (dividing by n − 1). */
export function columnStd(x: readonly (readonly number[])[], mean: readonly number[]): Vec {
  const n = x.length;
  return mean.map((mu, j) => {
    if (n < 2) return 0;
    let s = 0;
    for (const row of x) s += (row[j] - mu) ** 2;
    return Math.sqrt(s / (n - 1));
  });
}

/**
 * PCA by the SVD: centre each column (and divide by its standard deviation if `standardise`),
 * take Xc = U Σ Vᵀ; the columns of V are the principal directions, σ² / (n − 1) the variances along
 * them and U Σ = Xc V the scores. Signs follow `svd`'s convention (each direction's largest entry
 * positive).
 */
export function pca(x: readonly (readonly number[])[], standardise = false): PCA {
  const n = x.length;
  const p = n === 0 ? 0 : x[0].length;
  const mean = Array.from({ length: p }, (_, j) => (n === 0 ? 0 : x.reduce((acc, row) => acc + row[j], 0) / n));
  const sd = columnStd(x, mean);
  const scale = sd.map((s) => (standardise && s > 1e-12 ? s : 1));
  const xc: Matrix = x.map((row) => row.map((v, j) => (v - mean[j]) / scale[j]));
  if (n === 0 || p === 0) return { mean, scale, components: [], variances: [], ratios: [], scores: [] };
  const d = svd(xc);
  const k = d.S.length;
  const variances = d.S.map((s) => (n > 1 ? (s * s) / (n - 1) : 0));
  const total = variances.reduce((a, b) => a + b, 0);
  const ratios = variances.map((v) => (total > 0 ? v / total : 0));
  const scores = xc.map((row) => Array.from({ length: k }, (_, c) => row.reduce((acc, v, j) => acc + v * d.V[j][c], 0)));
  return { mean, scale, components: d.V, variances, ratios, scores };
}

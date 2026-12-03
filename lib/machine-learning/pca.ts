/**
 * PCA / SVD utilities for the "PCA = Eigenvectors of Covariance" lesson.
 *
 * PCA on a centered data matrix X (n samples × d features) is the eigen-
 * decomposition of the covariance matrix Σ = (1/n) Xᵀ X. Equivalently,
 * the principal axes are the right singular vectors of X — variance along
 * each PC equals σ_k² / n where σ_k is the k-th singular value.
 *
 * This file provides:
 *   • centering and covariance for arbitrary-dimensional data
 *   • a closed-form 2×2 symmetric eigendecomposition (re-uses the helper
 *     in loss-surfaces.ts for the eigenvalues; we add eigenvectors here)
 *   • a 3×3 symmetric eigendecomposition via Jacobi rotation, used to find
 *     principal axes of small clouds
 *   • a tiny power-iteration SVD for the image-reconstruction demo,
 *     deflating one component at a time
 */

import { eigenvalues2, type Mat2 } from './loss-surfaces';

export type Vec2 = [number, number];
type Vec3 = [number, number, number];

// ----------------------------------------------------------------------------
// 2D helpers (used by CovarianceEigenDemo)
// ----------------------------------------------------------------------------

/** Mean of a list of 2D points. */
export function mean2(points: Vec2[]): Vec2 {
  if (points.length === 0) return [0, 0];
  let sx = 0;
  let sy = 0;
  for (const [x, y] of points) {
    sx += x;
    sy += y;
  }
  return [sx / points.length, sy / points.length];
}

/** Centered points: x_i − mean. */
function center2(points: Vec2[]): Vec2[] {
  const m = mean2(points);
  return points.map(([x, y]) => [x - m[0], y - m[1]]);
}

/**
 * Sample covariance matrix Σ = (1/n) Xᵀ X for centered points.
 * Returns a symmetric 2×2 matrix [[var_x, cov_xy], [cov_xy, var_y]].
 * Uses (1/n) rather than (1/(n-1)) — the maximum-likelihood estimate, and
 * the convention assumed by the eigen-decomposition formulation of PCA.
 */
export function covariance2(points: Vec2[]): Mat2 {
  if (points.length === 0) return [[0, 0], [0, 0]];
  const c = center2(points);
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (const [x, y] of c) {
    sxx += x * x;
    syy += y * y;
    sxy += x * y;
  }
  const n = points.length;
  return [
    [sxx / n, sxy / n],
    [sxy / n, syy / n],
  ];
}

/**
 * Eigen-decomposition of a symmetric 2×2 matrix.
 * Returns eigenvalues sorted descending and the matching unit eigenvectors.
 */
export function eig2Symmetric(m: Mat2): {
  values: [number, number];
  vectors: [Vec2, Vec2];
} {
  const [l1raw, l2raw] = eigenvalues2(m);
  const lambdas: [number, number] =
    l1raw >= l2raw ? [l1raw, l2raw] : [l2raw, l1raw];

  const a = m[0][0];
  const b = m[0][1];
  const c = m[1][1];

  function eigvec(lam: number): Vec2 {
    // (M − λI) v = 0 → row [a−λ, b] gives v ∝ (b, λ−a) when b ≠ 0.
    // Otherwise the matrix is diagonal and the axis depends on which entry equals λ.
    if (Math.abs(b) > 1e-12) {
      const v: Vec2 = [b, lam - a];
      const n = Math.hypot(v[0], v[1]) || 1;
      return [v[0] / n, v[1] / n];
    }
    return Math.abs(a - lam) < Math.abs(c - lam) ? [1, 0] : [0, 1];
  }

  return {
    values: lambdas,
    vectors: [eigvec(lambdas[0]), eigvec(lambdas[1])],
  };
}

// ----------------------------------------------------------------------------
// 3D helpers (used by PointCloud3Dto2D)
// ----------------------------------------------------------------------------

export function mean3(points: Vec3[]): Vec3 {
  if (points.length === 0) return [0, 0, 0];
  let sx = 0;
  let sy = 0;
  let sz = 0;
  for (const [x, y, z] of points) {
    sx += x;
    sy += y;
    sz += z;
  }
  const n = points.length;
  return [sx / n, sy / n, sz / n];
}

function center3(points: Vec3[]): Vec3[] {
  const m = mean3(points);
  return points.map(([x, y, z]) => [x - m[0], y - m[1], z - m[2]]);
}

type Mat3 = number[][];

/** 3×3 symmetric covariance from 3D points. */
export function covariance3(points: Vec3[]): Mat3 {
  const c = center3(points);
  const m = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (const [x, y, z] of c) {
    m[0][0] += x * x;
    m[1][1] += y * y;
    m[2][2] += z * z;
    m[0][1] += x * y;
    m[0][2] += x * z;
    m[1][2] += y * z;
  }
  const n = points.length || 1;
  m[0][0] /= n;
  m[1][1] /= n;
  m[2][2] /= n;
  m[0][1] /= n;
  m[0][2] /= n;
  m[1][2] /= n;
  m[1][0] = m[0][1];
  m[2][0] = m[0][2];
  m[2][1] = m[1][2];
  return m;
}

/**
 * Symmetric eigendecomposition of a 3×3 (or n×n) matrix via Jacobi rotations.
 * Returns eigenvalues sorted descending and corresponding orthonormal eigenvectors
 * (each row of `vectors` is one eigenvector).
 */
export function jacobiEigen(
  matrix: number[][],
  maxSweeps = 50,
  tol = 1e-10
): { values: number[]; vectors: number[][] } {
  const n = matrix.length;
  // Copy matrix
  const a: number[][] = matrix.map((row) => row.slice());
  // Identity
  const v: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))
  );

  for (let sweep = 0; sweep < maxSweeps; sweep++) {
    // Off-diagonal sum of squares
    let off = 0;
    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) {
        off += a[p][q] * a[p][q];
      }
    }
    if (off < tol) break;

    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) {
        const apq = a[p][q];
        if (Math.abs(apq) < 1e-14) continue;
        const app = a[p][p];
        const aqq = a[q][q];
        const theta = (aqq - app) / (2 * apq);
        const t =
          theta >= 0
            ? 1 / (theta + Math.sqrt(1 + theta * theta))
            : 1 / (theta - Math.sqrt(1 + theta * theta));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = t * c;

        // Update diagonal
        a[p][p] = app - t * apq;
        a[q][q] = aqq + t * apq;
        a[p][q] = 0;
        a[q][p] = 0;
        // Update remaining rows/cols
        for (let r = 0; r < n; r++) {
          if (r !== p && r !== q) {
            const arp = a[r][p];
            const arq = a[r][q];
            a[r][p] = c * arp - s * arq;
            a[p][r] = a[r][p];
            a[r][q] = s * arp + c * arq;
            a[q][r] = a[r][q];
          }
        }
        // Accumulate rotation in V
        for (let r = 0; r < n; r++) {
          const vrp = v[r][p];
          const vrq = v[r][q];
          v[r][p] = c * vrp - s * vrq;
          v[r][q] = s * vrp + c * vrq;
        }
      }
    }
  }

  const values: number[] = [];
  for (let i = 0; i < n; i++) values.push(a[i][i]);

  // Sort descending and return eigenvectors as rows
  const order = values
    .map((val, i) => ({ val, i }))
    .sort((p, q) => q.val - p.val)
    .map((p) => p.i);

  const sortedValues = order.map((i) => values[i]);
  const sortedVectors = order.map((i) => v.map((row) => row[i])); // eigenvector i is column i of V

  return { values: sortedValues, vectors: sortedVectors };
}

// ----------------------------------------------------------------------------
// Tiny SVD via power iteration with deflation (for SVDImageDemo)
// ----------------------------------------------------------------------------

/** Multiply A · v where A is rows × cols and v has length cols. */
function matVec(A: number[][], v: number[]): number[] {
  const rows = A.length;
  const cols = A[0].length;
  const out = new Array(rows).fill(0);
  for (let i = 0; i < rows; i++) {
    let s = 0;
    for (let j = 0; j < cols; j++) s += A[i][j] * v[j];
    out[i] = s;
  }
  return out;
}

/** Multiply Aᵀ · u where A is rows × cols and u has length rows. */
function matVecT(A: number[][], u: number[]): number[] {
  const rows = A.length;
  const cols = A[0].length;
  const out = new Array(cols).fill(0);
  for (let j = 0; j < cols; j++) {
    let s = 0;
    for (let i = 0; i < rows; i++) s += A[i][j] * u[i];
    out[j] = s;
  }
  return out;
}

function norm(v: number[]): number {
  let s = 0;
  for (const x of v) s += x * x;
  return Math.sqrt(s);
}

function normalize(v: number[]): number[] {
  const n = norm(v) || 1;
  return v.map((x) => x / n);
}

/**
 * Compute the top-k SVD components of A via power iteration on AᵀA, with
 * deflation between components. Returns:
 *   U  — rows × k
 *   S  — length k
 *   Vt — k × cols (rows of Vᵀ; equivalently V's columns)
 *
 * For our small (e.g. 32×32) image use case this is plenty.
 */
export function svdTopK(
  matrix: number[][],
  k: number,
  iterations = 80
): { U: number[][]; S: number[]; Vt: number[][] } {
  const rows = matrix.length;
  const cols = matrix[0].length;
  // Working copy we'll deflate
  const A: number[][] = matrix.map((r) => r.slice());

  const U: number[][] = Array.from({ length: rows }, () => new Array(k).fill(0));
  const S: number[] = new Array(k).fill(0);
  const Vt: number[][] = Array.from({ length: k }, () => new Array(cols).fill(0));

  for (let comp = 0; comp < k; comp++) {
    // Initial vector
    let v = new Array(cols).fill(0).map(() => Math.random() - 0.5);
    v = normalize(v);

    for (let it = 0; it < iterations; it++) {
      // v ← AᵀA v, normalized
      const Av = matVec(A, v);
      v = normalize(matVecT(A, Av));
    }

    const Av = matVec(A, v);
    const sigma = norm(Av);
    if (sigma < 1e-10) {
      // Numerical stop — remaining singular values are effectively zero
      break;
    }
    const u = Av.map((x) => x / sigma);

    // Store
    for (let i = 0; i < rows; i++) U[i][comp] = u[i];
    S[comp] = sigma;
    for (let j = 0; j < cols; j++) Vt[comp][j] = v[j];

    // Deflate:  A ← A − σ u vᵀ
    for (let i = 0; i < rows; i++) {
      const ui = u[i];
      for (let j = 0; j < cols; j++) {
        A[i][j] -= sigma * ui * v[j];
      }
    }
  }

  return { U, S, Vt };
}

/**
 * Reconstruct a matrix from its rank-k SVD, A_k = U_k diag(S_k) Vᵀ_k.
 */
export function reconstructFromSvd(
  U: number[][],
  S: number[],
  Vt: number[][],
  k: number
): number[][] {
  const rows = U.length;
  const cols = Vt[0].length;
  const out: number[][] = Array.from({ length: rows }, () => new Array(cols).fill(0));
  const kk = Math.min(k, S.length);
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      let s = 0;
      for (let c = 0; c < kk; c++) {
        s += U[i][c] * S[c] * Vt[c][j];
      }
      out[i][j] = s;
    }
  }
  return out;
}

// ----------------------------------------------------------------------------
// Sample data generators
// ----------------------------------------------------------------------------

/** Simple Box-Muller normal sample. Used for synthetic clouds in demos. */
function gaussian(): number {
  const u = Math.max(1e-9, Math.random());
  const v = Math.max(1e-9, Math.random());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/**
 * Generate an elongated 3D cloud — Gaussian with prescribed std-devs along
 * the x/y/z axes, then rotated by the given Euler angles. Used to make a
 * visible cigar-shape for the 3D PCA demo.
 */
export function makeEllipsoidCloud(
  n: number,
  sigmas: Vec3,
  euler: Vec3 = [0.6, 0.4, 0.3]
): Vec3[] {
  const [sx, sy, sz] = sigmas;
  const [a, b, g] = euler;
  // Rotation = Rz(g) Ry(b) Rx(a)
  const ca = Math.cos(a),
    sa = Math.sin(a);
  const cb = Math.cos(b),
    sb = Math.sin(b);
  const cg = Math.cos(g),
    sg = Math.sin(g);
  const R: Mat3 = [
    [cg * cb, cg * sb * sa - sg * ca, cg * sb * ca + sg * sa],
    [sg * cb, sg * sb * sa + cg * ca, sg * sb * ca - cg * sa],
    [-sb, cb * sa, cb * ca],
  ];

  const out: Vec3[] = [];
  for (let i = 0; i < n; i++) {
    const x = sx * gaussian();
    const y = sy * gaussian();
    const z = sz * gaussian();
    out.push([
      R[0][0] * x + R[0][1] * y + R[0][2] * z,
      R[1][0] * x + R[1][1] * y + R[1][2] * z,
      R[2][0] * x + R[2][1] * y + R[2][2] * z,
    ]);
  }
  return out;
}

/**
 * Generate a small 32×32 grayscale image with values in [0, 1]. The image
 * is procedurally drawn — a few overlapping shapes — to give SVD something
 * with structure to compress.
 */
export function makeSampleImage(size = 32): number[][] {
  const img: number[][] = Array.from({ length: size }, () => new Array(size).fill(0));
  const cx = size / 2;
  const cy = size / 2;
  for (let i = 0; i < size; i++) {
    for (let j = 0; j < size; j++) {
      // Background gradient
      const bg = 0.15 + 0.25 * (j / size);
      // A bright disk slightly off-center
      const dx1 = j - cx + 1.5;
      const dy1 = i - cy - 2;
      const r1 = Math.sqrt(dx1 * dx1 + dy1 * dy1);
      const disk = Math.exp(-(r1 * r1) / (2 * 6 * 6));
      // A diagonal stripe
      const stripe = Math.exp(-Math.pow((i - j - 4) / 3.0, 2));
      // A dim ring
      const ring = Math.exp(-Math.pow((r1 - 11) / 1.6, 2)) * 0.5;
      img[i][j] = Math.min(1, bg + 0.7 * disk + 0.5 * stripe + ring * 0.6);
    }
  }
  return img;
}

/** Frobenius-norm reconstruction error ‖A − Â‖_F / ‖A‖_F (in [0, 1]). */
export function frobeniusError(A: number[][], Ahat: number[][]): number {
  let num = 0;
  let den = 0;
  for (let i = 0; i < A.length; i++) {
    for (let j = 0; j < A[0].length; j++) {
      const d = A[i][j] - Ahat[i][j];
      num += d * d;
      den += A[i][j] * A[i][j];
    }
  }
  return Math.sqrt(num / Math.max(1e-12, den));
}

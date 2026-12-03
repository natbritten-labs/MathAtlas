/**
 * The factorisations: Gram–Schmidt and QR, eigenvalues (symmetric and general), the singular value
 * decomposition, least squares, the pseudoinverse and power iteration.
 *
 * Written for clarity and for the small matrices the demos use (up to a few hundred entries a
 * side for the SVD of an image), not for speed. The tests check the defining identities on many
 * random matrices: QR = A with QᵀQ = I, A v = λ v, U Σ Vᵀ = A with orthonormal U and V.
 */

import {
  clone,
  cols,
  dot,
  fromColumns,
  identity,
  matMul,
  matVec,
  norm,
  rows,
  transpose,
  vScale,
  vSub,
  type Matrix,
  type Vec,
} from './dense';

// ---------------------------------------------------------------------------------------------
// Gram–Schmidt and QR

export interface GramSchmidtStep {
  /** Index of the input vector being processed. */
  index: number;
  /** The input vector. */
  input: Vec;
  /** Its projections onto each earlier orthonormal vector (coefficient and the projected vector). */
  projections: { onto: number; coefficient: number; vector: Vec }[];
  /** What is left after subtracting the projections. */
  remainder: Vec;
  /** The remainder scaled to length 1, or null when the input depended on earlier vectors. */
  unit: Vec | null;
}

/**
 * Classical Gram–Schmidt with one reorthogonalisation pass (so it stays accurate), recording each
 * vector's projections. A vector within `tol` of the span of the earlier ones gives unit = null and
 * is skipped in the basis.
 */
export function gramSchmidt(vectors: readonly Vec[], tol = 1e-9): { basis: Vec[]; steps: GramSchmidtStep[] } {
  const basis: Vec[] = [];
  const basisIndex: number[] = [];
  const steps: GramSchmidtStep[] = [];
  vectors.forEach((v, index) => {
    const projections = basis.map((q, k) => {
      const coefficient = dot(v, q);
      return { onto: basisIndex[k], coefficient, vector: vScale(q, coefficient) };
    });
    let r = projections.reduce((acc, p) => vSub(acc, p.vector), v.slice());
    for (const q of basis) r = vSub(r, vScale(q, dot(r, q)));
    const len = norm(r);
    const scale = Math.max(norm(v), 1);
    const unit = len > tol * scale ? vScale(r, 1 / len) : null;
    if (unit) {
      basis.push(unit);
      basisIndex.push(index);
    }
    steps.push({ index, input: v.slice(), projections, remainder: r, unit });
  });
  return { basis, steps };
}

/**
 * Householder QR of an m × n matrix: A = QR with Q (m × m) orthogonal and R (m × n) upper
 * triangular. Signs are fixed so R has a non-negative diagonal.
 */
export function qr(a: Matrix): { Q: Matrix; R: Matrix } {
  const m = rows(a);
  const n = cols(a);
  const R = clone(a);
  let Q = identity(m);
  for (let k = 0; k < Math.min(m - 1, n); k++) {
    const x = R.slice(k).map((r) => r[k]);
    const alpha = norm(x);
    if (alpha === 0) continue;
    const v = x.slice();
    v[0] += x[0] >= 0 ? alpha : -alpha;
    const vn = norm(v);
    if (vn === 0) continue;
    const u = v.map((t) => t / vn);
    for (let j = 0; j < n; j++) {
      let s = 0;
      for (let i = k; i < m; i++) s += u[i - k] * R[i][j];
      for (let i = k; i < m; i++) R[i][j] -= 2 * u[i - k] * s;
    }
    for (let i = 0; i < m; i++) {
      let s = 0;
      for (let l = k; l < m; l++) s += Q[i][l] * u[l - k];
      for (let l = k; l < m; l++) Q[i][l] -= 2 * s * u[l - k];
    }
  }
  // Make the diagonal of R non-negative.
  Q = clone(Q);
  for (let k = 0; k < Math.min(m, n); k++) {
    if (R[k][k] < 0) {
      for (let j = 0; j < n; j++) R[k][j] = -R[k][j];
      for (let i = 0; i < m; i++) Q[i][k] = -Q[i][k];
    }
  }
  for (let i = 0; i < m; i++) for (let j = 0; j < Math.min(i, n); j++) R[i][j] = 0;
  return { Q, R };
}

// ---------------------------------------------------------------------------------------------
// Eigenvalues

export interface Complex {
  re: number;
  im: number;
}

/** The characteristic polynomial det(λI − A), coefficients from λⁿ down to the constant (Faddeev–LeVerrier). */
export function charPoly(a: Matrix): number[] {
  const n = rows(a);
  const coeffs = [1];
  let M = zeros2(n);
  for (let k = 1; k <= n; k++) {
    const AM = matMul(a, M) as Matrix;
    M = AM.map((r, i) => r.map((x, j) => x + (i === j ? coeffs[k - 1] : 0)));
    const AMk = matMul(a, M) as Matrix;
    const c = -AMk.reduce((s, r, i) => s + r[i], 0) / k;
    coeffs.push(c);
  }
  return coeffs;
}

function zeros2(n: number): Matrix {
  return Array.from({ length: n }, () => new Array<number>(n).fill(0));
}

function cMul(a: Complex, b: Complex): Complex {
  return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
}

function cDiv(a: Complex, b: Complex): Complex {
  const d = b.re * b.re + b.im * b.im;
  return { re: (a.re * b.re + a.im * b.im) / d, im: (a.im * b.re - a.re * b.im) / d };
}

function cSub(a: Complex, b: Complex): Complex {
  return { re: a.re - b.re, im: a.im - b.im };
}

function horner(coeffs: number[], z: Complex): Complex {
  let r: Complex = { re: 0, im: 0 };
  for (const c of coeffs) r = { re: r.re * z.re - r.im * z.im + c, im: r.re * z.im + r.im * z.re };
  return r;
}

/**
 * All complex roots of a real polynomial (leading coefficient first, nonzero) by Durand–Kerner,
 * with near-real roots snapped to the real line and conjugate pairs made exact.
 */
export function polyRoots(coeffs: number[]): Complex[] {
  const lead = coeffs[0];
  const p = coeffs.map((c) => c / lead);
  const n = p.length - 1;
  if (n < 1) return [];
  if (n === 1) return [{ re: -p[1], im: 0 }];
  if (n === 2) {
    const [, b, c] = p;
    const disc = b * b - 4 * c;
    if (disc >= 0) {
      const s = Math.sqrt(disc);
      const r1 = b >= 0 ? (-b - s) / 2 : (-b + s) / 2;
      const r2 = r1 !== 0 ? c / r1 : -b - r1;
      return [{ re: r1, im: 0 }, { re: r2, im: 0 }].sort((x, y) => y.re - x.re);
    }
    const s = Math.sqrt(-disc) / 2;
    return [
      { re: -b / 2, im: s },
      { re: -b / 2, im: -s },
    ];
  }
  const bound = 1 + Math.max(...p.slice(1).map(Math.abs));
  let z: Complex[] = Array.from({ length: n }, (_, k) => {
    const t = (2 * Math.PI * k) / n + 0.4;
    return { re: 0.5 * bound * Math.cos(t), im: 0.5 * bound * Math.sin(t) };
  });
  for (let iter = 0; iter < 500; iter++) {
    let change = 0;
    z = z.map((zi, i) => {
      let den: Complex = { re: 1, im: 0 };
      z.forEach((zj, j) => {
        if (j !== i) den = cMul(den, cSub(zi, zj));
      });
      const delta = cDiv(horner(p, zi), den);
      change = Math.max(change, Math.hypot(delta.re, delta.im));
      return cSub(zi, delta);
    });
    if (change < 1e-14 * bound) break;
  }
  const scale = Math.max(1, ...z.map((r) => Math.hypot(r.re, r.im)));
  // A root of multiplicity k is only found to about (rounding)^(1/k): the copies scatter around it.
  // Their mean is accurate, so merge roots within 0.1% of the scale into copies of the mean (closer
  // distinct eigenvalues would be indistinguishable in the demos’ displays anyway).
  const used = new Array<boolean>(n).fill(false);
  const merged: Complex[] = [];
  for (let i = 0; i < n; i++) {
    if (used[i]) continue;
    const cluster = [i];
    used[i] = true;
    for (let j = i + 1; j < n; j++) {
      if (!used[j] && cluster.some((c) => Math.hypot(z[c].re - z[j].re, z[c].im - z[j].im) < 1e-3 * scale)) {
        cluster.push(j);
        used[j] = true;
      }
    }
    let root: Complex = {
      re: cluster.reduce((t, c) => t + z[c].re, 0) / cluster.length,
      im: cluster.reduce((t, c) => t + z[c].im, 0) / cluster.length,
    };
    if (cluster.length > 1) root = refineMultiple(p, root, cluster.length);
    for (let k = 0; k < cluster.length; k++) merged.push(root);
  }
  const out = merged.map((r) => (Math.abs(r.im) < 1e-7 * scale ? { re: r.re, im: 0 } : r));
  // Make conjugate pairs exact.
  for (const r of out) {
    if (r.im > 0) {
      const partner = out.find((s) => s.im < 0 && Math.abs(s.re - r.re) < 1e-6 * scale && Math.abs(s.im + r.im) < 1e-6 * scale);
      if (partner) {
        partner.re = r.re;
        partner.im = -r.im;
      }
    }
  }
  return out.sort((x, y) => y.re - x.re || y.im - x.im);
}

/** Coefficients of the derivative of a polynomial (leading coefficient first). */
function derivative(coeffs: number[]): number[] {
  const n = coeffs.length - 1;
  return coeffs.slice(0, n).map((c, i) => c * (n - i));
}

/**
 * A root of multiplicity k of p is a simple root of p's (k − 1)-th derivative: polish the cluster's
 * mean there by Newton's method, which converges fast where Durand–Kerner crawls.
 */
function refineMultiple(p: number[], start: Complex, k: number): Complex {
  let q = p;
  for (let i = 1; i < k; i++) q = derivative(q);
  const dq = derivative(q);
  let z = start;
  for (let iter = 0; iter < 60; iter++) {
    const f = horner(q, z);
    const d = horner(dq, z);
    if (d.re === 0 && d.im === 0) break;
    const step = cDiv(f, d);
    z = cSub(z, step);
    if (Math.hypot(step.re, step.im) < 1e-16 * Math.max(1, Math.hypot(z.re, z.im))) break;
  }
  return Math.hypot(z.re - start.re, z.im - start.im) < 1e-2 * Math.max(1, Math.hypot(start.re, start.im)) ? z : start;
}

/** Eigenvalues of a small square matrix (n ≤ 6 or so), real ones first in decreasing order, then complex pairs. */
export function eigenvalues(a: Matrix): Complex[] {
  if (rows(a) === 0) return [];
  if (rows(a) === 1) return [{ re: a[0][0], im: 0 }];
  const vals = polyRoots(charPoly(a));
  const real = vals.filter((v) => v.im === 0).sort((x, y) => y.re - x.re);
  const complex = vals.filter((v) => v.im !== 0).sort((x, y) => y.re - x.re || y.im - x.im);
  return [...real, ...complex];
}

/**
 * Cyclic Jacobi for a symmetric matrix: eigenvalues in decreasing order and orthonormal eigenvectors
 * as the columns of `vectors` (each column's largest entry made positive, for stable display).
 */
export function symmetricEigen(a: Matrix): { values: number[]; vectors: Matrix } {
  const n = rows(a);
  const A = clone(a);
  const V = identity(n);
  for (let sweep = 0; sweep < 100; sweep++) {
    let off = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] * A[i][j];
    const total = A.reduce((s, r) => r.reduce((t, x) => t + x * x, s), 0);
    if (off <= 1e-30 * Math.max(total, 1e-300)) break;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        if (A[p][q] === 0) continue;
        const theta = (A[q][q] - A[p][p]) / (2 * A[p][q]);
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < n; k++) {
          const akp = A[k][p];
          const akq = A[k][q];
          A[k][p] = c * akp - s * akq;
          A[k][q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = A[p][k];
          const aqk = A[q][k];
          A[p][k] = c * apk - s * aqk;
          A[q][k] = s * apk + c * aqk;
        }
        for (let k = 0; k < n; k++) {
          const vkp = V[k][p];
          const vkq = V[k][q];
          V[k][p] = c * vkp - s * vkq;
          V[k][q] = s * vkp + c * vkq;
        }
      }
    }
  }
  const order = Array.from({ length: n }, (_, i) => i).sort((i, j) => A[j][j] - A[i][i]);
  const values = order.map((i) => A[i][i]);
  const vecs = order.map((i) => {
    const v = V.map((r) => r[i]);
    let big = 0;
    for (let k = 1; k < n; k++) if (Math.abs(v[k]) > Math.abs(v[big]) + 1e-12) big = k;
    return v[big] < 0 ? v.map((x) => -x) : v;
  });
  return { values, vectors: fromColumns(vecs) };
}

// ---------------------------------------------------------------------------------------------
// The singular value decomposition

export interface SVD {
  /** m × k with orthonormal columns (k = min(m, n)). */
  U: Matrix;
  /** k singular values, decreasing, non-negative. */
  S: number[];
  /** n × k with orthonormal columns. */
  V: Matrix;
}

/**
 * Thin SVD, A = U diag(S) Vᵀ, by one-sided Jacobi (Hestenes): rotate pairs of columns until they
 * are orthogonal; the column lengths are the singular values. Accurate even for tiny singular
 * values. Columns of U for zero singular values are completed to an orthonormal set.
 */
export function svd(a: Matrix): SVD {
  const m = rows(a);
  const n = cols(a);
  if (m < n) {
    const t = svd(transpose(a));
    return { U: t.V, S: t.S, V: t.U };
  }
  const W = clone(a);
  const V = identity(n);
  for (let sweep = 0; sweep < 60; sweep++) {
    let rotated = false;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        let alpha = 0;
        let beta = 0;
        let gamma = 0;
        for (let i = 0; i < m; i++) {
          alpha += W[i][p] * W[i][p];
          beta += W[i][q] * W[i][q];
          gamma += W[i][p] * W[i][q];
        }
        if (Math.abs(gamma) <= 1e-15 * Math.sqrt(alpha * beta) || gamma === 0) continue;
        rotated = true;
        const zeta = (beta - alpha) / (2 * gamma);
        const t = Math.sign(zeta || 1) / (Math.abs(zeta) + Math.sqrt(1 + zeta * zeta));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = c * t;
        for (let i = 0; i < m; i++) {
          const wp = W[i][p];
          const wq = W[i][q];
          W[i][p] = c * wp - s * wq;
          W[i][q] = s * wp + c * wq;
        }
        for (let i = 0; i < n; i++) {
          const vp = V[i][p];
          const vq = V[i][q];
          V[i][p] = c * vp - s * vq;
          V[i][q] = s * vp + c * vq;
        }
      }
    }
    if (!rotated) break;
  }
  const sing = Array.from({ length: n }, (_, j) => norm(W.map((r) => r[j])));
  const order = Array.from({ length: n }, (_, j) => j).sort((i, j) => sing[j] - sing[i]);
  const S = order.map((j) => sing[j]);
  const smax = S[0] ?? 0;
  const Ucols: Vec[] = [];
  const Vcols: Vec[] = [];
  order.forEach((j, k) => {
    Vcols.push(V.map((r) => r[j]));
    if (S[k] > 1e-13 * Math.max(smax, 1e-300)) Ucols.push(W.map((r) => r[j] / S[k]));
    else Ucols.push(new Array<number>(m).fill(0));
  });
  // Complete U's columns for zero singular values with an orthonormal set.
  for (let k = 0; k < n; k++) {
    if (norm(Ucols[k]) > 0.5) continue;
    for (let e = 0; e < m; e++) {
      let v: Vec = new Array<number>(m).fill(0);
      v[e] = 1;
      for (let l = 0; l < n; l++) if (l !== k && norm(Ucols[l]) > 0.5) v = vSub(v, vScale(Ucols[l], dot(v, Ucols[l])));
      const len = norm(v);
      if (len > 1e-6) {
        Ucols[k] = vScale(v, 1 / len);
        break;
      }
    }
  }
  // Sign convention: the largest entry of each right singular vector is positive.
  for (let k = 0; k < n; k++) {
    const v = Vcols[k];
    let big = 0;
    for (let i = 1; i < n; i++) if (Math.abs(v[i]) > Math.abs(v[big]) + 1e-12) big = i;
    if (v[big] < 0) {
      Vcols[k] = v.map((x) => -x);
      Ucols[k] = Ucols[k].map((x) => -x);
    }
  }
  return { U: fromColumns(Ucols), S, V: fromColumns(Vcols) };
}

/** The best rank-k approximation U_k Σ_k V_kᵀ (Eckart–Young). */
export function lowRank(d: SVD, k: number): Matrix {
  const m = rows(d.U);
  const n = rows(d.V);
  const out = zeros2rect(m, n);
  for (let l = 0; l < Math.min(k, d.S.length); l++) {
    const s = d.S[l];
    if (s === 0) continue;
    for (let i = 0; i < m; i++) {
      const u = d.U[i][l] * s;
      if (u === 0) continue;
      for (let j = 0; j < n; j++) out[i][j] += u * d.V[j][l];
    }
  }
  return out;
}

function zeros2rect(m: number, n: number): Matrix {
  return Array.from({ length: m }, () => new Array<number>(n).fill(0));
}

/** Numerical rank: singular values above tol × the largest (or above tol when all are small). */
export function numericalRank(a: Matrix, tol = 1e-10): number {
  const { S } = svd(a);
  const smax = S[0] ?? 0;
  return S.filter((s) => s > tol * Math.max(smax, 1)).length;
}

/** The 2-norm condition number σ_max / σ_min, or Infinity for a singular matrix. */
export function conditionNumber(a: Matrix): number {
  const { S } = svd(a);
  const smin = S[S.length - 1];
  return smin === 0 || smin < 1e-300 ? Infinity : S[0] / smin;
}

/** The Moore–Penrose pseudoinverse, dropping singular values below tol × the largest. */
export function pseudoinverse(a: Matrix, tol = 1e-12): Matrix {
  const d = svd(a);
  const smax = d.S[0] ?? 0;
  const m = rows(a);
  const n = cols(a);
  const out = zeros2rect(n, m);
  d.S.forEach((s, l) => {
    if (s <= tol * Math.max(smax, 1e-300)) return;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) out[i][j] += (d.V[i][l] * d.U[j][l]) / s;
  });
  return out;
}

// ---------------------------------------------------------------------------------------------
// Least squares and power iteration

export interface LeastSquares {
  /** The minimising coefficients (the minimum-norm one when A has dependent columns). */
  x: Vec;
  /** The fitted values A x: the projection of b onto the column space. */
  fitted: Vec;
  /** b − A x, orthogonal to every column of A. */
  residual: Vec;
  /** |b − A x|². */
  sse: number;
}

/** Minimise |A x − b| (by the pseudoinverse, so it also works when columns are dependent). */
export function leastSquares(a: Matrix, b: Vec): LeastSquares {
  const x = matVec(pseudoinverse(a), b) as Vec;
  const fitted = matVec(a, x) as Vec;
  const residual = vSub(b, fitted);
  return { x, fitted, residual, sse: dot(residual, residual) };
}

export interface PowerStep {
  vector: Vec;
  /** The Rayleigh quotient vᵀAv / vᵀv at this step: the eigenvalue estimate. */
  estimate: number;
}

/**
 * Power iteration from x0: repeatedly multiply by A and rescale (to unit length, or to sum 1 with
 * `normaliseSum` for probability vectors). Returns every iterate including the start.
 */
export function powerIteration(a: Matrix, x0: Vec, steps: number, normaliseSum = false): PowerStep[] {
  const rescale = (v: Vec): Vec => {
    if (normaliseSum) {
      const s = v.reduce((t, x) => t + x, 0);
      return Math.abs(s) < 1e-300 ? v : v.map((x) => x / s);
    }
    const len = norm(v);
    return len < 1e-300 ? v : v.map((x) => x / len);
  };
  const rayleigh = (v: Vec) => {
    const av = matVec(a, v) as Vec;
    const vv = dot(v, v);
    return vv < 1e-300 ? 0 : dot(v, av) / vv;
  };
  let v = rescale(x0.slice());
  const out: PowerStep[] = [{ vector: v, estimate: rayleigh(v) }];
  for (let k = 0; k < steps; k++) {
    v = rescale(matVec(a, v) as Vec);
    out.push({ vector: v, estimate: rayleigh(v) });
  }
  return out;
}

/** A basis of the null space of A − λI computed numerically (right singular vectors with σ ≈ 0). */
export function eigenvectorsFor(a: Matrix, lambda: number, tol = 1e-7): Vec[] {
  const n = rows(a);
  const shifted = a.map((r, i) => r.map((x, j) => x - (i === j ? lambda : 0)));
  const d = svd(shifted);
  const scale = Math.max(1, ...a.flat().map(Math.abs));
  const out: Vec[] = [];
  d.S.forEach((s, k) => {
    if (s <= tol * scale) out.push(d.V.map((r) => r[k]));
  });
  if (out.length === 0 && n > 0) {
    // Fall back to the smallest singular vector (λ slightly off from rounding).
    const k = d.S.length - 1;
    if (d.S[k] <= 1e-4 * scale) out.push(d.V.map((r) => r[k]));
  }
  return out;
}


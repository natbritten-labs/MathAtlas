/**
 * Small dense linear algebra for the Machine Learning module: least squares by Householder QR
 * (with ridge and minimum-norm variants), symmetric eigendecomposition by Jacobi rotations, and
 * a few vector helpers. Matrices are arrays of rows. Sizes here are at most a few hundred, so
 * clarity wins over speed.
 */

export type Matrix = number[][];

export function dot(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

function norm(a: ArrayLike<number>): number {
  return Math.sqrt(dot(a, a));
}

export function transpose(A: Matrix): Matrix {
  if (A.length === 0) return [];
  return A[0].map((_, j) => A.map((row) => row[j]));
}

export function matVec(A: Matrix, x: ArrayLike<number>): number[] {
  return A.map((row) => dot(row, x));
}

/**
 * Least squares by Householder QR: the w minimising |Xw − y|² + λ|w|². Ridge (λ > 0) is solved by
 * stacking √λ·I under X. When there are more columns than rows and λ = 0, the problem has many
 * exact solutions and the one of smallest norm is returned (QR of Xᵀ). Returns null if X is
 * empty or rank-deficient beyond repair.
 */
export function leastSquares(X: Matrix, y: readonly number[], lambda = 0): number[] | null {
  const n = X.length;
  if (n === 0) return null;
  const p = X[0].length;
  if (p === 0) return [];
  if (lambda > 0) {
    const s = Math.sqrt(lambda);
    const Xa = X.map((r) => r.slice());
    const ya = y.slice();
    for (let j = 0; j < p; j++) {
      const row = new Array(p).fill(0);
      row[j] = s;
      Xa.push(row);
      ya.push(0);
    }
    return qrSolve(Xa, ya);
  }
  if (p > n) return minNormSolve(X, y);
  return qrSolve(X, y);
}

/** Householder QR of A (m × p, m ≥ p), applied to b; back-substitution for the least-squares solution. */
function qrSolve(A0: Matrix, b0: readonly number[]): number[] | null {
  const m = A0.length;
  const p = A0[0].length;
  const A = A0.map((r) => r.slice());
  const b = b0.slice();
  let scale = 0;
  for (const r of A) for (const v of r) scale = Math.max(scale, Math.abs(v));
  const tol = 1e-12 * Math.max(1, scale) * Math.max(m, p);
  for (let k = 0; k < p; k++) {
    let s = 0;
    for (let i = k; i < m; i++) s += A[i][k] * A[i][k];
    const alpha = -Math.sign(A[k][k] || 1) * Math.sqrt(s);
    const v = new Array(m).fill(0);
    for (let i = k; i < m; i++) v[i] = A[i][k];
    v[k] -= alpha;
    let vv = 0;
    for (let i = k; i < m; i++) vv += v[i] * v[i];
    if (vv < 1e-300) continue;
    for (let j = k; j < p; j++) {
      let d = 0;
      for (let i = k; i < m; i++) d += v[i] * A[i][j];
      const f = (2 * d) / vv;
      for (let i = k; i < m; i++) A[i][j] -= f * v[i];
    }
    let d = 0;
    for (let i = k; i < m; i++) d += v[i] * b[i];
    const f = (2 * d) / vv;
    for (let i = k; i < m; i++) b[i] -= f * v[i];
  }
  const w = new Array(p).fill(0);
  for (let k = p - 1; k >= 0; k--) {
    if (Math.abs(A[k][k]) < tol) return null;
    let s = b[k];
    for (let j = k + 1; j < p; j++) s -= A[k][j] * w[j];
    w[k] = s / A[k][k];
  }
  return w;
}

/**
 * The minimum-norm solution of Xw = y when X (n × p) has n < p and full row rank:
 * w = Xᵀ(XXᵀ)⁻¹y, computed stably as w = Q R⁻ᵀ y from Xᵀ = QR.
 */
function minNormSolve(X: Matrix, y: readonly number[]): number[] | null {
  // Gram–Schmidt with reorthogonalisation on the rows of X (the columns of Xᵀ).
  const n = X.length;
  const p = X[0].length;
  const Q: number[][] = [];
  const R: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  let scale = 0;
  for (const r of X) scale = Math.max(scale, norm(r));
  for (let k = 0; k < n; k++) {
    const v = X[k].slice();
    for (let pass = 0; pass < 2; pass++) {
      for (let j = 0; j < Q.length; j++) {
        const c = dot(Q[j], v);
        R[j][k] += c;
        for (let i = 0; i < p; i++) v[i] -= c * Q[j][i];
      }
    }
    const nv = norm(v);
    if (nv < 1e-10 * Math.max(1, scale)) return null;
    R[k][k] = nv;
    Q.push(v.map((x) => x / nv));
  }
  // Solve Rᵀ z = y (Rᵀ lower triangular), then w = Qᵀ-columns · z.
  const z = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    let s = y[i];
    for (let j = 0; j < i; j++) s -= R[j][i] * z[j];
    z[i] = s / R[i][i];
  }
  const w = new Array(p).fill(0);
  for (let k = 0; k < n; k++) for (let i = 0; i < p; i++) w[i] += z[k] * Q[k][i];
  return w;
}

/**
 * Eigenvalues and eigenvectors of a symmetric matrix by cyclic Jacobi rotations, sorted by
 * decreasing eigenvalue. vectors[k] is the unit eigenvector for values[k].
 */
export function symmetricEigen(M: Matrix, maxSweeps = 60): { values: number[]; vectors: number[][] } {
  const n = M.length;
  const a = M.map((r) => r.slice());
  const V: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  let total = 0;
  for (const r of a) for (const v of r) total += v * v;
  for (let sweep = 0; sweep < maxSweeps; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += a[p][q] * a[p][q];
    if (off <= 1e-26 * Math.max(total, 1e-300)) break;
    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) {
        const apq = a[p][q];
        if (apq === 0) continue;
        const theta = (a[q][q] - a[p][p]) / (2 * apq);
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < n; k++) {
          const akp = a[k][p];
          const akq = a[k][q];
          a[k][p] = c * akp - s * akq;
          a[k][q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = a[p][k];
          const aqk = a[q][k];
          a[p][k] = c * apk - s * aqk;
          a[q][k] = s * apk + c * aqk;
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
  const order = a.map((_, i) => i).sort((i, j) => a[j][j] - a[i][i]);
  return { values: order.map((i) => a[i][i]), vectors: order.map((i) => V.map((row) => row[i])) };
}

/**
 * The pseudoinverse solution X⁺y: the least-squares solution of smallest norm, even when X is
 * rank-deficient. Computed from the eigendecomposition of the smaller of XᵀX and XXᵀ, treating
 * eigenvalues below rcond × the largest as zero.
 */
export function pseudoInverseSolve(X: Matrix, y: readonly number[], rcond = 1e-10): number[] {
  const n = X.length;
  const p = X[0]?.length ?? 0;
  if (n === 0 || p === 0) return new Array(p).fill(0);
  if (p <= n) {
    const G = Array.from({ length: p }, (_, i) => Array.from({ length: p }, (_, j) => X.reduce((s, r) => s + r[i] * r[j], 0)));
    const Xty = Array.from({ length: p }, (_, i) => X.reduce((s, r, k) => s + r[i] * y[k], 0));
    const { values, vectors } = symmetricEigen(G);
    const cut = rcond * Math.max(values[0], 0);
    const w = new Array(p).fill(0);
    values.forEach((lam, k) => {
      if (lam <= cut || lam <= 0) return;
      const c = dot(vectors[k], Xty) / lam;
      for (let i = 0; i < p; i++) w[i] += c * vectors[k][i];
    });
    return w;
  }
  const K = X.map((a) => X.map((b) => dot(a, b)));
  const { values, vectors } = symmetricEigen(K);
  const cut = rcond * Math.max(values[0], 0);
  const z = new Array(n).fill(0);
  values.forEach((lam, k) => {
    if (lam <= cut || lam <= 0) return;
    const c = dot(vectors[k], y) / lam;
    for (let i = 0; i < n; i++) z[i] += c * vectors[k][i];
  });
  const w = new Array(p).fill(0);
  X.forEach((row, i) => row.forEach((v, j) => (w[j] += z[i] * v)));
  return w;
}

/**
 * Linear regression as orthogonal projection.
 *
 * The geometric picture: y is a vector in R^n, the design matrix X has columns
 * that span a subspace (the column space) of R^n. Least squares finds the
 * projection of y onto that subspace — the closest point in the column space.
 * The fitted ŷ = X β̂ is that projection; the residual r = y − ŷ is orthogonal
 * to every column of X.
 *
 * The normal equations Xᵀ X β = Xᵀ y enforce exactly that orthogonality:
 *   Xᵀ (y − X β) = 0  ⇔  Xᵀ y = Xᵀ X β.
 *
 * Ridge regression replaces Xᵀ X with Xᵀ X + λ I, shrinking coefficients
 * toward zero. Geometrically this is projection with a soft constraint —
 * not the exact closest point, but the closest point with a penalty on size.
 */

type Matrix = number[][];
type Vector = number[];

// -- Tiny matrix utilities (no external dependency) -------------------------

function transpose(A: Matrix): Matrix {
  const rows = A.length;
  const cols = A[0]?.length ?? 0;
  const T: Matrix = Array.from({ length: cols }, () => new Array(rows).fill(0));
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      T[j][i] = A[i][j];
    }
  }
  return T;
}

function matMul(A: Matrix, B: Matrix): Matrix {
  const m = A.length;
  const k = A[0]?.length ?? 0;
  const n = B[0]?.length ?? 0;
  const C: Matrix = Array.from({ length: m }, () => new Array(n).fill(0));
  for (let i = 0; i < m; i++) {
    for (let p = 0; p < k; p++) {
      const aip = A[i][p];
      if (aip === 0) continue;
      for (let j = 0; j < n; j++) {
        C[i][j] += aip * B[p][j];
      }
    }
  }
  return C;
}

function matVec(A: Matrix, x: Vector): Vector {
  const m = A.length;
  const n = A[0]?.length ?? 0;
  const out: Vector = new Array(m).fill(0);
  for (let i = 0; i < m; i++) {
    let s = 0;
    for (let j = 0; j < n; j++) s += A[i][j] * x[j];
    out[i] = s;
  }
  return out;
}

/**
 * Solve a square linear system A x = b using Gaussian elimination with partial
 * pivoting. Mutates copies of A and b; returns the solution vector. For ill-
 * conditioned systems, we add a tiny ridge to the diagonal as a safety net.
 */
function solveLinearSystem(A: Matrix, b: Vector): Vector {
  const n = A.length;
  // Augmented matrix
  const M: Matrix = A.map((row, i) => [...row, b[i]]);

  for (let k = 0; k < n; k++) {
    // Partial pivot: pick the row with largest |M[i][k]|, swap into row k
    let pivot = k;
    let pivotMag = Math.abs(M[k][k]);
    for (let i = k + 1; i < n; i++) {
      const mag = Math.abs(M[i][k]);
      if (mag > pivotMag) {
        pivotMag = mag;
        pivot = i;
      }
    }
    if (pivot !== k) {
      const tmp = M[k];
      M[k] = M[pivot];
      M[pivot] = tmp;
    }
    if (Math.abs(M[k][k]) < 1e-12) {
      // Add a tiny ridge to avoid divide-by-zero on a singular system
      M[k][k] += 1e-10;
    }
    const pivotVal = M[k][k];
    for (let i = k + 1; i < n; i++) {
      const factor = M[i][k] / pivotVal;
      if (factor === 0) continue;
      for (let j = k; j <= n; j++) {
        M[i][j] -= factor * M[k][j];
      }
    }
  }

  // Back-substitute
  const x: Vector = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = M[i][n];
    for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j];
    x[i] = s / M[i][i];
  }
  return x;
}

// -- Ordinary least squares -------------------------------------------------

/**
 * Solve the normal equations  Xᵀ X β = Xᵀ y  for β.
 * X is n-by-p (rows are samples, columns are features); y is length n.
 */
function leastSquaresSolve(X: Matrix, y: Vector): Vector {
  const Xt = transpose(X);
  const XtX = matMul(Xt, X);
  const Xty = matVec(Xt, y);
  return solveLinearSystem(XtX, Xty);
}

/**
 * Solve the ridge-regularized normal equations
 *    (Xᵀ X + λ I) β = Xᵀ y
 * for β. Setting λ = 0 recovers OLS.
 */
export function ridgeSolve(X: Matrix, y: Vector, lambda: number): Vector {
  const Xt = transpose(X);
  const XtX = matMul(Xt, X);
  const p = XtX.length;
  for (let i = 0; i < p; i++) XtX[i][i] += lambda;
  const Xty = matVec(Xt, y);
  return solveLinearSystem(XtX, Xty);
}

// -- Convenience helpers for the demos --------------------------------------

/**
 * Simple linear regression on 2D scatter:  y = m x + b.
 * Returns slope, intercept, fitted ŷ values, and SSE.
 */
export function ols2D(
  points: Array<{ x: number; y: number }>
): { slope: number; intercept: number; yhat: number[]; sse: number } {
  if (points.length < 2) {
    return { slope: 0, intercept: 0, yhat: points.map(() => 0), sse: 0 };
  }
  const X: Matrix = points.map((p) => [1, p.x]);
  const y: Vector = points.map((p) => p.y);
  const beta = leastSquaresSolve(X, y);
  const intercept = beta[0];
  const slope = beta[1];
  const yhat = points.map((p) => intercept + slope * p.x);
  let sse = 0;
  for (let i = 0; i < points.length; i++) {
    const r = points[i].y - yhat[i];
    sse += r * r;
  }
  return { slope, intercept, yhat, sse };
}

/**
 * Build a polynomial design matrix of degree d for inputs x_i:
 *   row i = [1, x_i, x_i^2, ..., x_i^d].
 * Standardizing via x_i / xScale keeps high powers numerically tractable.
 */
export function polynomialDesign(
  xs: Vector,
  degree: number,
  xScale = 1
): Matrix {
  return xs.map((x) => {
    const row: Vector = [];
    let power = 1;
    const xn = x / xScale;
    for (let k = 0; k <= degree; k++) {
      row.push(power);
      power *= xn;
    }
    return row;
  });
}

/**
 * Evaluate a polynomial whose coefficients are given by `beta` at `x`.
 * Uses the same xScale that built the design matrix.
 */
export function evalPolynomial(beta: Vector, x: number, xScale = 1): number {
  const xn = x / xScale;
  let s = 0;
  let power = 1;
  for (let k = 0; k < beta.length; k++) {
    s += beta[k] * power;
    power *= xn;
  }
  return s;
}

// -- 3D projection geometry for the projection visualizer -------------------

export type V3 = [number, number, number];

function dot3(a: V3, b: V3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function add3(a: V3, b: V3): V3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function sub3(a: V3, b: V3): V3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function scale3(a: V3, s: number): V3 {
  return [a[0] * s, a[1] * s, a[2] * s];
}

function norm3(a: V3): number {
  return Math.sqrt(dot3(a, a));
}

function cross3(a: V3, b: V3): V3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

/**
 * Project the vector y onto the plane spanned by columns c1 and c2 of an
 * n=3 design matrix. Returns the projection ŷ, the residual r = y − ŷ,
 * the orthonormal basis (u1, u2) of the column space (Gram-Schmidt), and
 * the regression coefficients β = (c1·c1 c1·c2; c2·c1 c2·c2)^{-1} (Cᵀ y).
 *
 * Used by the 3D ProjectionVisualizer demo.
 */
export function projectOntoPlane3(
  c1: V3,
  c2: V3,
  y: V3
): {
  yhat: V3;
  residual: V3;
  beta: [number, number];
  basis: [V3, V3];
  normal: V3;
} {
  // Solve the 2x2 normal equations  CᵀC β = Cᵀy  exactly.
  const a = dot3(c1, c1);
  const b = dot3(c1, c2);
  const d = dot3(c2, c2);
  const e = dot3(c1, y);
  const f = dot3(c2, y);
  const det = a * d - b * b;
  let beta1 = 0;
  let beta2 = 0;
  if (Math.abs(det) > 1e-12) {
    beta1 = (d * e - b * f) / det;
    beta2 = (-b * e + a * f) / det;
  }
  const yhat = add3(scale3(c1, beta1), scale3(c2, beta2));
  const residual = sub3(y, yhat);

  // Gram-Schmidt for an orthonormal basis (used when drawing the plane)
  const n1 = norm3(c1) || 1;
  const u1 = scale3(c1, 1 / n1);
  const proj = scale3(u1, dot3(c2, u1));
  const w = sub3(c2, proj);
  const nw = norm3(w) || 1;
  const u2 = scale3(w, 1 / nw);
  const normal = cross3(u1, u2);
  const nn = norm3(normal) || 1;

  return {
    yhat,
    residual,
    beta: [beta1, beta2],
    basis: [u1, u2],
    normal: scale3(normal, 1 / nn),
  };
}

/**
 * Kernels & Feature Spaces — math library.
 *
 * A positive-definite kernel K(x, y) = ⟨φ(x), φ(y)⟩ is an inner product in some
 * implicit feature space. The kernel trick: any algorithm that touches inputs
 * only through inner products can be run in that high-dim feature space without
 * ever computing φ explicitly. Here we implement the three canonical kernels —
 * linear, polynomial, RBF — plus a small kernel-ridge classifier driven by a
 * self-contained Gauss-Jordan solver for n×n linear systems.
 */

export type Vec2D = [number, number];

export type KernelKind = 'linear' | 'poly' | 'rbf';

export interface KernelSpec {
  kind: KernelKind;
  /** Polynomial degree (used for kind = 'poly'). Typical: 2 or 3. */
  degree?: number;
  /** RBF bandwidth γ. K = exp(-γ‖x − y‖²). Larger γ = tighter Gaussians. */
  gamma?: number;
}

/**
 * Evaluate K(x, y) in 2D. We keep the implementation specialized to 2D inputs
 * because every demo on this page uses 2D points; generalizing is mechanical.
 */
function kernel(x: Vec2D, y: Vec2D, spec: KernelSpec): number {
  const dot = x[0] * y[0] + x[1] * y[1];
  switch (spec.kind) {
    case 'linear':
      return dot;
    case 'poly': {
      const d = spec.degree ?? 2;
      // (1 + xᵀy)^d — the inhomogeneous polynomial kernel
      return Math.pow(1 + dot, d);
    }
    case 'rbf': {
      const gamma = spec.gamma ?? 1;
      const dx = x[0] - y[0];
      const dy = x[1] - y[1];
      const r2 = dx * dx + dy * dy;
      return Math.exp(-gamma * r2);
    }
  }
}

/** Build the n×n Gram (kernel) matrix K_ij = K(xᵢ, xⱼ). */
export function gramMatrix(points: Vec2D[], spec: KernelSpec): number[][] {
  const n = points.length;
  const K: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      const v = kernel(points[i], points[j], spec);
      K[i][j] = v;
      K[j][i] = v;
    }
  }
  return K;
}

/**
 * Solve A x = b for small dense A (n < ~50) using Gauss-Jordan elimination
 * with partial pivoting. No external deps. Mutates internal copies of A and b;
 * the caller's matrices are untouched.
 *
 * Returns null if the matrix is numerically singular.
 */
function solveLinearSystem(A: number[][], b: number[]): number[] | null {
  const n = A.length;
  if (n === 0) return [];
  // Augmented matrix [A | b]
  const M: number[][] = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    // Partial pivot: find the largest |M[r][col]| for r >= col
    let pivot = col;
    let pivotVal = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(M[r][col]);
      if (v > pivotVal) {
        pivotVal = v;
        pivot = r;
      }
    }
    if (pivotVal < 1e-12) return null; // singular
    if (pivot !== col) {
      const tmp = M[col];
      M[col] = M[pivot];
      M[pivot] = tmp;
    }
    // Normalize the pivot row
    const piv = M[col][col];
    for (let c = col; c <= n; c++) M[col][c] /= piv;
    // Eliminate the pivot column in every other row
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      if (factor === 0) continue;
      for (let c = col; c <= n; c++) {
        M[r][c] -= factor * M[col][c];
      }
    }
  }

  return M.map((row) => row[n]);
}

/**
 * A kernel-ridge classifier: pick α ∈ R^n minimizing
 *     ‖K α − y‖² + λ αᵀ K α
 * which has the closed form α = (K + λI)⁻¹ y. With y ∈ {−1, +1}, the
 * decision function is f(x) = sign Σⱼ αⱼ K(x, xⱼ). Simpler than an SVM
 * (no QP), and for our small interactive datasets it gives visually clean
 * nonlinear decision boundaries.
 */
interface KernelRidgeModel {
  /** Training points */
  X: Vec2D[];
  /** Dual coefficients, one per training point */
  alpha: number[];
  /** Kernel used to fit and to evaluate */
  spec: KernelSpec;
}

export function trainKernelRidge(
  X: Vec2D[],
  y: number[],
  spec: KernelSpec,
  lambda = 0.1
): KernelRidgeModel | null {
  const n = X.length;
  const K = gramMatrix(X, spec);
  // Add the ridge term
  for (let i = 0; i < n; i++) K[i][i] += lambda;
  const alpha = solveLinearSystem(K, y);
  if (alpha === null) return null;
  return { X, alpha, spec };
}

/** Continuous decision-function value f(x). The boundary is f(x) = 0. */
export function predictRaw(model: KernelRidgeModel, x: Vec2D): number {
  let s = 0;
  for (let j = 0; j < model.X.length; j++) {
    s += model.alpha[j] * kernel(x, model.X[j], model.spec);
  }
  return s;
}

/* -------------------------------------------------------------------------- */
/*  Synthetic 2D datasets used across the demos                               */
/* -------------------------------------------------------------------------- */

export interface LabeledPoint {
  x: Vec2D;
  /** +1 (outer / class A) or −1 (inner / class B) */
  y: number;
}

/**
 * Concentric circles: a small inner blob (label −1) inside a larger ring
 * (label +1). Linearly inseparable in 2D, trivially separable after lifting
 * to (x, y, x² + y²).
 */
export function concentricCircles(
  nPerClass = 30,
  innerRadius = 0.6,
  outerRadius = 1.6,
  noise = 0.08,
  seed = 1
): LabeledPoint[] {
  const rng = mulberry32(seed);
  const pts: LabeledPoint[] = [];
  for (let i = 0; i < nPerClass; i++) {
    const t = (i / nPerClass) * 2 * Math.PI + rng() * 0.05;
    const r = innerRadius + (rng() - 0.5) * noise * 2;
    pts.push({ x: [r * Math.cos(t), r * Math.sin(t)], y: -1 });
  }
  for (let i = 0; i < nPerClass; i++) {
    const t = (i / nPerClass) * 2 * Math.PI + rng() * 0.05;
    const r = outerRadius + (rng() - 0.5) * noise * 2;
    pts.push({ x: [r * Math.cos(t), r * Math.sin(t)], y: 1 });
  }
  return pts;
}

/** Two interlocking half-moons. The classic nonlinear toy. */
export function twoMoons(
  nPerClass = 30,
  noise = 0.12,
  seed = 7
): LabeledPoint[] {
  const rng = mulberry32(seed);
  const pts: LabeledPoint[] = [];
  for (let i = 0; i < nPerClass; i++) {
    const t = (i / nPerClass) * Math.PI;
    const x: Vec2D = [
      Math.cos(t) + (rng() - 0.5) * noise,
      Math.sin(t) + (rng() - 0.5) * noise,
    ];
    pts.push({ x, y: 1 });
  }
  for (let i = 0; i < nPerClass; i++) {
    const t = (i / nPerClass) * Math.PI;
    const x: Vec2D = [
      1 - Math.cos(t) + (rng() - 0.5) * noise,
      0.5 - Math.sin(t) + (rng() - 0.5) * noise,
    ];
    pts.push({ x, y: -1 });
  }
  return pts;
}

/** Deterministic PRNG so demos are reproducible across reloads. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pretty kernel label, e.g. for control panels. */
export function describeKernel(spec: KernelSpec): string {
  switch (spec.kind) {
    case 'linear':
      return 'linear: K(x, y) = xᵀy';
    case 'poly':
      return `polynomial deg ${spec.degree ?? 2}: K(x, y) = (1 + xᵀy)^${spec.degree ?? 2}`;
    case 'rbf':
      return `RBF γ = ${(spec.gamma ?? 1).toFixed(2)}: K(x, y) = exp(−γ‖x − y‖²)`;
  }
}

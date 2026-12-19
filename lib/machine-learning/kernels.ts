/**
 * Kernels and support vector machines. A kernel k(a, b) is an inner product φ(a)·φ(b) in some
 * feature space, computed without ever building φ. The SVM (Boser, Guyon and Vapnik, 1992;
 * Cortes and Vapnik, 1995) finds the widest margin between two classes; it is trained here by
 * sequential minimal optimisation (Platt, 1998).
 */

export type Vec = readonly number[];

export type KernelKind = 'linear' | 'polynomial' | 'rbf' | 'sigmoid';

export interface KernelSpec {
  kind: KernelKind;
  degree?: number;
  gamma?: number;
}

const dotv = (a: Vec, b: Vec) => a.reduce((s, v, i) => s + v * b[i], 0);

export function kernel(spec: KernelSpec, a: Vec, b: Vec): number {
  switch (spec.kind) {
    case 'linear':
      return dotv(a, b);
    case 'polynomial':
      return (1 + dotv(a, b)) ** (spec.degree ?? 2);
    case 'rbf': {
      let d2 = 0;
      for (let i = 0; i < a.length; i++) d2 += (a[i] - b[i]) ** 2;
      return Math.exp(-(spec.gamma ?? 1) * d2);
    }
    case 'sigmoid':
      // tanh(a·b − 1): popular once, but not positive semidefinite, so not a true kernel.
      return Math.tanh(dotv(a, b) - 1);
  }
}

export function gramMatrix(spec: KernelSpec, pts: readonly Vec[]): number[][] {
  return pts.map((a) => pts.map((b) => kernel(spec, a, b)));
}

function factorial(n: number): number {
  let f = 1;
  for (let i = 2; i <= n; i++) f *= i;
  return f;
}

/**
 * The explicit feature map of the polynomial kernel (1 + a·b)^d for points in the plane: one
 * coordinate √(d!/(i! j! k!)) · x^j · y^k for every i + j + k = d. Then φ(a)·φ(b) = (1 + a·b)^d.
 */
export function polynomialFeatures(p: Vec, d: number): number[] {
  const out: number[] = [];
  for (let j = 0; j <= d; j++) {
    for (let k = 0; j + k <= d; k++) {
      const i = d - j - k;
      out.push(Math.sqrt(factorial(d) / (factorial(i) * factorial(j) * factorial(k))) * p[0] ** j * p[1] ** k);
    }
  }
  return out;
}

/** Number of monomials of degree at most d in n variables: C(n + d, d), the length of φ. */
export function polynomialFeatureCount(n: number, d: number): number {
  let c = 1;
  for (let i = 1; i <= d; i++) c = (c * (n + i)) / i;
  return Math.round(c);
}

export interface SvmModel {
  alpha: number[];
  b: number;
  points: Vec[];
  labels: number[];
  spec: KernelSpec;
  C: number;
  iterations: number;
}

/** The SVM's score Σ αᵢ yᵢ k(xᵢ, x) + b; its sign is the predicted class (±1). */
export function svmScore(m: SvmModel, x: Vec): number {
  let s = m.b;
  for (let i = 0; i < m.points.length; i++) if (m.alpha[i] > 0) s += m.alpha[i] * m.labels[i] * kernel(m.spec, m.points[i], x);
  return s;
}

/**
 * Train a soft-margin SVM with box constraint C by SMO. Labels must be ±1. Each step picks the
 * pair of multipliers that most violates the optimality conditions and solves for them exactly.
 */
export function trainSvm(points: readonly Vec[], labels: readonly number[], spec: KernelSpec, C: number, maxIter = 4000, tol = 1e-4): SvmModel {
  const n = points.length;
  const K = gramMatrix(spec, points);
  const alpha = new Array(n).fill(0);
  let b = 0;
  // Gradient of the dual objective, kept up to date: G_i = Σ_j α_j y_i y_j K_ij − 1.
  const G = new Array(n).fill(-1);
  let it = 0;
  const hasBoth = labels.some((y) => y > 0) && labels.some((y) => y < 0);
  for (; hasBoth && it < maxIter; it++) {
    // Working-set selection by maximal violating pair (Keerthi et al., as in LIBSVM).
    let i = -1;
    let gmax = -Infinity;
    let j = -1;
    let gmin = Infinity;
    for (let t = 0; t < n; t++) {
      const y = labels[t];
      const v = -y * G[t];
      const upOk = (y > 0 && alpha[t] < C) || (y < 0 && alpha[t] > 0);
      const lowOk = (y > 0 && alpha[t] > 0) || (y < 0 && alpha[t] < C);
      if (upOk && v > gmax) {
        gmax = v;
        i = t;
      }
      if (lowOk && v < gmin) {
        gmin = v;
        j = t;
      }
    }
    if (i < 0 || j < 0 || gmax - gmin < tol) break;
    const yi = labels[i];
    const yj = labels[j];
    const eta = Math.max(1e-12, K[i][i] + K[j][j] - 2 * K[i][j]);
    // Move along the feasible direction keeping Σ αᵢyᵢ = 0, then clip to the box.
    let delta = (gmax - gmin) / eta;
    const capI = yi > 0 ? C - alpha[i] : alpha[i];
    const capJ = yj > 0 ? alpha[j] : C - alpha[j];
    delta = Math.min(delta, capI, capJ);
    const di = yi * delta;
    const dj = -yj * delta;
    alpha[i] += di;
    alpha[j] += dj;
    for (let t = 0; t < n; t++) G[t] += labels[t] * (yi * K[t][i] * di + yj * K[t][j] * dj);
  }
  // Bias from the free support vectors (0 < α < C), or the midpoint of the bounds.
  let sum = 0;
  let count = 0;
  let ub = Infinity;
  let lb = -Infinity;
  for (let t = 0; t < n; t++) {
    const yG = labels[t] * G[t];
    if (alpha[t] > 1e-9 && alpha[t] < C - 1e-9) {
      sum -= yG;
      count++;
    } else {
      const atUpper = alpha[t] >= C - 1e-9;
      if ((labels[t] > 0) === atUpper) ub = Math.min(ub, -yG);
      else lb = Math.max(lb, -yG);
    }
  }
  b = count ? sum / count : Number.isFinite(ub) && Number.isFinite(lb) ? (ub + lb) / 2 : 0;
  for (let t = 0; t < n; t++) if (alpha[t] < 1e-9) alpha[t] = 0;
  return { alpha, b, points: points.map((p) => p.slice()), labels: labels.slice(), spec, C, iterations: it };
}

/** Indices of the support vectors (α > 0). */
export function supportVectors(m: SvmModel): number[] {
  return m.alpha.flatMap((a, i) => (a > 0 ? [i] : []));
}

/** For a linear SVM, the weight vector w = Σ αᵢyᵢxᵢ; the margin's half-width is 1/|w|. */
export function linearWeights(m: SvmModel): number[] {
  const w = new Array(m.points[0]?.length ?? 0).fill(0);
  m.points.forEach((p, i) => p.forEach((v, k) => (w[k] += m.alpha[i] * m.labels[i] * v)));
  return w;
}

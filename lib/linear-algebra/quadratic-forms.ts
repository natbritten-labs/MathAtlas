/**
 * Symmetric matrices, quadratic forms and normal modes, for the "Symmetric Matrices" lesson.
 *
 *  - spectral decompositions A = QΛQᵀ (any size, via Jacobi's method in `symmetricEigen`), with a
 *    2×2 version whose Q is a proper rotation, so it can be animated as "turn, stretch, turn back";
 *  - the ellipse that a 2×2 matrix makes of the unit circle (its axes come from the SVD);
 *  - three tests for definiteness that must agree: the signs of the eigenvalues, Sylvester's
 *    criterion (leading principal minors) and the Cholesky factorisation A = LLᵀ;
 *  - Sylvester's inertia (how many eigenvalues are positive, negative, zero);
 *  - a ball rolling on the surface z = xᵀAx, with friction;
 *  - a chain of n equal masses joined by n + 1 equal springs between two fixed walls: its stiffness
 *    matrix, its normal modes, and the exact motion x(t) = Σ cₖ cos(ωₖt) vₖ from rest.
 */
import { det, matMul, transpose, type Matrix, type Vec } from './dense';
import { svd, symmetricEigen } from './decompositions';

const scaleOf = (a: Matrix) => Math.max(0, ...a.flat().map(Math.abs));

/** Rounding dust relative to `scale` becomes exactly 0. */
const clean = (x: number, scale: number) => (Math.abs(x) <= 1e-12 * Math.max(scale, 1e-300) ? 0 : x);

/** The symmetric 2×2 matrix [[a, b], [b, c]]: a and c on the diagonal, b off it. */
export function sym2(a: number, b: number, c: number): Matrix {
  return [
    [a, b],
    [b, c],
  ];
}

/** Is A square and equal to its transpose (to a relative tolerance)? */
export function isSymmetric(a: Matrix, tol = 1e-12): boolean {
  const n = a.length;
  if (n === 0 || a.some((r) => r.length !== n)) return false;
  const s = Math.max(1, scaleOf(a));
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (Math.abs(a[i][j] - a[j][i]) > tol * s) return false;
  return true;
}

export interface Spectral {
  /** Eigenvalues, decreasing, with rounding dust set to 0. */
  values: number[];
  /** Orthonormal eigenvectors as the columns of Q, in the order of `values`. */
  Q: Matrix;
}

/** A = QΛQᵀ for a symmetric matrix (null if A is not symmetric). */
export function spectral(a: Matrix): Spectral | null {
  if (!isSymmetric(a, 1e-9)) return null;
  const { values, vectors } = symmetricEigen(a);
  const s = scaleOf(a);
  return { values: values.map((v) => clean(v, s)), Q: vectors };
}

/** QΛQᵀ, rebuilt from a spectral decomposition. */
export function rebuild(Q: Matrix, values: readonly number[]): Matrix {
  const QL = Q.map((row) => row.map((x, j) => x * values[j]));
  return matMul(QL, transpose(Q)) as Matrix;
}

export interface Spectral2 {
  /** λ₁ ≥ λ₂. */
  values: [number, number];
  /** Unit eigenvectors for λ₁ and λ₂; q₂ is q₁ turned a quarter turn anticlockwise. */
  q1: Vec;
  q2: Vec;
  /** Q = [q₁ q₂] is the rotation by this angle (radians, in (−π/2, π/2]). */
  angle: number;
  /** Q as a matrix (det Q = +1). */
  Q: Matrix;
}

/**
 * The spectral decomposition of [[a, b], [b, c]] with Q a rotation, so that A = QΛQᵀ reads "turn by
 * −θ, stretch along the axes, turn back by θ". When A = λI every direction is an eigenvector and Q = I.
 */
export function spectral2(a: number, b: number, c: number): Spectral2 {
  const sp = spectral(sym2(a, b, c)) as Spectral;
  let q1: Vec = [sp.Q[0][0], sp.Q[1][0]];
  // Keep q₁ in the right half-plane (or pointing up), so the turning angle lies in (−π/2, π/2].
  if (q1[0] < -1e-12 || (Math.abs(q1[0]) <= 1e-12 && q1[1] < 0)) q1 = [-q1[0], -q1[1]];
  const q2: Vec = [-q1[1], q1[0]];
  const angle = Math.atan2(q1[1], q1[0]);
  return {
    values: [sp.values[0], sp.values[1]],
    q1,
    q2,
    angle,
    Q: [
      [q1[0], q2[0]],
      [q1[1], q2[1]],
    ],
  };
}

/** The rotation of the plane by `theta` radians anticlockwise. */
function rot(theta: number): Matrix {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return [
    [c, -s],
    [s, c],
  ];
}

/**
 * The map applied after `progress` ∈ [0, 3] of the animation of A = QΛQᵀ: from 0 to 1 the plane turns
 * by −θ (Qᵀ), from 1 to 2 it is stretched along the axes from I to Λ, from 2 to 3 it turns back by θ (Q).
 * At 3 it is A itself. `ease` shapes each stage.
 */
export function spectralStage(sp: Spectral2, progress: number, ease: (t: number) => number = (t) => t): Matrix {
  const p = Math.max(0, Math.min(3, progress));
  const stage = Math.min(2, Math.floor(p));
  const t = ease(p - stage);
  const theta = sp.angle;
  if (stage === 0) return rot(-theta * t);
  const [l1, l2] = sp.values;
  const stretch: Matrix = stage === 1 ? [[1 + (l1 - 1) * t, 0], [0, 1 + (l2 - 1) * t]] : [[l1, 0], [0, l2]];
  const first = matMul(stretch, rot(-theta)) as Matrix;
  return stage === 1 ? first : (matMul(rot(theta * t), first) as Matrix);
}

export interface Ellipse {
  /** The semi-axes of the image of the unit circle: directions (unit) and lengths, longest first. */
  axes: [{ dir: Vec; length: number }, { dir: Vec; length: number }];
  /** π × (product of the semi-axes) = π |det A|. */
  area: number;
}

/**
 * The image of the unit circle under a 2×2 matrix: an ellipse (possibly flattened to a segment or a
 * point) whose semi-axes are σ₁u₁ and σ₂u₂ from the SVD A = UΣVᵀ. For a symmetric matrix these are
 * the eigenvectors, with lengths |λ₁| and |λ₂|.
 */
export function imageEllipse(a: Matrix): Ellipse {
  const { U, S } = svd(a);
  const s = scaleOf(a);
  const axis = (k: number) => {
    let dir: Vec = [U[0][k], U[1][k]];
    const len = Math.hypot(dir[0], dir[1]);
    dir = len > 1e-12 ? [dir[0] / len, dir[1] / len] : k === 0 ? [1, 0] : [0, 1];
    if (dir[0] < -1e-12 || (Math.abs(dir[0]) <= 1e-12 && dir[1] < 0)) dir = [-dir[0], -dir[1]];
    return { dir, length: clean(S[k], s) };
  };
  const a0 = axis(0);
  const a1 = axis(1);
  // If the first axis vanished too, keep the pair perpendicular.
  if (a1.length === 0 && a0.length === 0) a1.dir = [-a0.dir[1], a0.dir[0]];
  return { axes: [a0, a1], area: Math.PI * a0.length * a1.length };
}

/** xᵀAx. */
export function quadForm(a: Matrix, x: Vec): number {
  let s = 0;
  for (let i = 0; i < x.length; i++) for (let j = 0; j < x.length; j++) s += x[i] * a[i][j] * x[j];
  return s;
}

export type Definiteness =
  | 'positive definite'
  | 'positive semi-definite'
  | 'negative definite'
  | 'negative semi-definite'
  | 'indefinite'
  | 'zero';

/** Eigenvalues within this fraction of the largest are treated as zero. */
const ZERO_REL = 1e-9;

/** How many eigenvalues are positive, negative and zero (Sylvester's inertia). */
export function inertia(values: readonly number[]): { positive: number; negative: number; zero: number } {
  const big = Math.max(0, ...values.map(Math.abs));
  const tol = ZERO_REL * big;
  let positive = 0;
  let negative = 0;
  for (const v of values) {
    if (v > tol) positive++;
    else if (v < -tol) negative++;
  }
  return { positive, negative, zero: values.length - positive - negative };
}

/** The kind of the quadratic form xᵀAx, read from the signs of A's eigenvalues. */
export function classify(values: readonly number[]): Definiteness {
  const { positive, negative, zero } = inertia(values);
  const n = values.length;
  if (zero === n) return 'zero';
  if (positive > 0 && negative > 0) return 'indefinite';
  if (positive === n) return 'positive definite';
  if (negative === n) return 'negative definite';
  return positive > 0 ? 'positive semi-definite' : 'negative semi-definite';
}

/** The shape of the graph z = xᵀAx for a 2×2 form, in plain words. */
export function surfaceShape(kind: Definiteness): string {
  switch (kind) {
    case 'positive definite':
      return 'a bowl';
    case 'negative definite':
      return 'an upside-down bowl (a dome)';
    case 'indefinite':
      return 'a saddle';
    case 'positive semi-definite':
      return 'a trough';
    case 'negative semi-definite':
      return 'a ridge (an upside-down trough)';
    default:
      return 'flat';
  }
}

/** The leading principal minors det(A₁), det(A₂), …, det(Aₙ), where Aₖ is the top-left k × k block. */
export function leadingMinors(a: Matrix): number[] {
  const s = Math.max(1, scaleOf(a));
  return a.map((_, k) => {
    const block = a.slice(0, k + 1).map((r) => r.slice(0, k + 1));
    return clean(det(block), s ** (k + 1));
  });
}

/**
 * Sylvester's criterion: a symmetric matrix is positive definite exactly when every leading
 * principal minor is positive, and negative definite exactly when they alternate −, +, −, …
 * (Semi-definiteness cannot be read from the leading minors alone, so anything else is "neither".)
 */
export function sylvester(a: Matrix): 'positive definite' | 'negative definite' | 'neither' {
  const m = leadingMinors(a);
  if (m.every((x) => x > 0)) return 'positive definite';
  if (m.every((x, k) => (k % 2 === 0 ? x < 0 : x > 0))) return 'negative definite';
  return 'neither';
}

/**
 * The Cholesky factorisation A = LLᵀ with L lower triangular and a positive diagonal. Returns null
 * when A is not symmetric positive definite: some pivot under the square root is not positive.
 */
export function cholesky(a: Matrix): Matrix | null {
  if (!isSymmetric(a, 1e-9)) return null;
  const n = a.length;
  const s = Math.max(scaleOf(a), 1e-300);
  const L: Matrix = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let j = 0; j < n; j++) {
    let d = a[j][j];
    for (let k = 0; k < j; k++) d -= L[j][k] * L[j][k];
    if (!(d > 1e-12 * s)) return null;
    const ljj = Math.sqrt(d);
    L[j][j] = ljj;
    for (let i = j + 1; i < n; i++) {
      let t = a[i][j];
      for (let k = 0; k < j; k++) t -= L[i][k] * L[j][k];
      L[i][j] = t / ljj;
    }
  }
  return L;
}

// ---------------------------------------------------------------------------------------------
// A ball rolling on z = xᵀAx

export interface Ball {
  x: Vec;
  v: Vec;
}

/**
 * Advance a ball on the surface z = xᵀAx by `dt`: it accelerates down the slope, −∇(xᵀAx) = −2Ax,
 * with friction −γv (the "heavy ball" in the plane, ignoring the tilt of the surface). Semi-implicit
 * Euler, which keeps the energy honest. Positions are clamped to |x|, |y| ≤ `bound`; a ball at the
 * edge stops there.
 */
export function ballStep(a: Matrix, ball: Ball, dt: number, friction: number, bound = Infinity): Ball {
  const [x, y] = ball.x;
  const ax = -2 * (a[0][0] * x + a[0][1] * y) - friction * ball.v[0];
  const ay = -2 * (a[1][0] * x + a[1][1] * y) - friction * ball.v[1];
  let vx = ball.v[0] + ax * dt;
  let vy = ball.v[1] + ay * dt;
  let nx = x + vx * dt;
  let ny = y + vy * dt;
  if (Math.abs(nx) > bound) {
    nx = Math.sign(nx) * bound;
    vx = 0;
  }
  if (Math.abs(ny) > bound) {
    ny = Math.sign(ny) * bound;
    vy = 0;
  }
  return { x: [nx, ny], v: [vx, vy] };
}

/** Kinetic plus potential energy of the rolling ball (unit mass): ½|v|² + xᵀAx. */
export function ballEnergy(a: Matrix, ball: Ball): number {
  return 0.5 * (ball.v[0] ** 2 + ball.v[1] ** 2) + quadForm(a, ball.x);
}

// ---------------------------------------------------------------------------------------------
// A chain of masses and springs

/**
 * The stiffness matrix of n equal masses joined by n + 1 equal springs (stiffness k) to each other
 * and to two fixed walls: k times the tridiagonal matrix with 2 on the diagonal and −1 beside it.
 * Newton's law for the displacements x is m x″ = −K x.
 */
export function stiffnessMatrix(n: number, k = 1): Matrix {
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 2 * k : Math.abs(i - j) === 1 ? -k : 0)),
  );
}

/** The closed form for the chain: the eigenvalues of K/m are (k/m)(2 − 2cos(jπ/(n + 1))), j = 1 … n. */
export function chainEigenvalueExact(n: number, j: number, k = 1, m = 1): number {
  return (k / m) * (2 - 2 * Math.cos((j * Math.PI) / (n + 1)));
}

interface Mode {
  /** The eigenvalue ω² of K/m. */
  lambda: number;
  /** The angular frequency ω = √λ. */
  omega: number;
  /** The unit mode shape (an eigenvector of K), first entry positive. */
  shape: Vec;
}

export interface Chain {
  n: number;
  k: number;
  m: number;
  K: Matrix;
  /** Modes from the slowest (mode 1) to the fastest (mode n). */
  modes: Mode[];
}

/** The normal modes of the chain, computed from K by Jacobi's method. */
export function chainModes(n: number, k = 1, m = 1): Chain {
  const K = stiffnessMatrix(n, k);
  const { values, vectors } = symmetricEigen(K);
  const modes: Mode[] = values
    .map((v, i) => {
      const lambda = Math.max(0, v / m);
      let shape = vectors.map((r) => r[i]);
      if (shape[0] < 0) shape = shape.map((x) => -x);
      return { lambda, omega: Math.sqrt(lambda), shape: shape.map((x) => (Math.abs(x) < 1e-13 ? 0 : x)) };
    })
    .reverse();
  return { n, k, m, K, modes };
}

/** The amount of each mode in a displacement: cⱼ = vⱼ · x (the shapes are orthonormal). */
export function modeCoefficients(chain: Chain, x: Vec): number[] {
  return chain.modes.map((mode) => mode.shape.reduce((s, vi, i) => s + vi * x[i], 0));
}

/** The displacement x(t) = Σ cⱼ cos(ωⱼt) vⱼ of a chain released from rest with mode amounts c. */
export function chainPosition(chain: Chain, c: readonly number[], t: number): Vec {
  const x = new Array(chain.n).fill(0);
  chain.modes.forEach((mode, j) => {
    const amp = c[j] * Math.cos(mode.omega * t);
    for (let i = 0; i < chain.n; i++) x[i] += amp * mode.shape[i];
  });
  return x;
}

/** The velocity x′(t) = −Σ cⱼ ωⱼ sin(ωⱼt) vⱼ. */
export function chainVelocity(chain: Chain, c: readonly number[], t: number): Vec {
  const v = new Array(chain.n).fill(0);
  chain.modes.forEach((mode, j) => {
    const amp = -c[j] * mode.omega * Math.sin(mode.omega * t);
    for (let i = 0; i < chain.n; i++) v[i] += amp * mode.shape[i];
  });
  return v;
}

/** Total energy ½ m|x′|² + ½ xᵀKx. */
export function chainEnergy(chain: Chain, x: Vec, v: Vec): number {
  return 0.5 * chain.m * v.reduce((s, vi) => s + vi * vi, 0) + 0.5 * quadForm(chain.K, x);
}

/**
 * The energy in each mode, measured from the current state alone: for mode j, with qⱼ = vⱼ·x and
 * q′ⱼ = vⱼ·x′, it is ½ m q′ⱼ² + ½ m ωⱼ² qⱼ². These add up to the total, and each stays constant in time:
 * the modes never trade energy.
 */
export function modeEnergies(chain: Chain, x: Vec, v: Vec): number[] {
  return chain.modes.map((mode) => {
    let q = 0;
    let qd = 0;
    for (let i = 0; i < chain.n; i++) {
      q += mode.shape[i] * x[i];
      qd += mode.shape[i] * v[i];
    }
    return 0.5 * chain.m * (qd * qd + mode.lambda * q * q);
  });
}

/**
 * The principle of stationary action, for the lesson of the same name.
 *
 * Four parts:
 *  - the action of a path x(t) cut into short straight pieces, its gradient,
 *    descent towards a lower action, Newton's method for a stationary path,
 *    and a count of the directions in which that path is a maximum;
 *  - a Lagrangian engine: given L(q, q̇, t) as a function, the equations of
 *    motion by automatic differentiation, for any number of coordinates, with
 *    worked systems and the same systems by Newton's laws to check against;
 *  - sliding down wires: descent times, the cycloid, the tautochrone;
 *  - Fermat's principle for a path that crosses between two speeds.
 */
import { type Derivative, secondOrder } from './integrators';
import { findRoot } from './numerics';
import { type Vec2, vec2 } from './vec';

// ---------------------------------------------------------------------------
// 1. The action of a path
// ---------------------------------------------------------------------------

/** A potential energy V(x) in one dimension, with its first two derivatives. */
export interface Potential {
  V: (x: number) => number;
  slope: (x: number) => number;
  curvature: (x: number) => number;
}

export const freePotential: Potential = { V: () => 0, slope: () => 0, curvature: () => 0 };

/** Uniform gravity: V = m g x. */
export const gravityPotential = (m: number, g: number): Potential => ({
  V: (x) => m * g * x,
  slope: () => m * g,
  curvature: () => 0,
});

/** A spring at rest at the origin: V = ½ k x². */
export const springPotential = (k: number): Potential => ({
  V: (x) => 0.5 * k * x * x,
  slope: (x) => k * x,
  curvature: () => k,
});

/** Two wells at x = ±a separated by a barrier of height h: V = h (x²/a² − 1)². */
export const doubleWellPotential = (h: number, a: number): Potential => ({
  V: (x) => h * (x * x / (a * a) - 1) ** 2,
  slope: (x) => (4 * h * x * (x * x / (a * a) - 1)) / (a * a),
  curvature: (x) => (4 * h * ((3 * x * x) / (a * a) - 1)) / (a * a),
});

/** A path x(t), sampled at equal time steps `dt`, for a particle of mass `m` in a potential. */
export interface PathProblem {
  m: number;
  dt: number;
  potential: Potential;
}

export interface ActionParts {
  /** ∫T dt and ∫V dt. */
  kinetic: number;
  potential: number;
  /** ∫(T − V) dt. */
  action: number;
}

/**
 * The action of the path: each piece is straight, so its kinetic energy is
 * exact, and the potential energy is averaged over its two ends.
 */
export function pathAction(path: ArrayLike<number>, { m, dt, potential }: PathProblem): ActionParts {
  let kinetic = 0;
  let pot = 0;
  for (let i = 0; i + 1 < path.length; i++) {
    const v = (path[i + 1] - path[i]) / dt;
    kinetic += 0.5 * m * v * v * dt;
    pot += 0.5 * (potential.V(path[i]) + potential.V(path[i + 1])) * dt;
  }
  return { kinetic, potential: pot, action: kinetic - pot };
}

/**
 * ∂S/∂xᵢ for every point; zero at the two pinned ends. It equals
 * −(m a − F) dt, so it vanishes exactly where the path obeys F = ma.
 */
export function actionGradient(path: ArrayLike<number>, { m, dt, potential }: PathProblem): number[] {
  const out = new Array<number>(path.length).fill(0);
  for (let i = 1; i + 1 < path.length; i++) {
    out[i] = (m * (2 * path[i] - path[i - 1] - path[i + 1])) / dt - potential.slope(path[i]) * dt;
  }
  return out;
}

/** Solve a symmetric tridiagonal system with constant off-diagonal `off` on the interior points. */
function solveTridiagonal(diagonal: number[], off: number, rhs: number[]): number[] {
  const n = diagonal.length;
  const c = new Array<number>(n);
  const d = new Array<number>(n);
  let pivot = diagonal[0];
  c[0] = off / pivot;
  d[0] = rhs[0] / pivot;
  for (let i = 1; i < n; i++) {
    pivot = diagonal[i] - off * c[i - 1];
    c[i] = off / pivot;
    d[i] = (rhs[i] - off * d[i - 1]) / pivot;
  }
  for (let i = n - 2; i >= 0; i--) d[i] -= c[i] * d[i + 1];
  return d;
}

const largest = (values: ArrayLike<number>): number => {
  let max = 0;
  for (let i = 0; i < values.length; i++) max = Math.max(max, Math.abs(values[i]));
  return max;
};

/**
 * One step of gradient descent on the action. "Steepest" is measured with the
 * kinetic energy as the yardstick (the gradient is divided by the kinetic part
 * of the second derivative), so smooth paths stay smooth and rate = 1 solves a
 * free particle or uniform gravity in one step.
 */
export function descendAction(path: ArrayLike<number>, problem: PathProblem, rate: number): number[] {
  const gradient = actionGradient(path, problem);
  const n = path.length - 2;
  const stiffness = problem.m / problem.dt;
  const step = solveTridiagonal(new Array<number>(n).fill(2 * stiffness), -stiffness, gradient.slice(1, -1));
  return Array.from(path, (x, i) => (i === 0 || i === n + 1 ? x : x - rate * step[i - 1]));
}

/** The largest |m a − F| along the path, in newtons: how badly it breaks Newton's second law. */
export function worstMismatch(path: ArrayLike<number>, problem: PathProblem): number {
  return largest(actionGradient(path, problem)) / problem.dt;
}

export interface StationaryPath {
  path: number[];
  /** Whether the method arrived at a path with F = ma everywhere. */
  converged: boolean;
  /** How many independent wiggles lower the action: 0 for a minimum, more for a saddle. */
  index: number;
}

/**
 * A stationary path with the same ends as `start`. First goes downhill; if
 * that settles, Newton's method finishes the job. If the action falls without
 * limit, Newton's method is applied to `start` itself and finds the saddle.
 */
export function stationaryPath(start: ArrayLike<number>, problem: PathProblem): StationaryPath {
  const limit = 20 * (1 + largest(start));
  const scale = problem.m / problem.dt;
  let path = Array.from(start);
  for (let i = 0; i < 300 && largest(path) < limit; i++) path = descendAction(path, problem, 0.6);
  if (!(largest(path) < limit) || worstMismatch(path, problem) > 10) path = Array.from(start);
  let converged = false;
  for (let i = 0; i < 60; i++) {
    const gradient = actionGradient(path, problem);
    if (!(largest(gradient) > 1e-11 * scale * problem.dt)) {
      converged = Number.isFinite(largest(path));
      break;
    }
    const diagonal: number[] = [];
    for (let j = 1; j + 1 < path.length; j++) diagonal.push(2 * scale - problem.potential.curvature(path[j]) * problem.dt);
    const step = solveTridiagonal(diagonal, -scale, gradient.slice(1, -1));
    path = path.map((x, j) => (j === 0 || j === path.length - 1 ? x : x - step[j - 1]));
    if (largest(step) < 1e-12 * (1 + largest(path))) {
      converged = Number.isFinite(largest(path));
      break;
    }
  }
  return { path, converged, index: actionIndex(path, problem) };
}

/**
 * The number of independent directions in which the action curves downward at
 * this path (its Morse index): the negative pivots of the second derivative.
 */
export function actionIndex(path: ArrayLike<number>, { m, dt, potential }: PathProblem): number {
  const off = -m / dt;
  let pivot = 1;
  let negative = 0;
  for (let i = 1; i + 1 < path.length; i++) {
    const diagonal = (2 * m) / dt - potential.curvature(path[i]) * dt;
    pivot = i === 1 ? diagonal : diagonal - (off * off) / pivot;
    if (pivot < 0) negative++;
  }
  return negative;
}

/** The path moved by ε sin(nπt/T): a wiggle with n humps that leaves the ends alone. */
export function wigglePath(path: ArrayLike<number>, humps: number, epsilon: number): number[] {
  const last = path.length - 1;
  return Array.from(path, (x, i) => x + epsilon * Math.sin((humps * Math.PI * i) / last));
}

/** S(path + ε·wiggle) − S(path). */
export function wiggleChange(path: ArrayLike<number>, problem: PathProblem, humps: number, epsilon: number): number {
  return pathAction(wigglePath(path, humps, epsilon), problem).action - pathAction(path, problem).action;
}

/** n + 1 equal steps of the analytic path through x(0) = a and x(T) = b. */
export function exactPath(
  kind: 'free' | 'gravity' | 'spring',
  a: number,
  b: number,
  T: number,
  n: number,
  { g = 0, omega = 0 }: { g?: number; omega?: number } = {},
): number[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = (i / n) * T;
    if (kind === 'spring') return (a * Math.sin(omega * (T - t)) + b * Math.sin(omega * t)) / Math.sin(omega * T);
    const straight = a + ((b - a) * t) / T;
    return kind === 'gravity' ? straight + 0.5 * g * t * (T - t) : straight;
  });
}

/**
 * Smooth bumps for dragging a curve by handles. Handle j sits at knots[j]
 * (strictly between 0 and 1); row j of the result is the cubic spline that is
 * 1 there and 0 at every other handle and both ends, sampled at `samples`.
 * The end pieces are parabolas, so sums of the rows include every parabola
 * that is zero at both ends.
 */
export function handleBumps(knots: number[], samples: ArrayLike<number>): number[][] {
  const x = [0, ...knots, 1];
  const n = x.length - 1;
  const h = x.slice(1).map((v, i) => v - x[i]);
  return knots.map((_, j) => {
    const y = x.map((__, i) => (i === j + 1 ? 1 : 0));
    // Second derivatives at the knots, with M₀ = M₁ and Mₙ = Mₙ₋₁: a dense
    // solve is fine for the handful of handles used here.
    const rows: number[][] = [];
    const rhs: number[] = [];
    for (let i = 0; i <= n; i++) {
      const row = new Array<number>(n + 1).fill(0);
      if (i === 0) {
        row[0] = 1;
        row[1] = -1;
        rhs.push(0);
      } else if (i === n) {
        row[n] = 1;
        row[n - 1] = -1;
        rhs.push(0);
      } else {
        row[i - 1] = h[i - 1];
        row[i] = 2 * (h[i - 1] + h[i]);
        row[i + 1] = h[i];
        rhs.push(6 * ((y[i + 1] - y[i]) / h[i] - (y[i] - y[i - 1]) / h[i - 1]));
      }
      rows.push(row);
    }
    const M = solveDense(rows, rhs);
    return Array.from(samples, (s) => {
      let i = 0;
      while (i < n - 1 && s > x[i + 1]) i++;
      const a = (x[i + 1] - s) / h[i];
      const b = (s - x[i]) / h[i];
      return a * y[i] + b * y[i + 1] + (((a ** 3 - a) * M[i] + (b ** 3 - b) * M[i + 1]) * h[i] * h[i]) / 6;
    });
  });
}

/** Gaussian elimination with partial pivoting. */
function solveDense(matrix: number[][], rhs: number[]): number[] {
  const n = rhs.length;
  const a = matrix.map((row, i) => [...row, rhs[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    [a[c], a[p]] = [a[p], a[c]];
    for (let r = c + 1; r < n; r++) {
      const f = a[r][c] / a[c][c];
      for (let k = c; k <= n; k++) a[r][k] -= f * a[c][k];
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = a[r][n];
    for (let k = r + 1; k < n; k++) s -= a[r][k] * x[k];
    x[r] = s / a[r][r];
  }
  return x;
}

// ---------------------------------------------------------------------------
// 2. The Lagrangian engine
// ---------------------------------------------------------------------------

/**
 * A number that carries its first and second derivatives with respect to a
 * few variables, exactly (automatic differentiation to second order).
 */
export class Jet {
  private constructor(
    readonly value: number,
    readonly grad: Float64Array,
    /** Row-major second derivatives. */
    readonly hess: Float64Array,
  ) {}

  static variable(value: number, index: number, n: number): Jet {
    const grad = new Float64Array(n);
    grad[index] = 1;
    return new Jet(value, grad, new Float64Array(n * n));
  }

  plus(other: Jet | number): Jet {
    if (typeof other === 'number') return new Jet(this.value + other, this.grad, this.hess);
    return new Jet(
      this.value + other.value,
      this.grad.map((v, i) => v + other.grad[i]),
      this.hess.map((v, i) => v + other.hess[i]),
    );
  }

  minus(other: Jet | number): Jet {
    return this.plus(typeof other === 'number' ? -other : other.times(-1));
  }

  times(other: Jet | number): Jet {
    if (typeof other === 'number') {
      return new Jet(this.value * other, this.grad.map((v) => v * other), this.hess.map((v) => v * other));
    }
    const n = this.grad.length;
    const grad = new Float64Array(n);
    const hess = new Float64Array(n * n);
    for (let i = 0; i < n; i++) {
      grad[i] = this.grad[i] * other.value + this.value * other.grad[i];
      for (let j = 0; j < n; j++) {
        hess[i * n + j] =
          this.hess[i * n + j] * other.value +
          this.grad[i] * other.grad[j] +
          this.grad[j] * other.grad[i] +
          this.value * other.hess[i * n + j];
      }
    }
    return new Jet(this.value * other.value, grad, hess);
  }

  over(other: Jet | number): Jet {
    return this.times(typeof other === 'number' ? 1 / other : other.pow(-1));
  }

  squared(): Jet {
    return this.times(this);
  }

  pow(p: number): Jet {
    const x = this.value;
    return this.chain(x ** p, p * x ** (p - 1), p * (p - 1) * x ** (p - 2));
  }

  sin(): Jet {
    const s = Math.sin(this.value);
    return this.chain(s, Math.cos(this.value), -s);
  }

  cos(): Jet {
    const c = Math.cos(this.value);
    return this.chain(c, -Math.sin(this.value), -c);
  }

  private chain(f: number, f1: number, f2: number): Jet {
    const n = this.grad.length;
    const hess = new Float64Array(n * n);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) hess[i * n + j] = f1 * this.hess[i * n + j] + f2 * this.grad[i] * this.grad[j];
    }
    return new Jet(f, this.grad.map((v) => v * f1), hess);
  }
}

/** L(q, q̇, t), written with Jet arithmetic so it can be differentiated. */
export type Lagrangian = (q: Jet[], v: Jet[], t: Jet) => Jet;

function evaluate(L: Lagrangian, q: ArrayLike<number>, v: ArrayLike<number>, t: number, n: number): Jet {
  const size = 2 * n + 1;
  const qs: Jet[] = [];
  const vs: Jet[] = [];
  for (let i = 0; i < n; i++) {
    qs.push(Jet.variable(q[i], i, size));
    vs.push(Jet.variable(v[i], n + i, size));
  }
  return L(qs, vs, Jet.variable(t, 2 * n, size));
}

/**
 * The accelerations that satisfy the Euler–Lagrange equations
 * d/dt(∂L/∂q̇) = ∂L/∂q. Expanding the time derivative gives a linear system:
 * (∂²L/∂q̇∂q̇) q̈ = ∂L/∂q − (∂²L/∂q̇∂q) q̇ − ∂²L/∂q̇∂t.
 */
function lagrangeAcceleration(L: Lagrangian, n: number) {
  const size = 2 * n + 1;
  return (q: ArrayLike<number>, v: ArrayLike<number>, t: number, out: number[]): void => {
    const jet = evaluate(L, q, v, t, n);
    const mass: number[][] = [];
    const rhs: number[] = [];
    for (let i = 0; i < n; i++) {
      const row = (n + i) * size;
      let r = jet.grad[i] - jet.hess[row + 2 * n];
      for (let j = 0; j < n; j++) r -= jet.hess[row + j] * v[j];
      rhs.push(r);
      mass.push(Array.from(jet.hess.subarray(row + n, row + 2 * n)));
    }
    const a = solveDense(mass, rhs);
    for (let i = 0; i < n; i++) out[i] = a[i];
  };
}

/** The equations of motion of L as a first-order system for the steppers, state [q…, q̇…]. */
export const lagrangeEquations = (L: Lagrangian, n: number): Derivative => secondOrder(lagrangeAcceleration(L, n), n);

export interface Charges {
  /** Σ q̇ ∂L/∂q̇ − L: the conserved energy when L does not mention the time. */
  energy: number;
  /** ∂L/∂q̇ for each coordinate: conserved when L does not mention that coordinate. */
  momenta: number[];
}

export function lagrangeCharges(L: Lagrangian, n: number, y: ArrayLike<number>, t = 0): Charges {
  const q = Array.from({ length: n }, (_, i) => y[i]);
  const v = Array.from({ length: n }, (_, i) => y[n + i]);
  const jet = evaluate(L, q, v, t, n);
  const momenta = v.map((_, i) => jet.grad[n + i]);
  return { momenta, energy: momenta.reduce((s, p, i) => s + p * v[i], -jet.value) };
}

/** A check simulation by Newton's laws in x and y, with the constraint forces worked out explicitly. */
interface NewtonModel {
  derivative: Derivative;
  /** Its state for given coordinates and velocities at t = 0. */
  start: (q: number[], v: number[]) => number[];
  /** Where the bodies are, in the same picture as `place`. */
  positions: (y: ArrayLike<number>, t: number) => Vec2[];
  /** The force the Lagrangian never mentions, on the last body (N), in the same picture. */
  hiddenForce: (y: ArrayLike<number>, t: number) => Vec2;
}

/** A mechanical system with its kinetic and potential energies in chosen coordinates. */
export interface WorkedSystem {
  dof: number;
  kinetic: (q: Jet[], v: Jet[]) => Jet;
  potential: (q: Jet[]) => Jet;
  /** Positions of the bodies in the plane (y up) for given coordinates. */
  place: (q: ArrayLike<number>) => Vec2[];
  newton: NewtonModel;
}

/** L = T − V. */
export const lagrangianOf =
  (system: WorkedSystem): Lagrangian =>
  (q, v) =>
    system.kinetic(q, v).minus(system.potential(q));

/** T and V as plain numbers, for the energy bars. */
export function systemEnergies(system: WorkedSystem, y: ArrayLike<number>): { kinetic: number; potential: number } {
  const n = system.dof;
  const q: Jet[] = [];
  const v: Jet[] = [];
  for (let i = 0; i < n; i++) {
    q.push(Jet.variable(y[i], 0, 1));
    v.push(Jet.variable(y[n + i], 0, 1));
  }
  return { kinetic: system.kinetic(q, v).value, potential: system.potential(q).value };
}

/** A point mass on a rigid massless rod; θ from straight down. */
export function pendulumSystem({ m, l, g }: { m: number; l: number; g: number }): WorkedSystem {
  // The rod must supply the centripetal force and cancel the weight along itself.
  const tension = (y: ArrayLike<number>) => (m * (y[2] * y[2] + y[3] * y[3] - g * y[1])) / l;
  return {
    dof: 1,
    kinetic: (_, [w]) => w.squared().times(0.5 * m * l * l),
    potential: ([a]) => a.cos().times(-m * g * l),
    place: (q) => [vec2(l * Math.sin(q[0]), -l * Math.cos(q[0]))],
    newton: {
      derivative: (_, y, out) => {
        const pull = tension(y) / (m * l);
        out[0] = y[2];
        out[1] = y[3];
        out[2] = -pull * y[0];
        out[3] = -pull * y[1] - g;
      },
      start: ([a], [w]) => [l * Math.sin(a), -l * Math.cos(a), l * w * Math.cos(a), l * w * Math.sin(a)],
      positions: (y) => [vec2(y[0], y[1])],
      hiddenForce: (y) => vec2((-tension(y) * y[0]) / l, (-tension(y) * y[1]) / l),
    },
  };
}

export interface Hoop {
  m: number;
  R: number;
  g: number;
  omega: number;
}

/** A bead on a hoop turning at a fixed rate ω about its vertical diameter; θ from the bottom. */
export function hoopSystem({ m, R, g, omega }: Hoop): WorkedSystem {
  /** Angle and rate read off from a position and velocity in space. */
  const read = (y: ArrayLike<number>, t: number) => {
    const c = Math.cos(omega * t);
    const s = Math.sin(omega * t);
    const theta = Math.atan2(y[0] * c + y[1] * s, -y[2]);
    const rate = (Math.cos(theta) * (y[3] * c + y[4] * s) + Math.sin(theta) * y[5]) / R;
    return { c, s, theta, rate };
  };
  /** The hoop's two pushes per unit mass: along its radius, and sideways out of its plane. */
  const pushes = (theta: number, rate: number) => ({
    radial: -R * rate * rate - R * omega * omega * Math.sin(theta) ** 2 - g * Math.cos(theta),
    sideways: 2 * R * omega * rate * Math.cos(theta),
  });
  return {
    dof: 1,
    kinetic: ([a], [w]) => w.squared().plus(a.sin().squared().times(omega * omega)).times(0.5 * m * R * R),
    potential: ([a]) => a.cos().times(-m * g * R),
    place: (q) => [vec2(R * Math.sin(q[0]), -R * Math.cos(q[0]))],
    newton: {
      derivative: (t, y, out) => {
        const { c, s, theta, rate } = read(y, t);
        const { radial, sideways } = pushes(theta, rate);
        out[0] = y[3];
        out[1] = y[4];
        out[2] = y[5];
        out[3] = radial * Math.sin(theta) * c - sideways * s;
        out[4] = radial * Math.sin(theta) * s + sideways * c;
        out[5] = -radial * Math.cos(theta) - g;
      },
      start: ([a], [w]) => {
        const rho = R * Math.sin(a);
        return [rho, 0, -R * Math.cos(a), R * w * Math.cos(a), omega * rho, R * w * Math.sin(a)];
      },
      positions: (y, t) => [vec2(y[0] * Math.cos(omega * t) + y[1] * Math.sin(omega * t), y[2])],
      hiddenForce: (y, t) => {
        const { theta, rate } = read(y, t);
        const f = m * pushes(theta, rate).radial;
        return vec2(f * Math.sin(theta), -f * Math.cos(theta));
      },
    },
  };
}

/** The spin rate above which the bottom of the hoop stops being a place to rest. */
export const hoopCriticalRate = (hoop: Pick<Hoop, 'R' | 'g'>): number => Math.sqrt(hoop.g / hoop.R);

/** The resting angle (the one with θ ≥ 0): 0, or arccos(g/Rω²) when spun fast enough. */
export function hoopRestAngle({ R, g, omega }: Hoop): number {
  const c = omega === 0 ? Infinity : g / (R * omega * omega);
  return c >= 1 ? 0 : Math.acos(c);
}

/** Angular frequency of small oscillations about the resting angle. */
export function hoopSmallFrequency({ R, g, omega }: Hoop): number {
  const c = omega === 0 ? Infinity : g / (R * omega * omega);
  return c >= 1 ? Math.sqrt(g / R - omega * omega) : omega * Math.sqrt(1 - c * c);
}

/** The potential the bead feels in the turning frame: −mgR cos θ − ½ m R² ω² sin²θ. */
export const hoopEffectivePotential = ({ m, R, g, omega }: Hoop, theta: number): number =>
  -m * g * R * Math.cos(theta) - 0.5 * m * R * R * omega * omega * Math.sin(theta) ** 2;

/** A pendulum hanging from a cart free to slide; q = (cart position, angle). */
export function cartSystem({ M, m, l, g }: { M: number; m: number; l: number; g: number }): WorkedSystem {
  // y = [cart, bob x, bob y, and their velocities]. The tension keeps the length fixed.
  const tension = (y: ArrayLike<number>) => {
    const dx = y[1] - y[0];
    const ux = y[4] - y[3];
    return (ux * ux + y[5] * y[5] - g * y[2]) / (l / m + (dx * dx) / (l * M));
  };
  return {
    dof: 2,
    kinetic: ([, a], [u, w]) =>
      u
        .squared()
        .times(0.5 * (M + m))
        .plus(u.times(w).times(a.cos()).times(m * l))
        .plus(w.squared().times(0.5 * m * l * l)),
    potential: ([, a]) => a.cos().times(-m * g * l),
    place: (q) => [vec2(q[0], 0), vec2(q[0] + l * Math.sin(q[1]), -l * Math.cos(q[1]))],
    newton: {
      derivative: (_, y, out) => {
        const f = tension(y) / l;
        const dx = y[1] - y[0];
        out[0] = y[3];
        out[1] = y[4];
        out[2] = y[5];
        out[3] = (f * dx) / M;
        out[4] = (-f * dx) / m;
        out[5] = (-f * y[2]) / m - g;
      },
      start: ([x, a], [u, w]) => [
        x,
        x + l * Math.sin(a),
        -l * Math.cos(a),
        u,
        u + l * w * Math.cos(a),
        l * w * Math.sin(a),
      ],
      positions: (y) => [vec2(y[0], 0), vec2(y[1], y[2])],
      hiddenForce: (y) => vec2((-tension(y) * (y[1] - y[0])) / l, (-tension(y) * y[2]) / l),
    },
  };
}

/** A bob on a spring that can also swing; q = (length r, angle). */
export function springPendulumSystem({ m, k, l0, g }: { m: number; k: number; l0: number; g: number }): WorkedSystem {
  return {
    dof: 2,
    kinetic: ([r], [u, w]) => u.squared().plus(r.squared().times(w.squared())).times(0.5 * m),
    potential: ([r, a]) => r.minus(l0).squared().times(0.5 * k).minus(r.times(a.cos()).times(m * g)),
    place: (q) => [vec2(q[0] * Math.sin(q[1]), -q[0] * Math.cos(q[1]))],
    newton: {
      derivative: (_, y, out) => {
        const r = Math.hypot(y[0], y[1]);
        const f = (-k * (r - l0)) / (m * r);
        out[0] = y[2];
        out[1] = y[3];
        out[2] = f * y[0];
        out[3] = f * y[1] - g;
      },
      start: ([r, a], [u, w]) => [
        r * Math.sin(a),
        -r * Math.cos(a),
        u * Math.sin(a) + r * w * Math.cos(a),
        -u * Math.cos(a) + r * w * Math.sin(a),
      ],
      positions: (y) => [vec2(y[0], y[1])],
      hiddenForce: (y) => {
        const r = Math.hypot(y[0], y[1]);
        return vec2((-k * (r - l0) * y[0]) / r, (-k * (r - l0) * y[1]) / r);
      },
    },
  };
}

/** The spring constant that makes the bounce exactly twice as quick as the swing. */
export const twoToOneStiffness = ({ m, l0, g }: { m: number; l0: number; g: number }): number => (3 * m * g) / l0;

/** A planet about a fixed sun, q = (distance, angle), with V = −gm·m/r. */
export function orbitSystem({ gm, m }: { gm: number; m: number }): WorkedSystem {
  return {
    dof: 2,
    kinetic: ([r], [u, w]) => u.squared().plus(r.squared().times(w.squared())).times(0.5 * m),
    potential: ([r]) => r.pow(-1).times(-gm * m),
    place: (q) => [vec2(q[0] * Math.cos(q[1]), q[0] * Math.sin(q[1]))],
    newton: {
      derivative: (_, y, out) => {
        const pull = -gm / Math.hypot(y[0], y[1]) ** 3;
        out[0] = y[2];
        out[1] = y[3];
        out[2] = pull * y[0];
        out[3] = pull * y[1];
      },
      start: ([r, a], [u, w]) => [
        r * Math.cos(a),
        r * Math.sin(a),
        u * Math.cos(a) - r * w * Math.sin(a),
        u * Math.sin(a) + r * w * Math.cos(a),
      ],
      positions: (y) => [vec2(y[0], y[1])],
      hiddenForce: (y) => {
        const pull = (-gm * m) / Math.hypot(y[0], y[1]) ** 3;
        return vec2(pull * y[0], pull * y[1]);
      },
    },
  };
}

/** Two point masses on two massless rods, one below the other; both angles from straight down. */
export function doublePendulumLagrangian(p: { m1: number; m2: number; l1: number; l2: number; g: number }): Lagrangian {
  const { m1, m2, l1, l2, g } = p;
  return ([a, b], [u, w]) =>
    u
      .squared()
      .times(0.5 * (m1 + m2) * l1 * l1)
      .plus(w.squared().times(0.5 * m2 * l2 * l2))
      .plus(u.times(w).times(a.minus(b).cos()).times(m2 * l1 * l2))
      .plus(a.cos().times((m1 + m2) * g * l1))
      .plus(b.cos().times(m2 * g * l2));
}

// ---------------------------------------------------------------------------
// 3. Sliding down a wire. Here y is the depth below the start, downward.
// ---------------------------------------------------------------------------

/** A wire as a chain of straight pieces; x sideways, y downward from the release point. */
export type Wire = Vec2[];

/** A point on the wire closer to the start's height than this counts as level with it. */
const LEVEL = 1e-12;

/**
 * Frictionless descent time from rest at the first point: each piece is
 * straight, so the acceleration along it is constant and its time is exactly
 * 2·length/(v₀ + v₁) with v = √(2g·depth). Infinite if the wire climbs back to
 * the starting height.
 */
export function descentTime(wire: Wire, g: number): number {
  const top = wire[0].y;
  let time = 0;
  let v0 = 0;
  for (let i = 1; i < wire.length; i++) {
    const drop = wire[i].y - top;
    if (drop <= LEVEL && i < wire.length - 1) return Infinity;
    if (drop < -LEVEL) return Infinity;
    const v1 = Math.sqrt(2 * g * Math.max(0, drop));
    if (v0 + v1 === 0) return Infinity;
    time += (2 * Math.hypot(wire[i].x - wire[i - 1].x, wire[i].y - wire[i - 1].y)) / (v0 + v1);
    v0 = v1;
  }
  return time;
}

export const straightWire = (end: Vec2): Wire => [vec2(0, 0), end];

/** L √(2/(gY)): constant acceleration gY/L along a straight slope of length L. */
export const straightTime = (end: Vec2, g: number): number => Math.hypot(end.x, end.y) * Math.sqrt(2 / (g * end.y));

/** Down a steep straight drop to the level of the end, then along the flat. */
export const dropThenFlat = (end: Vec2, fraction = 0.12): Wire => [vec2(0, 0), vec2(fraction * end.x, end.y), end];

/** The circular arc from the start that is horizontal at the end (Galileo's); needs end.x ≥ end.y. */
export function circularWire(end: Vec2, n = 400): Wire {
  const R = (end.x * end.x + end.y * end.y) / (2 * end.y);
  const span = Math.atan2(end.x, R - end.y);
  return Array.from({ length: n + 1 }, (_, i) => {
    if (i === 0) return vec2(0, 0);
    const a = span * (1 - (i / n) ** 2);
    return vec2(end.x - R * Math.sin(a), end.y - R * (1 - Math.cos(a)));
  });
}

export interface Cycloid {
  /** Radius of the rolling wheel. */
  r: number;
  /** Angle the wheel has turned on reaching the end. */
  turn: number;
}

/** The cycloid x = r(θ − sin θ), y = r(1 − cos θ) from the start through `end`. */
export function cycloidThrough(end: Vec2): Cycloid {
  // (θ − sin θ)/(1 − cos θ) rises from 0 to infinity over one turn of the wheel.
  const f = (t: number) => (t - Math.sin(t)) * end.y - (1 - Math.cos(t)) * end.x;
  const turn = findRoot(f, 1e-3, 2 * Math.PI - 1e-9, 1e-14, 300);
  return { r: end.y / (1 - Math.cos(turn)), turn };
}

export const cycloidPoint = ({ r }: Cycloid, theta: number): Vec2 =>
  vec2(r * (theta - Math.sin(theta)), r * (1 - Math.cos(theta)));

export const cycloidWire = (cycloid: Cycloid, n = 400): Wire =>
  Array.from({ length: n + 1 }, (_, i) => cycloidPoint(cycloid, (cycloid.turn * i) / n));

/** θ_end √(r/g). */
export const cycloidTime = ({ r, turn }: Cycloid, g: number): number => turn * Math.sqrt(r / g);

/**
 * A wire shaped by its depths at n + 1 fixed sideways positions x = X u³,
 * u = i/n. The positions crowd together near the start, where the best curve
 * plunges; the shape is stored as w = √depth, which is smooth there.
 */
export function shapedWire(end: Vec2, w: ArrayLike<number>): Wire {
  const n = w.length - 1;
  return Array.from({ length: n + 1 }, (_, i) =>
    i === n ? end : vec2(end.x * (i / n) ** 3, w[i] * w[i]),
  );
}

/** The time down a shaped wire and its derivative with respect to each interior w. */
function shapedTime(end: Vec2, w: ArrayLike<number>, g: number): { time: number; gradient: number[] } {
  const n = w.length - 1;
  const wire = shapedWire(end, w);
  const gradient = new Array<number>(n + 1).fill(0);
  const root = Math.sqrt(2 / g);
  let time = 0;
  for (let i = 0; i < n; i++) {
    const dx = wire[i + 1].x - wire[i].x;
    const dy = wire[i + 1].y - wire[i].y;
    const length = Math.hypot(dx, dy);
    const sum = w[i] + w[i + 1];
    time += (root * length) / sum;
    const spread = (root * 2 * dy) / (length * sum);
    const speed = (root * length) / (sum * sum);
    gradient[i] += -spread * w[i] - speed;
    gradient[i + 1] += spread * w[i + 1] - speed;
  }
  return { time, gradient };
}

/** One damped Newton step (a fraction `rate` of the full one) towards the quickest shaped wire; never slower. */
export function quickenWire(end: Vec2, w: number[], g: number, rate: number): number[] {
  const n = w.length - 1;
  const { time, gradient } = shapedTime(end, w, g);
  // The second derivative is tridiagonal: three probes, each moving every
  // third point, recover all its entries by finite differences.
  const h = 1e-6;
  const diagonal = new Array<number>(n + 1).fill(0);
  const upper = new Array<number>(n + 1).fill(0);
  for (let colour = 0; colour < 3; colour++) {
    const plus = w.slice();
    const minus = w.slice();
    for (let i = 1; i < n; i++) {
      if (i % 3 !== colour) continue;
      plus[i] += h;
      minus[i] -= h;
    }
    const gp = shapedTime(end, plus, g).gradient;
    const gm = shapedTime(end, minus, g).gradient;
    for (let i = 1; i < n; i++) {
      if (i % 3 !== colour) continue;
      diagonal[i] = (gp[i] - gm[i]) / (2 * h);
      if (i > 1) upper[i - 1] = (gp[i - 1] - gm[i - 1]) / (2 * h);
    }
  }
  for (let shift = 0; shift < 12; shift++) {
    // Thomas elimination, with the diagonal raised until every pivot is positive.
    const lift = shift === 0 ? 0 : 1e-3 * 8 ** shift;
    const c = new Array<number>(n).fill(0);
    const d = new Array<number>(n).fill(0);
    let ok = true;
    for (let i = 1; i < n; i++) {
      const below = i > 1 ? upper[i - 1] : 0;
      const pivot = diagonal[i] + lift - below * (i > 1 ? c[i - 1] : 0);
      if (!(pivot > 0)) {
        ok = false;
        break;
      }
      c[i] = upper[i] / pivot;
      d[i] = (gradient[i] - below * (i > 1 ? d[i - 1] : 0)) / pivot;
    }
    if (!ok) continue;
    for (let i = n - 2; i >= 1; i--) d[i] -= c[i] * d[i + 1];
    for (let s = rate; s > rate * 1e-4; s /= 2) {
      const next = w.map((v, i) => (i === 0 || i === n ? v : v - s * d[i]));
      if (next.every((v, i) => i === 0 || v > 0) && shapedTime(end, next, g).time <= time) return next;
    }
  }
  return w;
}

/** A bead on a wire, followed step by step rather than by the formula. */
export interface Bead {
  /** Distance along the wire, and speed along it. */
  s: number;
  v: number;
  t: number;
  /** The piece of wire the bead is on. */
  piece: number;
  /** When it reached the end, or NaN. */
  arrived: number;
}

export const newBead = (): Bead => ({ s: 0, v: 0, t: 0, piece: 0, arrived: NaN });

/** Distances along a wire to each of its points. */
export function wireLengths(wire: Wire): number[] {
  const out = [0];
  for (let i = 1; i < wire.length; i++) out.push(out[i - 1] + Math.hypot(wire[i].x - wire[i - 1].x, wire[i].y - wire[i - 1].y));
  return out;
}

/** The piece of wire at distance s, searching from a nearby guess. */
function pieceAt(lengths: number[], s: number, guess: number): number {
  let i = Math.max(0, Math.min(lengths.length - 2, guess));
  while (i < lengths.length - 2 && s > lengths[i + 1]) i++;
  while (i > 0 && s < lengths[i]) i--;
  return i;
}

/** Acceleration along piece i: gravity times the sine of its slope. */
const pieceSlope = (wire: Wire, lengths: number[], i: number, g: number) =>
  (g * (wire[i + 1].y - wire[i].y)) / (lengths[i + 1] - lengths[i]);

/** One velocity-Verlet step of the bead's motion along the wire, with gravity as the only driving force. */
export function slideStep(wire: Wire, lengths: number[], bead: Bead, g: number, h: number): void {
  if (!Number.isNaN(bead.arrived)) return;
  const end = lengths[lengths.length - 1];
  const before = pieceSlope(wire, lengths, bead.piece, g);
  const s0 = bead.s;
  const v0 = bead.v;
  bead.v += (h / 2) * before;
  bead.s += h * bead.v;
  bead.piece = pieceAt(lengths, bead.s, bead.piece);
  bead.v += (h / 2) * pieceSlope(wire, lengths, bead.piece, g);
  bead.t += h;
  if (bead.s >= end) {
    bead.arrived = bead.t - h * (1 - (end - s0) / (bead.s - s0));
    bead.s = end;
    bead.v = v0;
  }
}

/** The position at distance s along a wire. */
export function wirePoint(wire: Wire, lengths: number[], s: number, guess = 0): Vec2 {
  const i = pieceAt(lengths, s, guess);
  const f = Math.max(0, Math.min(1, (s - lengths[i]) / (lengths[i + 1] - lengths[i])));
  return vec2(wire[i].x + f * (wire[i + 1].x - wire[i].x), wire[i].y + f * (wire[i + 1].y - wire[i].y));
}

/**
 * Half of a bowl, from its rim to the bottom, as a wire (y downward): an
 * upside-down cycloid, or a circle with the same curvature at the bottom (its
 * radius is four times the rolling wheel's).
 */
export function bowlWire(shape: 'cycloid' | 'circle', r: number, n = 1600): Wire {
  return Array.from({ length: n + 1 }, (_, i) => {
    const f = 1 - i / n;
    if (shape === 'cycloid') {
      const a = Math.PI * f;
      return vec2(-r * (a + Math.sin(a)), r * (1 + Math.cos(a)));
    }
    // The circle of radius 4r, up to the same height 2r.
    const a = (Math.PI / 3) * f;
    return vec2(-4 * r * Math.sin(a), 2 * r - 4 * r * (1 - Math.cos(a)));
  });
}

/** The part of a bowl below the given height above its bottom. */
export function bowlBelow(bowl: Wire, height: number): Wire {
  const bottom = bowl[bowl.length - 1].y;
  const depth = bottom - height;
  let i = 0;
  while (i < bowl.length - 2 && bowl[i + 1].y <= depth) i++;
  const f = (depth - bowl[i].y) / (bowl[i + 1].y - bowl[i].y);
  const start = vec2(bowl[i].x + f * (bowl[i + 1].x - bowl[i].x), depth);
  return [start, ...bowl.slice(i + 1).filter((p) => p.y > depth + 1e-9)];
}

/** Time from rest anywhere on an upside-down cycloid to its bottom: π√(r/g). */
export const tautochroneTime = (r: number, g: number): number => Math.PI * Math.sqrt(r / g);

// ---------------------------------------------------------------------------
// 4. Fermat's principle
// ---------------------------------------------------------------------------

/** From (0, a) above the line y = 0 to (d, −b) below it, at speed v1 above and v2 below. */
export interface Crossing {
  a: number;
  b: number;
  d: number;
  v1: number;
  v2: number;
}

/** The time taken by way of the crossing point (x, 0). */
export const crossingTime = ({ a, b, d, v1, v2 }: Crossing, x: number): number =>
  Math.hypot(x, a) / v1 + Math.hypot(d - x, b) / v2;

/** Sines of the angles between each leg and the perpendicular to the line. */
export const crossingSines = ({ a, b, d }: Crossing, x: number): [number, number] => [
  x / Math.hypot(x, a),
  (d - x) / Math.hypot(d - x, b),
];

/** Where the time is least: the root of its derivative, sin θ₁/v₁ − sin θ₂/v₂, which increases with x. */
export function quickestCrossing(c: Crossing): number {
  const slope = (x: number) => {
    const [s1, s2] = crossingSines(c, x);
    return s1 / c.v1 - s2 / c.v2;
  };
  return findRoot(slope, 0, c.d, 1e-13, 300);
}

/**
 * Johann Bernoulli's argument with n layers: light falling through layers of
 * equal thickness, its speed in each being that of a bead that has fallen to
 * the middle of it, keeps sin θ/v the same all the way down. The value used
 * belongs to a rolling wheel of radius r; the path stops at `depth` ≤ 2r.
 */
export function layeredPath(r: number, depth: number, n: number): Wire {
  const h = depth / n;
  const path: Wire = [vec2(0, 0)];
  for (let i = 0; i < n; i++) {
    // sin θ = v/√(4gr) with v = √(2g·depth): the g cancels.
    const sine = Math.sqrt(((i + 0.5) * h) / (2 * r));
    const last = path[i];
    path.push(vec2(last.x + (h * sine) / Math.sqrt(1 - sine * sine), last.y + h));
  }
  return path;
}

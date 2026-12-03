/**
 * Time-stepping for the Classical Mechanics lessons.
 *
 * Two families, because the difference between them is itself a lesson:
 *  - general-purpose methods for any first-order system y′ = f(t, y): Euler
 *    (first order, drifts), classical Runge–Kutta (fourth order) and an
 *    adaptive Dormand–Prince step with error control;
 *  - symplectic methods for mechanical systems q̈ = a(q): semi-implicit Euler
 *    and velocity Verlet (leapfrog), which do not conserve the energy exactly
 *    but keep its error bounded for ever, and conserve angular momentum and
 *    phase-space volume exactly.
 * States are plain arrays of numbers; a demo decides what the entries mean.
 */

/** y′ = f(t, y), written into `out` (same length as y). */
export type Derivative = (t: number, y: ArrayLike<number>, out: number[]) => void;

/** Accelerations as a function of positions (and time), written into `out`. */
export type Acceleration = (q: ArrayLike<number>, out: number[], t: number) => void;

/** One explicit Euler step: y ← y + h f(t, y). */
export function eulerStep(f: Derivative, t: number, y: number[], h: number): number[] {
  const k = new Array<number>(y.length);
  f(t, y, k);
  return y.map((v, i) => v + h * k[i]);
}

/** One classical fourth-order Runge–Kutta step. */
export function rk4Step(f: Derivative, t: number, y: number[], h: number): number[] {
  const n = y.length;
  const k1 = new Array<number>(n);
  const k2 = new Array<number>(n);
  const k3 = new Array<number>(n);
  const k4 = new Array<number>(n);
  const tmp = new Array<number>(n);
  f(t, y, k1);
  for (let i = 0; i < n; i++) tmp[i] = y[i] + (h / 2) * k1[i];
  f(t + h / 2, tmp, k2);
  for (let i = 0; i < n; i++) tmp[i] = y[i] + (h / 2) * k2[i];
  f(t + h / 2, tmp, k3);
  for (let i = 0; i < n; i++) tmp[i] = y[i] + h * k3[i];
  f(t + h, tmp, k4);
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) out[i] = y[i] + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  return out;
}

/** Integrate y′ = f from t0 to t1 in `steps` equal RK4 steps and return the final state. */
export function rk4(f: Derivative, t0: number, y0: number[], t1: number, steps: number): number[] {
  const h = (t1 - t0) / steps;
  let y = y0;
  for (let i = 0; i < steps; i++) y = rk4Step(f, t0 + i * h, y, h);
  return y;
}

// Dormand–Prince 5(4) coefficients.
const DP_C = [0, 1 / 5, 3 / 10, 4 / 5, 8 / 9, 1, 1];
const DP_A = [
  [],
  [1 / 5],
  [3 / 40, 9 / 40],
  [44 / 45, -56 / 15, 32 / 9],
  [19372 / 6561, -25360 / 2187, 64448 / 6561, -212 / 729],
  [9017 / 3168, -355 / 33, 46732 / 5247, 49 / 176, -5103 / 18656],
  [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84],
];
const DP_B5 = [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84, 0];
const DP_B4 = [5179 / 57600, 0, 7571 / 16695, 393 / 640, -92097 / 339200, 187 / 2100, 1 / 40];

export interface AdaptiveResult {
  t: number;
  y: number[];
  /** The step size to try next. */
  h: number;
  /** Steps accepted and rejected on the way. */
  accepted: number;
  rejected: number;
}

/**
 * Integrate y′ = f from t0 to t1 with the Dormand–Prince method, choosing the
 * step so the estimated local error stays below `tolerance` (mixed absolute
 * and relative). Stops early after `maxSteps` accepted steps, returning the
 * time reached, so a caller can run it in slices.
 */
export function integrateAdaptive(
  f: Derivative,
  t0: number,
  y0: number[],
  t1: number,
  options: { tolerance?: number; h?: number; maxSteps?: number; hMax?: number } = {},
): AdaptiveResult {
  const tol = options.tolerance ?? 1e-9;
  const n = y0.length;
  const direction = t1 >= t0 ? 1 : -1;
  const hMax = options.hMax ?? Math.abs(t1 - t0);
  let h = Math.min(options.h ?? Math.abs(t1 - t0) / 100, hMax) || 1e-6;
  let t = t0;
  let y = y0.slice();
  let accepted = 0;
  let rejected = 0;
  const maxSteps = options.maxSteps ?? 100000;
  const k: number[][] = Array.from({ length: 7 }, () => new Array<number>(n));
  const tmp = new Array<number>(n);
  while ((t1 - t) * direction > 1e-14 * Math.max(1, Math.abs(t1)) && accepted < maxSteps) {
    const step = Math.min(h, Math.abs(t1 - t)) * direction;
    for (let s = 0; s < 7; s++) {
      for (let i = 0; i < n; i++) {
        let v = y[i];
        for (let j = 0; j < s; j++) v += step * DP_A[s][j] * k[j][i];
        tmp[i] = v;
      }
      f(t + DP_C[s] * step, tmp, k[s]);
    }
    let err = 0;
    const next = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      let hi = y[i];
      let lo = y[i];
      for (let s = 0; s < 7; s++) {
        hi += step * DP_B5[s] * k[s][i];
        lo += step * DP_B4[s] * k[s][i];
      }
      next[i] = hi;
      const scale = tol * (1 + Math.max(Math.abs(y[i]), Math.abs(hi)));
      err = Math.max(err, Math.abs(hi - lo) / scale);
    }
    if (err <= 1 || Math.abs(step) < 1e-13) {
      t += step;
      y = next;
      accepted++;
    } else {
      rejected++;
    }
    const factor = err === 0 ? 5 : Math.min(5, Math.max(0.2, 0.9 * err ** -0.2));
    h = Math.min(hMax, Math.abs(step) * factor);
  }
  return { t, y, h, accepted, rejected };
}

/**
 * One semi-implicit (symplectic) Euler step for q̈ = a(q): update the
 * velocity from the old position, then the position from the new velocity.
 * First order, but its energy error does not grow with time.
 */
export function symplecticEulerStep(a: Acceleration, q: number[], v: number[], h: number, t = 0): void {
  const acc = new Array<number>(q.length);
  a(q, acc, t);
  for (let i = 0; i < q.length; i++) {
    v[i] += h * acc[i];
    q[i] += h * v[i];
  }
}

/**
 * One velocity-Verlet (leapfrog) step for q̈ = a(q), in place: half a kick,
 * a full drift, half a kick. Second order, time-reversible and symplectic.
 */
export function verletStep(a: Acceleration, q: number[], v: number[], h: number, t = 0): void {
  const n = q.length;
  const acc = new Array<number>(n);
  a(q, acc, t);
  for (let i = 0; i < n; i++) {
    v[i] += (h / 2) * acc[i];
    q[i] += h * v[i];
  }
  a(q, acc, t + h);
  for (let i = 0; i < n; i++) v[i] += (h / 2) * acc[i];
}

/**
 * Turn a mechanical system q̈ = a(q, q̇, t) into a first-order one for the
 * general-purpose steppers: the state is [q…, v…].
 */
export function secondOrder(
  acceleration: (q: ArrayLike<number>, v: ArrayLike<number>, t: number, out: number[]) => void,
  n: number,
): Derivative {
  const q = new Array<number>(n);
  const v = new Array<number>(n);
  const acc = new Array<number>(n);
  return (t, y, out) => {
    for (let i = 0; i < n; i++) {
      q[i] = y[i];
      v[i] = y[n + i];
    }
    acceleration(q, v, t, acc);
    for (let i = 0; i < n; i++) {
      out[i] = v[i];
      out[n + i] = acc[i];
    }
  };
}

/** Standard gravity, m/s². */
export const G_EARTH = 9.80665;
/** Newton's constant, m³ kg⁻¹ s⁻² (CODATA 2022). */
export const G_NEWTON = 6.6743e-11;

/**
 * The wave equation on a string, μ(x) u_tt = T u_xx, solved by finite differences (the leapfrog
 * scheme), with fixed, free or open (absorbing) ends. The time step is chosen from the
 * Courant–Friedrichs–Lewy condition c Δt/Δx ≤ 1, which the scheme needs to be stable, and the
 * scheme's discrete energy is conserved exactly when nothing is lost through an open end.
 *
 * Exact solutions to compare against: the sum of standing modes of a fixed string, the plucked
 * string's Fourier coefficients, and the reflection and transmission of a pulse at a junction.
 */

export type End = 'fixed' | 'free' | 'open';

export interface StringOptions {
  /** Number of grid points, ends included. */
  points: number;
  /** Length of the string. */
  length?: number;
  /** Wave speed at each point (or one value for a uniform string). */
  speed: number | ((x: number) => number);
  left?: End;
  right?: End;
  /** Courant number c_max Δt/Δx, clamped to at most 1. */
  courant?: number;
  /** Damping rate: u_tt = c²u_xx − γu_t. */
  damping?: number;
}

export class WaveString {
  readonly n: number;
  readonly length: number;
  readonly dx: number;
  readonly dt: number;
  readonly courant: number;
  readonly c: Float64Array;
  left: End;
  right: End;
  damping: number;
  /** When set, the left end is moved by hand: its position at time t. */
  leftDrive: ((t: number) => number) | null = null;
  u: Float64Array;
  prev: Float64Array;
  private next: Float64Array;
  t = 0;

  constructor(opts: StringOptions) {
    this.n = Math.max(3, Math.floor(opts.points));
    this.length = opts.length ?? 1;
    this.dx = this.length / (this.n - 1);
    const speed = opts.speed;
    this.c = Float64Array.from({ length: this.n }, (_, i) => (typeof speed === 'number' ? speed : speed(i * this.dx)));
    let cmax = 0;
    for (const v of this.c) {
      if (!(v > 0) || !Number.isFinite(v)) throw new Error('Wave speeds must be positive and finite');
      cmax = Math.max(cmax, v);
    }
    // Enforce the CFL condition: never step faster than the grid can carry the wave.
    this.courant = Math.min(1, Math.max(0.05, opts.courant ?? 0.9));
    this.dt = (this.courant * this.dx) / cmax;
    this.left = opts.left ?? 'fixed';
    this.right = opts.right ?? 'fixed';
    this.damping = Math.max(0, opts.damping ?? 0);
    this.u = new Float64Array(this.n);
    this.prev = new Float64Array(this.n);
    this.next = new Float64Array(this.n);
  }

  x(i: number): number {
    return i * this.dx;
  }

  /** Release the string from rest in the shape f. */
  setShape(f: (x: number) => number) {
    const { n, u, prev, dt, dx, c } = this;
    for (let i = 0; i < n; i++) u[i] = f(i * dx);
    this.applyFixed(u);
    // Second-order start from rest: u(−Δt) = u(0) + ½ c²Δt² u_xx.
    for (let i = 0; i < n; i++) {
      const l = i > 0 ? u[i - 1] : this.left === 'free' ? u[1] : u[0];
      const r = i < n - 1 ? u[i + 1] : this.right === 'free' ? u[n - 2] : u[n - 1];
      const lap = i === 0 && this.left !== 'free' ? 0 : i === n - 1 && this.right !== 'free' ? 0 : (l - 2 * u[i] + r) / (dx * dx);
      prev[i] = u[i] + 0.5 * c[i] * c[i] * dt * dt * lap;
    }
    this.applyFixed(prev);
    this.t = 0;
  }

  /** Start a pulse of shape f moving right (+1) or left (−1) at the local wave speed. */
  setTravelling(f: (x: number) => number, direction: 1 | -1 = 1) {
    const { n, u, prev, dt, dx, c } = this;
    for (let i = 0; i < n; i++) {
      u[i] = f(i * dx);
      prev[i] = f(i * dx + direction * c[i] * dt);
    }
    this.applyFixed(u);
    this.applyFixed(prev);
    this.t = 0;
  }

  clear() {
    this.u.fill(0);
    this.prev.fill(0);
    this.t = 0;
  }

  private applyFixed(a: Float64Array) {
    if (this.left === 'fixed') a[0] = 0;
    if (this.right === 'fixed') a[this.n - 1] = 0;
  }

  /** Advance one time step. */
  step() {
    const { n, u, prev, next, dt, dx, c } = this;
    const g = this.damping * dt * 0.5;
    const r2 = (i: number) => ((c[i] * dt) / dx) ** 2;
    for (let i = 1; i < n - 1; i++) {
      const lap = u[i + 1] - 2 * u[i] + u[i - 1];
      next[i] = (2 * u[i] - (1 - g) * prev[i] + r2(i) * lap) / (1 + g);
    }
    // Ends.
    const endStep = (i: number, inner: number, kind: End) => {
      if (kind === 'fixed') next[i] = 0;
      else if (kind === 'free') {
        // Mirror (ghost) point: u_x = 0, so u[i−1] = u[i+1].
        const lap = 2 * (u[inner] - u[i]);
        next[i] = (2 * u[i] - (1 - g) * prev[i] + r2(i) * lap) / (1 + g);
      } else {
        // Mur's first-order absorbing boundary: lets a wave leave with almost no reflection.
        const k = (c[i] * dt - dx) / (c[i] * dt + dx);
        next[i] = u[inner] + k * (next[inner] - u[i]);
      }
    };
    if (this.leftDrive) next[0] = this.leftDrive(this.t + dt);
    else endStep(0, 1, this.left);
    endStep(n - 1, n - 2, this.right);
    this.prev = u;
    this.u = next;
    this.next = prev;
    this.t += dt;
  }


  /**
   * The leapfrog scheme's conserved energy (per unit tension, density c⁻²): kinetic energy from
   * the velocity between the last two steps, potential energy from the product of neighbouring
   * slopes at those two steps. Exactly constant for fixed and free ends with no damping.
   */
  energy(): number {
    const { n, u, prev, dt, dx, c } = this;
    let kinetic = 0;
    let potential = 0;
    for (let i = 0; i < n; i++) {
      const w = i === 0 || i === n - 1 ? 0.5 : 1;
      const v = (u[i] - prev[i]) / dt;
      kinetic += (w * 0.5 * v * v * dx) / (c[i] * c[i]);
    }
    for (let i = 0; i < n - 1; i++) {
      potential += (0.5 * ((u[i + 1] - u[i]) * (prev[i + 1] - prev[i]))) / dx;
    }
    return kinetic + potential;
  }

  /** Largest |u| in the slice [from, to) and where it is. */
  peak(from = 0, to = this.n): { index: number; value: number } {
    let index = from;
    for (let i = from; i < to; i++) if (Math.abs(this.u[i]) > Math.abs(this.u[index])) index = i;
    return { index, value: this.u[index] };
  }
}

/**
 * Keep the tallest reflected and transmitted displacements seen so far, for a pulse that started on
 * the left of a knot at the middle. `split` is the time by which the incoming pulse has gone; before
 * that the left side still holds it. The right side counts from the start, because on a light string
 * the pulse crosses and leaves quickly.
 */
export function trackJunction(w: WaveString, best: { r: number; t: number }, split: number) {
  const half = Math.floor(w.n / 2);
  const t = w.peak(half + 10, w.n).value;
  if (Math.abs(t) > Math.abs(best.t)) best.t = t;
  if (w.t > split) {
    const r = w.peak(0, half - 10).value;
    if (Math.abs(r) > Math.abs(best.r)) best.r = r;
  }
}

/** Wave speed on a string of tension T and mass per length μ: √(T/μ). */
export function stringSpeed(tension: number, density: number): number {
  return Math.sqrt(tension / density);
}

/** Amplitude ratios at a junction between strings of equal tension and wave speeds c₁ (incoming) and c₂. */
export function junction(c1: number, c2: number): { reflected: number; transmitted: number } {
  // Impedance Z = T/c, so with equal tensions Z₁/Z₂ = c₂/c₁.
  const z1 = 1 / c1;
  const z2 = 1 / c2;
  return { reflected: (z1 - z2) / (z1 + z2), transmitted: (2 * z1) / (z1 + z2) };
}

/** Triangle a string is plucked into: height h at position p (0 < p < 1), fixed ends at 0 and 1. */
export function pluckShape(p: number, h = 1): (x: number) => number {
  return (x) => (x <= p ? (h * x) / p : (h * (1 - x)) / (1 - p));
}

/** Fourier sine coefficient bₙ of the plucked triangle: 2h sin(nπp) / (n²π² p(1 − p)). */
export function pluckCoefficient(n: number, p: number, h = 1): number {
  return (2 * h * Math.sin(n * Math.PI * p)) / (n * n * Math.PI * Math.PI * p * (1 - p));
}

/** Sine coefficients of any shape on [0, 1] by the trapezoidal rule. */
export function sineCoefficients(f: (x: number) => number, modes: number, samples = 2000): number[] {
  const out: number[] = [];
  for (let n = 1; n <= modes; n++) {
    let s = 0;
    for (let j = 1; j < samples; j++) {
      const x = j / samples;
      s += f(x) * Math.sin(n * Math.PI * x);
    }
    out.push((2 * s) / samples);
  }
  return out;
}

/** Exact fixed string of length 1 and speed c, released from rest: Σ bₙ sin(nπx) cos(nπct). */
export function modeSum(coefficients: readonly number[], x: number, t: number, c = 1): number {
  let s = 0;
  for (let k = 0; k < coefficients.length; k++) {
    const n = k + 1;
    s += coefficients[k] * Math.sin(n * Math.PI * x) * Math.cos(n * Math.PI * c * t);
  }
  return s;
}

/** Frequency of harmonic n on a string of length L and speed c, fixed at both ends: nc/2L. */
export function harmonicFrequency(n: number, c: number, L: number): number {
  return (n * c) / (2 * L);
}

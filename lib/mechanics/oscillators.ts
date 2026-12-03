/**
 * Oscillators for the "Oscillations and Resonance" lesson: the mass on a
 * spring, the pendulum at any amplitude, damping in its three regimes, the
 * driven oscillator and its resonance curve, two coupled pendulums and their
 * normal modes, and a chain of N masses.
 *
 * Conventions: SI units; angles in radians; ω is an angular frequency in
 * rad/s; γ is the damping rate in s⁻¹, defined by a = −ω₀²x − γv, so the
 * amplitude of a lightly damped oscillator decays as e^(−γt/2) and its
 * quality factor is Q = ω₀/γ.
 */
import { type Acceleration, type Derivative, rk4Step } from './integrators';
import { findRoot } from './numerics';

export interface Energy {
  kinetic: number;
  potential: number;
  total: number;
}

// ---------------------------------------------------------------------------
// The mass on a spring
// ---------------------------------------------------------------------------

/** Angular frequency √(k/m) of a mass m on a spring of stiffness k. */
export function springAngularFrequency(k: number, m: number): number {
  return Math.sqrt(k / m);
}

/** Period 2π√(m/k). It does not depend on the amplitude. */
export function springPeriod(m: number, k: number): number {
  return 2 * Math.PI * Math.sqrt(m / k);
}

/**
 * Exact simple harmonic motion a = −ω²x from position x0 and velocity v0:
 * position, velocity and acceleration at time t.
 */
export function harmonicState(x0: number, v0: number, omega: number, t: number): { x: number; v: number; a: number } {
  const c = Math.cos(omega * t);
  const s = Math.sin(omega * t);
  const x = x0 * c + (v0 / omega) * s;
  return { x, v: v0 * c - x0 * omega * s, a: -omega * omega * x };
}

/** Kinetic ½mv², elastic potential ½kx² and their sum. */
export function springEnergy(m: number, k: number, x: number, v: number): Energy {
  const kinetic = 0.5 * m * v * v;
  const potential = 0.5 * k * x * x;
  return { kinetic, potential, total: kinetic + potential };
}

// ---------------------------------------------------------------------------
// The pendulum
// ---------------------------------------------------------------------------

/** Small-angle period 2π√(l/g). */
export function smallAnglePeriod(length: number, g: number): number {
  return 2 * Math.PI * Math.sqrt(length / g);
}

/** Arithmetic–geometric mean of two positive numbers. */
export function agm(a: number, b: number): number {
  for (let i = 0; i < 40 && Math.abs(a - b) > 1e-15 * Math.abs(a); i++) {
    const mean = 0.5 * (a + b);
    b = Math.sqrt(a * b);
    a = mean;
  }
  return 0.5 * (a + b);
}

/**
 * Exact period of a pendulum released from rest at angle θ₀ (0 ≤ θ₀ < π),
 * as a multiple of the small-angle period: 1 / AGM(1, cos(θ₀/2)).
 */
export function pendulumPeriodRatio(theta0: number): number {
  return 1 / agm(1, Math.cos(Math.abs(theta0) / 2));
}

/** Exact period of a pendulum of the given length released from θ₀. */
export function pendulumPeriod(length: number, g: number, theta0: number): number {
  return smallAnglePeriod(length, g) * pendulumPeriodRatio(theta0);
}

/** The first terms of the series for the period ratio: 1 + θ₀²/16 + 11θ₀⁴/3072. */
export function pendulumPeriodSeries(theta0: number): number {
  const t2 = theta0 * theta0;
  return 1 + t2 / 16 + (11 * t2 * t2) / 3072;
}

/** Length of the pendulum whose small-angle period is `period`: g(T/2π)². */
export function pendulumLengthForPeriod(period: number, g: number): number {
  return g * (period / (2 * Math.PI)) ** 2;
}

/** Angular acceleration of a pendulum: −(g/l) sin θ. */
export function pendulumAcceleration(length: number, g: number, theta: number): number {
  return -(g / length) * Math.sin(theta);
}

/** Energy of a point mass on a massless rod; potential measured from the lowest point. */
export function pendulumEnergy(m: number, length: number, g: number, theta: number, omega: number): Energy {
  const kinetic = 0.5 * m * (length * omega) ** 2;
  const potential = m * g * length * (1 - Math.cos(theta));
  return { kinetic, potential, total: kinetic + potential };
}

/**
 * Period of q̈ = a(q) released from rest at q0, by direct numerical
 * integration (RK4 with step h; the two passages through q = 0 are located to
 * the accuracy of the integrator, and the period is twice the time between
 * them). Assumes a restoring force that is odd in q, as for a spring or a
 * pendulum.
 */
export function measurePeriod(acceleration: (q: number) => number, q0: number, h: number): number {
  const f: Derivative = (_t, y, out) => {
    out[0] = y[1];
    out[1] = acceleration(y[0]);
  };
  let y = [q0, 0];
  let t = 0;
  const crossings: number[] = [];
  for (let i = 0; i < 10_000_000 && crossings.length < 2; i++) {
    const next = rk4Step(f, t, y, h);
    if (y[0] !== 0 && next[0] * y[0] <= 0) {
      const from = y;
      const fraction = findRoot((s) => rk4Step(f, t, from, s * h)[0], 0, 1, 1e-13);
      crossings.push(t + fraction * h);
    }
    y = next;
    t += h;
  }
  return 2 * (crossings[1] - crossings[0]);
}

/**
 * A stopwatch for a running simulation: feed it (t, q) after every step and
 * it times the gap between successive upward passages through q = 0.
 */
export interface PeriodTimer {
  prevT: number;
  prevQ: number;
  lastCrossing: number;
  /** The most recent full period, or NaN before two crossings. */
  period: number;
  /** Number of complete periods timed. */
  laps: number;
}

export function newPeriodTimer(): PeriodTimer {
  return { prevT: NaN, prevQ: NaN, lastCrossing: NaN, period: NaN, laps: 0 };
}

/** Record a sample; returns true when it completes a period. */
export function timePeriod(timer: PeriodTimer, t: number, q: number): boolean {
  let lap = false;
  if (timer.prevQ < 0 && q >= 0) {
    // Linear interpolation; at the rest position the acceleration vanishes, so this is accurate.
    const crossing = timer.prevT + ((t - timer.prevT) * -timer.prevQ) / (q - timer.prevQ);
    if (Number.isFinite(timer.lastCrossing)) {
      timer.period = crossing - timer.lastCrossing;
      timer.laps++;
      lap = true;
    }
    timer.lastCrossing = crossing;
  }
  timer.prevT = t;
  timer.prevQ = q;
  return lap;
}

// ---------------------------------------------------------------------------
// Damping
// ---------------------------------------------------------------------------

export type DampingRegime = 'undamped' | 'underdamped' | 'critical' | 'overdamped';

/** Which regime a = −ω₀²x − γv is in; critical damping is γ = 2ω₀. */
export function dampingRegime(gamma: number, omega0: number): DampingRegime {
  if (gamma <= 0) return 'undamped';
  const d = gamma * gamma * 0.25 - omega0 * omega0;
  if (Math.abs(d) < 1e-9 * omega0 * omega0) return 'critical';
  return d < 0 ? 'underdamped' : 'overdamped';
}

/** Quality factor Q = ω₀/γ. */
export function qualityFactor(omega0: number, gamma: number): number {
  return omega0 / gamma;
}

/** Exact free motion of the damped oscillator a = −ω₀²x − γv, in any regime. */
export function dampedState(x0: number, v0: number, gamma: number, omega0: number, t: number): { x: number; v: number } {
  const beta = gamma / 2;
  const regime = dampingRegime(gamma, omega0);
  if (regime === 'undamped' || regime === 'underdamped') {
    const wd = Math.sqrt(omega0 * omega0 - beta * beta);
    const e = Math.exp(-beta * t);
    const c = Math.cos(wd * t);
    const s = Math.sin(wd * t);
    return {
      x: e * (x0 * c + ((v0 + beta * x0) / wd) * s),
      v: e * (v0 * c - ((omega0 * omega0 * x0 + beta * v0) / wd) * s),
    };
  }
  if (regime === 'critical') {
    const e = Math.exp(-beta * t);
    const b = v0 + beta * x0;
    return { x: e * (x0 + b * t), v: e * (v0 - beta * b * t) };
  }
  const s = Math.sqrt(beta * beta - omega0 * omega0);
  const r1 = -beta + s;
  const r2 = -beta - s;
  const c1 = (v0 - r2 * x0) / (r1 - r2);
  const c2 = (r1 * x0 - v0) / (r1 - r2);
  const e1 = Math.exp(r1 * t);
  const e2 = Math.exp(r2 * t);
  return { x: c1 * e1 + c2 * e2, v: c1 * r1 * e1 + c2 * r2 * e2 };
}

/**
 * Settling time: after release from rest at displacement 1, the last moment
 * at which the displacement is still more than `fraction` from rest.
 */
export function settlingTime(gamma: number, omega0: number, fraction = 0.01): number {
  const beta = gamma / 2;
  const slowest = beta < omega0 ? beta : beta - Math.sqrt(Math.max(0, beta * beta - omega0 * omega0));
  const horizon = (Math.log(1 / fraction) + 5) / slowest;
  const n = 40_000;
  const x = (t: number) => dampedState(1, 0, gamma, omega0, t).x;
  for (let i = n; i > 0; i--) {
    const t = (horizon * i) / n;
    const here = Math.abs(x(t));
    if (here >= fraction) {
      const later = (horizon * (i + 1)) / n;
      return i === n ? horizon : findRoot((u) => Math.abs(x(u)) - fraction, t, later, 1e-12);
    }
  }
  return 0;
}

// ---------------------------------------------------------------------------
// The driven oscillator
// ---------------------------------------------------------------------------

/**
 * A mass on a spring whose support is moved as s(t) = D cos ωt, with damping
 * against the surroundings: a = −ω₀²(x − s) − γv, so the "push" on the mass
 * is the force k·s(t).
 */
export interface DrivenOscillator {
  omega0: number;
  gamma: number;
  /** Amplitude D of the support's motion, m. */
  drive: number;
}

/** Steady-state amplitude D ω₀² / √((ω₀² − ω²)² + γ²ω²). */
export function steadyAmplitude(p: DrivenOscillator, omega: number): number {
  const d = p.omega0 * p.omega0 - omega * omega;
  return (p.drive * p.omega0 * p.omega0) / Math.hypot(d, p.gamma * omega);
}

/** Steady-state phase lag behind the support, from 0 (slow drive) through π/2 at ω₀ to π. */
export function steadyPhaseLag(p: DrivenOscillator, omega: number): number {
  return Math.atan2(p.gamma * omega, p.omega0 * p.omega0 - omega * omega);
}

/** Average power absorbed in the steady state, ½ m γ ω² A². It peaks exactly at ω₀. */
export function averagePower(p: DrivenOscillator, omega: number, m: number): number {
  const a = steadyAmplitude(p, omega);
  return 0.5 * m * p.gamma * omega * omega * a * a;
}

/** The frequency at which the amplitude peaks, √(ω₀² − γ²/2), and the amplitude there. */
export function amplitudePeak(p: DrivenOscillator): { omega: number; amplitude: number } {
  const w2 = p.omega0 * p.omega0 - 0.5 * p.gamma * p.gamma;
  if (w2 <= 0) return { omega: 0, amplitude: p.drive };
  const omega = Math.sqrt(w2);
  return { omega, amplitude: steadyAmplitude(p, omega) };
}

/** The two frequencies at which the absorbed power is half its peak value. */
export function halfPowerFrequencies(p: DrivenOscillator): [number, number] {
  // (ω₀² − ω²) = ±γω exactly.
  const root = Math.sqrt(p.omega0 * p.omega0 + 0.25 * p.gamma * p.gamma);
  return [root - 0.5 * p.gamma, root + 0.5 * p.gamma];
}

/**
 * y′ = f(t, y) for the driven oscillator, y = [x, v], with the support at
 * D cos(ωt + phase0). Used with RK4 (the system has friction and driving).
 */
export function drivenDerivative(p: DrivenOscillator, omega: number, phase0 = 0): Derivative {
  const w2 = p.omega0 * p.omega0;
  return (t, y, out) => {
    out[0] = y[1];
    out[1] = -w2 * (y[0] - p.drive * Math.cos(omega * t + phase0)) - p.gamma * y[1];
  };
}

/** Exact motion from (x0, v0) at t = 0: the steady state plus a transient that dies as e^(−γt/2). */
export function drivenState(p: DrivenOscillator, omega: number, x0: number, v0: number, t: number): { x: number; v: number } {
  const a = steadyAmplitude(p, omega);
  const lag = steadyPhaseLag(p, omega);
  const transient = dampedState(x0 - a * Math.cos(lag), v0 - a * omega * Math.sin(lag), p.gamma, p.omega0, t);
  return {
    x: a * Math.cos(omega * t - lag) + transient.x,
    v: -a * omega * Math.sin(omega * t - lag) + transient.v,
  };
}

/**
 * A lock-in measurement: accumulate x(t) against the cosine and sine of the
 * drive's phase over whole cycles to read off the amplitude and the lag of
 * the part of the motion at the drive's frequency.
 */
export interface LockIn {
  c: number;
  s: number;
  time: number;
}

export function newLockIn(): LockIn {
  return { c: 0, s: 0, time: 0 };
}

export function lockInAdd(acc: LockIn, x: number, phase: number, dt: number): void {
  acc.c += x * Math.cos(phase) * dt;
  acc.s += x * Math.sin(phase) * dt;
  acc.time += dt;
}

export function lockInResult(acc: LockIn): { amplitude: number; phaseLag: number } {
  const c = (2 * acc.c) / acc.time;
  const s = (2 * acc.s) / acc.time;
  return { amplitude: Math.hypot(c, s), phaseLag: Math.atan2(s, c) };
}

export interface MeasuredResponse {
  amplitude: number;
  phaseLag: number;
  /** Average power delivered by the push k·s(t), W. */
  powerIn: number;
  /** Average power dissipated by the damping, W. */
  powerOut: number;
}

/**
 * Measure the steady response by simulation: start from rest, run RK4 until
 * the transient has decayed by e^(−settle), then average over whole cycles.
 */
export function measureSteadyResponse(
  p: DrivenOscillator,
  omega: number,
  m = 1,
  options: { settle?: number; cycles?: number; stepsPerCycle?: number } = {},
): MeasuredResponse {
  const settle = options.settle ?? 16;
  const cycles = options.cycles ?? 4;
  const period = (2 * Math.PI) / omega;
  // Resolve whichever is faster, the drive or the oscillator's own ringing.
  const n = Math.ceil((options.stepsPerCycle ?? 200) * Math.max(1, p.omega0 / omega));
  const h = period / n;
  const f = drivenDerivative(p, omega);
  const settleCycles = Math.ceil((2 * settle) / p.gamma / period);
  let y = [0, 0];
  let step = 0;
  for (; step < settleCycles * n; step++) y = rk4Step(f, step * h, y, h);
  const acc = newLockIn();
  let powerIn = 0;
  let powerOut = 0;
  const k = m * p.omega0 * p.omega0;
  for (let i = 0; i < cycles * n; i++, step++) {
    const phase = omega * step * h;
    lockInAdd(acc, y[0], phase, h);
    powerIn += k * p.drive * Math.cos(phase) * y[1] * h;
    powerOut += m * p.gamma * y[1] * y[1] * h;
    y = rk4Step(f, step * h, y, h);
  }
  return { ...lockInResult(acc), powerIn: powerIn / acc.time, powerOut: powerOut / acc.time };
}

/** Change in kinetic energy when a push changes the velocity from v to v + dv. */
export function kickEnergy(m: number, v: number, dv: number): number {
  return 0.5 * m * ((v + dv) * (v + dv) - v * v);
}

// ---------------------------------------------------------------------------
// Two coupled pendulums
// ---------------------------------------------------------------------------

/**
 * Two pendulums of equal mass m and lengths l₁, l₂ joined at the bobs by a
 * spring of stiffness k, for small swings. Coordinates are the sideways
 * displacements x₁, x₂ of the bobs:
 *   ẍ₁ = −(g/l₁)x₁ − (k/m)(x₁ − x₂),   ẍ₂ = −(g/l₂)x₂ − (k/m)(x₂ − x₁).
 */
export interface CoupledPendulums {
  g: number;
  l1: number;
  l2: number;
  k: number;
  m: number;
}

export type Pair = [number, number];

/** Accelerations for the Verlet stepper (the system is conservative). */
export function coupledAcceleration(p: CoupledPendulums): Acceleration {
  const a1 = p.g / p.l1;
  const a2 = p.g / p.l2;
  const kappa = p.k / p.m;
  return (q, out) => {
    out[0] = -a1 * q[0] - kappa * (q[0] - q[1]);
    out[1] = -a2 * q[1] - kappa * (q[1] - q[0]);
  };
}

export interface NormalModes {
  /** Angular frequencies, slower mode first. */
  omega: Pair;
  /** Unit mode shapes (x₁, x₂), matching `omega`; the first component is not negative. */
  shapes: [Pair, Pair];
}

/** The two normal modes: eigenvalues and eigenvectors of the 2 × 2 stiffness matrix. */
export function coupledModes(p: CoupledPendulums): NormalModes {
  const kappa = p.k / p.m;
  const a = p.g / p.l1 + kappa;
  const d = p.g / p.l2 + kappa;
  const b = -kappa;
  const angle = 0.5 * Math.atan2(2 * b, a - d);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const candidates: { lambda: number; shape: Pair }[] = [
    { lambda: a * c * c + d * s * s + 2 * b * s * c, shape: [c, s] },
    { lambda: a * s * s + d * c * c - 2 * b * s * c, shape: [-s, c] },
  ];
  candidates.sort((u, v) => u.lambda - v.lambda);
  for (const mode of candidates) {
    if (mode.shape[0] < 0 || (mode.shape[0] === 0 && mode.shape[1] < 0)) mode.shape = [-mode.shape[0], -mode.shape[1]];
  }
  return {
    omega: [Math.sqrt(candidates[0].lambda), Math.sqrt(candidates[1].lambda)],
    shapes: [candidates[0].shape, candidates[1].shape],
  };
}

/** How much of each normal mode a pair of displacements (or velocities) contains. */
export function modeAmplitudes(modes: NormalModes, x: ArrayLike<number>): Pair {
  return [
    modes.shapes[0][0] * x[0] + modes.shapes[0][1] * x[1],
    modes.shapes[1][0] * x[0] + modes.shapes[1][1] * x[1],
  ];
}

/** Exact motion: each mode amplitude is a pure sine at its own frequency, and the motion is their sum. */
export function coupledState(p: CoupledPendulums, x0: Pair, v0: Pair, t: number): { x: Pair; v: Pair } {
  const modes = coupledModes(p);
  const q0 = modeAmplitudes(modes, x0);
  const u0 = modeAmplitudes(modes, v0);
  const x: Pair = [0, 0];
  const v: Pair = [0, 0];
  for (let j = 0; j < 2; j++) {
    const state = harmonicState(q0[j], u0[j], modes.omega[j], t);
    for (let i = 0; i < 2; i++) {
      x[i] += state.x * modes.shapes[j][i];
      v[i] += state.v * modes.shapes[j][i];
    }
  }
  return { x, v };
}

/** Beat period 2π/|ω₂ − ω₁|: the time for the energy to pass across and come back. */
export function beatPeriod(omega1: number, omega2: number): number {
  return (2 * Math.PI) / Math.abs(omega2 - omega1);
}

/** Energy held by each pendulum (kinetic plus gravitational), by the spring, and in all. */
export function coupledEnergies(
  p: CoupledPendulums,
  x: ArrayLike<number>,
  v: ArrayLike<number>,
): { first: number; second: number; spring: number; total: number } {
  const first = 0.5 * p.m * (v[0] * v[0] + (p.g / p.l1) * x[0] * x[0]);
  const second = 0.5 * p.m * (v[1] * v[1] + (p.g / p.l2) * x[1] * x[1]);
  const spring = 0.5 * p.k * (x[0] - x[1]) ** 2;
  return { first, second, spring, total: first + second + spring };
}

/**
 * With one pendulum released and the other at rest, the largest swing the
 * second ever reaches, as a fraction of the first one's starting amplitude,
 * squared. It is 1 for identical pendulums and less when they are detuned.
 */
export function maxTransfer(p: CoupledPendulums): number {
  const coupling = (2 * p.k) / p.m;
  const detuning = p.g / p.l1 - p.g / p.l2;
  return (coupling * coupling) / (coupling * coupling + detuning * detuning);
}

// ---------------------------------------------------------------------------
// A chain of N masses joined by springs, fixed at both ends
// ---------------------------------------------------------------------------

/** Mode frequencies ω_j = 2√(k/m) sin(jπ / 2(N + 1)), j = 1 … N, in increasing order. */
export function chainFrequencies(n: number, k: number, m: number): number[] {
  const w = 2 * Math.sqrt(k / m);
  return Array.from({ length: n }, (_, i) => w * Math.sin(((i + 1) * Math.PI) / (2 * (n + 1))));
}

/** Shape of mode j (1 … N): displacement of mass i is sin(ijπ/(N + 1)), a standing wave. */
export function chainModeShape(n: number, j: number): number[] {
  return Array.from({ length: n }, (_, i) => Math.sin(((i + 1) * j * Math.PI) / (n + 1)));
}

/** Accelerations of the chain for the Verlet stepper: each mass is pulled by its two neighbours. */
export function chainAcceleration(k: number, m: number): Acceleration {
  return (q, out) => {
    const n = q.length;
    for (let i = 0; i < n; i++) {
      const left = i > 0 ? q[i - 1] : 0;
      const right = i < n - 1 ? q[i + 1] : 0;
      out[i] = (k / m) * (left + right - 2 * q[i]);
    }
  };
}

/** Total energy of the chain: kinetic plus the stretch of all N + 1 springs. */
export function chainEnergy(k: number, m: number, q: ArrayLike<number>, v: ArrayLike<number>): number {
  let e = 0;
  for (let i = 0; i <= q.length; i++) {
    const left = i > 0 ? q[i - 1] : 0;
    const right = i < q.length ? q[i] : 0;
    e += 0.5 * k * (right - left) ** 2;
    if (i < q.length) e += 0.5 * m * v[i] * v[i];
  }
  return e;
}

/**
 * How much of each mode the chain's displacements (or velocities) contain:
 * the coefficients c_j in q_i = Σ c_j sin(ijπ/(N + 1)). Each c_j is a pure
 * sine in time at its own frequency.
 */
export function chainModeAmplitudes(q: ArrayLike<number>): number[] {
  const n = q.length;
  return Array.from({ length: n }, (_, j) => {
    const shape = chainModeShape(n, j + 1);
    let sum = 0;
    for (let i = 0; i < n; i++) sum += q[i] * shape[i];
    return (2 * sum) / (n + 1);
  });
}

/** Energy in each normal mode. Each stays constant, and they add up to the total. */
export function chainModeEnergies(k: number, m: number, q: ArrayLike<number>, v: ArrayLike<number>): number[] {
  const n = q.length;
  const omega = chainFrequencies(n, k, m);
  const c = chainModeAmplitudes(q);
  const d = chainModeAmplitudes(v);
  return omega.map((w, j) => 0.25 * m * (n + 1) * (d[j] * d[j] + w * w * c[j] * c[j]));
}

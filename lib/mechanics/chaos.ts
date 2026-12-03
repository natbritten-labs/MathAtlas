/**
 * Chaos in frictionless mechanics, for the "Chaos" lesson:
 *  1. an eighth-order Runge–Kutta stepper, and the double pendulum: equations
 *     of motion, energy, normal modes, the separation of nearby motions, the
 *     largest Lyapunov exponent, reversal, and how long a run can be trusted;
 *  2. pictures of order and chaos together: the standard map (kicked rotor),
 *     the double pendulum's Poincaré section, and its flip-time map;
 *  3. three bodies under gravity, with the special periodic motions, and the
 *     circular restricted problem with its Lagrange points.
 * Long computations are generators that yield regularly, so a demo can run
 * them in slices.
 */
import { type AdaptiveResult, type Derivative, G_EARTH, integrateAdaptive } from './integrators';
import { findRoot } from './numerics';
import { AU_KM, GM_EARTH } from './orbits';

// ---------------------------------------------------------------------------
// 0. The stepper
// ---------------------------------------------------------------------------

const S = Math.sqrt(21);
/** Cooper and Verner's eleven-stage method of order eight. */
const RK8_A = [
  [],
  [1 / 2],
  [1 / 4, 1 / 4],
  [1 / 7, (-7 - 3 * S) / 98, (21 + 5 * S) / 49],
  [(11 + S) / 84, 0, (18 + 4 * S) / 63, (21 - S) / 252],
  [(5 + S) / 48, 0, (9 + S) / 36, (-231 + 14 * S) / 360, (63 - 7 * S) / 80],
  [(10 - S) / 42, 0, (-432 + 92 * S) / 315, (633 - 145 * S) / 90, (-504 + 115 * S) / 70, (63 - 13 * S) / 35],
  [1 / 14, 0, 0, 0, (14 - 3 * S) / 126, (13 - 3 * S) / 63, 1 / 9],
  [1 / 32, 0, 0, 0, (91 - 21 * S) / 576, 11 / 72, (-385 - 75 * S) / 1152, (63 + 13 * S) / 128],
  [1 / 14, 0, 0, 0, 1 / 9, (-733 - 147 * S) / 2205, (515 + 111 * S) / 504, (-51 - 11 * S) / 56, (132 + 28 * S) / 245],
  [0, 0, 0, 0, (-42 + 7 * S) / 18, (-18 + 28 * S) / 45, (-273 - 53 * S) / 72, (301 + 53 * S) / 72, (28 - 28 * S) / 45, (49 - 7 * S) / 18],
];
const RK8_B = [1 / 20, 0, 0, 0, 0, 0, 0, 49 / 180, 16 / 45, 49 / 180, 1 / 20];

/** The same rows with the zeros left out: [stage, weight] pairs. */
const sparse = (row: number[]) => row.map((w, j) => [j, w] as const).filter(([, w]) => w !== 0);
const RK8_ROWS = RK8_A.map(sparse);
const RK8_LAST = sparse(RK8_B);

/** Advances an autonomous system's state by h, in place. */
type Stepper = (y: number[], h: number) => void;

/** An eighth-order Runge–Kutta stepper for y′ = f(y) with n components. */
export function rk8Stepper(f: Derivative, n: number): Stepper {
  const k = Array.from({ length: RK8_A.length }, () => new Array<number>(n).fill(0));
  const tmp = new Array<number>(n).fill(0);
  return (y, h) => {
    for (let s = 0; s < RK8_ROWS.length; s++) {
      const row = RK8_ROWS[s];
      for (let i = 0; i < n; i++) {
        let v = 0;
        for (let j = 0; j < row.length; j++) v += row[j][1] * k[row[j][0]][i];
        tmp[i] = y[i] + h * v;
      }
      f(0, tmp, k[s]);
    }
    for (let i = 0; i < n; i++) {
      let v = 0;
      for (let j = 0; j < RK8_LAST.length; j++) v += RK8_LAST[j][1] * k[RK8_LAST[j][0]][i];
      y[i] += h * v;
    }
  };
}

// ---------------------------------------------------------------------------
// 1. The double pendulum. State [θ₁, θ₂, θ̇₁, θ̇₂], both angles from straight
//    down. Two point masses on two rigid massless rods, no friction.
// ---------------------------------------------------------------------------

export interface DoublePendulum {
  m1: number;
  m2: number;
  l1: number;
  l2: number;
  g: number;
}

/** 1 kg and 1 m for both arms. */
export const EQUAL_PENDULUM: DoublePendulum = { m1: 1, m2: 1, l1: 1, l2: 1, g: G_EARTH };

/** The step used for every double-pendulum run the reader watches, s. */
export const PENDULUM_STEP = 1 / 400;

/** Lagrange's equations for both angles, solved for the angular accelerations. */
export function doublePendulumDerivative({ m1, m2, l1, l2, g }: DoublePendulum): Derivative {
  const m = m1 + m2;
  return (_, y, out) => {
    const [a, b, u, w] = [y[0], y[1], y[2], y[3]];
    const s = Math.sin(a - b);
    const c = Math.cos(a - b);
    // First equation divided by l₁, second by m₂l₂.
    const r1 = -m2 * l2 * w * w * s - m * g * Math.sin(a);
    const r2 = l1 * u * u * s - g * Math.sin(b);
    const det = m1 + m2 * s * s;
    out[0] = u;
    out[1] = w;
    out[2] = (r1 - m2 * c * r2) / (l1 * det);
    out[3] = (m * r2 - c * r1) / (l2 * det);
  };
}

export const pendulumStepper = (p: DoublePendulum): Stepper => rk8Stepper(doublePendulumDerivative(p), 4);

/** Potential energy of the two masses, zero when both arms hang straight down. */
function pendulumPotential({ m1, m2, l1, l2, g }: DoublePendulum, a: number, b: number): number {
  return (m1 + m2) * g * l1 * (1 - Math.cos(a)) + m2 * g * l2 * (1 - Math.cos(b));
}

export function pendulumEnergy(p: DoublePendulum, y: ArrayLike<number>): { kinetic: number; potential: number; total: number } {
  const { m1, m2, l1, l2 } = p;
  const kinetic =
    0.5 * (m1 + m2) * l1 * l1 * y[2] * y[2] +
    0.5 * m2 * l2 * l2 * y[3] * y[3] +
    m2 * l1 * l2 * y[2] * y[3] * Math.cos(y[0] - y[1]);
  const potential = pendulumPotential(p, y[0], y[1]);
  return { kinetic, potential, total: kinetic + potential };
}

/** The momenta that go with the two angles, p = ∂L/∂θ̇. */
export function pendulumMomenta({ m1, m2, l1, l2 }: DoublePendulum, y: ArrayLike<number>): [number, number] {
  const c = m2 * l1 * l2 * Math.cos(y[0] - y[1]);
  return [(m1 + m2) * l1 * l1 * y[2] + c * y[3], c * y[2] + m2 * l2 * l2 * y[3]];
}

/** Angular frequencies (slow, fast) of the two normal modes of small swings. */
export function normalModes({ m1, m2, l1, l2, g }: DoublePendulum): [number, number] {
  const m = m1 + m2;
  // det(K − ω²M) = 0 with M = [[m l₁², m₂l₁l₂], [m₂l₁l₂, m₂l₂²]], K = diag(m g l₁, m₂ g l₂).
  const a = m1 * l1 * l2;
  const b = -m * g * (l1 + l2);
  const c = m * g * g;
  const root = Math.sqrt(b * b - 4 * a * c);
  return [Math.sqrt((-b - root) / (2 * a)), Math.sqrt((-b + root) / (2 * a))];
}

/** An angle brought into (−π, π]. */
export function wrapAngle(a: number): number {
  const w = a - 2 * Math.PI * Math.floor((a + Math.PI) / (2 * Math.PI));
  return w === -Math.PI ? Math.PI : w;
}

/**
 * The distance between two states, in radians: both angle differences (round
 * the circle) and both angular-velocity differences times √(l₁/g), the time
 * scale of a swing.
 */
export function stateSeparation(p: DoublePendulum, a: ArrayLike<number>, b: ArrayLike<number>): number {
  const w = p.l1 / p.g;
  const d0 = wrapAngle(a[0] - b[0]);
  const d1 = wrapAngle(a[1] - b[1]);
  return Math.sqrt(d0 * d0 + d1 * d1 + w * ((a[2] - b[2]) ** 2 + (a[3] - b[3]) ** 2));
}

/** Least-squares slope and value at t = 0 of ln d against t. NaN with fewer than three points. */
export function growthFit(ts: readonly number[], ds: readonly number[]): { rate: number; start: number } {
  let n = 0;
  let st = 0;
  let sy = 0;
  let stt = 0;
  let sty = 0;
  for (let i = 0; i < ts.length; i++) {
    if (!(ds[i] > 0)) continue;
    const y = Math.log(ds[i]);
    n++;
    st += ts[i];
    sy += y;
    stt += ts[i] * ts[i];
    sty += ts[i] * y;
  }
  if (n < 3) return { rate: NaN, start: NaN };
  const rate = (n * sty - st * sy) / (n * stt - st * st);
  return { rate, start: Math.exp((sy - rate * st) / n) };
}

/** How long until an error of `delta` has grown to `tolerance` at e^(λt). */
export function forecastTime(lambda: number, delta: number, tolerance: number): number {
  return lambda > 0 ? Math.max(0, Math.log(tolerance / delta) / lambda) : Infinity;
}

export interface LyapunovEstimate {
  /** Simulated time used, s. */
  t: number;
  /** Largest Lyapunov exponent, 1/s. */
  lambda: number;
}

/**
 * The largest Lyapunov exponent by the standard renormalisation method: follow
 * a companion 10⁻⁸ away, and every 0.1 s record how far the separation has
 * grown and pull it back to 10⁻⁸ along the same direction. Yields the running
 * average after each such interval.
 */
export function* lyapunovRun(p: DoublePendulum, start: readonly number[], duration: number, h = PENDULUM_STEP): Generator<LyapunovEstimate> {
  const step = pendulumStepper(p);
  const d0 = 1e-8;
  const per = Math.max(1, Math.round(0.1 / h));
  const a = start.slice();
  const b = start.slice();
  b[0] += d0;
  let sum = 0;
  const n = Math.round(duration / (per * h));
  for (let i = 1; i <= n; i++) {
    for (let j = 0; j < per; j++) {
      step(a, h);
      step(b, h);
    }
    const d = stateSeparation(p, a, b);
    sum += Math.log(d / d0);
    for (let k = 0; k < 4; k++) b[k] = a[k] + ((b[k] - a[k]) * d0) / d;
    yield { t: i * per * h, lambda: sum / (i * per * h) };
  }
}

/** Run a generator to its end and return the last value. */
export function finish<T>(run: Iterable<T>): T | undefined {
  let last: T | undefined;
  for (const value of run) last = value;
  return last;
}

export interface TrustCheck {
  t: number;
  /** Separation, radians, between this run and the same start stepped half as far at a time. */
  error: number;
}

/**
 * A measurement of how long a run can be trusted: the same start stepped with
 * h and with h/2. Nothing differs but the arithmetic, so once they part neither
 * is the true future of that start. Yields about every 0.1 s.
 */
export function* trustRun(p: DoublePendulum, start: readonly number[], duration: number, h = PENDULUM_STEP): Generator<TrustCheck> {
  const step = pendulumStepper(p);
  const a = start.slice();
  const b = start.slice();
  const per = Math.max(1, Math.round(0.1 / h));
  const n = Math.round(duration / (per * h));
  for (let i = 1; i <= n; i++) {
    for (let j = 0; j < per; j++) {
      step(a, h);
      step(b, h / 2);
      step(b, h / 2);
    }
    yield { t: i * per * h, error: stateSeparation(p, a, b) };
  }
}

export interface ReturnCheck {
  /** Seconds run forwards, and then backwards. */
  T: number;
  /** How far from the start it ends, radians. */
  error: number;
}

/**
 * For each of the increasing `times`, run forwards that long and then
 * backwards as long. Yields null while still at work on the next one.
 */
export function* reversalRun(
  p: DoublePendulum,
  start: readonly number[],
  times: readonly number[],
  h = PENDULUM_STEP,
): Generator<ReturnCheck | null> {
  const step = pendulumStepper(p);
  const ahead = start.slice();
  let done = 0;
  for (const T of times) {
    const n = Math.round(T / h);
    for (; done < n; done++) {
      step(ahead, h);
      if (done % 500 === 499) yield null;
    }
    const y = ahead.slice();
    for (let i = 0; i < n; i++) {
      step(y, -h);
      if (i % 500 === 499) yield null;
    }
    yield { T, error: stateSeparation(p, y, start) };
  }
}

// ---------------------------------------------------------------------------
// 2a. The standard map: a freely turning rotor kicked once a turn of the clock
//     with strength K sin θ. Units: one kick per unit time, unit moment of
//     inertia, so the momentum p is the angle turned between kicks.
// ---------------------------------------------------------------------------

/** Greene's value (1979) for the kick at which the last curve spanning all angles breaks. */
export const GREENE_K = 0.971635;

/** One kick and one free turn; neither angle nor momentum is wrapped. */
export function standardMap(theta: number, p: number, K: number): [number, number] {
  const q = p + K * Math.sin(theta);
  return [theta + q, q];
}

/** The map's matrix of derivatives [[∂θ′/∂θ, ∂θ′/∂p], [∂p′/∂θ, ∂p′/∂p]]. */
export function standardMapJacobian(theta: number, K: number): [[number, number], [number, number]] {
  const c = K * Math.cos(theta);
  return [
    [1 + c, 1],
    [c, 1],
  ];
}

/** An angle brought into [0, 2π). */
export function turn(a: number): number {
  const w = a - 2 * Math.PI * Math.floor(a / (2 * Math.PI));
  return w >= 2 * Math.PI ? 0 : w;
}

export interface KickedOrbit {
  theta: number;
  /** Unwrapped momentum. */
  p: number;
  pMin: number;
  pMax: number;
  kicks: number;
  /** Tangent vector and the running sum of its log growth. */
  u: number;
  v: number;
  growth: number;
}

export function newKickedOrbit(theta: number, p: number): KickedOrbit {
  return { theta, p, pMin: p, pMax: p, kicks: 0, u: 1, v: 0, growth: 0 };
}

/** Kick once, in place, carrying a tangent vector along for the Lyapunov exponent. */
export function kick(o: KickedOrbit, K: number): void {
  const c = K * Math.cos(o.theta);
  const v = c * o.u + o.v;
  const u = o.u + v;
  [o.theta, o.p] = standardMap(o.theta, o.p, K);
  o.theta = turn(o.theta);
  const size = Math.hypot(u, v);
  o.growth += Math.log(size);
  o.u = u / size;
  o.v = v / size;
  o.kicks++;
  o.pMin = Math.min(o.pMin, o.p);
  o.pMax = Math.max(o.pMax, o.p);
}

/** Lyapunov exponent so far, per kick. */
export const kickedExponent = (o: KickedOrbit): number => (o.kicks ? o.growth / o.kicks : 0);

/**
 * Kick a crowd of rotors that start with momentum p0 and evenly spread angles;
 * returns the mean of (p − p0)² after 0, 1, 2, … kicks.
 */
export function momentumSpread(K: number, rotors: number, kicks: number, p0 = 0): number[] {
  const theta = Array.from({ length: rotors }, (_, i) => (2 * Math.PI * (i + 0.5)) / rotors);
  const p = new Array<number>(rotors).fill(p0);
  const out = [0];
  for (let n = 0; n < kicks; n++) {
    let sum = 0;
    for (let i = 0; i < rotors; i++) {
      const [a, q] = standardMap(theta[i], p[i], K);
      theta[i] = turn(a);
      p[i] = q;
      sum += (q - p0) ** 2;
    }
    out.push(sum / rotors);
  }
  return out;
}

// ---------------------------------------------------------------------------
// 2b. The double pendulum's Poincaré section: (θ₁, p₁) each time the lower arm
//     swings through straight down in the positive sense.
// ---------------------------------------------------------------------------

/** The largest |p₁| the energy allows at θ₁ on the section, or NaN where it cannot be. */
export function sectionLimit(p: DoublePendulum, energy: number, theta1: number): number {
  const spare = energy - pendulumPotential(p, theta1, 0);
  // At fixed p₁ the least kinetic energy is p₁²/(2(m₁ + m₂)l₁²), reached when θ̇₂ = 0.
  return spare >= 0 ? Math.sqrt(2 * (p.m1 + p.m2) * p.l1 * p.l1 * spare) : NaN;
}

/** The state on the section with this θ₁, p₁ and energy, or null if there is none. */
export function sectionState(p: DoublePendulum, energy: number, theta1: number, p1: number): number[] | null {
  const { m1, m2, l1, l2 } = p;
  const spare = energy - pendulumPotential(p, theta1, 0);
  const c = Math.cos(theta1);
  const A = (m1 + m2) * l1 * l1;
  const B = m2 * l1 * l2 * c;
  const D = m2 * l2 * l2;
  // θ̇₁ = (p₁ − Bθ̇₂)/A turns the kinetic energy into p₁²/2A + ½(D − B²/A)θ̇₂².
  const left = spare - (p1 * p1) / (2 * A);
  if (!(left > 0)) return null;
  const w = Math.sqrt((2 * left) / (D - (B * B) / A));
  return [theta1, 0, (p1 - B * w) / A, w];
}

export interface SectionOrbit {
  y: number[];
  t: number;
  /** Points so far, as θ₁, p₁ pairs. */
  points: number[];
}

export const newSectionOrbit = (p: DoublePendulum, state: readonly number[]): SectionOrbit => ({
  y: state.slice(),
  t: 0,
  points: [wrapAngle(state[0]), pendulumMomenta(p, state)[0]],
});

/** The step used for sections, s; the crossing itself is located by Newton's method. */
const SECTION_STEP = 1 / 160;

/** Advance until the next crossing and record it. Gives up after `limit` seconds without one. */
export function nextCrossing(p: DoublePendulum, step: Stepper, o: SectionOrbit, limit = 60): boolean {
  const y = o.y;
  const n = Math.ceil(limit / SECTION_STEP);
  for (let i = 0; i < n; i++) {
    const before = Math.floor(y[1] / (2 * Math.PI));
    step(y, SECTION_STEP);
    o.t += SECTION_STEP;
    const after = Math.floor(y[1] / (2 * Math.PI));
    if (after > before) {
      const at = y.slice();
      for (let k = 0; k < 4; k++) step(at, -(at[1] - after * 2 * Math.PI) / at[3]);
      o.points.push(wrapAngle(at[0]), pendulumMomenta(p, at)[0]);
      return true;
    }
  }
  return false;
}

// ---------------------------------------------------------------------------
// 2c. How long until either arm flips over, from rest?
// ---------------------------------------------------------------------------

/**
 * The least energy, above hanging at rest, with which either arm can be upside
 * down: the lower arm alone up, or the upper arm up with the lower hanging from it.
 */
export function flipEnergy({ m1, m2, l1, l2, g }: DoublePendulum): number {
  return Math.min(2 * m2 * g * l2, 2 * (m1 + m2) * g * l1);
}

/** Whether energy conservation forbids a flip for ever after release from rest at these angles. */
export function flipForbidden(p: DoublePendulum, a: number, b: number): boolean {
  return pendulumPotential(p, a, b) < flipEnergy(p);
}

/** Step for the flip map, s: a coarse RK4, since 10⁴ starts have to be followed. */
export const FLIP_STEP = 1 / 100;

/**
 * Seconds from rest at (a, b) until either arm first passes straight up, or
 * Infinity if it has not within `limit`. Fourth-order Runge–Kutta, written out
 * for speed.
 */
export function flipTime(p: DoublePendulum, a0: number, b0: number, limit: number, h = FLIP_STEP): number {
  if (flipForbidden(p, a0, b0)) return Infinity;
  const { m1, m2, l1, l2, g } = p;
  const m = m1 + m2;
  let a = a0;
  let b = b0;
  let u = 0;
  let w = 0;
  let A = 0;
  let B = 0;
  const accelerate = (x: number, y: number, vx: number, vy: number) => {
    const s = Math.sin(x - y);
    const c = Math.cos(x - y);
    const r1 = -m2 * l2 * vy * vy * s - m * g * Math.sin(x);
    const r2 = l1 * vx * vx * s - g * Math.sin(y);
    const det = m1 + m2 * s * s;
    A = (r1 - m2 * c * r2) / (l1 * det);
    B = (m * r2 - c * r1) / (l2 * det);
  };
  const n = Math.round(limit / h);
  for (let i = 1; i <= n; i++) {
    accelerate(a, b, u, w);
    const [A1, B1] = [A, B];
    const [u2, w2] = [u + (h / 2) * A1, w + (h / 2) * B1];
    accelerate(a + (h / 2) * u, b + (h / 2) * w, u2, w2);
    const [A2, B2] = [A, B];
    const [u3, w3] = [u + (h / 2) * A2, w + (h / 2) * B2];
    accelerate(a + (h / 2) * u2, b + (h / 2) * w2, u3, w3);
    const [A3, B3] = [A, B];
    const [u4, w4] = [u + h * A3, w + h * B3];
    accelerate(a + h * u3, b + h * w3, u4, w4);
    a += (h / 6) * (u + 2 * u2 + 2 * u3 + u4);
    b += (h / 6) * (w + 2 * w2 + 2 * w3 + w4);
    u += (h / 6) * (A1 + 2 * A2 + 2 * A3 + A);
    w += (h / 6) * (B1 + 2 * B2 + 2 * B3 + B);
    if (Math.abs(a) > Math.PI || Math.abs(b) > Math.PI) return i * h;
  }
  return Infinity;
}

// ---------------------------------------------------------------------------
// 3a. Three bodies in a plane. State [x₁, y₁, x₂, y₂, x₃, y₃, then velocities].
//     Units: AU, solar masses, and years/2π, in which G = 1 and a light body
//     circles one Sun at 1 AU with speed 1 (29.78 km/s).
// ---------------------------------------------------------------------------

type Masses = readonly [number, number, number];

/** A unit of speed, AU per (year/2π), in km/s. */
export const SPEED_UNIT_KM_S = (2 * Math.PI * AU_KM) / (365.25 * 86400);

const PAIRS = [
  [0, 1],
  [0, 2],
  [1, 2],
] as const;

/**
 * Newton's gravity between the three. `watch`, if given, is lowered to the
 * smallest separation met in any evaluation, so a close encounter is not
 * missed between steps.
 */
export function threeBodyDerivative(masses: Masses, watch?: { closest: number }): Derivative {
  return (_, y, out) => {
    for (let i = 0; i < 6; i++) {
      out[i] = y[6 + i];
      out[6 + i] = 0;
    }
    for (const [i, j] of PAIRS) {
      const dx = y[2 * j] - y[2 * i];
      const dy = y[2 * j + 1] - y[2 * i + 1];
      const r2 = dx * dx + dy * dy;
      const r = Math.sqrt(r2);
      if (watch && r < watch.closest) watch.closest = r;
      const k = 1 / (r2 * r);
      out[6 + 2 * i] += masses[j] * k * dx;
      out[7 + 2 * i] += masses[j] * k * dy;
      out[6 + 2 * j] -= masses[i] * k * dx;
      out[7 + 2 * j] -= masses[i] * k * dy;
    }
  };
}

export interface Invariants {
  kinetic: number;
  potential: number;
  energy: number;
  px: number;
  py: number;
  /** Angular momentum about the origin. */
  L: number;
}

export function threeBodyInvariants(masses: Masses, y: ArrayLike<number>): Invariants {
  let kinetic = 0;
  let potential = 0;
  let px = 0;
  let py = 0;
  let L = 0;
  for (let i = 0; i < 3; i++) {
    const vx = y[6 + 2 * i];
    const vy = y[7 + 2 * i];
    kinetic += 0.5 * masses[i] * (vx * vx + vy * vy);
    px += masses[i] * vx;
    py += masses[i] * vy;
    L += masses[i] * (y[2 * i] * vy - y[2 * i + 1] * vx);
  }
  for (const [i, j] of PAIRS) potential -= (masses[i] * masses[j]) / Math.hypot(y[2 * i] - y[2 * j], y[2 * i + 1] - y[2 * j + 1]);
  return { kinetic, potential, energy: kinetic + potential, px, py, L };
}

/** The same state seen from the centre of mass, at rest at the origin. */
export function toCentreOfMass(masses: Masses, y: readonly number[]): number[] {
  const m = masses[0] + masses[1] + masses[2];
  const out = y.slice();
  for (const offset of [0, 1, 6, 7]) {
    let mean = 0;
    for (let i = 0; i < 3; i++) mean += (masses[i] * y[offset + 2 * i]) / m;
    for (let i = 0; i < 3; i++) out[offset + 2 * i] -= mean;
  }
  return out;
}

/** Local error allowed per step (absolute and relative) in the three-body runs. */
const THREE_BODY_TOLERANCE = 1e-11;

/**
 * Follow three bodies from t0 to t1 with the adaptive Dormand–Prince stepper,
 * whose step shrinks by itself in a close encounter. Stops early after
 * `maxSteps` steps.
 */
export function advanceThreeBody(derivative: Derivative, t0: number, y: number[], t1: number, h: number, maxSteps = 100000): AdaptiveResult {
  return integrateAdaptive(derivative, t0, y, t1, { tolerance: THREE_BODY_TOLERANCE, h, maxSteps });
}

/** Sum over the bodies of how far apart two systems' positions are, as a root sum of squares. */
export function configurationSeparation(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < 6; i++) s += (a[i] - b[i]) ** 2;
  return Math.sqrt(s);
}

/**
 * Which body, if any, is escaping: it is far from the other two compared with
 * their separation, moving away, and has enough energy relative to them never
 * to return, while they are bound to each other.
 */
export function escaping(masses: Masses, y: ArrayLike<number>): { body: number; speed: number; pairAxis: number } | null {
  for (let i = 0; i < 3; i++) {
    const [j, k] = [0, 1, 2].filter((n) => n !== i);
    const M = masses[j] + masses[k];
    if (M === 0) continue;
    const at = (n: number) => (masses[j] * y[2 * j + n] + masses[k] * y[2 * k + n]) / M;
    const vel = (n: number) => (masses[j] * y[6 + 2 * j + n] + masses[k] * y[6 + 2 * k + n]) / M;
    const X = y[2 * i] - at(0);
    const Y = y[2 * i + 1] - at(1);
    const VX = y[6 + 2 * i] - vel(0);
    const VY = y[7 + 2 * i] - vel(1);
    const R = Math.hypot(X, Y);
    const r = Math.hypot(y[2 * j] - y[2 * k], y[2 * j + 1] - y[2 * k + 1]);
    const v2 = (y[6 + 2 * j] - y[6 + 2 * k]) ** 2 + (y[7 + 2 * j] - y[7 + 2 * k]) ** 2;
    const inner = v2 / 2 - M / r;
    if (inner >= 0) continue;
    const pairAxis = -M / (2 * inner);
    const outer = (VX * VX + VY * VY) / 2 - (M + masses[i]) / R;
    if (outer > 0 && X * VX + Y * VY > 0 && R > 5 * Math.max(r, pairAxis)) return { body: i, speed: Math.sqrt(2 * outer), pairAxis };
  }
  return null;
}

/** Lagrange's equilateral triangle, side `side`, turning rigidly at angular speed √(M/side³). */
export function lagrangeTriangle(masses: Masses, side: number): { y: number[]; omega: number } {
  const M = masses[0] + masses[1] + masses[2];
  const omega = Math.sqrt(M / side ** 3);
  const raw = [0, 0, side, 0, side / 2, (side * Math.sqrt(3)) / 2, 0, 0, 0, 0, 0, 0];
  return { y: spin(toCentreOfMass(masses, raw), omega), omega };
}

/** Give each body the velocity of rigid rotation about the origin. */
function spin(y: number[], omega: number): number[] {
  for (let i = 0; i < 3; i++) {
    y[6 + 2 * i] = -omega * y[2 * i + 1];
    y[7 + 2 * i] = omega * y[2 * i];
  }
  return y;
}

/**
 * Gascheau's number (m₁m₂ + m₂m₃ + m₃m₁)/M². The turning triangle is stable to
 * small nudges only if this is below 1/27.
 */
export function gascheau(masses: Masses): number {
  const [a, b, c] = masses;
  return (a * b + b * c + c * a) / (a + b + c) ** 2;
}

/** With the third mass negligible, the mass ratio of the other two at which the triangle becomes stable. */
export const GASCHEAU_RATIO = (25 + Math.sqrt(621)) / 2;

/** Euler's rigidly turning straight line, body 2 in the middle, with bodies 1 and 2 a distance `gap` apart. */
export function eulerLine(masses: Masses, gap: number): { y: number[]; omega: number } {
  const [a, b, c] = masses;
  // Accelerations on the line with body 2 at 0, 1 at −gap and 3 at +x·gap.
  const pulls = (x: number) => {
    const A1 = b + c / (1 + x) ** 2;
    const A2 = -a + c / (x * x);
    const A3 = -a / (1 + x) ** 2 - b / (x * x);
    return [A1, A2, A3];
  };
  // Rigid rotation needs (A₂ − A₁)/1 = (A₃ − A₂)/x.
  const x = findRoot(
    (s) => {
      const [A1, A2, A3] = pulls(s);
      return (A2 - A1) * s - (A3 - A2);
    },
    1e-3,
    1e3,
    1e-14,
    400,
  );
  const [A1, A2] = pulls(x);
  const omega = Math.sqrt((A1 - A2) / gap ** 3);
  return { y: spin(toCentreOfMass(masses, [-gap, 0, 0, 0, x * gap, 0, 0, 0, 0, 0, 0, 0]), omega), omega };
}

/** The figure-eight, three unit masses: Chenciner and Montgomery's published initial conditions. */
export const FIGURE_EIGHT: readonly number[] = [
  0.97000436, -0.24308753, -0.97000436, 0.24308753, 0, 0, 0.93240737 / 2, 0.86473146 / 2, 0.93240737 / 2, 0.86473146 / 2, -0.93240737,
  -0.86473146,
];
export const FIGURE_EIGHT_PERIOD = 6.32591398;

/** Burrau's problem: masses 3, 4, 5 at rest, each at the corner of a 3-4-5 triangle facing the side of its own length. */
export const BURRAU: { masses: Masses; y: readonly number[] } = {
  masses: [3, 4, 5],
  y: [1, 3, -2, -1, 1, -1, 0, 0, 0, 0, 0, 0],
};

/** A star, a planet circling it and a moon circling the planet. */
export function hierarchy(masses: Masses, planetAt: number, moonAt: number): number[] {
  const [a, b, c] = masses;
  const v = Math.sqrt((a + b + c) / planetAt);
  const w = Math.sqrt((b + c) / moonAt);
  // The moon's circle is about the planet–moon pair's own centre.
  const inner = (s: number) => [planetAt + s * moonAt, s * w + v] as const;
  const [xb, vb] = inner(-c / (b + c));
  const [xc, vc] = inner(b / (b + c));
  return toCentreOfMass(masses, [0, 0, xb, 0, xc, 0, 0, 0, 0, vb, 0, vc]);
}

/** A light body sharing the second body's circle about the first, `ahead` radians in front of it. */
export function coOrbital(masses: Masses, radius: number, ahead: number): number[] {
  const M = masses[0] + masses[1];
  const omega = Math.sqrt(M / radius ** 3);
  // Placed about the first body, then given the rigid rotation about the pair's centre.
  const back = (masses[1] * radius) / M;
  const y = [-back, 0, radius - back, 0, -back + radius * Math.cos(ahead), radius * Math.sin(ahead), 0, 0, 0, 0, 0, 0];
  return spin(y, omega);
}

/** The angle from body 2 to body 3 as seen from body 1. */
export function angleAhead(y: ArrayLike<number>): number {
  return wrapAngle(Math.atan2(y[5] - y[1], y[4] - y[0]) - Math.atan2(y[3] - y[1], y[2] - y[0]));
}

// ---------------------------------------------------------------------------
// 3b. The circular restricted problem in the turning frame. Masses 1 − μ at
//     (−μ, 0) and μ at (1 − μ, 0), unit separation and unit angular speed;
//     a massless probe with state [x, y, ẋ, ẏ].
// ---------------------------------------------------------------------------

/** U = ½(x² + y²) + (1 − μ)/r₁ + μ/r₂; the effective potential energy per kilogram is −U. */
export function restrictedU(mu: number, x: number, y: number): number {
  return 0.5 * (x * x + y * y) + (1 - mu) / Math.hypot(x + mu, y) + mu / Math.hypot(x - 1 + mu, y);
}

/** Gradient of U, the probe's acceleration if released at rest in the turning frame. */
export function restrictedGradient(mu: number, x: number, y: number): [number, number] {
  const a = (1 - mu) / Math.hypot(x + mu, y) ** 3;
  const b = mu / Math.hypot(x - 1 + mu, y) ** 3;
  return [x - a * (x + mu) - b * (x - 1 + mu), y - (a + b) * y];
}

export function restrictedDerivative(mu: number, watch?: { r1: number; r2: number }): Derivative {
  return (_, s, out) => {
    const [gx, gy] = restrictedGradient(mu, s[0], s[1]);
    if (watch) {
      watch.r1 = Math.min(watch.r1, Math.hypot(s[0] + mu, s[1]));
      watch.r2 = Math.min(watch.r2, Math.hypot(s[0] - 1 + mu, s[1]));
    }
    out[0] = s[2];
    out[1] = s[3];
    out[2] = gx + 2 * s[3];
    out[3] = gy - 2 * s[2];
  };
}

/** The Jacobi constant C = 2U − v²; the probe can only be where 2U ≥ C. */
export function jacobi(mu: number, s: ArrayLike<number>): number {
  return 2 * restrictedU(mu, s[0], s[1]) - s[2] * s[2] - s[3] * s[3];
}

/** The five Lagrange points, L1 (between), L2 (beyond the lighter), L3 (beyond the heavier), L4 (ahead), L5 (behind). */
export function lagrangePoints(mu: number): [number, number][] {
  const pull = (x: number) => restrictedGradient(mu, x, 0)[0];
  const lo = -mu;
  const hi = 1 - mu;
  const tiny = 1e-3 * Math.cbrt(mu / 3);
  const root = (a: number, b: number) => findRoot(pull, a, b, 1e-15, 400);
  return [
    [root(lo + 0.2, hi - tiny), 0],
    [root(hi + tiny, hi + 2), 0],
    [root(lo - 2, lo - 0.2), 0],
    [0.5 - mu, Math.sqrt(3) / 2],
    [0.5 - mu, -Math.sqrt(3) / 2],
  ];
}

const GM_SUN_KM = 1.32712440018e11;

/** Earth's share of the Sun–Earth mass. */
export const MU_SUN_EARTH = GM_EARTH / (GM_SUN_KM + GM_EARTH);
/** Jupiter's share of the Sun–Jupiter mass (the Sun is 1047.35 Jupiters). */
export const MU_SUN_JUPITER = 1 / 1048.35;
/** The Moon's share of the Earth–Moon mass (the Earth is 81.3006 Moons). */
export const MU_EARTH_MOON = 1 / 82.3006;

/** Distance from the Earth to the Sun–Earth L2 point, km. */
export function sunEarthL2(): { computed: number; hill: number } {
  const [x] = lagrangePoints(MU_SUN_EARTH)[1];
  return { computed: (x - (1 - MU_SUN_EARTH)) * AU_KM, hill: Math.cbrt(MU_SUN_EARTH / 3) * AU_KM };
}

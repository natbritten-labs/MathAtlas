/**
 * Work and energy for the Classical Mechanics lessons.
 *
 * Three groups:
 *  - a bead (a roller-coaster cart) on a track given as a smooth curve y(x):
 *    the constraint is handled exactly by using x as the coordinate, with
 *    gravity, optional sliding friction, the normal force (including where it
 *    would have to become negative) and a running total of the heat produced;
 *  - work: the area under a force–distance graph, a crate pushed along a floor
 *    (the work–energy theorem by measurement), a spring launcher, simple
 *    machines and power;
 *  - motion in a one-dimensional potential U(x): allowed regions and turning
 *    points, equilibria and their stability, the period by quadrature, the
 *    escape energy, and a time-stepper that measures its own period.
 * SI units throughout.
 */
import { G_EARTH, G_NEWTON, rk4Step, verletStep, type Derivative } from './integrators';
import { findRoot } from './numerics';
import type { Vec2 } from './vec';

// ---------------------------------------------------------------------------------------------
// Curves: a track's height or a potential energy, as a function of x
// ---------------------------------------------------------------------------------------------

/** A smooth function of x on [xMin, xMax] with its first two derivatives. */
export interface Curve {
  xMin: number;
  xMax: number;
  y: (x: number) => number;
  dy: (x: number) => number;
  d2y: (x: number) => number;
}

/**
 * The natural cubic spline through the points (sorted by x here): a curve with
 * continuous slope and continuous second derivative, so a bead riding it feels
 * no jolt in the normal force at the control points.
 */
export function splineCurve(points: Vec2[]): Curve {
  const pts = [...points].sort((a, b) => a.x - b.x);
  const n = pts.length;
  if (n < 2) throw new Error('splineCurve: at least two points are needed');
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  // Second derivatives at the knots, zero at both ends (Thomas algorithm).
  const m = new Array<number>(n).fill(0);
  if (n > 2) {
    const c = new Array<number>(n).fill(0);
    const d = new Array<number>(n).fill(0);
    for (let i = 1; i < n - 1; i++) {
      const h0 = xs[i] - xs[i - 1];
      const h1 = xs[i + 1] - xs[i];
      const diag = 2 * (h0 + h1) - h0 * c[i - 1];
      const rhs = 6 * ((ys[i + 1] - ys[i]) / h1 - (ys[i] - ys[i - 1]) / h0);
      c[i] = h1 / diag;
      d[i] = (rhs - h0 * d[i - 1]) / diag;
    }
    for (let i = n - 2; i >= 1; i--) m[i] = d[i] - c[i] * m[i + 1];
  }
  const segment = (x: number): number => {
    let lo = 0;
    let hi = n - 2;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (xs[mid] <= x) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  };
  const xMin = xs[0];
  const xMax = xs[n - 1];
  const clamp = (x: number) => Math.min(xMax, Math.max(xMin, x));
  return {
    xMin,
    xMax,
    y: (raw) => {
      const x = clamp(raw);
      const i = segment(x);
      const h = xs[i + 1] - xs[i];
      const a = xs[i + 1] - x;
      const b = x - xs[i];
      return (
        (m[i] * a * a * a + m[i + 1] * b * b * b) / (6 * h) +
        (ys[i] / h - (m[i] * h) / 6) * a +
        (ys[i + 1] / h - (m[i + 1] * h) / 6) * b
      );
    },
    dy: (raw) => {
      const x = clamp(raw);
      const i = segment(x);
      const h = xs[i + 1] - xs[i];
      const a = xs[i + 1] - x;
      const b = x - xs[i];
      return (
        (-m[i] * a * a + m[i + 1] * b * b) / (2 * h) - (ys[i] / h - (m[i] * h) / 6) + (ys[i + 1] / h - (m[i + 1] * h) / 6)
      );
    },
    d2y: (raw) => {
      const x = clamp(raw);
      const i = segment(x);
      const h = xs[i + 1] - xs[i];
      return (m[i] * (xs[i + 1] - x) + m[i + 1] * (x - xs[i])) / h;
    },
  };
}

/** The bottom of a circle of the given radius, lowest at x = 0, y = 0. */
export function circularDip(radius: number, halfWidth: number): Curve {
  const root = (x: number) => Math.sqrt(radius * radius - x * x);
  return {
    xMin: -halfWidth,
    xMax: halfWidth,
    y: (x) => radius - root(x),
    dy: (x) => x / root(x),
    d2y: (x) => (radius * radius) / root(x) ** 3,
  };
}

// ---------------------------------------------------------------------------------------------
// A bead on a track
// ---------------------------------------------------------------------------------------------

export interface BeadParams {
  /** kg */
  mass: number;
  /** Coefficient of sliding friction (the same value is used for sticking). */
  friction: number;
  /** m/s²; standard gravity by default. */
  g?: number;
}

export interface BeadState {
  /** Horizontal position, m. */
  x: number;
  /** Horizontal component of the velocity, m/s. The speed is |v|√(1 + y′²). */
  v: number;
  /** Energy turned into heat by friction so far, J. */
  heat: number;
  /** s */
  t: number;
  /** True once friction holds the bead still on a slope too gentle to restart it. */
  atRest: boolean;
}

/**
 * The time step for a bead on a spline track, s. The spline's third derivative
 * jumps at each control point, which costs Runge–Kutta some accuracy there;
 * at 0.1 ms the total energy holds to a few parts in a hundred million per minute.
 */
export const BEAD_DT = 1e-4;

export function makeBead(x: number, v = 0): BeadState {
  return { x, v, heat: 0, t: 0, atRest: false };
}

/** The speed gained in falling a height `drop` from rest, √(2gΔh); zero for a negative drop. */
export function dropSpeed(drop: number, g = G_EARTH): number {
  return drop > 0 ? Math.sqrt(2 * g * drop) : 0;
}

/** Speed along the track, m/s. */
export function beadSpeed(track: Curve, state: BeadState): number {
  const p = track.dy(state.x);
  return Math.abs(state.v) * Math.sqrt(1 + p * p);
}

/**
 * The force the track exerts on the bead at right angles to itself, positive
 * when it pushes on the side the bead rides (upwards on level track). It is
 * the weight's component across the track plus what is needed to bend the
 * path: N = m(g + y″ẋ²)/√(1 + y′²). A negative value means the track would
 * have to pull: a cart that merely rests on the rails would leave them.
 */
export function normalForce(track: Curve, x: number, v: number, mass: number, g = G_EARTH): number {
  const p = track.dy(x);
  return (mass * (g + track.d2y(x) * v * v)) / Math.sqrt(1 + p * p);
}

/**
 * The normal force a frictionless bead released from rest at `releaseHeight`
 * would feel on reaching x, from energy conservation alone (NaN where the bead
 * cannot reach).
 */
export function normalForceFromRelease(
  track: Curve,
  x: number,
  releaseHeight: number,
  mass: number,
  g = G_EARTH,
): number {
  const drop = releaseHeight - track.y(x);
  if (drop < 0) return NaN;
  const p = track.dy(x);
  const vx2 = (2 * g * drop) / (1 + p * p);
  return (mass * (g + track.d2y(x) * vx2)) / Math.sqrt(1 + p * p);
}

export interface BeadEnergy {
  kinetic: number;
  potential: number;
  heat: number;
  /** kinetic + potential */
  mechanical: number;
  /** kinetic + potential + heat */
  total: number;
}

/** The bead's energies in joules, with potential energy measured from height `zeroHeight`. */
export function beadEnergy(track: Curve, state: BeadState, params: BeadParams, zeroHeight = 0): BeadEnergy {
  const g = params.g ?? G_EARTH;
  const p = track.dy(state.x);
  const kinetic = 0.5 * params.mass * state.v * state.v * (1 + p * p);
  const potential = params.mass * g * (track.y(state.x) - zeroHeight);
  return {
    kinetic,
    potential,
    heat: state.heat,
    mechanical: kinetic + potential,
    total: kinetic + potential + state.heat,
  };
}

/**
 * Advance the bead by dt, in place.
 *
 * With x as the coordinate the constraint is built in: the equation of motion
 * is ẍ(1 + y′²) + y′y″ẋ² + g y′ = 0, plus friction μ|N| against the motion.
 * The acceleration depends on the velocity, so this uses classical
 * Runge–Kutta with a small fixed step rather than Verlet; the heat is carried
 * as a third component of the state so the books are kept by the same
 * integrator. The ends of the track are elastic buffers.
 */
export function stepBead(track: Curve, state: BeadState, params: BeadParams, dt: number): void {
  const g = params.g ?? G_EARTH;
  const mu = params.friction;
  state.t += dt;
  if (state.atRest) return;
  if (state.v === 0 && mu > 0 && Math.abs(track.dy(state.x)) <= mu) {
    state.atRest = true;
    return;
  }
  const f: Derivative = (_t, y, out) => {
    const x = y[0];
    const v = y[1];
    const p = track.dy(x);
    const q = track.d2y(x);
    const w = 1 + p * p;
    const root = Math.sqrt(w);
    // Friction opposes the motion; from rest, the motion about to begin (downhill).
    const direction = v !== 0 ? Math.sign(v) : -Math.sign(p);
    const drag = mu > 0 ? (mu * Math.abs(g + q * v * v)) / root : 0; // μ|N|/m
    out[0] = v;
    out[1] = (-g * p - p * q * v * v) / w - (drag * direction) / root;
    out[2] = params.mass * drag * Math.abs(v) * root;
  };
  const y0 = [state.x, state.v, state.heat];
  let y1 = rk4Step(f, 0, y0, dt);
  if (mu > 0 && state.v !== 0 && y1[1] * state.v < 0) {
    // Friction cannot reverse the motion: stop at the instant the velocity reaches zero.
    y1 = rk4Step(f, 0, y0, (dt * state.v) / (state.v - y1[1]));
    y1[1] = 0;
  }
  for (const end of [track.xMin, track.xMax]) {
    if ((end === track.xMin ? y1[0] < end : y1[0] > end) && y1[0] !== state.x) {
      // An elastic buffer: run up to the end of the track, then reverse.
      y1 = rk4Step(f, 0, y0, (dt * (end - state.x)) / (y1[0] - state.x));
      y1[0] = end;
      y1[1] = -y1[1];
    }
  }
  state.x = y1[0];
  state.v = y1[1];
  state.heat = y1[2];
}

// ---------------------------------------------------------------------------------------------
// Loop-the-loop
// ---------------------------------------------------------------------------------------------

/** The least release height (above the bottom of the loop) from which a cart resting on the rails completes a loop of radius r: 5r/2. */
export function loopMinimumHeight(radius: number): number {
  return 2.5 * radius;
}

/**
 * The normal force on a frictionless cart at angle φ round a vertical circular
 * loop (φ = 0 at the bottom, π at the top), released from rest at height h
 * above the bottom: N = m(v²/r + g cos φ) with v² = 2g(h − r(1 − cos φ)).
 */
export function loopNormalForce(mass: number, height: number, radius: number, phi: number, g = G_EARTH): number {
  const v2 = 2 * g * (height - radius * (1 - Math.cos(phi)));
  return mass * (v2 / radius + g * Math.cos(phi));
}

export interface LoopResult {
  outcome: 'completes' | 'falls' | 'swings-back';
  /** The angle reached when the run ended, radians from the bottom. */
  angle: number;
}

/**
 * Run a frictionless cart into a vertical loop and see whether the rails ever
 * have to pull. Integrates φ̈ = −(g/r) sin φ by Runge–Kutta (a short run).
 */
export function simulateLoop(height: number, radius: number, g = G_EARTH, dt = 1e-4): LoopResult {
  const f: Derivative = (_t, y, out) => {
    out[0] = y[1];
    out[1] = -(g / radius) * Math.sin(y[0]);
  };
  let y = [0, Math.sqrt(2 * g * Math.max(height, 0)) / radius];
  for (let i = 0; i < 2_000_000; i++) {
    const next = rk4Step(f, 0, y, dt);
    if (next[1] <= 0) return { outcome: 'swings-back', angle: next[0] };
    if (radius * next[1] * next[1] + g * Math.cos(next[0]) < 0) return { outcome: 'falls', angle: next[0] };
    if (next[0] >= 2 * Math.PI) return { outcome: 'completes', angle: 2 * Math.PI };
    y = next;
  }
  return { outcome: 'swings-back', angle: y[0] };
}

// ---------------------------------------------------------------------------------------------
// Work: the area under a force–distance graph
// ---------------------------------------------------------------------------------------------

/** A force as a function of position on [0, length]: samples on an even grid, joined by straight lines. */
export interface ForceProfile {
  length: number;
  samples: number[];
}

export type ProfileKind = 'constant' | 'ramp' | 'spring' | 'fading';

/** Preset profiles reaching `peak` newtons: constant, ramping up from a fifth of it, a spring's F = kx from zero, a shove that fades. */
export function makeProfile(kind: ProfileKind, length: number, peak: number, count = 41): ForceProfile {
  const samples = Array.from({ length: count }, (_, i) => {
    const u = i / (count - 1);
    if (kind === 'constant') return peak;
    if (kind === 'ramp') return peak * (0.2 + 0.8 * u);
    if (kind === 'spring') return peak * u;
    return peak * (1 - 0.9 * u);
  });
  return { length, samples };
}

/** The force at position x, newtons. */
export function profileForce(profile: ForceProfile, x: number): number {
  const last = profile.samples.length - 1;
  const u = (Math.min(profile.length, Math.max(0, x)) / profile.length) * last;
  const i = Math.min(last - 1, Math.floor(u));
  return profile.samples[i] + (profile.samples[i + 1] - profile.samples[i]) * (u - i);
}

/** The area under the profile from 0 to x, joules: exact for the straight-line graph. */
export function profileWork(profile: ForceProfile, x: number): number {
  const last = profile.samples.length - 1;
  const h = profile.length / last;
  const u = (Math.min(profile.length, Math.max(0, x)) / profile.length) * last;
  const whole = Math.min(last - 1, Math.floor(u));
  let area = 0;
  for (let i = 0; i < whole; i++) area += 0.5 * (profile.samples[i] + profile.samples[i + 1]) * h;
  const part = u - whole;
  const f0 = profile.samples[whole];
  const f1 = f0 + (profile.samples[whole + 1] - f0) * part;
  return area + 0.5 * (f0 + f1) * part * h;
}

/** Work done by a constant force F over a distance d when the two make an angle θ (radians): W = Fd cos θ. */
export function workAtAngle(force: number, distance: number, angle: number): number {
  return force * distance * Math.cos(angle);
}

export function kineticEnergy(mass: number, speed: number): number {
  return 0.5 * mass * speed * speed;
}

export interface CrateParams {
  /** kg */
  mass: number;
  profile: ForceProfile;
  /** Angle of the push above the direction of motion, radians. */
  angle: number;
  /** Coefficient of friction with the floor. */
  friction: number;
  g?: number;
}

export interface CrateState {
  x: number;
  /** m/s, never negative: the push is forwards and friction only ever stops the crate. */
  v: number;
  t: number;
  /** Work done by the push so far (only its component along the motion counts), J. */
  workPush: number;
  /** Work done against friction so far, now heat, J. */
  heat: number;
  /** The crate has reached the end of the floor or has stopped for good. */
  done: boolean;
  /** Stopped because the push cannot overcome friction. */
  stuck: boolean;
}

export function makeCrate(speed = 0): CrateState {
  return { x: 0, v: speed, t: 0, workPush: 0, heat: 0, done: false, stuck: false };
}

/**
 * Advance the crate by dt, in place (Runge–Kutta; the two works are carried in
 * the state so they are integrated along the actual motion, not assumed). An
 * upward-tilted push lightens the crate on the floor: N = mg − F sin θ.
 */
export function stepCrate(state: CrateState, params: CrateParams, dt: number): void {
  if (state.done) return;
  const g = params.g ?? G_EARTH;
  const cos = Math.cos(params.angle);
  const sin = Math.sin(params.angle);
  const { profile, mass, friction } = params;
  const grip = (x: number) => friction * Math.max(0, mass * g - profileForce(profile, x) * sin);
  if (state.v === 0 && profileForce(profile, state.x) * cos <= grip(state.x)) {
    state.done = true;
    state.stuck = true;
    return;
  }
  const f: Derivative = (_t, y, out) => {
    const drive = profileForce(profile, y[0]) * cos;
    const rub = grip(y[0]);
    out[0] = y[1];
    out[1] = (drive - rub) / mass;
    out[2] = drive * y[1];
    out[3] = rub * y[1];
  };
  const y0 = [state.x, state.v, state.workPush, state.heat];
  let h = dt;
  let y1 = rk4Step(f, 0, y0, h);
  let stopped = false;
  if (y1[1] < 0) {
    h = (dt * state.v) / (state.v - y1[1]);
    y1 = rk4Step(f, 0, y0, h);
    y1[1] = 0;
    stopped = true;
  }
  if (y1[0] > profile.length) {
    h *= (profile.length - state.x) / (y1[0] - state.x);
    y1 = rk4Step(f, 0, y0, h);
    stopped = false;
    state.done = true;
  }
  state.x = y1[0];
  state.v = y1[1];
  state.workPush = y1[2];
  state.heat = y1[3];
  state.t += h;
  if (stopped && profileForce(profile, state.x) * cos <= grip(state.x)) {
    state.done = true;
    state.stuck = true;
  }
}

// --- Springs ---------------------------------------------------------------------------------

/** Hooke's law: the force needed to hold a spring of stiffness k (N/m) compressed by x. */
export function springForce(stiffness: number, compression: number): number {
  return stiffness * compression;
}

/** The work done in compressing it, the triangle under the force graph: ½kx². */
export function springEnergy(stiffness: number, compression: number): number {
  return 0.5 * stiffness * compression * compression;
}

/** The speed at which the spring launches a ball of mass m: √(k/m)·x. */
export function springLaunchSpeed(stiffness: number, mass: number, compression: number): number {
  return Math.sqrt(stiffness / mass) * compression;
}

export interface LauncherState {
  /** Position of the ball; the spring's free end rests at 0, so x < 0 is compressed. */
  x: number;
  v: number;
  t: number;
}

/**
 * Advance a ball resting against a massless spring by dt, in place. The spring
 * pushes while it is compressed and lets go at its natural length. Runge–Kutta:
 * the run lasts a fraction of a second and the launch speed is compared with
 * the formula to several digits.
 */
export function stepLauncher(state: LauncherState, stiffness: number, mass: number, dt: number): void {
  const f: Derivative = (_t, y, out) => {
    out[0] = y[1];
    out[1] = y[0] < 0 ? (-stiffness * y[0]) / mass : 0;
  };
  const y = rk4Step(f, 0, [state.x, state.v], dt);
  state.x = y[0];
  state.v = y[1];
  state.t += dt;
}

// --- Machines --------------------------------------------------------------------------------

export interface Lift {
  /** The force the person must supply, N. */
  force: number;
  /** The distance through which they supply it, m. */
  distance: number;
  /** Their work, force × distance, J. */
  work: number;
  /** The gain in the load's potential energy, mgh, J. */
  useful: number;
  /** The difference, taken by friction, J. */
  heat: number;
}

/** Lift a load straight up at constant speed. */
export function liftStraight(mass: number, height: number, g = G_EARTH): Lift {
  const force = mass * g;
  return { force, distance: height, work: force * height, useful: force * height, heat: 0 };
}

/** Push the load up a ramp at `angle` radians to the horizontal, at constant speed, with friction coefficient μ. */
export function liftByRamp(mass: number, height: number, angle: number, friction = 0, g = G_EARTH): Lift {
  const distance = height / Math.sin(angle);
  const rub = friction * mass * g * Math.cos(angle);
  const force = mass * g * Math.sin(angle) + rub;
  return { force, distance, work: force * distance, useful: mass * g * height, heat: rub * distance };
}

/** Haul the load with ideal pulleys (massless, frictionless) that hang it from `strands` lengths of rope. */
export function liftByPulleys(mass: number, height: number, strands: number, g = G_EARTH): Lift {
  const force = (mass * g) / strands;
  const distance = strands * height;
  return { force, distance, work: force * distance, useful: mass * g * height, heat: 0 };
}

// --- Power -----------------------------------------------------------------------------------

/** One mechanical horsepower in watts, to four figures. */
export const HORSEPOWER = 745.7;

/** Average power, W: work divided by the time taken. */
export function power(work: number, time: number): number {
  return work / time;
}

/** The power needed to raise a mass through a height in a given time: mgh/t. */
export function climbingPower(mass: number, height: number, time: number, g = G_EARTH): number {
  return (mass * g * height) / time;
}

export function wattsToHorsepower(watts: number): number {
  return watts / HORSEPOWER;
}

// ---------------------------------------------------------------------------------------------
// Motion in a one-dimensional potential U(x)
// ---------------------------------------------------------------------------------------------

export interface AllowedRegion {
  from: number;
  to: number;
  /** The region runs off the left (right) end of the curve instead of ending at a turning point. */
  openLeft: boolean;
  openRight: boolean;
}

/** The stretches of x where U ≤ E, found on a grid and refined to the turning points. */
export function allowedRegions(potential: Curve, energy: number, grid = 600): AllowedRegion[] {
  const { xMin, xMax } = potential;
  const gap = (x: number) => potential.y(x) - energy;
  const regions: AllowedRegion[] = [];
  let current: AllowedRegion | null = null;
  let previous = xMin;
  for (let i = 0; i <= grid; i++) {
    const x = i === grid ? xMax : xMin + ((xMax - xMin) * i) / grid;
    const inside = gap(x) <= 0;
    if (inside && !current) {
      current = { from: i === 0 ? xMin : findRoot(gap, previous, x), to: xMax, openLeft: i === 0, openRight: true };
    } else if (!inside && current) {
      current.to = findRoot(gap, previous, x);
      current.openRight = false;
      regions.push(current);
      current = null;
    }
    previous = x;
  }
  if (current) regions.push(current);
  return regions;
}

/** The region the particle at x can move in, or null where U(x) > E. */
export function allowedRegionAt(potential: Curve, energy: number, x: number, grid = 600): AllowedRegion | null {
  return allowedRegions(potential, energy, grid).find((r) => x >= r.from && x <= r.to) ?? null;
}

/** Every turning point for this energy: the places where U = E. */
export function turningPoints(potential: Curve, energy: number, grid = 600): number[] {
  const points: number[] = [];
  for (const region of allowedRegions(potential, energy, grid)) {
    if (!region.openLeft) points.push(region.from);
    if (!region.openRight) points.push(region.to);
  }
  return points;
}

export interface Equilibrium {
  x: number;
  energy: number;
  /** A valley bottom (U″ > 0): a small push gives a small oscillation. */
  stable: boolean;
}

/** The points where the slope of U vanishes, so no force acts. */
export function equilibria(potential: Curve, grid = 600): Equilibrium[] {
  const { xMin, xMax } = potential;
  const xs = Array.from({ length: grid + 1 }, (_, i) => (i === grid ? xMax : xMin + ((xMax - xMin) * i) / grid));
  const slopes = xs.map((x) => potential.dy(x));
  const flat = 1e-9 * Math.max(...slopes.map(Math.abs));
  const found: Equilibrium[] = [];
  const add = (x: number) => found.push({ x, energy: potential.y(x), stable: potential.d2y(x) > 0 });
  if (Math.abs(slopes[0]) <= flat) add(xMin);
  for (let i = 1; i <= grid; i++) {
    const a = Math.abs(slopes[i - 1]) <= flat ? 0 : slopes[i - 1];
    const b = Math.abs(slopes[i]) <= flat ? 0 : slopes[i];
    if (a !== 0 && b !== 0 && a * b < 0) add(findRoot(potential.dy, xs[i - 1], xs[i]));
    else if (b === 0 && i < grid && a !== 0) add(xs[i]);
  }
  if (Math.abs(slopes[grid]) <= flat) add(xMax);
  return found;
}

/**
 * The time to travel from a to b at energy E: ∫ dx / √(2(E − U)/m). The
 * integrand blows up at a turning point, so the integral is taken in the
 * angle φ with x = centre + half-width · sin φ, by the midpoint rule; this
 * removes the square-root singularity at either end and is exact for a
 * parabolic well. Infinite if the path meets a point where U ≥ E.
 */
export function travelTime(potential: Curve, energy: number, a: number, b: number, inertia: number, n = 400): number {
  const mid = (a + b) / 2;
  const half = (b - a) / 2;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const phi = -Math.PI / 2 + ((i + 0.5) * Math.PI) / n;
    const kinetic = energy - potential.y(mid + half * Math.sin(phi));
    if (!(kinetic > 0)) return Infinity;
    sum += (half * Math.cos(phi)) / Math.sqrt((2 * kinetic) / inertia);
  }
  return (sum * Math.PI) / n;
}

/** The period of oscillation at energy E in the well containing x: there and back between the turning points. NaN if the motion is not bounded. */
export function periodInWell(potential: Curve, energy: number, x: number, inertia: number, n = 400): number {
  const region = allowedRegionAt(potential, energy, x);
  if (!region || region.openLeft || region.openRight || region.to <= region.from) return NaN;
  return 2 * travelTime(potential, energy, region.from, region.to, inertia, n);
}

/** The period of small oscillations about a stable equilibrium, where the well is a parabola: 2π√(m/U″). */
export function smallOscillationPeriod(potential: Curve, x: number, inertia: number): number {
  const stiffness = potential.d2y(x);
  return stiffness > 0 ? 2 * Math.PI * Math.sqrt(inertia / stiffness) : NaN;
}

export interface Escape {
  /** The energy of the lowest barrier top next to the well: above it the particle gets out. */
  energy: number;
  side: 'left' | 'right';
  /** Where that barrier's top is. */
  at: number;
}

/**
 * The energy at which a particle in the well around x first gets over a
 * barrier: the lower of the nearest hilltops (unstable equilibria) on either
 * side. Null if the curve has no hilltop beside the well, so the walls are
 * still rising where the curve ends.
 */
export function escapeEnergy(potential: Curve, x: number, grid = 600): Escape | null {
  const tops = equilibria(potential, grid).filter((e) => !e.stable);
  const left = tops.filter((e) => e.x < x).pop();
  const right = tops.find((e) => e.x > x);
  if (!left && !right) return null;
  if (left && (!right || left.energy < right.energy)) return { energy: left.energy, side: 'left', at: left.x };
  const top = right as Equilibrium;
  return { energy: top.energy, side: 'right', at: top.x };
}

export interface ParticleState {
  x: number;
  v: number;
  t: number;
  /** When the particle last turned round at the left of its well (or last wrapped), s. */
  lastMark: number | null;
  /** The time between the last two such marks: the period, measured. */
  period: number | null;
}

export function makeParticle(x: number, v = 0): ParticleState {
  return { x, v, t: 0, lastMark: null, period: null };
}

/**
 * Advance a particle of the given inertia in the potential by dt, in place.
 * The force −U′(x) depends on position only, so this is velocity Verlet: its
 * energy error stays bounded however long the run. The step also times the
 * motion: each turn at the left of the well (velocity passing from negative to
 * positive) is marked, and the interval between marks is the measured period.
 * With `wrap`, x is periodic (a pendulum's angle) and a wrap is a mark.
 */
export function stepParticle(
  potential: Curve,
  state: ParticleState,
  inertia: number,
  dt: number,
  wrap = false,
): void {
  const before = state.v;
  const q = [state.x];
  const v = [state.v];
  verletStep(
    (pos, out) => {
      out[0] = -potential.dy(pos[0]) / inertia;
    },
    q,
    v,
    dt,
  );
  let mark: number | null = null;
  if (before < 0 && v[0] >= 0) mark = state.t + (dt * before) / (before - v[0]);
  if (wrap) {
    const span = potential.xMax - potential.xMin;
    if (q[0] > potential.xMax) {
      mark = state.t + (dt * (potential.xMax - state.x)) / (q[0] - state.x);
      q[0] -= span;
    } else if (q[0] < potential.xMin) {
      mark = state.t + (dt * (potential.xMin - state.x)) / (q[0] - state.x);
      q[0] += span;
    }
  }
  if (mark !== null) {
    if (state.lastMark !== null) state.period = mark - state.lastMark;
    state.lastMark = mark;
  }
  state.x = q[0];
  state.v = v[0];
  state.t += dt;
}

// --- Real wells ------------------------------------------------------------------------------

/** A pendulum's potential energy as a function of its angle θ (radians) on [−π, π]: U = mgl(1 − cos θ). The inertia that goes with θ is ml². */
export function pendulumPotential(mass: number, length: number, g = G_EARTH): Curve {
  const scale = mass * g * length;
  return {
    xMin: -Math.PI,
    xMax: Math.PI,
    y: (theta) => scale * (1 - Math.cos(theta)),
    dy: (theta) => scale * Math.sin(theta),
    d2y: (theta) => scale * Math.cos(theta),
  };
}

/** The exact period of a pendulum released from rest at `amplitude` radians, by the arithmetic–geometric mean. */
export function pendulumPeriod(length: number, amplitude: number, g = G_EARTH): number {
  let a = 1;
  let b = Math.cos(amplitude / 2);
  for (let i = 0; i < 40 && Math.abs(a - b) > 1e-15; i++) {
    const mean = (a + b) / 2;
    b = Math.sqrt(a * b);
    a = mean;
  }
  return (2 * Math.PI * Math.sqrt(length / g)) / a;
}

/** Earth's mass, kg, and mean radius, m. */
export const EARTH_MASS = 5.9722e24;
export const EARTH_RADIUS = 6.371e6;

/** The gravitational potential energy of a mass m at distance r from the centre of a planet, U = −GMm/r, from the surface outwards. */
export function gravityWell(planetMass: number, radius: number, mass: number, rMax: number): Curve {
  const k = G_NEWTON * planetMass * mass;
  return {
    xMin: radius,
    xMax: rMax,
    y: (r) => -k / r,
    dy: (r) => k / (r * r),
    d2y: (r) => (-2 * k) / (r * r * r),
  };
}

/** The speed at which the kinetic energy at the surface just cancels the depth of the well: √(2GM/R). */
export function escapeSpeed(planetMass: number, radius: number): number {
  return Math.sqrt((2 * G_NEWTON * planetMass) / radius);
}

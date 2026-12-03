/**
 * Kinematics for the "Describing Motion" lesson: motion described, not yet
 * explained.
 *
 *  - a journey along a line given as equally spaced samples: velocity and
 *    acceleration as slopes, displacement as the area under the velocity
 *    curve, distance against displacement;
 *  - the constant-acceleration formulas, and stepped simulations to check
 *    them against;
 *  - falling with and without quadratic air drag, and the terminal speed;
 *  - projectile motion: the closed forms without air, and the path with
 *    quadratic drag by numerical integration.
 *
 * Every simulation here uses classical Runge–Kutta (RK4) with a small fixed
 * step. For constant acceleration RK4 is exact up to rounding; with drag
 * (a dissipative force, so nothing symplectic to preserve) its fourth-order
 * error is far below anything a readout shows. The landing instant is found
 * by a root search inside the last step, so flight times are not rounded to
 * the step.
 */
import { rk4Step, type Derivative } from './integrators';
import { findRoot } from './numerics';

// ---------------------------------------------------------------------------
// A journey as samples
// ---------------------------------------------------------------------------

/**
 * The slope of a sampled curve at every sample: central differences inside,
 * second-order one-sided differences at the two ends (exact for parabolas).
 */
export function differentiate(values: ArrayLike<number>, dt: number): number[] {
  const n = values.length;
  const out = new Array<number>(n).fill(0);
  if (n < 2) return out;
  for (let i = 1; i < n - 1; i++) out[i] = (values[i + 1] - values[i - 1]) / (2 * dt);
  if (n === 2) {
    out[0] = out[1] = (values[1] - values[0]) / dt;
  } else {
    out[0] = (-3 * values[0] + 4 * values[1] - values[2]) / (2 * dt);
    out[n - 1] = (3 * values[n - 1] - 4 * values[n - 2] + values[n - 3]) / (2 * dt);
  }
  return out;
}

/** The running area under a sampled curve (trapezium rule), starting from `start`. */
export function accumulate(values: ArrayLike<number>, dt: number, start = 0): number[] {
  const n = values.length;
  const out = new Array<number>(n);
  let total = start;
  for (let i = 0; i < n; i++) {
    if (i > 0) total += ((values[i - 1] + values[i]) / 2) * dt;
    out[i] = total;
  }
  return out;
}

/** A sampled curve read at any time, by linear interpolation; clamped to the ends. */
export function sampleAt(values: ArrayLike<number>, dt: number, t: number): number {
  const n = values.length;
  if (n === 0) return 0;
  const u = Math.max(0, Math.min(n - 1, t / dt));
  const i = Math.min(n - 2, Math.floor(u));
  if (i < 0) return values[0];
  return values[i] + (values[i + 1] - values[i]) * (u - i);
}

/** The signed area under a sampled curve from time 0 to time t (trapezium rule). */
export function areaUnder(values: ArrayLike<number>, dt: number, t: number): number {
  const n = values.length;
  if (n < 2) return 0;
  const u = Math.max(0, Math.min(n - 1, t / dt));
  const whole = Math.min(n - 1, Math.floor(u));
  let area = 0;
  for (let i = 1; i <= whole; i++) area += ((values[i - 1] + values[i]) / 2) * dt;
  const rest = u - whole;
  if (rest > 0) area += ((values[whole] + sampleAt(values, dt, t)) / 2) * rest * dt;
  return area;
}

/**
 * Smooth a hand-drawn curve by repeated (1, 2, 1)/4 averaging. The two end
 * values are kept, and a straight line is left exactly as it is.
 */
export function smoothSamples(values: ArrayLike<number>, passes: number): number[] {
  const n = values.length;
  let current = Array.from(values);
  if (n < 3) return current;
  let next = new Array<number>(n);
  for (let p = 0; p < passes; p++) {
    next[0] = current[0];
    next[n - 1] = current[n - 1];
    for (let i = 1; i < n - 1; i++) next[i] = (current[i - 1] + 2 * current[i] + current[i + 1]) / 4;
    [current, next] = [next, current];
  }
  return current;
}

/** The total ground covered up to time t: every step counts, whichever way it goes. */
export function distanceTravelled(x: ArrayLike<number>, dt: number, t = Infinity): number {
  const n = x.length;
  if (n < 2) return 0;
  const u = Math.max(0, Math.min(n - 1, t / dt));
  const whole = Math.min(n - 1, Math.floor(u));
  let total = 0;
  for (let i = 1; i <= whole; i++) total += Math.abs(x[i] - x[i - 1]);
  if (u > whole) total += Math.abs(sampleAt(x, dt, t) - x[whole]);
  return total;
}

export interface Journey {
  /** Time between samples, s. */
  dt: number;
  /** Total time, s. */
  duration: number;
  /** Position (m), velocity (m/s) and acceleration (m/s²) at every sample. */
  x: number[];
  v: number[];
  a: number[];
  /** Where it ended minus where it began, m. */
  displacement: number;
  /** Ground covered, m; never less than |displacement|. */
  distance: number;
  /** displacement / duration, m/s. */
  averageVelocity: number;
  /** distance / duration, m/s. */
  averageSpeed: number;
}

function finishJourney(x: number[], v: number[], dt: number): Journey {
  const duration = (x.length - 1) * dt;
  const displacement = x[x.length - 1] - x[0];
  const distance = distanceTravelled(x, dt);
  return {
    dt,
    duration,
    x,
    v,
    a: differentiate(v, dt),
    displacement,
    distance,
    averageVelocity: duration > 0 ? displacement / duration : 0,
    averageSpeed: duration > 0 ? distance / duration : 0,
  };
}

/** Read a position–time graph: velocity is its slope, acceleration the slope of that. */
export function journeyFromPosition(x: ArrayLike<number>, dt: number): Journey {
  const positions = Array.from(x);
  return finishJourney(positions, differentiate(positions, dt), dt);
}

/** Read a velocity–time graph: position is the starting point plus the area so far. */
export function journeyFromVelocity(v: ArrayLike<number>, dt: number, x0 = 0): Journey {
  const velocities = Array.from(v);
  return finishJourney(accumulate(velocities, dt, x0), velocities, dt);
}

// ---------------------------------------------------------------------------
// Paths found by stepping
// ---------------------------------------------------------------------------

/** A motion stepped forward until it lands (or stops). */
export interface Trajectory {
  /** Time between stored states, s. */
  dt: number;
  /** The state at times 0, dt, 2dt, … while still in flight. */
  states: number[][];
  /** The instant of landing, s (found inside the last step, not rounded to dt). */
  duration: number;
  /** The state at that instant. */
  final: number[];
}

/**
 * Step y′ = f with RK4 until `clearance(y)` turns negative, then find the
 * instant it crossed zero by a root search on the length of the last step.
 */
function integrateUntil(
  f: Derivative,
  y0: number[],
  dt: number,
  clearance: (y: ArrayLike<number>) => number,
  maxTime: number,
): Trajectory {
  const states = [y0.slice()];
  let y = y0;
  let t = 0;
  const maxSteps = Math.ceil(maxTime / dt);
  for (let i = 0; i < maxSteps; i++) {
    const next = rk4Step(f, t, y, dt);
    if (clearance(next) < 0) {
      const from = y;
      const at = t;
      const s = findRoot((h) => (h === 0 ? clearance(from) : clearance(rk4Step(f, at, from, h))), 0, dt, 1e-14);
      return { dt, states, duration: t + s, final: s === 0 ? from.slice() : rk4Step(f, t, y, s) };
    }
    states.push(next);
    y = next;
    t = (i + 1) * dt;
  }
  return { dt, states, duration: t, final: y.slice() };
}

/** The state of a stepped motion at any time, by linear interpolation; clamped to the flight. */
export function stateAt(trajectory: Trajectory, t: number): number[] {
  const { dt, states, duration, final } = trajectory;
  if (t >= duration) return final.slice();
  if (t <= 0) return states[0].slice();
  const i = Math.min(states.length - 1, Math.floor(t / dt));
  const a = states[i];
  const last = i === states.length - 1;
  const b = last ? final : states[i + 1];
  const span = last ? duration - i * dt : dt;
  const u = span > 0 ? (t - i * dt) / span : 0;
  return a.map((value, k) => value + (b[k] - value) * u);
}

// ---------------------------------------------------------------------------
// Constant acceleration
// ---------------------------------------------------------------------------

/** v = v₀ + at. */
export const velocityAfterTime = (v0: number, a: number, t: number): number => v0 + a * t;
/** x = x₀ + v₀t + ½at². */
export const positionAfterTime = (x0: number, v0: number, a: number, t: number): number =>
  x0 + v0 * t + 0.5 * a * t * t;
/** v² = v₀² + 2aΔx. */
export const speedSquaredAfterDistance = (v0: number, a: number, dx: number): number => v0 * v0 + 2 * a * dx;

/** Standard sea-level air density, kg/m³. */
export const AIR_DENSITY = 1.225;
/** Drag coefficient of a smooth sphere at everyday speeds (roughly). */
export const SPHERE_DRAG_COEFFICIENT = 0.47;

/** The k in drag force = k v² for a ball of the given diameter: k = ½ρC_d·(πd²/4), kg/m. */
export function dragConstant(diameter: number, dragCoefficient = SPHERE_DRAG_COEFFICIENT, density = AIR_DENSITY): number {
  return 0.5 * density * dragCoefficient * Math.PI * (diameter / 2) ** 2;
}

/** The speed at which drag k v² balances the weight mg: √(mg/k), m/s. */
export function terminalSpeed(mass: number, g: number, k: number): number {
  return k > 0 ? Math.sqrt((mass * g) / k) : Infinity;
}

export interface Fall {
  /** Starting height above the ground, m. */
  height: number;
  /** Initial upward velocity, m/s. */
  v0?: number;
  /** Gravitational acceleration, m/s². */
  g: number;
  /** Drag constant divided by mass, k/m, in 1/m; 0 or omitted for a vacuum. */
  dragPerMass?: number;
}

/**
 * A body moving vertically under gravity and (optionally) quadratic drag,
 * stepped until it reaches the ground. States are [height, upward velocity].
 */
export function simulateFall({ height, v0 = 0, g, dragPerMass = 0 }: Fall, dt = 0.001, maxTime = 120): Trajectory {
  const f: Derivative = (_t, y, out) => {
    out[0] = y[1];
    out[1] = -g - dragPerMass * y[1] * Math.abs(y[1]);
  };
  return integrateUntil(f, [height, v0], dt, (y) => y[0], maxTime);
}

/** The time to fall from rest through a height with no air: √(2h/g). */
export const fallTime = (height: number, g: number): number => Math.sqrt((2 * height) / g);

export interface StoppingDistance {
  /** Distance covered at full speed before the brakes go on, m. */
  thinking: number;
  /** Distance covered while braking, m. */
  braking: number;
  total: number;
  /** Time from seeing the hazard to standing still, s. */
  time: number;
}

/** Thinking distance v·t (grows like v) plus braking distance v²/2a (grows like v²). */
export function stoppingDistance(speed: number, reactionTime: number, deceleration: number): StoppingDistance {
  const thinking = speed * reactionTime;
  const braking = (speed * speed) / (2 * deceleration);
  return { thinking, braking, total: thinking + braking, time: reactionTime + speed / deceleration };
}

/**
 * A car that carries on at full speed for the reaction time and then brakes
 * steadily, stepped until it stops. States are [distance, velocity]. A step
 * that straddles the moment the brakes go on is split there, so each piece
 * has constant acceleration and RK4 is exact on it.
 */
export function simulateStop(speed: number, reactionTime: number, deceleration: number, dt = 0.001): Trajectory {
  const cruise: Derivative = (_t, y, out) => {
    out[0] = y[1];
    out[1] = 0;
  };
  const brake: Derivative = (_t, y, out) => {
    out[0] = y[1];
    out[1] = -deceleration;
  };
  const advance = (y: number[], t: number, h: number): number[] => {
    if (t + h <= reactionTime) return rk4Step(cruise, t, y, h);
    if (t >= reactionTime) return rk4Step(brake, t, y, h);
    const first = reactionTime - t;
    return rk4Step(brake, reactionTime, rk4Step(cruise, t, y, first), h - first);
  };
  const states = [[0, speed]];
  let y = states[0];
  const maxSteps = Math.ceil((reactionTime + speed / deceleration) / dt) + 2;
  for (let i = 0; i < maxSteps; i++) {
    const t = i * dt;
    const next = advance(y, t, dt);
    if (next[1] < 0) {
      const from = y;
      const s = findRoot((h) => (h === 0 ? from[1] : advance(from, t, h)[1]), 0, dt, 1e-14);
      return { dt, states, duration: t + s, final: s === 0 ? from.slice() : advance(from, t, s) };
    }
    states.push(next);
    y = next;
  }
  return { dt, states, duration: (states.length - 1) * dt, final: y.slice() };
}

// ---------------------------------------------------------------------------
// Projectiles
// ---------------------------------------------------------------------------

/** Time in the air for a launch at `angle` (radians) from `height` above level ground, no air. */
export function flightTime(speed: number, angle: number, g: number, height = 0): number {
  const vy = speed * Math.sin(angle);
  return (vy + Math.sqrt(vy * vy + 2 * g * height)) / g;
}

/** Horizontal distance covered before landing, no air. On level ground this is v₀² sin 2θ / g. */
export function range(speed: number, angle: number, g: number, height = 0): number {
  return speed * Math.cos(angle) * flightTime(speed, angle, g, height);
}

/** The highest point reached above the ground, no air: h + (v₀ sin θ)² / 2g. */
export function greatestHeight(speed: number, angle: number, g: number, height = 0): number {
  const vy = Math.max(0, speed * Math.sin(angle));
  return height + (vy * vy) / (2 * g);
}

/** The launch angle of greatest range from `height`, no air: arctan(v₀ / √(v₀² + 2gh)); 45° on level ground. */
export function bestAngleNoAir(speed: number, g: number, height = 0): number {
  return Math.atan(speed / Math.sqrt(speed * speed + 2 * g * height));
}

/**
 * The envelope of every path with the same launch speed (the "parabola of
 * safety"): nothing thrown at this speed gets above it. Height at distance x.
 */
export function safetyParabola(speed: number, g: number, x: number, height = 0): number {
  return height + (speed * speed) / (2 * g) - (g * x * x) / (2 * speed * speed);
}

export interface Launch {
  /** Launch speed, m/s. */
  speed: number;
  /** Launch angle above the horizontal, radians. */
  angle: number;
  /** Launch height above the ground, m. */
  height: number;
  /** Gravitational acceleration, m/s². */
  g: number;
  /** Drag constant divided by mass, k/m, in 1/m; 0 or omitted for no air. */
  dragPerMass?: number;
}

export interface Flight extends Trajectory {
  /** Horizontal distance at landing, m. */
  range: number;
  /** Greatest height above the ground, m. */
  apex: number;
}

/**
 * The acceleration [across, up] of a projectile moving with velocity
 * (vx, vy): gravity straight down, plus drag (k/m) v² against the velocity.
 */
export function projectileAcceleration(vx: number, vy: number, g: number, dragPerMass = 0): [number, number] {
  const drag = dragPerMass * Math.hypot(vx, vy);
  return [-drag * vx, -g - drag * vy];
}

/**
 * A projectile stepped until it lands. States are [x, y, vₓ, v_y]. The drag
 * force is k v² against the velocity, so the two directions are coupled
 * through the speed; with dragPerMass = 0 they are independent.
 */
export function simulateProjectile(launch: Launch, dt = 0.0025, maxTime = 120): Flight {
  const { speed, angle, height, g, dragPerMass = 0 } = launch;
  const f: Derivative = (_t, y, out) => {
    const [ax, ay] = projectileAcceleration(y[2], y[3], g, dragPerMass);
    out[0] = y[2];
    out[1] = y[3];
    out[2] = ax;
    out[3] = ay;
  };
  const y0 = [0, height, speed * Math.cos(angle), speed * Math.sin(angle)];
  const trajectory = integrateUntil(f, y0, dt, (y) => y[1], maxTime);
  const { states, final } = trajectory;
  let apex = Math.max(height, final[1]);
  for (let i = 0; i < states.length; i++) {
    const here = states[i];
    const last = i === states.length - 1;
    const next = last ? final : states[i + 1];
    if (here[3] > 0 && next[3] <= 0) {
      const span = last ? trajectory.duration - i * dt : dt;
      const s = findRoot((h) => (h === 0 ? here[3] : rk4Step(f, i * dt, here, h)[3]), 0, span, 1e-14);
      apex = s === 0 ? here[1] : rk4Step(f, i * dt, here, s)[1];
      break;
    }
  }
  return { ...trajectory, range: final[0], apex };
}

/**
 * The launch angle of greatest range, found by simulation (golden-section
 * search on the range). With air the answer is below 45°; without it this
 * reproduces `bestAngleNoAir`.
 */
export function bestAngle(launch: Omit<Launch, 'angle'>, dt = 0.01): number {
  const reach = (angle: number) => simulateProjectile({ ...launch, angle }, dt).range;
  const ratio = (Math.sqrt(5) - 1) / 2;
  let lo = 0;
  let hi = Math.PI / 2;
  let a = hi - ratio * (hi - lo);
  let b = lo + ratio * (hi - lo);
  let fa = reach(a);
  let fb = reach(b);
  for (let i = 0; i < 60 && hi - lo > 1e-7; i++) {
    if (fa < fb) {
      lo = a;
      a = b;
      fa = fb;
      b = lo + ratio * (hi - lo);
      fb = reach(b);
    } else {
      hi = b;
      b = a;
      fb = fa;
      a = hi - ratio * (hi - lo);
      fa = reach(a);
    }
  }
  return (lo + hi) / 2;
}

export interface Meeting {
  /** The angle that points straight at the target, radians. */
  angle: number;
  /** When the ball and the falling target meet, s. */
  time: number;
  /** How high above the ground they meet, m (negative: the ground gets in the way first). */
  height: number;
}

/**
 * "Monkey and hunter": aim straight at a target at (targetX, targetY) that is
 * let go at the instant of firing. With no air both fall ½gt² below where
 * they would have been, so they meet after (distance to target) / v₀.
 */
export function aimAtFallingTarget(
  speed: number,
  launchHeight: number,
  targetX: number,
  targetY: number,
  g: number,
): Meeting {
  const time = Math.hypot(targetX, targetY - launchHeight) / speed;
  return {
    angle: Math.atan2(targetY - launchHeight, targetX),
    time,
    height: targetY - 0.5 * g * time * time,
  };
}

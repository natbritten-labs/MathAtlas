/**
 * Moving and spinning frames of reference.
 *
 *  - Galilean transformations, and motion seen from a braking train;
 *  - a frame rotating at constant angular velocity, with the centrifugal and
 *    Coriolis accelerations written out, and motion stepped directly in that
 *    frame for comparison with the transformed inertial motion;
 *  - the rotating Earth: the Foucault pendulum, dropped objects and shells,
 *    inertial circles and air flowing towards low pressure.
 *
 * SI units, radians, anticlockwise positive. On the Earth the local axes are
 * x east, y north, z up, and g is the effective gravity (the centrifugal term
 * of the Earth's rotation is already part of it, and the ground is level with
 * respect to it), so only the Coriolis term appears explicitly.
 */
import { collide1D, kineticEnergy } from './collisions';
import { type Derivative, G_EARTH, rk4Step } from './integrators';
import { type Vec2, type Vec3, add2, add3, cross3, dot2, length2, rotate2, scale2, scale3, sub2, vec2, vec3 } from './vec';

// ---------------------------------------------------------------------------
// Frames that move in a straight line
// ---------------------------------------------------------------------------

/** Position, velocity and acceleration of a point, as seen in some frame. */
export interface Motion {
  p: Vec2;
  v: Vec2;
  a: Vec2;
}

/** The origin of a frame that left the platform's origin at t = 0 with steady velocity u. */
export function steadyFrame(u: Vec2, t: number): Motion {
  return { p: scale2(u, t), v: u, a: vec2() };
}

/** A motion as described by an observer who moves as `frame` does (without turning). */
export function seenFrom(m: Motion, frame: Motion): Motion {
  return { p: sub2(m.p, frame.p), v: sub2(m.v, frame.v), a: sub2(m.a, frame.a) };
}

/** The fictitious force on a mass in a frame whose origin accelerates at `a`: −ma. */
export function fictitiousForce(mass: number, a: Vec2): Vec2 {
  return scale2(a, -mass);
}

/** Angle from the vertical at which a strap hangs in a carriage slowing at `brake` m/s². */
export function strapAngle(brake: number, g = G_EARTH): number {
  return Math.atan2(brake, g);
}

export interface TrainSetup {
  /** Speed of the train when the clock reads zero, m/s. */
  speed: number;
  /** Steady deceleration from t = 0 until the train stops, m/s². Zero for a steady train. */
  brake: number;
  /** Positions of the walls in the carriage, m from the thrower. */
  back: number;
  front: number;
  /** Height from which the ball is thrown and at which it is caught, m. */
  hand: number;
  strapLength: number;
  /** Damping rate of the strap, 1/s. */
  strapDamping: number;
}

/** Everything about the train, its ball, loose puck and strap, in the platform's frame. */
export interface TrainWorld {
  t: number;
  train: { x: number; v: number; a: number };
  ball: { p: Vec2; v: Vec2; state: 'held' | 'air' | 'floor' };
  puck: { x: number; v: number };
  /** Strap angle from the vertical, positive towards the front, and its rate. */
  strap: { angle: number; rate: number };
}

/** The world at t = 0, with the ball given a position and velocity relative to the carriage. */
export function startTrain(setup: TrainSetup, ball: Vec2, ballVelocity: Vec2, puckAt: number): TrainWorld {
  return {
    t: 0,
    train: { x: 0, v: setup.speed, a: 0 },
    ball: {
      p: ball,
      v: vec2(ballVelocity.x + setup.speed, ballVelocity.y),
      state: ball.y > 0 ? 'air' : 'floor',
    },
    puck: { x: puckAt, v: setup.speed },
    strap: { angle: 0, rate: 0 },
  };
}

/**
 * Advance the train world by h, in the platform's frame and with real forces
 * only: gravity on the ball in the air, a frictionless floor, walls that stop
 * what hits them, the hand that catches the ball if it comes back to it.
 * Constant accelerations are stepped exactly; the strap (a damped pendulum on
 * a moving support) with RK4.
 */
export function stepTrain(setup: TrainSetup, w: TrainWorld, h: number, g = G_EARTH): void {
  const { train, ball, puck } = w;
  const braking = setup.brake > 0 && train.v > 0;
  // The train, stopping inside the step if it must.
  const moving = braking ? Math.min(h, train.v / setup.brake) : h;
  train.a = braking ? -setup.brake : 0;
  train.x += train.v * moving + 0.5 * train.a * moving * moving;
  train.v = braking && moving < h ? 0 : train.v + train.a * moving;

  if (ball.state === 'held') {
    ball.p = vec2(train.x, setup.hand);
    ball.v = vec2(train.v, 0);
  } else {
    const falling = ball.state === 'air' ? g : 0;
    ball.p = vec2(ball.p.x + ball.v.x * h, ball.p.y + ball.v.y * h - 0.5 * falling * h * h);
    ball.v = vec2(ball.v.x, ball.v.y - falling * h);
    const atHand = Math.abs(ball.p.x - train.x) < 0.12 && Math.abs(ball.p.y - setup.hand) < 0.1;
    if (ball.state === 'air' && ball.v.y < 0 && atHand && ball.p.y <= setup.hand) {
      ball.state = 'held';
      ball.p = vec2(train.x, setup.hand);
      ball.v = vec2(train.v, 0);
    } else if (ball.p.y <= 0 && ball.state === 'air') {
      // Lands without bouncing and keeps its horizontal velocity.
      ball.state = 'floor';
      ball.p = vec2(ball.p.x, 0);
      ball.v = vec2(ball.v.x, 0);
    }
    const inside = ball.p.x - train.x;
    if (inside > setup.front || inside < setup.back) {
      ball.p = vec2(train.x + (inside > 0 ? setup.front : setup.back), ball.p.y);
      ball.v = vec2(train.v, ball.v.y);
    }
  }

  puck.x += puck.v * h;
  if (puck.x - train.x > setup.front) {
    puck.x = train.x + setup.front;
    puck.v = train.v;
  }

  const pivot = train.a;
  const next = rk4Step(
    (_, y, out) => {
      out[0] = y[1];
      out[1] = -(g * Math.sin(y[0]) + pivot * Math.cos(y[0])) / setup.strapLength - setup.strapDamping * y[1];
    },
    w.t,
    [w.strap.angle, w.strap.rate],
    h,
  );
  w.strap = { angle: next[0], rate: next[1] };
  w.t += h;
}

export interface CollisionBook {
  momentumBefore: number;
  momentumAfter: number;
  kineticBefore: number;
  kineticAfter: number;
}

/**
 * Momentum and kinetic energy of two carts before and after they collide, as
 * counted by an observer moving at `frame`. The velocities given are in the
 * platform's frame, where the collision is worked out.
 */
export function collisionSeenFrom(m1: number, u1: number, m2: number, u2: number, e: number, frame: number): CollisionBook {
  const after = collide1D(m1, u1, m2, u2, e);
  return {
    momentumBefore: m1 * (u1 - frame) + m2 * (u2 - frame),
    momentumAfter: m1 * (after.v1 - frame) + m2 * (after.v2 - frame),
    kineticBefore: kineticEnergy(m1, u1 - frame) + kineticEnergy(m2, u2 - frame),
    kineticAfter: kineticEnergy(m1, after.v1 - frame) + kineticEnergy(m2, after.v2 - frame),
  };
}

// ---------------------------------------------------------------------------
// A frame that turns at constant angular velocity
// ---------------------------------------------------------------------------

export interface PlaneState {
  p: Vec2;
  v: Vec2;
}

/** ω × r for ω along z. */
const spin = (omega: number, r: Vec2): Vec2 => vec2(-omega * r.y, omega * r.x);

/** Position and velocity on the ground, described in axes that have turned through `angle` and turn at `omega`. */
export function toRotating(s: PlaneState, omega: number, angle: number): PlaneState {
  return { p: rotate2(s.p, -angle), v: rotate2(sub2(s.v, spin(omega, s.p)), -angle) };
}

export function fromRotating(s: PlaneState, omega: number, angle: number): PlaneState {
  const p = rotate2(s.p, angle);
  return { p, v: add2(rotate2(s.v, angle), spin(omega, p)) };
}

/** Centrifugal acceleration ω²r, outward. */
export function centrifugal(omega: number, p: Vec2): Vec2 {
  return scale2(p, omega * omega);
}

/** Coriolis acceleration −2ω × v, at right angles to the velocity in the rotating frame. */
export function coriolis(omega: number, v: Vec2): Vec2 {
  return vec2(2 * omega * v.y, -2 * omega * v.x);
}

/** Motion in the rotating frame with no real force at all: y = [x, y, v_x, v_y]. */
function rotatingDerivative(omega: number): Derivative {
  return (_, y, out) => {
    const c = coriolis(omega, vec2(y[2], y[3]));
    const f = centrifugal(omega, vec2(y[0], y[1]));
    out[0] = y[2];
    out[1] = y[3];
    out[2] = c.x + f.x;
    out[3] = c.y + f.y;
  };
}

/** One RK4 step of a free body in the rotating frame, using the two fictitious forces and nothing else. */
export function stepRotating(s: PlaneState, omega: number, h: number): PlaneState {
  const y = rk4Step(rotatingDerivative(omega), 0, [s.p.x, s.p.y, s.v.x, s.v.y], h);
  return { p: vec2(y[0], y[1]), v: vec2(y[2], y[3]) };
}

/** A free body in the ground frame: a straight line at constant speed. */
export function straightLine(s: PlaneState, t: number): PlaneState {
  return { p: add2(s.p, scale2(s.v, t)), v: s.v };
}

/**
 * Acceleration read off a path by differencing three positions a time `delta`
 * apart, with no knowledge of any force. `ground` is the state at the middle
 * instant; the path is the straight line through it as drawn on the platform.
 */
export function pathAcceleration(ground: PlaneState, omega: number, delta = 1e-3): Vec2 {
  const at = (dt: number) => rotate2(straightLine(ground, dt).p, -omega * dt);
  const sum = sub2(add2(at(delta), at(-delta)), scale2(ground.p, 2));
  return scale2(sum, 1 / (delta * delta));
}

export interface Miss {
  /** Time to reach the far rim, s. */
  time: number;
  /** Where the ball crosses the rim, measured round it from the friend: negative is to the thrower's right, rad. */
  angle: number;
}

/**
 * A throw from a point on a circle of radius r straight at a friend on the
 * opposite side of it, both standing on the platform, at `speed` relative to it.
 */
export function throwAcross(radius: number, omega: number, speed: number): Miss {
  const start = fromRotating({ p: vec2(-radius, 0), v: vec2(speed, 0) }, omega, 0);
  const time = (-2 * dot2(start.p, start.v)) / dot2(start.v, start.v);
  const end = rotate2(straightLine(start, time).p, -omega * time);
  return { time, angle: Math.atan2(end.y, end.x) };
}

/** Spin, rad/s, at which the floor of a rotating station of the given radius pushes with 1 g. */
export function spinForGravity(radius: number, g = G_EARTH): number {
  return Math.sqrt(g / radius);
}

/**
 * How far behind (against the spin) a ball dropped from height h above the
 * floor of a rotating station lands, measured round the floor. Exact: the
 * ball goes straight while the floor turns, and the spin rate cancels.
 */
export function stationDropOffset(radius: number, height: number): number {
  const r0 = radius - height;
  const ratio = Math.sqrt(radius * radius - r0 * r0) / r0;
  return radius * (ratio - Math.atan(ratio));
}

// ---------------------------------------------------------------------------
// The rotating Earth
// ---------------------------------------------------------------------------

/** Angular velocity of the Earth, rad/s. */
export const OMEGA_EARTH = 7.292115e-5;
/** Time for one turn of the Earth relative to the stars, s. */
export const SIDEREAL_DAY = (2 * Math.PI) / OMEGA_EARTH;
/** Equatorial radius, m. */
export const R_EQUATOR = 6.378137e6;

/** Twice the vertical part of the Earth's rotation, f = 2Ω sin φ. */
export function coriolisParameter(latitude: number, omega = OMEGA_EARTH): number {
  return 2 * omega * Math.sin(latitude);
}

/** Rate at which the plane of a Foucault pendulum turns, anticlockwise positive, rad/s: −Ω sin φ. */
export function foucaultRate(latitude: number, omega = OMEGA_EARTH): number {
  return -omega * Math.sin(latitude);
}

/**
 * Small swings of a long pendulum on the turning Earth, stepped with RK4.
 * y = [east, north, v_east, v_north]; the floor's axes turn with the ground.
 */
export function stepFoucault(y: number[], length: number, latitude: number, omega: number, h: number, g = G_EARTH): number[] {
  const f = coriolisParameter(latitude, omega);
  const k = g / length;
  return rk4Step(
    (_, s, out) => {
      out[0] = s[2];
      out[1] = s[3];
      out[2] = -k * s[0] + f * s[3];
      out[3] = -k * s[1] - f * s[2];
    },
    0,
    y,
    h,
  );
}

/** Watches a pendulum and records the direction of each end of its swing. */
export interface PlaneMeter {
  /** The direction of the swing at its latest end, unwrapped, rad. */
  angle: number;
  first: number;
  firstTime: number;
  lastTime: number;
  ends: number;
}

export function newPlaneMeter(): PlaneMeter {
  return { angle: 0, first: 0, firstTime: 0, lastTime: 0, ends: 0 };
}

/**
 * Tell the meter about one step, from y0 at time t to y1 at time t + h.
 * Returns the turning point if the bob stopped moving outward in this step.
 */
export function watchPlane(m: PlaneMeter, t: number, y0: readonly number[], y1: readonly number[], h: number): Vec2 | null {
  const out0 = y0[0] * y0[2] + y0[1] * y0[3];
  const out1 = y1[0] * y1[2] + y1[1] * y1[3];
  if (!(out0 > 0 && out1 <= 0)) return null;
  const s = out0 / (out0 - out1);
  const end = vec2(y0[0] + s * (y1[0] - y0[0]), y0[1] + s * (y1[1] - y0[1]));
  let angle = Math.atan2(end.y, end.x);
  // Opposite ends of the swing are the same plane.
  const reference = m.ends ? m.angle : angle;
  angle -= Math.PI * Math.round((angle - reference) / Math.PI);
  m.angle = angle;
  m.lastTime = t + s * h;
  if (m.ends === 0) {
    m.first = angle;
    m.firstTime = m.lastTime;
  }
  m.ends++;
  return end;
}

/** Measured rate of turning of the plane, rad/s, anticlockwise positive; NaN until two ends have been seen. */
export function measuredPlaneRate(m: PlaneMeter): number {
  return m.ends < 2 ? NaN : (m.angle - m.first) / (m.lastTime - m.firstTime);
}

/** The Earth's angular velocity in local axes (east, north, up). */
export function localOmega(latitude: number, omega = OMEGA_EARTH): Vec3 {
  return vec3(0, omega * Math.cos(latitude), omega * Math.sin(latitude));
}

export interface Flight {
  time: number;
  landing: Vec3;
  /** Points along the way, about `samples` of them, each with its time. */
  path: { t: number; p: Vec3 }[];
}

/**
 * Free flight over level ground on the turning Earth: gravity and the
 * Coriolis acceleration, no air, stepped with RK4 until z = 0.
 */
export function fly(start: Vec3, velocity: Vec3, latitude: number, omega = OMEGA_EARTH, samples = 240, g = G_EARTH): Flight {
  const w = localOmega(latitude, omega);
  const f: Derivative = (_, y, out) => {
    const c = scale3(cross3(w, vec3(y[3], y[4], y[5])), -2);
    out[0] = y[3];
    out[1] = y[4];
    out[2] = y[5];
    out[3] = c.x;
    out[4] = c.y;
    out[5] = c.z - g;
  };
  const guess = (velocity.z + Math.sqrt(velocity.z * velocity.z + 2 * g * start.z)) / g;
  const h = guess / samples;
  let y = [start.x, start.y, start.z, velocity.x, velocity.y, velocity.z];
  let t = 0;
  const path = [{ t, p: start }];
  for (let i = 0; i < 4 * samples; i++) {
    const next = rk4Step(f, t, y, h);
    if (next[2] <= 0 && next[5] < 0) break;
    y = next;
    t += h;
    path.push({ t, p: vec3(y[0], y[1], y[2]) });
  }
  // Shorten the last step until it ends on the ground (Newton's method on the height).
  let last = 0;
  let end = y;
  for (let i = 0; i < 12; i++) {
    last -= end[2] / end[5];
    end = rk4Step(f, t, y, last);
  }
  const landing = vec3(end[0], end[1], end[2]);
  path.push({ t: t + last, p: landing });
  return { time: t + last, landing, path };
}

/** Eastward landing offset of an object dropped from height h: ⅓ Ω g t³ cos φ. */
export function eastwardDrop(height: number, latitude: number, omega = OMEGA_EARTH, g = G_EARTH): number {
  const t = Math.sqrt((2 * height) / g);
  return (omega * g * t ** 3 * Math.cos(latitude)) / 3;
}

/** Where a flight would be displaced after a time t by the Coriolis effect, to first order in Ω. */
function firstOrderShift(velocity: Vec3, latitude: number, t: number, omega: number, g: number): Vec3 {
  const w = localOmega(latitude, omega);
  return add3(scale3(cross3(w, velocity), -t * t), scale3(cross3(w, vec3(0, 0, 1)), (g * t ** 3) / 3));
}

export interface Shot {
  velocity: Vec3;
  /** Unit vector pointing to the right of the line of fire. */
  right: Vec2;
}

/** A shell's launch velocity: speed, elevation, and bearing clockwise from north. */
export function aimShell(speed: number, elevation: number, bearing: number): Shot {
  const flat = speed * Math.cos(elevation);
  return {
    velocity: vec3(flat * Math.sin(bearing), flat * Math.cos(bearing), speed * Math.sin(elevation)),
    right: vec2(Math.cos(bearing), -Math.sin(bearing)),
  };
}

/** Sideways drift of a shell, positive to the right, by the first-order formula. */
export function shellDrift(shot: Shot, latitude: number, omega = OMEGA_EARTH, g = G_EARTH): number {
  const shift = firstOrderShift(shot.velocity, latitude, (2 * shot.velocity.z) / g, omega, g);
  return dot2(vec2(shift.x, shift.y), shot.right);
}

/** Radius of the circle in which a puck sliding freely on the turning Earth goes round. */
export function inertialRadius(speed: number, latitude: number, omega = OMEGA_EARTH): number {
  return speed / Math.abs(coriolisParameter(latitude, omega));
}

export function inertialPeriod(latitude: number, omega = OMEGA_EARTH): number {
  return (2 * Math.PI) / Math.abs(coriolisParameter(latitude, omega));
}

/**
 * One RK4 step of a buoy with y = [east, north, v_east, v_north], in water
 * that drifts steadily with `current` (zero for still water): the Coriolis
 * acceleration acts on the velocity relative to the balanced current.
 */
export function stepBuoy(y: number[], f: number, current: Vec2, h: number): number[] {
  return rk4Step(
    (_, s, out) => {
      out[0] = s[2];
      out[1] = s[3];
      out[2] = f * (s[3] - current.y);
      out[3] = -f * (s[2] - current.x);
    },
    0,
    y,
    h,
  );
}

/** A round region of low pressure. */
export interface Low {
  /** Pressure deficit at the centre divided by the density of air, m²/s². */
  depth: number;
  /** Distance from the centre at which the pull is strongest, m. */
  size: number;
}

/** Inward pull per kilogram of air at distance r from the centre of a low, m/s². */
export function pressurePull(low: Low, r: number): number {
  return ((low.depth * r) / low.size ** 2) * Math.exp(-(r * r) / (2 * low.size ** 2));
}

/** One RK4 step of a parcel of air: the pull of the low, the Coriolis effect and drag proportional to speed. */
export function stepAir(y: number[], low: Low, f: number, drag: number, h: number): number[] {
  return rk4Step(
    (_, s, out) => {
      const r = Math.hypot(s[0], s[1]);
      const pull = r > 0 ? pressurePull(low, r) / r : 0;
      out[0] = s[2];
      out[1] = s[3];
      out[2] = -pull * s[0] + f * s[3] - drag * s[2];
      out[3] = -pull * s[1] - f * s[2] - drag * s[3];
    },
    0,
    y,
    h,
  );
}

/** Speed at which the pull of a low is exactly balanced for air circling at distance r without drag (gradient wind). */
export function balancedWind(low: Low, r: number, f: number): number {
  const half = (Math.abs(f) * r) / 2;
  return -half + Math.sqrt(half * half + r * pressurePull(low, r));
}

/** Parts of a velocity round the centre (anticlockwise) and towards it. */
export function swirlAndInflow(y: ArrayLike<number>): { swirl: number; inflow: number } {
  const r = length2(vec2(y[0], y[1])) || 1;
  return { swirl: (y[0] * y[3] - y[1] * y[2]) / r, inflow: -(y[0] * y[2] + y[1] * y[3]) / r };
}

/** Sideways distance a straight-line motion is pushed by the Coriolis effect in a short time: ½ (f v) t². */
export function sidewaysPush(speed: number, time: number, latitude: number): number {
  return 0.5 * Math.abs(coriolisParameter(latitude)) * speed * time * time;
}

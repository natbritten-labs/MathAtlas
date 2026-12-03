/**
 * Rotation and angular momentum: circular motion, torque, moment of inertia,
 * rolling, and the conservation of angular momentum.
 *
 * SI units throughout; angles in radians; anticlockwise is positive; y is up.
 * Every number the "Rotation and Angular Momentum" demos display comes from a
 * function in this file.
 */
import { type Derivative, G_EARTH, G_NEWTON, rk4Step, verletStep } from './integrators';
import { integrate } from './numerics';
import { type Vec2, cross2, length2, sub2, vec2 } from './vec';

// ---------------------------------------------------------------------------
// Going round in a circle
// ---------------------------------------------------------------------------

/** Centripetal acceleration of a body moving at speed v round a circle of radius r: v²/r. */
export function centripetalAcceleration(speed: number, radius: number): number {
  return (speed * speed) / radius;
}

/** The inward force needed to hold mass m on that circle: mv²/r. */
export function centripetalForce(mass: number, speed: number, radius: number): number {
  return mass * centripetalAcceleration(speed, radius);
}

/** Time for one lap at steady speed. */
export function circlePeriod(speed: number, radius: number): number {
  return (2 * Math.PI * radius) / speed;
}

export interface Whirl {
  position: Vec2;
  velocity: Vec2;
  /** False once the string has been cut. */
  attached: boolean;
}

/**
 * A ball whirled anticlockwise on a string about the origin, starting at
 * angle 0 at t = 0. If the string is cut at `cutTime` there is no force on
 * the ball afterwards, so it keeps the velocity it had at that instant.
 */
export function whirledBall(radius: number, speed: number, t: number, cutTime = Infinity): Whirl {
  const omega = speed / radius;
  const angle = omega * Math.min(t, cutTime);
  const position = vec2(radius * Math.cos(angle), radius * Math.sin(angle));
  const velocity = vec2(-speed * Math.sin(angle), speed * Math.cos(angle));
  if (t <= cutTime) return { position, velocity, attached: true };
  const coast = t - cutTime;
  return {
    position: vec2(position.x + velocity.x * coast, position.y + velocity.y * coast),
    velocity,
    attached: false,
  };
}

export interface VelocityChange {
  before: Vec2;
  after: Vec2;
  /** after − before. */
  change: Vec2;
  /** |Δv| / Δt, the size of the average acceleration over the gap. */
  rate: number;
}

/**
 * The two velocities of a body on a circle a time `gap` apart, starting at
 * time t, and their difference. As the gap shrinks, `rate` tends to v²/r and
 * `change` points at the centre.
 */
export function velocityChange(radius: number, speed: number, t: number, gap: number): VelocityChange {
  const before = whirledBall(radius, speed, t).velocity;
  const after = whirledBall(radius, speed, t + gap).velocity;
  const change = sub2(after, before);
  return { before, after, change, rate: length2(change) / gap };
}

/** Fastest speed round a flat bend before the tyres slide: √(μgr). */
export function flatBendMaxSpeed(mu: number, radius: number, g = G_EARTH): number {
  return Math.sqrt(mu * g * radius);
}

/** The speed at which a bend banked at angle θ needs no friction: √(rg tan θ). */
export function bankedBendSpeed(radius: number, bank: number, g = G_EARTH): number {
  return Math.sqrt(radius * g * Math.tan(bank));
}

/**
 * The range of speeds at which friction (coefficient μ) can hold a car on a
 * bend of radius r banked at angle θ. Below `min` it slides down the bank;
 * above `max` it slides up and out. On a flat road min = 0 and max = √(μgr).
 */
export function bendSpeedLimits(mu: number, radius: number, bank: number, g = G_EARTH): { min: number; max: number } {
  const tan = Math.tan(bank);
  const max = mu * tan >= 1 ? Infinity : Math.sqrt((radius * g * (tan + mu)) / (1 - mu * tan));
  const min = tan <= mu ? 0 : Math.sqrt((radius * g * (tan - mu)) / (1 + mu * tan));
  return { min, max };
}

export interface BendForces {
  /** Normal force from the road, N. */
  normal: number;
  /** Friction along the road surface, N; positive points down the bank, towards the inside of the bend. */
  friction: number;
  /** The friction coefficient this needs, |friction| / normal. */
  muNeeded: number;
}

/**
 * Forces on a car of mass m holding speed v round a bend of radius r banked
 * at θ. Resolving along and across the road surface:
 * N = m(g cos θ + (v²/r) sin θ), f = m((v²/r) cos θ − g sin θ).
 */
export function bendForces(mass: number, speed: number, radius: number, bank: number, g = G_EARTH): BendForces {
  const a = centripetalAcceleration(speed, radius);
  const normal = mass * (g * Math.cos(bank) + a * Math.sin(bank));
  const friction = mass * (a * Math.cos(bank) - g * Math.sin(bank));
  return { normal, friction, muNeeded: Math.abs(friction) / normal };
}

/**
 * The radius of the circle a car actually follows when it tries to hold a
 * bend of radius r at speed v with friction coefficient μ. If friction can
 * supply the force, it is r. If not, the tyres give all they have and the car
 * follows the tightest circle that allows (too fast: wider than the road) or
 * the widest (too slow on a steep bank: it slips inward).
 */
export function bendRadius(speed: number, radius: number, mu: number, bank: number, g = G_EARTH): number {
  const tan = Math.tan(bank);
  const tightest = mu * tan >= 1 ? 0 : (speed * speed * (1 - mu * tan)) / (g * (tan + mu));
  const widest = tan <= mu ? Infinity : (speed * speed * (1 + mu * tan)) / (g * (tan - mu));
  return Math.min(Math.max(radius, tightest), widest);
}

/**
 * Tension in a string whirling mass m in a vertical circle, when the ball
 * moves at speed v at angle `angle` from the bottom of the circle:
 * m(v²/r + g cos angle). At the bottom m(v²/r + g), at the top m(v²/r − g).
 */
export function verticalCircleTension(mass: number, speed: number, radius: number, angle: number, g = G_EARTH): number {
  return mass * (centripetalAcceleration(speed, radius) + g * Math.cos(angle));
}

/** Slowest speed at the top of a vertical circle that keeps the string taut: √(gr). */
export function minTopSpeed(radius: number, g = G_EARTH): number {
  return Math.sqrt(g * radius);
}

/** Speed at the top of the circle for a given speed at the bottom, by energy; 0 if the ball cannot get there. */
export function topSpeedFromBottom(bottomSpeed: number, radius: number, g = G_EARTH): number {
  const squared = bottomSpeed * bottomSpeed - 4 * g * radius;
  return squared > 0 ? Math.sqrt(squared) : 0;
}

export interface VerticalCircle {
  /** Angle from the bottom of the circle, anticlockwise, unwrapped. */
  angle: number;
  /** Angular velocity, rad/s (meaningful while the string is taut). */
  omega: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** False while the string is slack and the ball is in free fall. */
  taut: boolean;
  t: number;
}

/** A ball at the bottom of a vertical circle of radius r, moving anticlockwise at `bottomSpeed`. */
export function startVerticalCircle(radius: number, bottomSpeed: number): VerticalCircle {
  return { angle: 0, omega: bottomSpeed / radius, x: 0, y: -radius, vx: bottomSpeed, vy: 0, taut: true, t: 0 };
}

/** Speed of the ball. */
export function verticalCircleSpeed(s: VerticalCircle): number {
  return Math.hypot(s.vx, s.vy);
}

/** Tension per unit mass right now (0 while slack), N/kg. */
export function verticalCircleTensionNow(s: VerticalCircle, radius: number, g = G_EARTH): number {
  if (!s.taut) return 0;
  return Math.max(0, verticalCircleTension(1, verticalCircleSpeed(s), radius, s.angle, g));
}

/**
 * Advance the ball by h, in place. While the string is taut the ball is a
 * pendulum, θ̈ = −(g/r) sin θ, stepped with velocity Verlet (the motion is
 * conservative and runs indefinitely, so the bounded energy error matters).
 * If the tension would go negative the string goes slack and the ball falls
 * freely (Verlet is exact for constant gravity) until the string pulls tight
 * again; that jerk removes the velocity along the string, so energy is lost
 * there, as it is with a real string.
 */
export function stepVerticalCircle(s: VerticalCircle, radius: number, h: number, g = G_EARTH): void {
  if (s.taut) {
    const q = [s.angle];
    const v = [s.omega];
    verletStep(
      (pos, out) => {
        out[0] = -(g / radius) * Math.sin(pos[0]);
      },
      q,
      v,
      h,
    );
    s.angle = q[0];
    s.omega = v[0];
    s.x = radius * Math.sin(s.angle);
    s.y = -radius * Math.cos(s.angle);
    s.vx = radius * s.omega * Math.cos(s.angle);
    s.vy = radius * s.omega * Math.sin(s.angle);
    if (radius * s.omega * s.omega + g * Math.cos(s.angle) < 0) s.taut = false;
  } else {
    s.x += s.vx * h;
    s.y += s.vy * h - 0.5 * g * h * h;
    s.vy -= g * h;
    const distance = Math.hypot(s.x, s.y);
    const radial = (s.x * s.vx + s.y * s.vy) / distance;
    if (distance >= radius && radial > 0) {
      // The string snaps taut: back on the circle, keeping only the motion across the string.
      const ux = s.x / distance;
      const uy = s.y / distance;
      s.vx -= radial * ux;
      s.vy -= radial * uy;
      s.x = ux * radius;
      s.y = uy * radius;
      const turns = Math.round((s.angle - Math.atan2(s.x, -s.y)) / (2 * Math.PI));
      s.angle = Math.atan2(s.x, -s.y) + 2 * Math.PI * turns;
      s.omega = (s.x * s.vy - s.y * s.vx) / (radius * radius);
      s.taut = true;
    }
  }
  s.t += h;
}

/** Mass of the Earth, kg. */
export const M_EARTH = 5.9722e24;
/** Mean radius of the Earth, m. */
export const R_EARTH = 6.371e6;
/** Mean distance from the Earth's centre to the Moon's, m. */
export const MOON_DISTANCE = 3.844e8;

/** Speed of a circular orbit of radius r round a mass M: gravity is the string, GMm/r² = mv²/r. */
export function circularOrbitSpeed(centralMass: number, radius: number): number {
  return Math.sqrt((G_NEWTON * centralMass) / radius);
}

/** Period of that orbit, 2πr/v. */
export function circularOrbitPeriod(centralMass: number, radius: number): number {
  return circlePeriod(circularOrbitSpeed(centralMass, radius), radius);
}

/** Gravitational acceleration at distance r from the centre of mass M. */
export function gravityAt(centralMass: number, radius: number): number {
  return (G_NEWTON * centralMass) / (radius * radius);
}

// ---------------------------------------------------------------------------
// Torque and the lever
// ---------------------------------------------------------------------------

/** Torque of a force F applied at distance r from the pivot, at angle θ to the arm: rF sin θ. */
export function torque(arm: number, force: number, angle: number): number {
  return arm * force * Math.sin(angle);
}

export interface LeverWeight {
  /** Position along the beam, m. */
  x: number;
  mass: number;
}

/**
 * Torque of each weight about the pivot of a level, light beam. A weight to
 * the right of the pivot turns the beam clockwise, which is negative.
 */
export function leverTorques(weights: readonly LeverWeight[], pivot: number, g = G_EARTH): number[] {
  return weights.map((w) => -(w.x - pivot) * w.mass * g);
}

/** Sum of the torques about the pivot. */
export function netLeverTorque(weights: readonly LeverWeight[], pivot: number, g = G_EARTH): number {
  return leverTorques(weights, pivot, g).reduce((sum, t) => sum + t, 0);
}

/** A lever balances exactly when the torques about the pivot add to zero. */
export function leverBalanced(weights: readonly LeverWeight[], pivot: number, tolerance = 1e-9, g = G_EARTH): boolean {
  return Math.abs(netLeverTorque(weights, pivot, g)) <= tolerance;
}

/** Where the pivot must sit for the beam to balance: the centre of mass of the weights. */
export function balancePoint(weights: readonly LeverWeight[]): number {
  const total = weights.reduce((sum, w) => sum + w.mass, 0);
  return total > 0 ? weights.reduce((sum, w) => sum + w.mass * w.x, 0) / total : 0;
}

/**
 * Angular acceleration of the loaded beam when it is tilted by `tilt`
 * (anticlockwise positive): net torque × cos(tilt) over Σ m d².
 */
export function leverAngularAcceleration(weights: readonly LeverWeight[], pivot: number, tilt: number, g = G_EARTH): number {
  const inertia = pointMassInertia(weights.map((w) => ({ mass: w.mass, r: w.x - pivot })));
  return inertia > 0 ? (netLeverTorque(weights, pivot, g) * Math.cos(tilt)) / inertia : 0;
}

// ---------------------------------------------------------------------------
// Moment of inertia
// ---------------------------------------------------------------------------

/** I = Σ m r² for point masses at distances r from the axis. */
export function pointMassInertia(points: readonly { mass: number; r: number }[]): number {
  return points.reduce((sum, p) => sum + p.mass * p.r * p.r, 0);
}

export type ShapeId = 'hoop' | 'disc' | 'solidSphere' | 'hollowSphere' | 'rodCentre' | 'rodEnd';

export interface Shape {
  id: ShapeId;
  name: string;
  /** I about the drawn axis is `factor` × M × size². */
  factor: number;
  /** What `size` means: a radius R or a length L. */
  size: 'R' | 'L';
  /** Distance from the centre of mass to the drawn axis, as a fraction of `size`. */
  axisOffset: number;
}

export const SHAPES: readonly Shape[] = [
  { id: 'hoop', name: 'Hoop', factor: 1, size: 'R', axisOffset: 0 },
  { id: 'disc', name: 'Disc', factor: 1 / 2, size: 'R', axisOffset: 0 },
  { id: 'solidSphere', name: 'Solid sphere', factor: 2 / 5, size: 'R', axisOffset: 0 },
  { id: 'hollowSphere', name: 'Hollow sphere', factor: 2 / 3, size: 'R', axisOffset: 0 },
  { id: 'rodCentre', name: 'Rod, about its centre', factor: 1 / 12, size: 'L', axisOffset: 0 },
  { id: 'rodEnd', name: 'Rod, about its end', factor: 1 / 3, size: 'L', axisOffset: 1 / 2 },
];

function shapeOf(id: ShapeId): Shape {
  const shape = SHAPES.find((s) => s.id === id);
  if (!shape) throw new Error(`Unknown shape ${id}`);
  return shape;
}

/** Moment of inertia from the textbook formula, about the shape's drawn axis. */
export function shapeInertia(id: ShapeId, mass: number, size: number): number {
  return shapeOf(id).factor * mass * size * size;
}

/** The parallel-axis theorem: I about an axis a distance d from a parallel one through the centre of mass. */
export function parallelAxis(centreInertia: number, mass: number, distance: number): number {
  return centreInertia + mass * distance * distance;
}

/**
 * Moment of inertia by numerical integration, about an axis parallel to the
 * drawn one and shifted a further distance `shift` from it. No formula for I
 * is used: the round shapes are cut into thin rings centred on the original
 * axis, and each ring's Σ m ρ² about the shifted axis is integrated round the
 * ring; the rod is cut into short pieces along its length (the shift is along
 * the rod).
 */
export function shapeInertiaNumeric(id: ShapeId, mass: number, size: number, shift = 0): number {
  if (id === 'rodCentre' || id === 'rodEnd') {
    const axis = (id === 'rodEnd' ? -size / 2 : 0) - shift;
    return integrate((x) => ((x - axis) * (x - axis) * mass) / size, -size / 2, size / 2, 200);
  }
  // Σ m ρ² for a thin ring of radius a and unit mass about an axis `shift` from its centre.
  const ring = (a: number) =>
    integrate((phi) => (a * a + shift * shift - 2 * a * shift * Math.cos(phi)) / (2 * Math.PI), 0, 2 * Math.PI, 32);
  switch (id) {
    case 'hoop':
      return mass * ring(size);
    case 'disc':
      // Rings of radius a carry mass 2Ma/R² da.
      return integrate((a) => ((2 * mass * a) / (size * size)) * ring(a), 0, size, 200);
    case 'solidSphere':
      // Cylindrical shells of radius R sin u carry mass 3M sin u cos² u du.
      return integrate((u) => 3 * mass * Math.sin(u) * Math.cos(u) ** 2 * ring(size * Math.sin(u)), 0, Math.PI / 2, 200);
    default:
      // Hollow sphere: rings at polar angle u carry mass (M/2) sin u du.
      return integrate((u) => (mass / 2) * Math.sin(u) * ring(size * Math.sin(u)), 0, Math.PI, 200);
  }
}

// ---------------------------------------------------------------------------
// τ = Iα: a rod with two sliding masses, spun up by a falling weight
// ---------------------------------------------------------------------------

export interface SpinUpRig {
  /** Mass of the bare rod, kg, and its full length, m. */
  rodMass: number;
  rodLength: number;
  /** Mass of each of the two sliding masses, kg, and their distance from the axle, m. */
  sliderMass: number;
  distance: number;
  /** Radius of the axle the string is wound on, m. */
  axleRadius: number;
  /** Mass of the falling weight, kg. */
  hangingMass: number;
}

/** Moment of inertia of the rod and its two masses about the axle (the masses treated as points). */
export function spinUpInertia(rig: SpinUpRig): number {
  return (
    shapeInertia('rodCentre', rig.rodMass, rig.rodLength) +
    pointMassInertia([
      { mass: rig.sliderMass, r: rig.distance },
      { mass: rig.sliderMass, r: rig.distance },
    ])
  );
}

export interface SpinUpAnalysis {
  inertia: number;
  /** Tension in the string, N: a little less than the weight, because the weight is accelerating. */
  tension: number;
  /** Torque of the string on the axle, N·m. */
  torque: number;
  /** Angular acceleration, rad/s². */
  alpha: number;
}

/**
 * Newton's second law for the falling weight, w g − T = w a α, and for the
 * rod, T a = I α, solved together.
 */
export function analyseSpinUp(rig: SpinUpRig, g = G_EARTH): SpinUpAnalysis {
  const inertia = spinUpInertia(rig);
  const { axleRadius: a, hangingMass: w } = rig;
  const alpha = (w * g * a) / (inertia + w * a * a);
  const tension = w * (g - a * alpha);
  return { inertia, tension, torque: tension * a, alpha };
}

/** One RK4 step of the spin-up; the state is [angle, angular velocity]. */
export function stepSpinUp(rig: SpinUpRig, y: number[], h: number, g = G_EARTH): number[] {
  const alpha = analyseSpinUp(rig, g).alpha;
  const f: Derivative = (_t, state, out) => {
    out[0] = state[1];
    out[1] = alpha;
  };
  return rk4Step(f, 0, y, h);
}

/**
 * Run the spin-up from rest for `time` seconds and measure the angular
 * acceleration from the motion alone: twice the angle turned over t².
 */
export function measureSpinUp(rig: SpinUpRig, time: number, h = 1 / 240, g = G_EARTH): { angle: number; omega: number; alpha: number } {
  const steps = Math.max(1, Math.round(time / h));
  let y = [0, 0];
  for (let i = 0; i < steps; i++) y = stepSpinUp(rig, y, h, g);
  const elapsed = steps * h;
  return { angle: y[0], omega: y[1], alpha: (2 * y[0]) / (elapsed * elapsed) };
}

// ---------------------------------------------------------------------------
// Rolling down a ramp
// ---------------------------------------------------------------------------

export type RollerId = 'block' | 'solidSphere' | 'disc' | 'hollowSphere' | 'hoop';

export interface RollerKind {
  id: RollerId;
  name: string;
  /** Shape factor β = I / MR²; 0 for the block, which slides without friction and does not turn. */
  beta: number;
}

/** In order of arrival at the bottom. */
export const ROLLERS: readonly RollerKind[] = [
  { id: 'block', name: 'Sliding block', beta: 0 },
  { id: 'solidSphere', name: 'Solid sphere', beta: 2 / 5 },
  { id: 'disc', name: 'Disc', beta: 1 / 2 },
  { id: 'hollowSphere', name: 'Hollow sphere', beta: 2 / 3 },
  { id: 'hoop', name: 'Hoop', beta: 1 },
];

/** Acceleration down a slope of angle θ when rolling without slipping: g sin θ / (1 + β). */
export function rollingAcceleration(beta: number, slope: number, g = G_EARTH): number {
  return (g * Math.sin(slope)) / (1 + beta);
}

/** The static friction force that rolling without slipping requires, up the slope. */
export function rollingFriction(mass: number, beta: number, slope: number, g = G_EARTH): number {
  return (mass * g * Math.sin(slope) * beta) / (1 + beta);
}

/** The smallest friction coefficient that lets the body roll without slipping: tan θ · β/(1 + β). */
export function minFrictionForRolling(beta: number, slope: number): number {
  return (Math.tan(slope) * beta) / (1 + beta);
}

/** Time to cover a length of slope from rest. */
export function rollTime(length: number, beta: number, slope: number, g = G_EARTH): number {
  return Math.sqrt((2 * length) / rollingAcceleration(beta, slope, g));
}

export interface RollerBody {
  mass: number;
  radius: number;
  beta: number;
}

/**
 * One RK4 step for a body on the slope. The state is [distance down the
 * slope, speed, angle turned, angular velocity]. The forces along the slope
 * are gravity's component and static friction; friction's torque about the
 * centre is what turns the body.
 */
export function stepRoller(body: RollerBody, slope: number, y: number[], h: number, g = G_EARTH): number[] {
  const friction = rollingFriction(body.mass, body.beta, slope, g);
  const inertia = body.beta * body.mass * body.radius * body.radius;
  const f: Derivative = (_t, state, out) => {
    out[0] = state[1];
    out[1] = g * Math.sin(slope) - friction / body.mass;
    out[2] = state[3];
    out[3] = inertia > 0 ? (friction * body.radius) / inertia : 0;
  };
  return rk4Step(f, 0, y, h);
}

export interface RollerEnergy {
  /** ½mv². */
  translational: number;
  /** ½Iω². */
  rotational: number;
  /** Potential energy relative to the release point (negative on the way down). */
  potential: number;
  total: number;
}

export function rollerEnergy(body: RollerBody, slope: number, y: ArrayLike<number>, g = G_EARTH): RollerEnergy {
  const translational = 0.5 * body.mass * y[1] * y[1];
  const rotational = 0.5 * body.beta * body.mass * body.radius * body.radius * y[3] * y[3];
  const potential = -body.mass * g * y[0] * Math.sin(slope);
  return { translational, rotational, potential, total: translational + rotational + potential };
}

// ---------------------------------------------------------------------------
// Angular momentum
// ---------------------------------------------------------------------------

/** Angular momentum of a particle about the origin, m (r × v), for motion in the plane. */
export function angularMomentum(mass: number, position: Vec2, velocity: Vec2): number {
  return mass * cross2(position, velocity);
}

/** Signed area of the fan of triangles from the origin through successive points: what a string from the origin sweeps. */
export function sweptArea(points: readonly Vec2[]): number {
  let area = 0;
  for (let i = 1; i < points.length; i++) area += 0.5 * cross2(points[i - 1], points[i]);
  return area;
}

export interface Skater {
  /** Moment of inertia of the skater's body and the turntable, kg·m². */
  bodyInertia: number;
  /** Mass of the weight in each hand, kg. */
  weightMass: number;
}

/** I = I_body + 2 m r² with the two weights held a distance r from the axis. */
export function skaterInertia(skater: Skater, arm: number): number {
  return skater.bodyInertia + pointMassInertia([
    { mass: skater.weightMass, r: arm },
    { mass: skater.weightMass, r: arm },
  ]);
}

/**
 * One RK4 step of a skater on a frictionless turntable whose weights move
 * radially at speed `armRate` (negative = pulling in). The state is
 * [angle, angular velocity, arm length, work done by the arms].
 *
 * Each weight feels only the arm's force. Its component along the arm must
 * be m ω² r inward to keep the weight on its circle, so pulling in does work
 * m ω² r per metre on each weight; its component across the arm is whatever
 * makes the weights and body share one angular velocity, and with no outside
 * torque that gives I ω̇ = −İ ω. Nothing here imposes I ω = constant: the
 * product is whatever the integration returns.
 *
 * `friction` (N·m·s) adds a bearing torque −friction × ω from outside, which
 * removes angular momentum. If the state has a fifth entry it accumulates the
 * heat made in the bearing.
 */
export function stepSkater(skater: Skater, y: number[], armRate: number, h: number, friction = 0): number[] {
  const f: Derivative = (_t, state, out) => {
    const omega = state[1];
    const arm = state[2];
    const inertia = skaterInertia(skater, arm);
    const inertiaRate = 4 * skater.weightMass * arm * armRate;
    out[0] = omega;
    out[1] = (-inertiaRate * omega - friction * omega) / inertia;
    out[2] = armRate;
    out[3] = 2 * skater.weightMass * omega * omega * arm * -armRate;
    if (state.length > 4) out[4] = friction * omega * omega;
  };
  return rk4Step(f, 0, y, h);
}

/** Rotational kinetic energy ½Iω² of the skater in state y. */
export function skaterKinetic(skater: Skater, y: ArrayLike<number>): number {
  return 0.5 * skaterInertia(skater, y[2]) * y[1] * y[1];
}

/**
 * One RK4 step of a puck of mass m on a frictionless table, on a string
 * through a hole at the origin whose length changes at `stringRate`
 * (negative = pulled in). The state is [r, θ, θ̇, work done by the pull].
 * The string pulls only along itself, so it has no torque about the hole and
 * the equation across the string is r θ̈ + 2 ṙ θ̇ = 0.
 */
export function stepPuck(mass: number, y: number[], stringRate: number, h: number): number[] {
  const f: Derivative = (_t, state, out) => {
    const r = state[0];
    const thetaDot = state[2];
    out[0] = stringRate;
    out[1] = thetaDot;
    out[2] = (-2 * stringRate * thetaDot) / r;
    out[3] = mass * r * thetaDot * thetaDot * -stringRate;
  };
  return rk4Step(f, 0, y, h);
}

/** Position of the puck in the plane. */
export function puckPosition(y: ArrayLike<number>): Vec2 {
  return vec2(y[0] * Math.cos(y[1]), y[0] * Math.sin(y[1]));
}

/** Speed of the puck round the hole, r θ̇ (the slow motion along the string is left out). */
export function puckSpeed(y: ArrayLike<number>): number {
  return y[0] * y[2];
}

/** Angular momentum of the puck about the hole, m v r. */
export function puckAngularMomentum(mass: number, y: ArrayLike<number>): number {
  return mass * puckSpeed(y) * y[0];
}

/** Tension in the string, m v²/r. */
export function puckTension(mass: number, y: ArrayLike<number>): number {
  return centripetalForce(mass, puckSpeed(y), y[0]);
}

export interface WheelRig {
  /**
   * Moment of inertia about the vertical axis of the person, the turntable
   * and the wheel they hold, kg·m² (treated as constant).
   */
  platformInertia: number;
  /** Angular momentum of the wheel about its own axle, kg·m²/s. */
  wheelSpin: number;
}

/** Vertical component of the wheel's spin angular momentum when its axle is tilted `tilt` from straight up. */
export function wheelVertical(rig: WheelRig, tilt: number): number {
  return rig.wheelSpin * Math.cos(tilt);
}

/**
 * One RK4 step of a person on a frictionless turntable tilting a spinning
 * wheel at `tiltRate`. The state is [platform angle, platform angular
 * velocity, tilt of the axle from vertical]. The turntable bearing cannot
 * supply a vertical torque, so the torque that changes the wheel's vertical
 * angular momentum, −L sin(tilt) × tiltRate, comes from the person, and its
 * reaction turns the person.
 */
export function stepWheelRig(rig: WheelRig, y: number[], tiltRate: number, h: number): number[] {
  const f: Derivative = (_t, state, out) => {
    out[0] = state[1];
    out[1] = (rig.wheelSpin * Math.sin(state[2]) * tiltRate) / rig.platformInertia;
    out[2] = tiltRate;
  };
  return rk4Step(f, 0, y, h);
}

/** Mass of the Sun, kg. */
export const M_SUN = 1.9885e30;

/**
 * Spin period of a body after it shrinks from radius r₁ to r₂ keeping its
 * mass, its shape and its angular momentum: I scales as r², so the period
 * scales as (r₂/r₁)².
 */
export function collapsedSpinPeriod(period: number, radiusBefore: number, radiusAfter: number): number {
  return period * (radiusAfter / radiusBefore) ** 2;
}

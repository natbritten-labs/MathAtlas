/**
 * Momentum and collisions.
 *
 *  - One-dimensional collisions with a coefficient of restitution e, both as
 *    an instantaneous rule and resolved in time through a stiff contact
 *    spring, so the impulse can be read off as the area under force–time.
 *  - Newton's cradle, smooth discs on a table, the centre of mass of a burst
 *    firework and of a tumbling two-mass body.
 *  - Recoil from thrown balls, the rocket equation, a stepped rocket and
 *    staging.
 *
 * SI units throughout. Nothing here renormalises a conserved quantity: the
 * totals the demos display are whatever these steppers produce.
 */
import { G_EARTH, verletStep } from './integrators';
import { makeRng } from './numerics';
import { type Vec2, add2, dot2, length2, scale2, sub2 } from './vec';

// ---------------------------------------------------------------------------
// One dimension: the instantaneous rule
// ---------------------------------------------------------------------------

export const reducedMass = (m1: number, m2: number): number => (m1 * m2) / (m1 + m2);

export const kineticEnergy = (m: number, v: number): number => 0.5 * m * v * v;

/** Velocity of the centre of mass of two bodies on a line. */
export const centreOfMassVelocity = (m1: number, v1: number, m2: number, v2: number): number =>
  (m1 * v1 + m2 * v2) / (m1 + m2);

/**
 * Velocities after a one-dimensional collision with coefficient of
 * restitution e (0: they stick; 1: perfectly elastic). Newton's law of
 * impact: the speed of separation is e times the speed of approach.
 */
export function collide1D(m1: number, v1: number, m2: number, v2: number, e: number): { v1: number; v2: number } {
  const total = m1 + m2;
  const p = m1 * v1 + m2 * v2;
  return { v1: (p + m2 * e * (v2 - v1)) / total, v2: (p + m1 * e * (v1 - v2)) / total };
}

/** Kinetic energy turned into heat and deformation: ½ μ (1 − e²) v_rel². */
export function energyLost(m1: number, v1: number, m2: number, v2: number, e: number): number {
  return 0.5 * reducedMass(m1, m2) * (1 - e * e) * (v1 - v2) ** 2;
}

// ---------------------------------------------------------------------------
// One dimension: the collision resolved in time
// ---------------------------------------------------------------------------

export interface CartParams {
  m1: number;
  m2: number;
  /** Coefficient of restitution, 0 to 1. */
  e: number;
  /** Stiffness of the contact while it is being squeezed, N/m. */
  k: number;
}

export interface CartState {
  /** Position of cart 1's right-hand bumper and of cart 2's left-hand bumper, m. */
  x1: number;
  x2: number;
  v1: number;
  v2: number;
  t: number;
  phase: 'before' | 'contact' | 'after';
  /** Greatest squeeze reached so far, m. */
  deltaMax: number;
  /** Size of the contact force now, N: it pushes cart 2 forwards and cart 1 back. */
  force: number;
  peakForce: number;
  /** Area under the force–time curve so far, N·s. */
  impulse: number;
  contactStart: number;
  contactEnd: number;
  /** [time since first touch (s), force (N)] samples. */
  trace: [number, number][];
}

export function startCarts(x1: number, v1: number, x2: number, v2: number): CartState {
  return {
    x1,
    x2,
    v1,
    v2,
    t: 0,
    phase: 'before',
    deltaMax: 0,
    force: 0,
    peakForce: 0,
    impulse: 0,
    contactStart: 0,
    contactEnd: 0,
    trace: [],
  };
}

/** Verlet substeps per quarter-period of the contact spring. */
const CONTACT_SUBSTEPS = 2000;

/**
 * The contact force for a squeeze `delta`. Squeezing follows a spring of
 * stiffness k. Springing back follows a stiffer line of stiffness k / e² from
 * the point of greatest squeeze, so only the fraction e² of the stored energy
 * comes back and the rest stays in the contact as heat and deformation. With
 * e = 1 this is an ideal spring; with e = 0 nothing pushes back at all.
 */
function contactForce(k: number, e: number, delta: number, deltaMax: number): number {
  if (delta <= 0) return 0;
  if (delta >= deltaMax) return k * delta;
  if (e <= 0) return 0;
  return Math.max(0, k * deltaMax - (k / (e * e)) * (deltaMax - delta));
}

/** Predicted length of the contact, s: a quarter-period in, e times that back out. */
export function contactTime(p: CartParams): number {
  return (1 + p.e) * (Math.PI / 2) * Math.sqrt(reducedMass(p.m1, p.m2) / p.k);
}

/** Predicted peak force, N, for a closing speed v_rel: v_rel √(μk). */
export function peakContactForce(p: CartParams, closingSpeed: number): number {
  return Math.abs(closingSpeed) * Math.sqrt(reducedMass(p.m1, p.m2) * p.k);
}

/** Energy held elastically in the contact now, J (the part that will come back). */
export function storedEnergy(p: CartParams, s: CartState): number {
  if (s.phase !== 'contact' || s.force <= 0) return 0;
  const loading = s.x1 - s.x2 >= s.deltaMax;
  const stiffness = loading ? p.k : p.e > 0 ? p.k / (p.e * p.e) : Infinity;
  return (s.force * s.force) / (2 * stiffness);
}

/**
 * Advance two carts by up to `dt`. Free flight is exact (constant velocity);
 * the contact is stepped with velocity Verlet at a fixed fraction of the
 * spring's period, and the same force is applied to both carts with opposite
 * signs. The step stops early when the carts first touch or finally part, and
 * the unused time is returned, so a caller can slow the clock for the contact.
 */
export function stepCarts(p: CartParams, s: CartState, dt: number): number {
  let remaining = dt;
  const h0 = ((Math.PI / 2) * Math.sqrt(reducedMass(p.m1, p.m2) / p.k)) / CONTACT_SUBSTEPS;
  while (remaining > 0) {
    if (s.phase !== 'contact') {
      const closing = s.v1 - s.v2;
      const gap = s.x2 - s.x1;
      if (s.phase === 'before' && closing > 0 && gap <= closing * remaining) {
        const tc = Math.max(0, gap / closing);
        s.x1 += s.v1 * tc;
        s.x2 = s.x1;
        s.t += tc;
        s.phase = 'contact';
        s.contactStart = s.t;
        s.trace.push([0, 0]);
        return remaining - tc;
      }
      s.x1 += s.v1 * remaining;
      s.x2 += s.v2 * remaining;
      s.t += remaining;
      return 0;
    }
    const h = Math.min(h0, remaining);
    const f0 = s.force;
    s.v1 -= ((h / 2) * f0) / p.m1;
    s.v2 += ((h / 2) * f0) / p.m2;
    s.x1 += h * s.v1;
    s.x2 += h * s.v2;
    const delta = s.x1 - s.x2;
    if (delta > s.deltaMax) s.deltaMax = delta;
    const f1 = contactForce(p.k, p.e, delta, s.deltaMax);
    s.v1 -= ((h / 2) * f1) / p.m1;
    s.v2 += ((h / 2) * f1) / p.m2;
    s.impulse += (h / 2) * (f0 + f1);
    s.force = f1;
    if (f1 > s.peakForce) s.peakForce = f1;
    s.t += h;
    remaining -= h;
    s.trace.push([s.t - s.contactStart, f1]);
    if (f1 === 0 && delta < s.deltaMax) {
      s.phase = 'after';
      s.contactEnd = s.t;
      return remaining;
    }
  }
  return 0;
}

/** Run the carts for `duration` seconds, straight through any collision. */
export function runCarts(p: CartParams, s: CartState, duration: number): void {
  let left = duration;
  while (left > 0) left = stepCarts(p, s, left);
}

// ---------------------------------------------------------------------------
// Newton's cradle
// ---------------------------------------------------------------------------

export interface Cradle {
  /** Angle of each string from the vertical, rad, left ball first. */
  theta: number[];
  /** Angular velocities, rad/s. */
  omega: number[];
  /** String length, m. */
  length: number;
  t: number;
}

/** `pulled` balls on the left drawn back to `angle` radians and held; the rest hang at rest. */
export function makeCradle(count: number, pulled: number, angle: number, length: number): Cradle {
  const theta = Array.from({ length: count }, (_, i) => (i < pulled ? -Math.abs(angle) : 0));
  return { theta, omega: new Array<number>(count).fill(0), length, t: 0 };
}

/**
 * One step of the cradle. Each ball is a pendulum, stepped with velocity
 * Verlet (conservative, long-running). Identical balls that collide
 * elastically simply exchange velocities, which is the same as letting them
 * pass through one another and swapping their names; so after the step the
 * balls are put back in order from left to right. Idealised: the balls just
 * touch, are perfectly elastic, and collide one pair at a time.
 */
export function stepCradle(c: Cradle, dt: number): void {
  const w2 = G_EARTH / c.length;
  verletStep(
    (q, out) => {
      for (let i = 0; i < q.length; i++) out[i] = -w2 * Math.sin(q[i]);
    },
    c.theta,
    c.omega,
    dt,
  );
  const order = c.theta.map((_, i) => i).sort((a, b) => c.theta[a] - c.theta[b] || a - b);
  const theta = order.map((i) => c.theta[i]);
  const omega = order.map((i) => c.omega[i]);
  c.theta = theta;
  c.omega = omega;
  c.t += dt;
}

/** Energy of the cradle per kilogram of one ball, J/kg: kinetic plus height above the lowest point. */
export function cradleEnergy(c: Cradle): { kinetic: number; potential: number } {
  let kinetic = 0;
  let potential = 0;
  for (let i = 0; i < c.theta.length; i++) {
    kinetic += 0.5 * (c.length * c.omega[i]) ** 2;
    potential += G_EARTH * c.length * (1 - Math.cos(c.theta[i]));
  }
  return { kinetic, potential };
}

// ---------------------------------------------------------------------------
// Two dimensions: smooth discs
// ---------------------------------------------------------------------------

export interface Disc {
  m: number;
  r: number;
  p: Vec2;
  v: Vec2;
}

/**
 * Collide two smooth discs that are touching: the force acts along the line
 * of centres only, so the velocity components across that line are untouched
 * and the components along it obey the one-dimensional rule. Returns false,
 * changing nothing, if the discs are not approaching.
 */
function collideDiscs(a: Disc, b: Disc, e: number): boolean {
  const offset = sub2(b.p, a.p);
  const distance = length2(offset);
  if (distance === 0) return false;
  const n = scale2(offset, 1 / distance);
  const closing = dot2(sub2(a.v, b.v), n);
  if (closing <= 0) return false;
  const impulse = (1 + e) * reducedMass(a.m, b.m) * closing;
  a.v = sub2(a.v, scale2(n, impulse / a.m));
  b.v = add2(b.v, scale2(n, impulse / b.m));
  return true;
}

export interface DiscHit {
  /** Indices of the two discs. */
  i: number;
  j: number;
  /** Momenta of disc i and disc j just before and just after, kg·m/s. */
  before: [Vec2, Vec2];
  after: [Vec2, Vec2];
  /** Where disc i and disc j were. */
  at: [Vec2, Vec2];
}

/** Time until two moving discs touch, or Infinity. */
function timeToTouch(a: Disc, b: Disc): number {
  const dp = sub2(b.p, a.p);
  const dv = sub2(b.v, a.v);
  const reach = a.r + b.r;
  const approach = dot2(dp, dv);
  // Below this the discs are sliding or resting against each other, not colliding:
  // a perfectly inelastic hit leaves a closing speed of rounding size.
  if (approach >= -1e-12) return Infinity;
  const c = dot2(dp, dp) - reach * reach;
  if (c <= 0) return 0;
  const a2 = dot2(dv, dv);
  const disc = approach * approach - a2 * c;
  if (disc < 0) return Infinity;
  return (-approach - Math.sqrt(disc)) / a2;
}

/**
 * Advance discs on a frictionless table by `dt`, finding each contact time
 * exactly (between contacts every disc moves in a straight line). `table`, if
 * given, has perfectly elastic cushions at x = 0, x = width, y = 0 and
 * y = height; a cushion is an outside force and changes the total momentum.
 * Returns the disc–disc collisions that happened.
 */
export function advanceDiscs(discs: Disc[], dt: number, e: number, table?: { width: number; height: number }): DiscHit[] {
  const hits: DiscHit[] = [];
  let remaining = dt;
  for (let guard = 0; guard < 64 && remaining > 0; guard++) {
    let soonest = remaining;
    let pair: [number, number] | null = null;
    let wall: { i: number; axis: 'x' | 'y' } | null = null;
    for (let i = 0; i < discs.length; i++) {
      for (let j = i + 1; j < discs.length; j++) {
        const t = timeToTouch(discs[i], discs[j]);
        if (t <= soonest) {
          soonest = t;
          pair = [i, j];
          wall = null;
        }
      }
      if (!table) continue;
      const d = discs[i];
      for (const axis of ['x', 'y'] as const) {
        const size = axis === 'x' ? table.width : table.height;
        const v = d.v[axis];
        const t = v < 0 ? (d.p[axis] - d.r) / -v : v > 0 ? (size - d.r - d.p[axis]) / v : Infinity;
        if (Math.max(0, t) < soonest) {
          soonest = Math.max(0, t);
          wall = { i, axis };
          pair = null;
        }
      }
    }
    for (const d of discs) d.p = add2(d.p, scale2(d.v, soonest));
    remaining -= soonest;
    if (pair) {
      const a = discs[pair[0]];
      const b = discs[pair[1]];
      const before: [Vec2, Vec2] = [scale2(a.v, a.m), scale2(b.v, b.m)];
      if (collideDiscs(a, b, e)) {
        hits.push({ i: pair[0], j: pair[1], before, after: [scale2(a.v, a.m), scale2(b.v, b.m)], at: [a.p, b.p] });
      }
    } else if (wall) {
      const d = discs[wall.i];
      d.v = wall.axis === 'x' ? { x: -d.v.x, y: d.v.y } : { x: d.v.x, y: -d.v.y };
    } else {
      break;
    }
  }
  return hits;
}

/** The angle between two vectors, in degrees (0 if either vanishes). */
export function angleBetween(a: Vec2, b: Vec2): number {
  const la = length2(a);
  const lb = length2(b);
  if (la === 0 || lb === 0) return 0;
  return (Math.acos(Math.max(-1, Math.min(1, dot2(a, b) / (la * lb)))) * 180) / Math.PI;
}

// ---------------------------------------------------------------------------
// The centre of mass
// ---------------------------------------------------------------------------

/** Mass-weighted mean position. */
export function centreOfMass(bodies: readonly { m: number; p: Vec2 }[]): Vec2 {
  let m = 0;
  let x = 0;
  let y = 0;
  for (const b of bodies) {
    m += b.m;
    x += b.m * b.p.x;
    y += b.m * b.p.y;
  }
  return { x: x / m, y: y / m };
}

/** Sum of mass × velocity. */
export function totalMomentum(bodies: readonly { m: number; v: Vec2 }[]): Vec2 {
  let x = 0;
  let y = 0;
  for (const b of bodies) {
    x += b.m * b.v.x;
    y += b.m * b.v.y;
  }
  return { x, y };
}

/** Position of a projectile launched from p0 with velocity v0, after time t (no air). */
export function projectile(p0: Vec2, v0: Vec2, t: number): Vec2 {
  return { x: p0.x + v0.x * t, y: p0.y + v0.y * t - 0.5 * G_EARTH * t * t };
}

export interface Firework {
  /** Launch velocity of the shell from the origin, m/s. */
  launch: Vec2;
  /** When it bursts, s. */
  burstTime: number;
  /** Each fragment's mass and the extra velocity the burst gives it. */
  fragments: { m: number; kick: Vec2 }[];
}

/**
 * A shell of 1 kg that bursts into `count` fragments of random mass. The
 * burst is an internal force, so the kicks carry no net momentum: whatever
 * random kicks are drawn, their mass-weighted mean is removed.
 */
export function makeFirework(
  speed: number,
  angleDeg: number,
  burstTime: number,
  count: number,
  burstSpeed: number,
  seed: number,
): Firework {
  const rng = makeRng(seed);
  const angle = (angleDeg * Math.PI) / 180;
  const raw = Array.from({ length: count }, () => 0.5 + rng.uniform());
  const sum = raw.reduce((a, b) => a + b, 0);
  const masses = raw.map((m) => m / sum);
  const kicks = masses.map(() => {
    const direction = 2 * Math.PI * rng.uniform();
    const size = burstSpeed * (0.6 + 0.8 * rng.uniform());
    return { x: size * Math.cos(direction), y: size * Math.sin(direction) };
  });
  const mean = totalMomentum(masses.map((m, i) => ({ m, v: kicks[i] })));
  return {
    launch: { x: speed * Math.cos(angle), y: speed * Math.sin(angle) },
    burstTime,
    fragments: masses.map((m, i) => ({ m, kick: sub2(kicks[i], mean) })),
  };
}

export interface FireworkSnapshot {
  fragments: { m: number; p: Vec2; v: Vec2; landed: boolean }[];
  /** Centre of mass and total momentum, computed from the fragments. */
  centre: Vec2;
  momentum: Vec2;
  /** Where the unexploded shell would be. */
  ideal: Vec2;
  /** How many fragments are on the ground. */
  landed: number;
}

/**
 * The firework at time t. Each fragment follows its own exact parabola from
 * the burst point and stops dead where it lands (y = 0); before the burst all
 * fragments travel together as the shell.
 */
export function fireworkAt(fw: Firework, t: number): FireworkSnapshot {
  const origin = { x: 0, y: 0 };
  const tb = Math.min(t, fw.burstTime);
  const burstAt = projectile(origin, fw.launch, tb);
  const burstVelocity = { x: fw.launch.x, y: fw.launch.y - G_EARTH * tb };
  const since = t - tb;
  let landedCount = 0;
  const fragments = fw.fragments.map(({ m, kick }) => {
    const v0 = since > 0 ? add2(burstVelocity, kick) : burstVelocity;
    // Time after the burst at which this fragment reaches the ground.
    const fall = (v0.y + Math.sqrt(v0.y * v0.y + 2 * G_EARTH * Math.max(0, burstAt.y))) / G_EARTH;
    const landed = since >= fall && (since > 0 || t > 0);
    if (landed) landedCount++;
    const tau = landed ? fall : since;
    const p = projectile(burstAt, v0, tau);
    return {
      m,
      p: landed ? { x: p.x, y: 0 } : p,
      v: landed ? { x: 0, y: 0 } : { x: v0.x, y: v0.y - G_EARTH * tau },
      landed,
    };
  });
  return {
    fragments,
    centre: centreOfMass(fragments),
    momentum: totalMomentum(fragments),
    ideal: projectile(origin, fw.launch, t),
    landed: landedCount,
  };
}

export interface Wrench {
  mA: number;
  mB: number;
  /** Natural length of the rod, m. */
  length: number;
  /** Stiffness of the rod, N/m. */
  k: number;
  /** [xA, yA, xB, yB], m, and the matching velocities, m/s. */
  q: number[];
  v: number[];
  t: number;
}

/** Natural frequency chosen for the rod's stretch, rad/s: stiff enough that it never visibly changes length. */
const ROD_FREQUENCY = 400;
const ROD_STEP = 1 / 2400;

/**
 * Two masses on a light rod, thrown from `from` so that the centre of mass
 * starts with the given velocity while the body spins at `spin` rad/s
 * (anticlockwise positive), the rod starting at angle `tilt` to the
 * horizontal. The rod is modelled as a very stiff spring, started at the
 * slight stretch that holds the masses on their circles.
 */
export function makeWrench(o: {
  mA: number;
  mB: number;
  length: number;
  from: Vec2;
  velocity: Vec2;
  spin: number;
  tilt: number;
}): Wrench {
  const mu = reducedMass(o.mA, o.mB);
  const k = mu * ROD_FREQUENCY * ROD_FREQUENCY;
  const stretched = o.length * (1 + (mu * o.spin * o.spin) / (k - mu * o.spin * o.spin));
  const total = o.mA + o.mB;
  const axis = { x: Math.cos(o.tilt), y: Math.sin(o.tilt) };
  // Distances of A and B from the centre of mass, along the rod.
  const ends = [(-o.mB / total) * stretched, (o.mA / total) * stretched];
  const q: number[] = [];
  const v: number[] = [];
  for (const d of ends) {
    q.push(o.from.x + d * axis.x, o.from.y + d * axis.y);
    v.push(o.velocity.x - o.spin * d * axis.y, o.velocity.y + o.spin * d * axis.x);
  }
  return { mA: o.mA, mB: o.mB, length: o.length, k, q, v, t: 0 };
}

/**
 * Advance the tumbling body by `dt` with velocity Verlet in substeps of at
 * most 1/2400 s. Gravity pulls on each mass; the rod pulls the two masses
 * towards or away from each other with equal and opposite forces.
 */
export function stepWrench(w: Wrench, dt: number): void {
  const steps = Math.max(1, Math.ceil(dt / ROD_STEP - 1e-9));
  const h = dt / steps;
  const acceleration = (q: ArrayLike<number>, out: number[]) => {
    const dx = q[2] - q[0];
    const dy = q[3] - q[1];
    const d = Math.hypot(dx, dy);
    const pull = (w.k * (d - w.length)) / d;
    out[0] = (pull * dx) / w.mA;
    out[1] = (pull * dy) / w.mA - G_EARTH;
    out[2] = (-pull * dx) / w.mB;
    out[3] = (-pull * dy) / w.mB - G_EARTH;
  };
  for (let i = 0; i < steps; i++) verletStep(acceleration, w.q, w.v, h);
  w.t += dt;
}

/** The point a fraction s of the way along the rod from A to B. */
export function wrenchPoint(w: Wrench, s: number): Vec2 {
  return { x: w.q[0] + s * (w.q[2] - w.q[0]), y: w.q[1] + s * (w.q[3] - w.q[1]) };
}

/** The two masses of the wrench as bodies, for `centreOfMass` and `totalMomentum`. */
export function wrenchBodies(w: Wrench): { m: number; p: Vec2; v: Vec2 }[] {
  return [
    { m: w.mA, p: { x: w.q[0], y: w.q[1] }, v: { x: w.v[0], y: w.v[1] } },
    { m: w.mB, p: { x: w.q[2], y: w.q[3] }, v: { x: w.v[2], y: w.v[3] } },
  ];
}

// ---------------------------------------------------------------------------
// Recoil and rockets
// ---------------------------------------------------------------------------

export interface ThrowCart {
  /** Mass of the cart, the thrower and every ball still on board, kg. */
  mass: number;
  v: number;
  /** Balls already thrown: mass and velocity over the ground. */
  thrown: { m: number; v: number }[];
}

/**
 * Throw one ball backwards so that it leaves at `speed` relative to the cart
 * as the cart moves afterwards. Momentum before equals momentum after, which
 * fixes the cart's gain in speed at m·speed / (mass before the throw).
 * Returns that gain.
 */
export function throwBall(cart: ThrowCart, ballMass: number, speed: number): number {
  const gain = (ballMass * speed) / cart.mass;
  cart.v += gain;
  cart.mass -= ballMass;
  cart.thrown.push({ m: ballMass, v: cart.v - speed });
  return gain;
}

/** The rocket equation: Δv = v_e ln(m₀ / m_f). */
export const rocketDeltaV = (exhaustSpeed: number, m0: number, mf: number): number => exhaustSpeed * Math.log(m0 / mf);

/** The mass ratio m₀ / m_f needed for a given Δv. */
export const massRatioFor = (deltaV: number, exhaustSpeed: number): number => Math.exp(deltaV / exhaustSpeed);

interface Stage {
  propellant: number;
  /** Tanks and engines, dropped when the propellant is gone. */
  structure: number;
}

export interface RocketPlan {
  payload: number;
  /** In firing order. */
  stages: Stage[];
}

/**
 * Split a rocket of a given lift-off mass and payload into `count` stages,
 * each stage being `structureFraction` tanks and engines and the rest
 * propellant. The stages are sized so that each one carries the same ratio of
 * what is above it to what it weighs at ignition, which is the best split
 * when every stage has the same exhaust speed and structure fraction.
 */
export function planRocket(total: number, payload: number, count: number, structureFraction: number): RocketPlan {
  const stages: Stage[] = [];
  let stack = total;
  for (let i = 1; i <= count; i++) {
    const above = i === count ? payload : total * (payload / total) ** (i / count);
    const stage = stack - above;
    stages.push({ propellant: (1 - structureFraction) * stage, structure: structureFraction * stage });
    stack = above;
  }
  return { payload, stages };
}

export function planMass(plan: RocketPlan): number {
  return plan.payload + plan.stages.reduce((sum, s) => sum + s.propellant + s.structure, 0);
}

/** Δv contributed by each stage, from the rocket equation. */
export function planDeltaV(plan: RocketPlan, exhaustSpeed: number): number[] {
  let mass = planMass(plan);
  return plan.stages.map((s) => {
    const dv = rocketDeltaV(exhaustSpeed, mass, mass - s.propellant);
    mass -= s.propellant + s.structure;
    return dv;
  });
}

export interface RocketParams {
  /** Exhaust speed relative to the rocket, m/s. */
  exhaustSpeed: number;
  /** Propellant burnt per second by the first stage, kg/s. Later stages burn in proportion to their mass at ignition. */
  burnRate: number;
  /** Downward acceleration of gravity, m/s² (0 in free space). */
  gravity: number;
}

export interface RocketState {
  t: number;
  v: number;
  /** Distance travelled (height, for a vertical launch), m. */
  h: number;
  mass: number;
  /** Index of the stage now burning; equal to the number of stages once all are spent. */
  stage: number;
  /** Propellant left in the burning stage, kg. */
  fuel: number;
  /** Burn rate of the current stage, kg/s. */
  rate: number;
  /** Momentum carried by all the exhaust so far, and by the dropped stages, kg·m/s. */
  exhaustMomentum: number;
  shedMomentum: number;
  /** Time at which the last stage ran dry (0 until then). */
  burnout: number;
}

export function startRocket(plan: RocketPlan, params: RocketParams): RocketState {
  return {
    t: 0,
    v: 0,
    h: 0,
    mass: planMass(plan),
    stage: 0,
    fuel: plan.stages[0].propellant,
    rate: params.burnRate,
    exhaustMomentum: 0,
    shedMomentum: 0,
    burnout: 0,
  };
}

/**
 * Advance the rocket by `dt`. In each step a parcel of exhaust dm leaves at
 * the exhaust speed relative to the rocket's mid-step velocity, and the
 * rocket's gain in speed is fixed by momentum conservation for that one
 * throw: Δv = v_e dm / (m − dm/2). The books therefore balance exactly in
 * free space, step by step, and the speed converges on the rocket equation
 * as the steps shrink (second order). Gravity, if any, is an outside force.
 * A rocket whose thrust is less than its weight sits on the pad.
 */
export function stepRocket(plan: RocketPlan, params: RocketParams, s: RocketState, dt: number): void {
  const lift = planMass(plan);
  let remaining = dt;
  while (remaining > 0) {
    const burning = s.stage < plan.stages.length;
    const span = burning ? Math.min(remaining, s.fuel / s.rate) : remaining;
    const before = s.v;
    if (burning) {
      const dm = Math.min(s.fuel, s.rate * span);
      const gain = (params.exhaustSpeed * dm) / (s.mass - dm / 2);
      s.exhaustMomentum += dm * (s.v + gain / 2 - params.exhaustSpeed);
      s.v += gain;
      s.mass -= dm;
      s.fuel -= dm;
    }
    s.v -= params.gravity * span;
    s.h += 0.5 * (before + s.v) * span;
    if (params.gravity > 0 && s.h <= 0 && s.v < 0) {
      s.h = 0;
      s.v = 0;
    }
    s.t += span;
    remaining -= span;
    if (burning && s.fuel <= 1e-9 * lift) {
      const spent = plan.stages[s.stage];
      s.shedMomentum += spent.structure * s.v;
      s.mass -= spent.structure;
      s.stage++;
      if (s.stage < plan.stages.length) {
        s.fuel = plan.stages[s.stage].propellant;
        s.rate = params.burnRate * (s.mass / lift);
      } else {
        s.fuel = 0;
        s.burnout = s.t;
      }
    }
  }
}

/** Time for every stage to burn out, s. */
export function burnTime(plan: RocketPlan, params: RocketParams): number {
  const lift = planMass(plan);
  let mass = lift;
  let time = 0;
  for (const s of plan.stages) {
    time += s.propellant / (params.burnRate * (mass / lift));
    mass -= s.propellant + s.structure;
  }
  return time;
}

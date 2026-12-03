/**
 * Newton's laws for the "Force and Newton's Laws" lesson: a block on a surface
 * with static and kinetic friction, a block on a ramp, bodies joined by a
 * string, blocks pushed in a row, two skaters pushing apart, a horse and cart,
 * and the reading of scales in a lift.
 *
 * Everything here moves along one line, and in every case the forces are
 * constant between events (a push starting or ending, a block stopping). So
 * the steppers do not use a general-purpose integrator: within a step the
 * acceleration is constant and the update x += v h + ½ a h², v += a h is
 * exact, and the instant a sliding block comes to rest is solved for rather
 * than stepped over. That is what makes the stick/slip logic exact: a block
 * that stops has velocity exactly zero, and static friction then decides
 * whether it stays. The one force that varies in time, the skaters' push, is
 * integrated with fourth-order Runge–Kutta.
 */
import { G_EARTH, rk4Step, type Derivative } from './integrators';
import { type Vec2, add2, vec2 } from './vec';

/** Position (m), velocity (m/s) and time (s) of a body moving along a line. */
export interface Motion1D {
  x: number;
  v: number;
  t: number;
}

/** A body pressed against a surface with normal force `normal` (N). */
export interface Contact {
  mass: number;
  normal: number;
  /** Coefficient of static friction. */
  muS: number;
  /** Coefficient of kinetic friction (at most muS). */
  muK: number;
}

export interface ContactForces {
  /** Friction on the body along the line of motion, signed (N). */
  friction: number;
  /** Net force along the line: drive + friction (N). */
  net: number;
  /** net / mass (m/s²). */
  acceleration: number;
  /** True when the body is sliding or has just broken free. */
  sliding: boolean;
}

/**
 * Friction, net force and acceleration for a body in contact with a surface,
 * moving at velocity `v` along it under a force `drive` along the surface
 * (everything except friction). At rest, static friction cancels the drive
 * exactly, up to μ_s N; beyond that the body breaks free and friction is
 * kinetic, μ_k N, opposing the sliding.
 */
export function contactForces(contact: Contact, v: number, drive: number): ContactForces {
  const { mass, normal, muS, muK } = contact;
  let friction: number;
  let sliding = true;
  if (v !== 0) {
    friction = -Math.sign(v) * muK * normal;
  } else if (Math.abs(drive) <= muS * normal) {
    friction = 0 - drive;
    sliding = false;
  } else {
    friction = -Math.sign(drive) * Math.min(muK, muS) * normal;
  }
  // Written so that a stuck body has net force exactly zero.
  const net = sliding ? drive + friction : 0;
  return { friction, net, acceleration: net / mass, sliding };
}

export interface ContactStep {
  /** The forces at the start of the step. */
  forces: ContactForces;
  /** True if the body reached `limit` during the step (it is left exactly there). */
  reachedLimit: boolean;
}

/**
 * Advance a body on a surface by `dt` under a constant drive, in place.
 * Exact for a constant drive: if friction brings the body to rest part-way
 * through the step, it stops at that instant with v = 0 and the rest of the
 * step is taken from rest (stuck, or sliding back the other way). With a
 * `limit`, a body moving in the positive direction stops the clock exactly on
 * reaching x = limit.
 */
export function stepContact(contact: Contact, state: Motion1D, drive: number, dt: number, limit = Infinity): ContactStep {
  const first = contactForces(contact, state.v, drive);
  let forces = first;
  let remaining = dt;
  let reachedLimit = false;
  for (let pass = 0; pass < 4 && remaining > 0; pass++) {
    if (pass > 0) forces = contactForces(contact, state.v, drive);
    const a = forces.acceleration;
    let h = remaining;
    let stops = false;
    if (state.v !== 0 && a * state.v < 0 && Math.abs(state.v) <= Math.abs(a) * remaining) {
      h = -state.v / a;
      stops = true;
    }
    const xEnd = state.x + state.v * h + 0.5 * a * h * h;
    if (xEnd >= limit && state.x < limit && (state.v > 0 || a > 0)) {
      // Time to cover the remaining distance d: ½ a τ² + v τ = d, in the form that is stable for small a.
      const d = limit - state.x;
      const tau = (2 * d) / (state.v + Math.sqrt(state.v * state.v + 2 * a * d));
      state.v += a * tau;
      state.x = limit;
      state.t += tau;
      reachedLimit = true;
      break;
    }
    state.x = xEnd;
    state.v = stops ? 0 : state.v + a * h;
    state.t += h;
    remaining -= h;
  }
  return { forces: first, reachedLimit };
}

// --- A block on a level surface ------------------------------------------------------------

export interface Surface {
  mass: number;
  muS: number;
  muK: number;
  g?: number;
}

/** The contact for a block resting on a level surface: the normal force is its weight. */
export function levelContact({ mass, muS, muK, g = G_EARTH }: Surface): Contact {
  return { mass, normal: mass * g, muS, muK };
}

/**
 * The size of the friction force on a block at rest on a level surface as the
 * applied force is raised from zero: equal to the push up to μ_s N, then μ_k N.
 */
export function frictionCurve(surface: Surface, applied: number): number {
  const { normal, muS, muK } = levelContact(surface);
  return Math.abs(applied) <= muS * normal ? Math.abs(applied) : muK * normal;
}

// --- A block on a ramp ---------------------------------------------------------------------

export interface RampForces extends ContactForces {
  weight: number;
  /** Component of the weight along the slope, downhill (N). */
  alongSlope: number;
  /** Component of the weight pressing into the slope (N). */
  intoSlope: number;
  normal: number;
  /**
   * The same forces as vectors in horizontal and vertical axes (x right, y
   * up), for a slope that descends to the right.
   */
  vectors: { weight: Vec2; normal: Vec2; friction: Vec2; net: Vec2 };
}

/** The contact and the downhill drive for a block on a ramp at angle `theta` (radians). */
export function rampContact(surface: Surface, theta: number): { contact: Contact; drive: number } {
  const { mass, muS, muK, g = G_EARTH } = surface;
  return {
    contact: { mass, normal: mass * g * Math.cos(theta), muS, muK },
    drive: mass * g * Math.sin(theta),
  };
}

/**
 * Every force on a block on a ramp at angle `theta` (radians) moving at
 * velocity `v` along it (downhill positive). Scalars are resolved along the
 * slope; `vectors` holds the same forces in horizontal and vertical axes.
 */
export function rampForces(surface: Surface, theta: number, v: number): RampForces {
  const { contact, drive } = rampContact(surface, theta);
  const forces = contactForces(contact, v, drive);
  const weight = surface.mass * (surface.g ?? G_EARTH);
  const downhill = vec2(Math.cos(theta), -Math.sin(theta));
  const outward = vec2(Math.sin(theta), Math.cos(theta));
  const w = vec2(0, -weight);
  const n = vec2(outward.x * contact.normal, outward.y * contact.normal);
  const f = vec2(downhill.x * forces.friction, downhill.y * forces.friction);
  return {
    ...forces,
    weight,
    alongSlope: drive,
    intoSlope: contact.normal,
    normal: contact.normal,
    vectors: { weight: w, normal: n, friction: f, net: add2(add2(w, n), f) },
  };
}

/** The angle (radians) above which a block at rest starts to slide: tan θ = μ_s. */
export function criticalAngle(muS: number): number {
  return Math.atan(muS);
}

/** Acceleration down a ramp while sliding downhill: g (sin θ − μ_k cos θ). */
export function rampAcceleration(theta: number, muK: number, g = G_EARTH): number {
  return g * (Math.sin(theta) - muK * Math.cos(theta));
}

/** Time to cover `distance` from rest at constant acceleration: √(2 d / a). */
export function timeFromRest(distance: number, acceleration: number): number {
  return acceleration > 0 ? Math.sqrt((2 * distance) / acceleration) : Infinity;
}

// --- Bodies joined by a string -------------------------------------------------------------

export interface StringSolution {
  /** Common acceleration along the string (m/s²). */
  acceleration: number;
  /** Tension in the string (N). */
  tension: number;
}

/**
 * Two bodies joined by a taut, massless string that moves them together.
 * `forceA` and `forceB` are the forces along the direction of motion on each,
 * apart from the tension; A leads, so the string pulls A back and B forward.
 * Newton's second law for each body, m_A a = F_A − T and m_B a = F_B + T,
 * solved for the two unknowns.
 */
export function solveString(massA: number, forceA: number, massB: number, forceB: number): StringSolution {
  // Cramer's rule on [[mA, 1], [mB, −1]] (a, T) = (FA, FB).
  const det = -massA - massB;
  return {
    acceleration: (-forceA - forceB) / det,
    tension: (massA * forceB - massB * forceA) / det,
  };
}

/** Atwood's machine: acceleration (m1 descending positive) and tension, from the textbook formulas. */
export function atwood(m1: number, m2: number, g = G_EARTH): StringSolution {
  return { acceleration: (g * (m1 - m2)) / (m1 + m2), tension: (2 * m1 * m2 * g) / (m1 + m2) };
}

/** A cart on a frictionless table pulled by a hanging mass, from the textbook formulas. */
export function cartAndHangingMass(cartMass: number, hangingMass: number, g = G_EARTH): StringSolution {
  return {
    acceleration: (hangingMass * g) / (cartMass + hangingMass),
    tension: (cartMass * hangingMass * g) / (cartMass + hangingMass),
  };
}

/**
 * Advance a body at constant acceleration by `dt`, in place, stopping the
 * clock exactly when it reaches x = limit. Returns true once it is there.
 */
export function advanceUniform(state: Motion1D, acceleration: number, dt: number, limit = Infinity): boolean {
  const frictionless: Contact = { mass: 1, normal: 0, muS: 0, muK: 0 };
  return stepContact(frictionless, state, acceleration, dt, limit).reachedLimit;
}

/** The value of g an Atwood machine gives from a timed fall through `distance` from rest. */
export function gFromAtwood(m1: number, m2: number, distance: number, time: number): number {
  return ((2 * distance) / (time * time)) * ((m1 + m2) / (m1 - m2));
}

// --- Blocks pushed in a row ----------------------------------------------------------------

export interface RowOfBlocks {
  /** Common acceleration, positive to the right (m/s²). */
  acceleration: number;
  /** Size of the contact force between block i and block i + 1 (N). */
  contacts: number[];
  /** Net force on each block, positive to the right (N). */
  net: number[];
}

/**
 * Blocks touching in a row on a frictionless surface, pushed with a force of
 * size `force` on the left-hand block (towards the right) or on the right-hand
 * block (towards the left). Each contact force is whatever the blocks beyond
 * it need for the common acceleration.
 */
export function blocksInARow(masses: number[], force: number, pushFrom: 'left' | 'right' = 'left'): RowOfBlocks {
  const total = masses.reduce((sum, m) => sum + m, 0);
  const size = force / total;
  const contacts: number[] = [];
  for (let i = 0; i < masses.length - 1; i++) {
    let beyond = 0;
    if (pushFrom === 'left') for (let j = i + 1; j < masses.length; j++) beyond += masses[j];
    else for (let j = 0; j <= i; j++) beyond += masses[j];
    contacts.push(beyond * size);
  }
  const sign = pushFrom === 'left' ? 1 : -1;
  // Each block's net force from the forces actually on it: the push (if it is the end block) and its two contacts.
  const net = masses.map((_, i) => {
    const fromBehind = pushFrom === 'left' ? (i === 0 ? force : contacts[i - 1]) : i === masses.length - 1 ? force : contacts[i];
    const fromAhead = pushFrom === 'left' ? (i === masses.length - 1 ? 0 : contacts[i]) : i === 0 ? 0 : contacts[i - 1];
    return sign * (fromBehind - fromAhead);
  });
  return { acceleration: sign * size, contacts, net };
}

// --- Two skaters pushing apart -------------------------------------------------------------

export interface Push {
  /** Peak force of the push (N). */
  peak: number;
  /** How long the push lasts (s). */
  duration: number;
}

/** The size of the force each skater feels at time t: half a sine wave, then nothing. */
export function pushForce(push: Push, t: number): number {
  return t >= 0 && t < push.duration ? push.peak * Math.sin((Math.PI * t) / push.duration) : 0;
}

/** The impulse of the whole push, 2 F τ / π (N s): the momentum each skater ends with. */
export function pushImpulse(push: Push): number {
  return (2 * push.peak * push.duration) / Math.PI;
}

/** State of the two skaters: [x1, x2, v1, v2] and the time. Skater 1 is on the left. */
export interface Skaters {
  y: number[];
  t: number;
}

/**
 * Advance the two skaters by `dt` (fourth-order Runge–Kutta, because the
 * push varies in time). The same force acts on both, to the left on skater 1
 * and to the right on skater 2: the third law is built in as one number used
 * twice, and the equal and opposite momenta are what comes out.
 */
export function stepSkaters(m1: number, m2: number, push: Push, state: Skaters, dt: number): void {
  const f: Derivative = (t, y, out) => {
    const force = pushForce(push, t);
    out[0] = y[2];
    out[1] = y[3];
    out[2] = -force / m1;
    out[3] = force / m2;
  };
  state.y = rk4Step(f, state.t, state.y, dt);
  state.t += dt;
}

// --- A horse and cart ----------------------------------------------------------------------

export interface HorseAndCart {
  horseMass: number;
  cartMass: number;
  /** The forward push of the ground on the horse's hooves (N). */
  drive: number;
  /** Rolling-resistance coefficient of the cart: resistance up to this times its weight. */
  rolling: number;
  g?: number;
}

export interface HorseAndCartForces {
  /** Ground on horse, forwards (N). */
  groundOnHorse: number;
  /** Cart on horse: the harness pulling the horse back (N, negative). */
  cartOnHorse: number;
  /** Horse on cart: the harness pulling the cart forward (N, positive). */
  horseOnCart: number;
  /** Ground on cart: rolling resistance (N, signed). */
  groundOnCart: number;
  acceleration: number;
  moving: boolean;
}

/**
 * The four horizontal forces on a horse and cart moving together at velocity
 * `v`. The pair moves as one body driven by the ground's push on the horse and
 * resisted by the ground's drag on the cart; the harness tension then follows
 * from the cart's own second law.
 */
export function horseAndCart(system: HorseAndCart, v: number): HorseAndCartForces {
  const { horseMass, cartMass, drive, rolling, g = G_EARTH } = system;
  const whole: Contact = { mass: horseMass + cartMass, normal: cartMass * g, muS: rolling, muK: rolling };
  const forces = contactForces(whole, v, drive);
  const tension = cartMass * forces.acceleration - forces.friction;
  return {
    groundOnHorse: drive,
    cartOnHorse: -tension,
    horseOnCart: tension,
    groundOnCart: forces.friction,
    acceleration: forces.acceleration,
    moving: forces.sliding,
  };
}

/** Advance the horse and cart by `dt`, in place; returns the forces at the start of the step. */
export function stepHorseAndCart(system: HorseAndCart, state: Motion1D, dt: number): HorseAndCartForces {
  const { horseMass, cartMass, drive, rolling, g = G_EARTH } = system;
  const before = horseAndCart(system, state.v);
  stepContact({ mass: horseMass + cartMass, normal: cartMass * g, muS: rolling, muK: rolling }, state, drive, dt);
  return before;
}

// --- Scales in a lift ----------------------------------------------------------------------

/**
 * What scales read (N) under a person of mass `mass` in a lift accelerating
 * upwards at `acceleration`: the normal force m (g + a). Scales cannot pull,
 * so the reading is zero in free fall and beyond.
 */
export function scaleReading(mass: number, acceleration: number, g = G_EARTH): number {
  return Math.max(0, mass * (g + acceleration));
}

/** Mean radius of the Earth, m. */
const EARTH_RADIUS = 6.371e6;

/** The strength of gravity at a height above the Earth's surface, by the inverse-square law (m/s²). */
export function gravityAtAltitude(altitude: number, g = G_EARTH, radius = EARTH_RADIUS): number {
  return g * (radius / (radius + altitude)) ** 2;
}

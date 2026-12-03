/**
 * Symmetry and conservation, by experiment.
 *
 * Three parts, one for each demo of the lesson:
 *  - a tabletop of particles with mutual forces and optional symmetry-breaking
 *    extras, with replay tests (shift it, turn it, start it later) next to the
 *    drift of the momentum, angular momentum and energy;
 *  - Noether's theorem as a computation: a Lagrangian and a one-parameter
 *    transformation, the change of L to first order, and the conserved charge
 *    Σ (∂L/∂q̇) δq − K, where δL = dK/dt;
 *  - hidden symmetries: the Laplace–Runge–Lenz vector, the Fradkin tensor of
 *    the two-dimensional oscillator, and mechanical similarity.
 *
 * Everything is stepped with classical RK4 and a small fixed step: the runs
 * are short, some forces depend on time, and the conserved quantities then
 * hold to better than 1e-8. (Verlet would be the wrong choice for the
 * Runge–Lenz vector: its leading error makes Kepler ellipses precess.)
 */
import { type Derivative, G_EARTH, rk4Step } from './integrators';
import { findRoot, makeRng } from './numerics';
import { type Vec2, rotate2, vec2 } from './vec';

// ---------------------------------------------------------------------------
// 1. The tabletop universe
// ---------------------------------------------------------------------------

export type MutualForce = 'springs' | 'inverse-square';
export type Breaker = 'tilt' | 'wall' | 'peg' | 'bowl' | 'pulse';
export const BREAKERS: readonly Breaker[] = ['tilt', 'wall', 'peg', 'bowl', 'pulse'];

export interface Tabletop {
  masses: readonly number[];
  mutual: MutualForce;
  breakers: readonly Breaker[];
}

const SPRING_K = 1.2; // N/m, between every pair
const SPRING_REST = 1.2; // m
const PULSE_PERIOD = 3; // s
const PULSE_DEPTH = 0.6;
const ATTRACTION = 1.2; // N m²/kg², between every pair
const SOFTENING = 0.35; // m: inside this the mutual forces are rounded off, so particles can pass through one another
const TILT_DEGREES = 0.6;
/** Pull down the table, m/s². */
export const TILT_G = G_EARTH * Math.sin((TILT_DEGREES * Math.PI) / 180);
export const WALL_X = 2.2; // m
const WALL_ENERGY = 0.6; // J at the wall's face
const WALL_LENGTH = 0.5; // m
const PEG_STRENGTH = 0.8; // N m²
export const PEG_RADIUS = 0.3; // m
export const BOWL_KX = 0.4; // N/m
export const BOWL_KY = 1.4; // N/m

/** The demo's pucks, kg, and their starting state [x0, y0, x1, …, vx0, vy0, …]. */
export const PUCK_MASSES: readonly number[] = [1, 2, 1.5, 0.5];
export const PUCK_START: readonly number[] = [-1.1, 0.5, 0.3, -0.9, 1.1, 0.6, -0.3, 1.3, 0.1, -0.35, 0.45, 0.05, 0.1, 0.5, -0.5, 0.1];

/** How strong the mutual forces are at time t, relative to their usual strength. */
export function pulseFactor(world: Tabletop, t: number): number {
  return world.breakers.includes('pulse') ? 1 + PULSE_DEPTH * Math.sin((2 * Math.PI * t) / PULSE_PERIOD) : 1;
}

/** The total potential energy at positions q = [x0, y0, x1, y1, …]. */
export function tabletopPotential(world: Tabletop, q: ArrayLike<number>, t: number): number {
  const { masses, breakers } = world;
  const n = masses.length;
  let u = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const dx = q[2 * j] - q[2 * i];
      const dy = q[2 * j + 1] - q[2 * i + 1];
      const r2 = dx * dx + dy * dy;
      if (world.mutual === 'springs') u += 0.5 * SPRING_K * (Math.sqrt(r2 + SOFTENING * SOFTENING) - SPRING_REST) ** 2;
      else u -= (ATTRACTION * masses[i] * masses[j]) / Math.sqrt(r2 + SOFTENING * SOFTENING);
    }
  }
  u *= pulseFactor(world, t);
  for (const b of breakers) {
    for (let i = 0; i < n; i++) {
      const x = q[2 * i];
      const y = q[2 * i + 1];
      if (b === 'tilt') u += masses[i] * TILT_G * y;
      else if (b === 'wall') u += WALL_ENERGY * Math.exp((x - WALL_X) / WALL_LENGTH);
      else if (b === 'peg') u += PEG_STRENGTH / Math.sqrt(x * x + y * y + PEG_RADIUS * PEG_RADIUS);
      else if (b === 'bowl') u += 0.5 * (BOWL_KX * x * x + BOWL_KY * y * y);
    }
  }
  return u;
}

/** The forces, written into `out` as [Fx0, Fy0, Fx1, …]. */
export function tabletopForces(world: Tabletop, q: ArrayLike<number>, t: number, out: number[]): void {
  const { masses, breakers } = world;
  const n = masses.length;
  for (let i = 0; i < 2 * n; i++) out[i] = 0;
  const pulse = pulseFactor(world, t);
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const dx = q[2 * j] - q[2 * i];
      const dy = q[2 * j + 1] - q[2 * i + 1];
      const r2 = dx * dx + dy * dy;
      let f: number; // force on i along +d, divided by the distance
      if (world.mutual === 'springs') {
        f = SPRING_K * (1 - SPRING_REST / Math.sqrt(r2 + SOFTENING * SOFTENING));
      } else {
        f = (ATTRACTION * masses[i] * masses[j]) / (r2 + SOFTENING * SOFTENING) ** 1.5;
      }
      f *= pulse;
      out[2 * i] += f * dx;
      out[2 * i + 1] += f * dy;
      out[2 * j] -= f * dx;
      out[2 * j + 1] -= f * dy;
    }
  }
  for (const b of breakers) {
    for (let i = 0; i < n; i++) {
      const x = q[2 * i];
      const y = q[2 * i + 1];
      if (b === 'tilt') out[2 * i + 1] -= masses[i] * TILT_G;
      else if (b === 'wall') out[2 * i] -= (WALL_ENERGY / WALL_LENGTH) * Math.exp((x - WALL_X) / WALL_LENGTH);
      else if (b === 'peg') {
        const f = PEG_STRENGTH / (x * x + y * y + PEG_RADIUS * PEG_RADIUS) ** 1.5;
        out[2 * i] += f * x;
        out[2 * i + 1] += f * y;
      } else if (b === 'bowl') {
        out[2 * i] -= BOWL_KX * x;
        out[2 * i + 1] -= BOWL_KY * y;
      }
    }
  }
}

/** The state is [q…, v…]. */
export function tabletopDerivative(world: Tabletop): Derivative {
  const n = world.masses.length;
  const force = new Array<number>(2 * n);
  return (t, y, out) => {
    tabletopForces(world, y, t, force);
    for (let i = 0; i < 2 * n; i++) {
      out[i] = y[2 * n + i];
      out[2 * n + i] = force[i] / world.masses[i >> 1];
    }
  };
}

export interface Totals {
  px: number;
  py: number;
  /** Angular momentum about the origin. */
  l: number;
  e: number;
}

export type QuantityId = keyof Totals;

export function tabletopTotals(world: Tabletop, state: ArrayLike<number>, t: number): Totals {
  const n = world.masses.length;
  let px = 0;
  let py = 0;
  let l = 0;
  let kinetic = 0;
  for (let i = 0; i < n; i++) {
    const m = world.masses[i];
    const x = state[2 * i];
    const y = state[2 * i + 1];
    const vx = state[2 * n + 2 * i];
    const vy = state[2 * n + 2 * i + 1];
    px += m * vx;
    py += m * vy;
    l += m * (x * vy - y * vx);
    kinetic += 0.5 * m * (vx * vx + vy * vy);
  }
  return { px, py, l, e: kinetic + tabletopPotential(world, state, t) };
}

/** A motion computed in advance and stored at even intervals. */
export interface Run {
  /** Clock time at the start. */
  t0: number;
  /** Seconds between stored states. */
  dt: number;
  states: number[][];
}

/** Integrate from t0 for `duration` seconds in steps of h, keeping every `stride`th state. */
export function record(f: Derivative, t0: number, y0: readonly number[], duration: number, h: number, stride: number): Run {
  const steps = Math.round(duration / h);
  let y = y0.slice();
  const states = [y];
  for (let i = 1; i <= steps; i++) {
    y = rk4Step(f, t0 + (i - 1) * h, y, h);
    if (i % stride === 0) states.push(y);
  }
  return { t0, dt: h * stride, states };
}

/** The stored state nearest to `elapsed` seconds after the start, linearly interpolated. */
export function stateAt(run: Run, elapsed: number): number[] {
  const last = run.states.length - 1;
  const u = Math.max(0, Math.min(last, elapsed / run.dt));
  if (u >= last) return run.states[last].slice();
  const i = Math.floor(u);
  const f = u - i;
  const a = run.states[i];
  const b = run.states[i + 1];
  return a.map((v, k) => v + f * (b[k] - v));
}

/** The three replays: the whole experiment is shifted, turned about the origin or started late. */
export type MoveId = 'right' | 'up' | 'turn' | 'later';
export const MOVES: readonly { id: MoveId; quantity: QuantityId }[] = [
  { id: 'right', quantity: 'px' },
  { id: 'up', quantity: 'py' },
  { id: 'turn', quantity: 'l' },
  { id: 'later', quantity: 'e' },
];
const SHIFT = 1; // m
const TURN = Math.PI / 6; // rad
export const DELAY = 2; // s, deliberately not a multiple of PULSE_PERIOD

/** A state [q…, v…] with the whole experiment moved. A delay leaves the state alone and changes the clock. */
export function moveState(move: MoveId, state: ArrayLike<number>): number[] {
  const out = Array.from(state);
  const half = out.length / 2;
  if (move === 'right') for (let i = 0; i < half; i += 2) out[i] += SHIFT;
  else if (move === 'up') for (let i = 1; i < half; i += 2) out[i] += SHIFT;
  else if (move === 'turn') {
    for (let i = 0; i < out.length; i += 2) {
      const turned = rotate2(vec2(out[i], out[i + 1]), TURN);
      out[i] = turned.x;
      out[i + 1] = turned.y;
    }
  }
  return out;
}

interface MoveReport {
  move: MoveId;
  quantity: QuantityId;
  /** The motion started from the moved state. */
  replay: Run;
  /** Largest distance between a replayed particle and where the moved original says it should be, m. */
  motionGap: number;
  /** Largest difference between the potential energy of the moved and the original arrangement, J. */
  potentialGap: number;
  symmetric: boolean;
  /** Largest departure of the matching quantity from its starting value in the original run. */
  drift: number;
  conserved: boolean;
}

export interface Examination {
  run: Run;
  totals: Totals[];
  reports: MoveReport[];
}

export const TABLE_DURATION = 8;
const TABLE_STEP = 1 / 600;
const TABLE_STRIDE = 12;
/** Below this a difference counts as none: the integration error is far smaller, real effects far larger. */
export const NEGLIGIBLE = 1e-6;

/**
 * Run the experiment, run all four replays, and compare.
 *
 * A replay that looks the same is necessary for a symmetry but not quite
 * enough: in a uniform pull the experiment shifted upwards moves identically,
 * yet its potential energy is higher by Mg × 1 m. The verdict therefore
 * compares the energies (equivalently the Lagrangians, since the kinetic
 * energies of moved and original always agree).
 */
export function examine(world: Tabletop, start: readonly number[]): Examination {
  const f = tabletopDerivative(world);
  const run = record(f, 0, start, TABLE_DURATION, TABLE_STEP, TABLE_STRIDE);
  const totals = run.states.map((s, i) => tabletopTotals(world, s, i * run.dt));
  const reports = MOVES.map(({ id, quantity }): MoveReport => {
    const t0 = id === 'later' ? DELAY : 0;
    const replay = record(f, t0, moveState(id, start), TABLE_DURATION, TABLE_STEP, TABLE_STRIDE);
    let motionGap = 0;
    let potentialGap = 0;
    let drift = 0;
    run.states.forEach((s, i) => {
      const t = i * run.dt;
      const expected = moveState(id, s);
      const got = replay.states[i];
      for (let k = 0; k < 2 * world.masses.length; k += 2) {
        motionGap = Math.max(motionGap, Math.hypot(got[k] - expected[k], got[k + 1] - expected[k + 1]));
      }
      potentialGap = Math.max(potentialGap, Math.abs(tabletopPotential(world, expected, t + t0) - tabletopPotential(world, s, t)));
      drift = Math.max(drift, Math.abs(totals[i][quantity] - totals[0][quantity]));
    });
    return {
      move: id,
      quantity,
      replay,
      motionGap,
      potentialGap,
      symmetric: potentialGap < NEGLIGIBLE,
      drift,
      conserved: drift < NEGLIGIBLE,
    };
  });
  return { run, totals, reports };
}

// ---------------------------------------------------------------------------
// 2. The Noether machine
// ---------------------------------------------------------------------------

export type SystemId = 'free' | 'gravity' | 'orbit' | 'pair' | 'cart' | 'helix' | 'pulsing';
export type TransformId = 'x' | 'y' | 'z' | 'rotate' | 'screw' | 'boost' | 'time';

export const SYSTEM_IDS: readonly SystemId[] = ['free', 'gravity', 'orbit', 'pair', 'cart', 'helix', 'pulsing'];
export const TRANSFORM_IDS: readonly TransformId[] = ['x', 'y', 'z', 'rotate', 'screw', 'boost', 'time'];

type Nums = ArrayLike<number>;

export interface LagrangianSystem {
  id: SystemId;
  /** Number of coordinates. */
  n: number;
  /** One mass per particle for systems in Cartesian coordinates (x, y, z each); null for the cart. */
  masses: readonly number[] | null;
  kinetic(q: Nums, v: Nums): number;
  potential(q: Nums, t: number): number;
  /** ∂L/∂v, the momentum conjugate to each coordinate. */
  momenta(q: Nums, v: Nums): number[];
  acceleration(q: Nums, v: Nums, t: number, out: number[]): void;
  /** Starting state [q…, v…]. */
  start: readonly number[];
  duration: number;
  /** Step for RK4; every STRIDE-th state is stored. */
  step: number;
}

const ORBIT_K = 4; // N m²
const PAIR_MASSES = [1, 2] as const;
const PAIR_K = 3; // N/m
const PAIR_REST = 1; // m
export const CART = { M: 2, m: 1, length: 1.5 };
/** A wire x = R cos(z/h), y = R sin(z/h): the curve rises h metres per radian. */
export const HELIX = { R: 0.9, h: 0.5, k: 6 };
const PULSING = { k: 2, depth: 0.5, omega: 2 };

/** Stiffness of the pulsing spring at time t, N/m. */
export function pulsingStiffness(t: number): number {
  return PULSING.k * (1 + PULSING.depth * Math.sin(PULSING.omega * t));
}

function cartesian(
  id: SystemId,
  masses: readonly number[],
  potential: (q: Nums, t: number) => number,
  force: (q: Nums, t: number, out: number[]) => void,
  start: readonly number[],
  duration: number,
  step: number,
): LagrangianSystem {
  const n = 3 * masses.length;
  return {
    id,
    n,
    masses,
    kinetic: (_q, v) => {
      let k = 0;
      for (let i = 0; i < n; i++) k += 0.5 * masses[Math.floor(i / 3)] * v[i] * v[i];
      return k;
    },
    potential,
    momenta: (_q, v) => Array.from({ length: n }, (_, i) => masses[Math.floor(i / 3)] * v[i]),
    acceleration: (q, _v, t, out) => {
      force(q, t, out);
      for (let i = 0; i < n; i++) out[i] /= masses[Math.floor(i / 3)];
    },
    start,
    duration,
    step,
  };
}

const r3 = (q: Nums) => Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2]);
const pairVector = (q: Nums) => [q[3] - q[0], q[4] - q[1], q[5] - q[2]];

const BALL_MASS = 0.5;
export const SYSTEMS: Record<SystemId, LagrangianSystem> = {
  free: cartesian(
    'free',
    [1],
    () => 0,
    (_q, _t, out) => {
      out[0] = out[1] = out[2] = 0;
    },
    [-1.6, -0.8, -0.4, 0.45, 0.25, 0.12],
    8,
    1 / 200,
  ),
  gravity: cartesian(
    'gravity',
    [BALL_MASS],
    (q) => BALL_MASS * G_EARTH * q[1],
    (_q, _t, out) => {
      out[0] = out[2] = 0;
      out[1] = -BALL_MASS * G_EARTH;
    },
    [-7, -5, -1, 5, 13.5, 1],
    2.8,
    1 / 400,
  ),
  orbit: cartesian(
    'orbit',
    [1],
    (q) => -ORBIT_K / r3(q),
    (q, _t, out) => {
      const f = -ORBIT_K / r3(q) ** 3;
      for (let i = 0; i < 3; i++) out[i] = f * q[i];
    },
    [1.8, 0, 0.4, 0, 1.15, 0.35],
    12,
    1 / 500,
  ),
  pair: cartesian(
    'pair',
    PAIR_MASSES,
    (q) => 0.5 * PAIR_K * (Math.hypot(...pairVector(q)) - PAIR_REST) ** 2,
    (q, _t, out) => {
      const d = pairVector(q);
      const r = Math.hypot(...d);
      const f = PAIR_K * (1 - PAIR_REST / r);
      for (let i = 0; i < 3; i++) {
        out[i] = f * d[i];
        out[3 + i] = -f * d[i];
      }
    },
    [-1.7, -0.6, -0.2, -0.4, -0.9, 0.2, 0.3, 1.3, 0.3, 0.35, -0.35, -0.1],
    8,
    1 / 400,
  ),
  cart: {
    id: 'cart',
    n: 2,
    masses: null,
    // q = [X, θ]: the bob hangs at (X + ℓ sin θ, −ℓ cos θ).
    kinetic: (q, v) =>
      0.5 * (CART.M + CART.m) * v[0] * v[0] +
      CART.m * CART.length * Math.cos(q[1]) * v[0] * v[1] +
      0.5 * CART.m * CART.length ** 2 * v[1] * v[1],
    potential: (q) => -CART.m * G_EARTH * CART.length * Math.cos(q[1]),
    momenta: (q, v) => [
      (CART.M + CART.m) * v[0] + CART.m * CART.length * Math.cos(q[1]) * v[1],
      CART.m * CART.length * Math.cos(q[1]) * v[0] + CART.m * CART.length ** 2 * v[1],
    ],
    acceleration: (q, v, _t, out) => {
      const { M, m, length } = CART;
      const s = Math.sin(q[1]);
      const c = Math.cos(q[1]);
      const X2 = (m * s * (length * v[1] * v[1] + G_EARTH * c)) / (M + m * s * s);
      out[0] = X2;
      out[1] = -(X2 * c + G_EARTH * s) / length;
    },
    start: [-0.9, 1.1, 0.25, 0],
    duration: 8,
    step: 1 / 500,
  },
  helix: cartesian(
    'helix',
    [1],
    (q) => 0.5 * HELIX.k * ((q[0] - HELIX.R * Math.cos(q[2] / HELIX.h)) ** 2 + (q[1] - HELIX.R * Math.sin(q[2] / HELIX.h)) ** 2),
    (q, _t, out) => {
      const c = HELIX.R * Math.cos(q[2] / HELIX.h);
      const s = HELIX.R * Math.sin(q[2] / HELIX.h);
      const dx = q[0] - c;
      const dy = q[1] - s;
      out[0] = -HELIX.k * dx;
      out[1] = -HELIX.k * dy;
      out[2] = (-HELIX.k / HELIX.h) * (dx * s - dy * c);
    },
    [1.25, 0.1, -2.2, 0.2, 0.9, 0.55],
    8,
    1 / 500,
  ),
  pulsing: cartesian(
    'pulsing',
    [1],
    (q, t) => 0.5 * pulsingStiffness(t) * (q[0] * q[0] + q[1] * q[1] + q[2] * q[2]),
    (q, t, out) => {
      const k = pulsingStiffness(t);
      for (let i = 0; i < 3; i++) out[i] = -k * q[i];
    },
    [1.3, 0, 0.3, 0.2, 1.1, 0.4],
    8,
    1 / 500,
  ),
};

export function lagrangian(system: LagrangianSystem, q: Nums, v: Nums, t: number): number {
  return system.kinetic(q, v) - system.potential(q, t);
}

/** H = Σ p q̇ − L. */
function hamiltonian(system: LagrangianSystem, q: Nums, v: Nums, t: number): number {
  const p = system.momenta(q, v);
  let sum = 0;
  for (let i = 0; i < system.n; i++) sum += p[i] * v[i];
  return sum - lagrangian(system, q, v, t);
}

interface Moved {
  q: number[];
  v: number[];
  t: number;
}

export interface Transformation {
  /** Apply the transformation by a finite amount ε. */
  apply(q: Nums, v: Nums, t: number, eps: number): Moved;
  /** How each coordinate moves, to first order, per unit ε. */
  delta(q: Nums, v: Nums, t: number): number[];
  /** A function whose rate of change along any path may account for a change of L; null for none. */
  K: ((q: Nums, t: number) => number) | null;
}

/** Why a transformation cannot be applied, or the transformation. */
export function transformationOf(system: LagrangianSystem, id: TransformId): Transformation | null {
  const copy = (q: Nums, v: Nums, t: number): Moved => ({ q: Array.from(q), v: Array.from(v), t });
  if (id === 'time') {
    return {
      apply: (q, v, t, eps) => ({ ...copy(q, v, t), t: t + eps }),
      delta: (_q, v) => Array.from(v),
      K: null,
    };
  }
  if (system.masses === null) {
    // The cart: only moves that keep it on its rail are transformations of the system.
    if (id === 'x' || id === 'boost') {
      const boost = id === 'boost';
      return {
        apply: (q, v, t, eps) => {
          const out = copy(q, v, t);
          out.q[0] += boost ? eps * t : eps;
          if (boost) out.v[0] += eps;
          return out;
        },
        delta: (_q, _v, t) => [boost ? t : 1, 0],
        K: boost ? (q) => massMoment(system, q) : null,
      };
    }
    if (id === 'rotate') {
      return {
        apply: (q, v, t, eps) => {
          const out = copy(q, v, t);
          out.q[1] += eps;
          return out;
        },
        delta: () => [0, 1],
        K: null,
      };
    }
    return null;
  }
  const n = system.n;
  if (id === 'x' || id === 'y' || id === 'z') {
    const axis = 'xyz'.indexOf(id);
    const weight = system.id === 'gravity' && id === 'y' ? system.masses[0] * G_EARTH : 0;
    return {
      apply: (q, v, t, eps) => {
        const out = copy(q, v, t);
        for (let i = axis; i < n; i += 3) out.q[i] += eps;
        return out;
      },
      delta: () => Array.from({ length: n }, (_, i) => (i % 3 === axis ? 1 : 0)),
      K: weight ? (_q, t) => -weight * t : null,
    };
  }
  if (id === 'boost') {
    return {
      apply: (q, v, t, eps) => {
        const out = copy(q, v, t);
        for (let i = 0; i < n; i += 3) {
          out.q[i] += eps * t;
          out.v[i] += eps;
        }
        return out;
      },
      delta: (_q, _v, t) => Array.from({ length: n }, (_, i) => (i % 3 === 0 ? t : 0)),
      K: (q) => massMoment(system, q),
    };
  }
  // A turn about the z axis, with a rise of h per radian for the screw.
  const rise = id === 'screw' ? HELIX.h : 0;
  return {
    apply: (q, v, t, eps) => {
      const out = copy(q, v, t);
      const c = Math.cos(eps);
      const s = Math.sin(eps);
      for (let i = 0; i < n; i += 3) {
        out.q[i] = c * q[i] - s * q[i + 1];
        out.q[i + 1] = s * q[i] + c * q[i + 1];
        out.q[i + 2] = q[i + 2] + rise * eps;
        out.v[i] = c * v[i] - s * v[i + 1];
        out.v[i + 1] = s * v[i] + c * v[i + 1];
      }
      return out;
    },
    delta: (q) => {
      const out = new Array<number>(n);
      for (let i = 0; i < n; i += 3) {
        out[i] = -q[i + 1];
        out[i + 1] = q[i];
        out[i + 2] = rise;
      }
      return out;
    },
    K: null,
  };
}

/** Σ m x: the total mass times the x-coordinate of the centre of mass. */
export function massMoment(system: LagrangianSystem, q: Nums): number {
  if (system.masses === null) return (CART.M + CART.m) * q[0] + CART.m * CART.length * Math.sin(q[1]);
  return system.masses.reduce((sum, m, i) => sum + m * q[3 * i], 0);
}

/** [L(moved by ε) − L] / ε at one state. */
export function lagrangianChange(system: LagrangianSystem, tr: Transformation, q: Nums, v: Nums, t: number, eps: number): number {
  const moved = tr.apply(q, v, t, eps);
  return (lagrangian(system, moved.q, moved.v, moved.t) - lagrangian(system, q, v, t)) / eps;
}

/** dK/dt along any path through (q, v) at time t (zero when there is no K). */
export function boundaryRate(tr: Transformation, q: Nums, v: Nums, t: number): number {
  if (!tr.K) return 0;
  const s = 1e-5;
  const at = (sign: number) => Array.from(q, (value, i) => value + sign * s * v[i]);
  return (tr.K(at(1), t + s) - tr.K(at(-1), t - s)) / (2 * s);
}

/** The first-order change of L, by central difference, less dK/dt if asked. */
function firstOrderChange(system: LagrangianSystem, tr: Transformation, q: Nums, v: Nums, t: number): number {
  const eps = 1e-4;
  return (lagrangianChange(system, tr, q, v, t, eps) + lagrangianChange(system, tr, q, v, t, -eps)) / 2;
}

export type SymmetryKind =
  /** L is unchanged. */
  | 'symmetry'
  /** L changes by a total time derivative, dK/dt. */
  | 'derivative'
  /** Neither. */
  | 'none'
  /** The transformation does not map the system to itself. */
  | 'impossible';

export interface Verdict {
  kind: SymmetryKind;
  /** Largest |δL/ε| found over many states, and largest left over once dK/dt is taken away. */
  change: number;
  leftOver: number;
}

/** States on and off the true motion: a symmetry of L must hold at all of them. */
function trialStates(system: LagrangianSystem): { q: number[]; v: number[]; t: number }[] {
  const rng = makeRng(1918);
  return Array.from({ length: 40 }, () => ({
    q: Array.from({ length: system.n }, () => 1.2 * rng.gaussian()),
    v: Array.from({ length: system.n }, () => 1.2 * rng.gaussian()),
    t: 6 * rng.uniform(),
  }));
}

/** Try the transformation on many arbitrary states and classify it. */
export function classify(system: LagrangianSystem, id: TransformId): Verdict {
  const tr = transformationOf(system, id);
  if (!tr) return { kind: 'impossible', change: NaN, leftOver: NaN };
  let change = 0;
  let leftOver = 0;
  for (const { q, v, t } of trialStates(system)) {
    const d = firstOrderChange(system, tr, q, v, t);
    change = Math.max(change, Math.abs(d));
    leftOver = Math.max(leftOver, Math.abs(d - boundaryRate(tr, q, v, t)));
  }
  const kind: SymmetryKind = change < NEGLIGIBLE ? 'symmetry' : leftOver < NEGLIGIBLE ? 'derivative' : 'none';
  return { kind, change, leftOver };
}

/** Noether's recipe: Q = Σ p δq − K, and for a shift in time the energy Σ p q̇ − L. */
export function noetherCharge(system: LagrangianSystem, id: TransformId, q: Nums, v: Nums, t: number): number {
  if (id === 'time') return hamiltonian(system, q, v, t);
  const tr = transformationOf(system, id);
  if (!tr) return NaN;
  const p = system.momenta(q, v);
  const d = tr.delta(q, v, t);
  let sum = 0;
  for (let i = 0; i < system.n; i++) sum += p[i] * d[i];
  return sum - (tr.K ? tr.K(q, t) : 0);
}

export interface ChargePart {
  name: string;
  value: number;
}

/** The charge split into named pieces, each usually changing on its own. Names use _ for subscripts. */
export function chargeParts(system: LagrangianSystem, id: TransformId, q: Nums, v: Nums, t: number): ChargePart[] {
  if (id === 'time') {
    return [
      { name: 'kinetic', value: system.kinetic(q, v) },
      { name: 'potential', value: system.potential(q, t) },
    ];
  }
  const p = system.momenta(q, v);
  if (system.masses === null) {
    const cart = CART.M * v[0];
    if (id === 'x') {
      return [
        { name: 'cart’s p_x', value: cart },
        { name: 'bob’s p_x', value: p[0] - cart },
      ];
    }
    if (id === 'boost') {
      return [
        { name: 'P_x t', value: p[0] * t },
        { name: '−M x_{cm}', value: -massMoment(system, q) },
      ];
    }
    return id === 'rotate' ? [{ name: 'p_θ', value: p[1] }] : [];
  }
  const each = (name: string, value: (i: number) => number): ChargePart[] =>
    (system.masses ?? []).map((_, i, all) => ({ name: all.length > 1 ? `${name} of ${i === 0 ? 'A' : 'B'}` : name, value: value(3 * i) }));
  const total = (value: (i: number) => number) => each('', value).reduce((sum, part) => sum + part.value, 0);
  const spin = (i: number) => q[i] * p[i + 1] - q[i + 1] * p[i];
  if (id === 'x' || id === 'y' || id === 'z') {
    const axis = 'xyz'.indexOf(id);
    const parts = each(`p_${id}`, (i) => p[i + axis]);
    if (system.id === 'gravity' && id === 'y') parts.push({ name: 'mgt', value: system.masses[0] * G_EARTH * t });
    return parts;
  }
  if (id === 'rotate') return each('L_z', spin);
  if (id === 'screw') {
    return [
      { name: 'L_z', value: total(spin) },
      { name: 'h p_z', value: HELIX.h * total((i) => p[i + 2]) },
    ];
  }
  return [
    { name: 'P_x t', value: total((i) => p[i]) * t },
    { name: '−M x_{cm}', value: -massMoment(system, q) },
  ];
}

const MACHINE_STRIDE = 10;

/** The state [q…, v…] derivative of a system. */
export function systemDerivative(system: LagrangianSystem): Derivative {
  const n = system.n;
  const q = new Array<number>(n);
  const v = new Array<number>(n);
  const a = new Array<number>(n);
  return (t, y, out) => {
    for (let i = 0; i < n; i++) {
      q[i] = y[i];
      v[i] = y[n + i];
    }
    system.acceleration(q, v, t, a);
    for (let i = 0; i < n; i++) {
      out[i] = v[i];
      out[n + i] = a[i];
    }
  };
}

/** The motion from the standard start (variant 0) or from a nudged one. */
export function runSystem(system: LagrangianSystem, variant = 0): Run {
  const rng = makeRng(7 * variant + 3);
  const start = variant === 0 ? system.start : system.start.map((s) => s * (1 + 0.25 * (2 * rng.uniform() - 1)));
  return record(systemDerivative(system), 0, start, system.duration, system.step, MACHINE_STRIDE);
}

/** Σ p δq − K along a run, with its largest departure from the starting value. */
export function chargeAlong(system: LagrangianSystem, id: TransformId, run: Run): { values: number[]; drift: number } {
  const n = system.n;
  const values = run.states.map((s, i) => noetherCharge(system, id, s.slice(0, n), s.slice(n), i * run.dt));
  return { values, drift: values.reduce((worst, c) => Math.max(worst, Math.abs(c - values[0])), 0) };
}

// ---------------------------------------------------------------------------
// 3. Hidden symmetries
// ---------------------------------------------------------------------------

/**
 * A central attraction per unit mass, k/rⁿ (r in units of the length 1) plus
 * an extra β/r³.
 */
export interface CentralLaw {
  k: number;
  n: number;
  beta: number;
}

function lawForce(law: CentralLaw, r: number): number {
  return law.k / r ** law.n + law.beta / r ** 3;
}

/** Potential energy per unit mass (zero at infinity for n > 1). */
function lawPotential(law: CentralLaw, r: number): number {
  const main = law.n === 1 ? law.k * Math.log(r) : -law.k / ((law.n - 1) * r ** (law.n - 1));
  return main - law.beta / (2 * r * r);
}

/** State [x, y, vx, vy]. */
export function lawDerivative(law: CentralLaw): Derivative {
  return (_t, y, out) => {
    const r = Math.hypot(y[0], y[1]);
    const f = -lawForce(law, r) / r;
    out[0] = y[2];
    out[1] = y[3];
    out[2] = f * y[0];
    out[3] = f * y[1];
  };
}

function lawEnergy(law: CentralLaw, y: Nums): number {
  return 0.5 * (y[2] * y[2] + y[3] * y[3]) + lawPotential(law, Math.hypot(y[0], y[1]));
}

export const areal = (y: Nums): number => y[0] * y[3] - y[1] * y[2];

/** The Laplace–Runge–Lenz vector p × L − mk r̂, for unit mass. Its length is k times the eccentricity. */
export function rungeLenz(k: number, y: Nums): Vec2 {
  const L = areal(y);
  const r = Math.hypot(y[0], y[1]);
  return vec2(y[3] * L - (k * y[0]) / r, -y[2] * L - (k * y[1]) / r);
}

/**
 * The exact turn of the closest point from one lap to the next, in radians:
 * the angle swept between successive closest approaches, less a full turn.
 * The radial integral is done by the midpoint rule in an angle that removes
 * the square-root singularities at the two turning points.
 */
export function apsidalAdvance(law: CentralLaw, y: Nums): number {
  const E = lawEnergy(law, y);
  const L = areal(y);
  const rDot2 = (r: number) => 2 * (E - lawPotential(law, r)) - (L * L) / (r * r);
  // A point strictly between the turning points: where the radial force balance holds.
  const balance = (r: number) => (L * L) / r ** 3 - lawForce(law, r);
  const r0 = Math.hypot(y[0], y[1]);
  const middle = findRoot(balance, 1e-3 * r0, 1e3 * r0, 1e-13, 400);
  if (!(rDot2(middle) > 1e-12)) return NaN; // circular
  let lo = middle;
  while (rDot2(lo) > 0 && lo > 1e-9) lo /= 1.5;
  let hi = middle;
  while (rDot2(hi) > 0 && hi < 1e6) hi *= 1.5;
  if (rDot2(lo) > 0 || rDot2(hi) > 0) return NaN; // plunges or escapes
  const inner = findRoot(rDot2, lo, middle, 1e-14, 400);
  const outer = findRoot(rDot2, middle, hi, 1e-14, 400);
  const c = (inner + outer) / 2;
  const d = (outer - inner) / 2;
  const N = 400;
  let sum = 0;
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) * Math.PI) / N;
    const r = c - d * Math.cos(a);
    sum += ((Math.abs(L) / (r * r)) * d * Math.sin(a)) / Math.sqrt(rDot2(r));
  }
  return (2 * sum * Math.PI) / N - 2 * Math.PI;
}

/** The advance per lap for k/r² + β/r³ in closed form: 2π(1/√(1 − β/L²) − 1). */
export function cubeAdvance(beta: number, L: number): number {
  return 2 * Math.PI * (1 / Math.sqrt(1 - beta / (L * L)) - 1);
}

/** A closest approach: when, and in which direction from the centre. */
export interface Perihelion {
  t: number;
  angle: number;
}

/** If the step from `before` to `after` passed a closest approach, when and where it was. */
export function perihelionBetween(before: Nums, after: Nums, t: number, h: number): Perihelion | null {
  const a = before[0] * before[2] + before[1] * before[3];
  const b = after[0] * after[2] + after[1] * after[3];
  if (!(a < 0 && b >= 0)) return null;
  const f = a / (a - b);
  const x = before[0] + f * (after[0] - before[0]);
  const y = before[1] + f * (after[1] - before[1]);
  return { t: t + f * h, angle: Math.atan2(y, x) };
}

/** The symmetric tensor p_i p_j / 2m + ½ √(k_i k_j) x_i x_j, conserved when the two springs are equal (m = 1). */
export interface FradkinTensor {
  xx: number;
  yy: number;
  xy: number;
}

export function fradkin(kx: number, ky: number, y: Nums): FradkinTensor {
  return {
    xx: 0.5 * (y[2] * y[2] + kx * y[0] * y[0]),
    yy: 0.5 * (y[3] * y[3] + ky * y[1] * y[1]),
    xy: 0.5 * (y[2] * y[3] + Math.sqrt(kx * ky) * y[0] * y[1]),
  };
}

/** The semi-axes of the isotropic oscillator's ellipse and the direction of the long one, from the tensor alone. */
export function ellipseFromFradkin(T: FradkinTensor, k: number): { a: number; b: number; angle: number } {
  const mean = (T.xx + T.yy) / 2;
  const spread = Math.hypot((T.xx - T.yy) / 2, T.xy);
  return {
    a: Math.sqrt((2 * (mean + spread)) / k),
    b: Math.sqrt(Math.max(0, (2 * (mean - spread)) / k)),
    angle: 0.5 * Math.atan2(2 * T.xy, T.xx - T.yy),
  };
}

/** Independent springs along x and y, unit mass. State [x, y, vx, vy]. */
export function springsDerivative(kx: number, ky: number): Derivative {
  return (_t, y, out) => {
    out[0] = y[2];
    out[1] = y[3];
    out[2] = -kx * y[0];
    out[3] = -ky * y[1];
  };
}

/** Mechanical similarity: for a force ∝ rⁿ, orbits of the same shape have periods ∝ sizeˢ with s = (1 − n)/2. */
export function scalingExponent(n: number): number {
  return (1 - n) / 2;
}

/** An attraction proportional to rⁿ with unit strength at r = 1: n = −2 is gravity, 1 a spring. */
export function powerLaw(n: number): CentralLaw {
  return { k: SCALING_K, n: -n, beta: 0 };
}

const SCALING_K = 4; // m/s² at 1 m

/** Start at the farthest point, `size` from the centre, at a fixed fraction of the circular speed there. */
export function similarStart(n: number, size: number, fraction = 0.7): number[] {
  const law = powerLaw(n);
  return [size, 0, 0, fraction * Math.sqrt(lawForce(law, size) * size)];
}

/** Roughly one lap's time, used only to choose a step. */
function lapEstimate(n: number, size: number): number {
  return 2 * Math.PI * Math.sqrt(size / lawForce(powerLaw(n), size));
}

/**
 * A step in seconds fine enough for orbits of sizes 1 and λ alike. The two
 * must share it: a step stretched along with the orbit would make the
 * simulated orbits exact copies by construction and prove nothing.
 */
export function sharedStep(n: number, lambda: number, perLap = 1000): number {
  return Math.min(lapEstimate(n, 1), lapEstimate(n, lambda)) / perLap;
}

/** The time from one closest approach to the next, measured on a simulated orbit started by `similarStart`. */
export function measureRadialPeriod(n: number, size: number, h: number, fraction = 0.7): number {
  const f = lawDerivative(powerLaw(n));
  let y = similarStart(n, size, fraction);
  let first = NaN;
  for (let i = 0; i < 400000; i++) {
    const next = rk4Step(f, 0, y, h);
    const hit = perihelionBetween(y, next, i * h, h);
    if (hit) {
      if (Number.isNaN(first)) first = hit.t;
      else return hit.t - first;
    }
    y = next;
  }
  return NaN;
}

/** The periods of orbits of sizes 1 and λ, and the exponent s in T ∝ sizeˢ that they imply. */
export function measureScaling(n: number, lambda: number): { small: number; large: number; exponent: number } {
  const h = sharedStep(n, lambda);
  const small = measureRadialPeriod(n, 1, h);
  const large = measureRadialPeriod(n, lambda, h);
  return { small, large, exponent: Math.log(large / small) / Math.log(lambda) };
}

/** The period of a pendulum released at rest from θ0, measured by simulation. */
export function measurePendulumPeriod(length: number, theta0: number): number {
  const f: Derivative = (_t, y, out) => {
    out[0] = y[1];
    out[1] = (-G_EARTH / length) * Math.sin(y[0]);
  };
  const h = 0.002;
  let y = [theta0, 0];
  for (let i = 0; i < 100000; i++) {
    const next = rk4Step(f, 0, y, h);
    // Quarter of a period: the first time it hangs straight down (linear interpolation in the angle).
    if (next[0] <= 0) return 4 * h * (i + y[0] / (y[0] - next[0]));
    y = next;
  }
  return NaN;
}

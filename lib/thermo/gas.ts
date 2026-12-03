/**
 * A gas of hard discs in a box: the molecular simulation shared by the
 * Thermodynamics lessons. Units are the simulation's own, with Boltzmann's
 * constant equal to 1, so a temperature is an energy; the gas is flat (two
 * dimensions), so equipartition gives each disc an average kinetic energy of T.
 *
 * Discs fly freely and collide elastically with one another and with the
 * walls. Time advances in steps short compared with the time to cross a disc,
 * and an overlapping pair is moved back to the instant of contact, bounced and
 * moved forward again, so each collision conserves energy and momentum to
 * rounding. Nothing is rescaled afterwards.
 *
 * Any wall may be a heat bath (a disc leaves it with a fresh thermal velocity)
 * and the right-hand wall may be a piston, either driven at a set speed or
 * free to move under a constant force. A thin vertical partition may divide the
 * box, with a gap that can be opened, closed or guarded.
 */

import { makeRng, type Rng } from '@/lib/mechanics/numerics';

export type Wall = 'left' | 'right' | 'bottom' | 'top';
export const WALLS: readonly Wall[] = ['left', 'right', 'bottom', 'top'];

interface Piston {
  /** Velocity of the right-hand wall; positive expands the box. */
  v: number;
  /** Infinity: driven at `v` whatever hits it. Otherwise it recoils, and `force` pushes it. */
  mass: number;
  /** Outside force on a piston of finite mass, positive outwards. A pushing atmosphere is negative. */
  force: number;
  /** Friction: the force −drag·v acts on a piston of finite mass, and the lost energy is booked in `dissipated`. */
  drag: number;
  /** Limits of travel for a piston of finite mass; it stops dead there. */
  min: number;
  max: number;
}

export interface Partition {
  x: number;
  /** The opening runs from gapFrom to gapTo; equal values mean none. */
  gapFrom: number;
  gapTo: number;
  /** Asked when disc i reaches the opening, moving right (+1) or left (−1): may it pass? Absent means always. */
  guard?: (i: number, direction: 1 | -1) => boolean;
}

export interface Gas {
  n: number;
  x: Float64Array;
  y: Float64Array;
  vx: Float64Array;
  vy: Float64Array;
  r: Float64Array;
  m: Float64Array;
  /** Free label for colouring or species. */
  kind: Uint8Array;
  width: number;
  height: number;
  piston: Piston;
  partition: Partition | null;
  /** Temperature of each wall that is a heat bath. */
  bath: Partial<Record<Wall, number>>;
  /** Downward acceleration. */
  gravity: number;
  t: number;
  /** Total momentum delivered outwards to each wall since the counters were reset. */
  impulse: Record<Wall, number>;
  /** Total energy given to the gas by each heat bath since the counters were reset. */
  heat: Record<Wall, number>;
  /** Total energy the gas has given to the piston since the counters were reset. */
  work: number;
  /** Energy the piston has lost to its own friction since the counters were reset. */
  dissipated: number;
  /** Disc–disc collisions since the counters were reset. */
  collisions: number;
  rng: Rng;
}

export interface GasOptions {
  n: number;
  width: number;
  height: number;
  radius: number;
  temperature: number;
  mass?: number;
  seed?: number;
  /** Place the discs only where x lies in this range. */
  within?: [number, number];
  /** Every disc starts at the thermal speed in a random direction, rather than with a thermal distribution. */
  equalSpeeds?: boolean;
}

const noWalls = (): Record<Wall, number> => ({ left: 0, right: 0, bottom: 0, top: 0 });

/** A gas at rest overall, its discs on a jittered lattice, with exactly the requested temperature. */
export function createGas({
  n,
  width,
  height,
  radius,
  temperature,
  mass = 1,
  seed = 1,
  within = [0, width],
  equalSpeeds = false,
}: GasOptions): Gas {
  const rng = makeRng(seed);
  const gas: Gas = {
    n,
    x: new Float64Array(n),
    y: new Float64Array(n),
    vx: new Float64Array(n),
    vy: new Float64Array(n),
    r: new Float64Array(n).fill(radius),
    m: new Float64Array(n).fill(mass),
    kind: new Uint8Array(n),
    width,
    height,
    piston: { v: 0, mass: Infinity, force: 0, drag: 0, min: 0, max: Infinity },
    partition: null,
    bath: {},
    gravity: 0,
    t: 0,
    impulse: noWalls(),
    heat: noWalls(),
    work: 0,
    dissipated: 0,
    collisions: 0,
    rng,
  };
  const [x0, x1] = within;
  const w = x1 - x0;
  let columns = Math.max(1, Math.ceil(Math.sqrt((n * w) / height)));
  while (Math.ceil(n / columns) * (w / columns) > height && columns < n) columns++;
  const rows = Math.ceil(n / columns);
  const dx = w / columns;
  const dy = height / rows;
  if (Math.min(dx, dy) < 2 * radius) throw new Error('The discs do not fit in the box');
  for (let i = 0; i < n; i++) {
    const jx = (rng.uniform() - 0.5) * (dx - 2 * radius) * 0.9;
    const jy = (rng.uniform() - 0.5) * (dy - 2 * radius) * 0.9;
    gas.x[i] = x0 + ((i % columns) + 0.5) * dx + jx;
    gas.y[i] = (Math.floor(i / columns) + 0.5) * dy + jy;
  }
  thermalise(gas, temperature, equalSpeeds);
  return gas;
}

/** Give the gas fresh velocities at exactly temperature T, with no overall drift. */
export function thermalise(gas: Gas, temperature: number, equalSpeeds = false): void {
  const { n, vx, vy, m, rng } = gas;
  let px = 0;
  let py = 0;
  let total = 0;
  for (let i = 0; i < n; i++) {
    const s = Math.sqrt(temperature / m[i]);
    if (equalSpeeds) {
      const a = 2 * Math.PI * rng.uniform();
      vx[i] = s * Math.SQRT2 * Math.cos(a);
      vy[i] = s * Math.SQRT2 * Math.sin(a);
    } else {
      vx[i] = s * rng.gaussian();
      vy[i] = s * rng.gaussian();
    }
    px += m[i] * vx[i];
    py += m[i] * vy[i];
    total += m[i];
  }
  if (equalSpeeds) return;
  if (n > 1) {
    for (let i = 0; i < n; i++) {
      vx[i] -= px / total;
      vy[i] -= py / total;
    }
  }
  const now = temperatureOf(gas);
  if (now > 0) scaleSpeeds(gas, Math.sqrt(temperature / now));
}

function scaleSpeeds(gas: Gas, factor: number): void {
  for (let i = 0; i < gas.n; i++) {
    gas.vx[i] *= factor;
    gas.vy[i] *= factor;
  }
}

/** Total kinetic energy, optionally of the discs a test picks out. */
export function kineticEnergy(gas: Gas, pick?: (i: number) => boolean): number {
  let e = 0;
  for (let i = 0; i < gas.n; i++) {
    if (!pick || pick(i)) e += 0.5 * gas.m[i] * (gas.vx[i] * gas.vx[i] + gas.vy[i] * gas.vy[i]);
  }
  return e;
}

/** Kinetic plus gravitational potential energy of the gas. */
export function gasEnergy(gas: Gas): number {
  let e = kineticEnergy(gas);
  if (gas.gravity !== 0) for (let i = 0; i < gas.n; i++) e += gas.m[i] * gas.gravity * gas.y[i];
  return e;
}

/** Kinetic energy per disc, which is the temperature of a flat gas (with k = 1). Zero for an empty selection. */
export function temperatureOf(gas: Gas, pick?: (i: number) => boolean): number {
  let count = gas.n;
  if (pick) {
    count = 0;
    for (let i = 0; i < gas.n; i++) if (pick(i)) count++;
  }
  return count > 0 ? kineticEnergy(gas, pick) / count : 0;
}

/** Zero the impulse, heat, work and collision counters. */
export function resetCounters(gas: Gas): void {
  gas.impulse = noWalls();
  gas.heat = noWalls();
  gas.work = 0;
  gas.dissipated = 0;
  gas.collisions = 0;
}

/** Pressure of a hard-disc gas with packing fraction η over its ideal value, NT/A (Henderson's approximation, 1975). */
export function hardDiscCompressibility(packing: number): number {
  return (1 + (packing * packing) / 8) / ((1 - packing) * (1 - packing));
}

/** The fraction of the box the discs cover. */
export function packingFraction(gas: Gas): number {
  let area = 0;
  for (let i = 0; i < gas.n; i++) area += Math.PI * gas.r[i] * gas.r[i];
  return area / (gas.width * gas.height);
}

/** Advance by dt, in as many short steps as it takes. Returns the number of steps. */
export function stepGas(gas: Gas, dt: number): number {
  let remaining = dt;
  let steps = 0;
  while (remaining > 1e-15 * (1 + dt)) {
    const h = Math.min(remaining, safeStep(gas));
    shortStep(gas, h);
    remaining -= h;
    steps++;
  }
  return steps;
}

/** A step in which the fastest disc moves a quarter of the smallest radius. */
function safeStep(gas: Gas): number {
  let fastest = Math.abs(gas.piston.v);
  let smallest = Infinity;
  for (let i = 0; i < gas.n; i++) {
    const s = Math.hypot(gas.vx[i], gas.vy[i]);
    if (s > fastest) fastest = s;
    if (gas.r[i] < smallest) smallest = gas.r[i];
  }
  if (!(smallest > 0) || !Number.isFinite(smallest)) smallest = 0.01 * Math.min(gas.width, gas.height);
  return (0.25 * smallest) / Math.max(fastest, 1e-9);
}

function shortStep(gas: Gas, h: number): void {
  const { n, x, y, vx, vy, gravity, partition } = gas;
  movePiston(gas, h);
  for (let i = 0; i < n; i++) {
    const before = x[i];
    x[i] += vx[i] * h;
    if (gravity !== 0) {
      y[i] += vy[i] * h - 0.5 * gravity * h * h;
      vy[i] -= gravity * h;
    } else {
      y[i] += vy[i] * h;
    }
    if (partition) meetPartition(gas, partition, i, before);
    meetWalls(gas, i);
  }
  collidePairs(gas);
  gas.t += h;
}

function movePiston(gas: Gas, h: number): void {
  const p = gas.piston;
  if (p.mass === Infinity) {
    gas.width += p.v * h;
    return;
  }
  const decay = Math.exp((-p.drag * h) / p.mass);
  const slowed = p.v * decay;
  gas.dissipated += 0.5 * p.mass * (p.v * p.v - slowed * slowed);
  p.v = slowed + (p.force / p.mass) * h;
  gas.width += (slowed + 0.5 * (p.force / p.mass) * h) * h;
  if (gas.width < p.min || gas.width > p.max) {
    gas.width = Math.min(p.max, Math.max(p.min, gas.width));
    gas.dissipated += 0.5 * p.mass * p.v * p.v;
    p.v = 0;
  }
}

/** Leave a wall with a fresh velocity at temperature T: the normal part weighted by flux, the rest Gaussian. */
function emit(gas: Gas, i: number, wall: Wall, temperature: number): void {
  const { vx, vy, m, rng } = gas;
  const before = 0.5 * m[i] * (vx[i] * vx[i] + vy[i] * vy[i]);
  const s = Math.sqrt(temperature / m[i]);
  const normal = s * Math.sqrt(-2 * Math.log(1 - rng.uniform()));
  const along = s * rng.gaussian();
  if (wall === 'left' || wall === 'right') {
    const out = wall === 'left' ? normal : -normal;
    gas.impulse[wall] += m[i] * Math.abs(out - vx[i]);
    vx[i] = out;
    vy[i] = along;
  } else {
    const out = wall === 'bottom' ? normal : -normal;
    gas.impulse[wall] += m[i] * Math.abs(out - vy[i]);
    vx[i] = along;
    vy[i] = out;
  }
  gas.heat[wall] += 0.5 * m[i] * (vx[i] * vx[i] + vy[i] * vy[i]) - before;
}

function meetWalls(gas: Gas, i: number): void {
  const { x, y, vx, vy, r, m, bath, piston } = gas;
  if (x[i] < r[i] && vx[i] < 0) {
    x[i] = 2 * r[i] - x[i];
    if (bath.left !== undefined) {
      emit(gas, i, 'left', bath.left);
    } else {
      gas.impulse.left += 2 * m[i] * -vx[i];
      vx[i] = -vx[i];
    }
  }
  const limit = gas.width - r[i];
  if (x[i] > limit && vx[i] > piston.v) {
    x[i] = 2 * limit - x[i];
    if (bath.right !== undefined && piston.v === 0 && piston.mass === Infinity) {
      emit(gas, i, 'right', bath.right);
    } else {
      // Elastic bounce off a wall of the piston's mass; an infinite mass keeps its speed.
      const u = piston.v;
      const energyBefore = 0.5 * m[i] * vx[i] * vx[i];
      const v = piston.mass === Infinity ? 2 * u - vx[i] : ((m[i] - piston.mass) * vx[i] + 2 * piston.mass * u) / (m[i] + piston.mass);
      const dp = m[i] * (vx[i] - v);
      gas.impulse.right += dp;
      gas.work += energyBefore - 0.5 * m[i] * v * v;
      if (piston.mass !== Infinity) piston.v += dp / piston.mass;
      vx[i] = v;
    }
  }
  if (y[i] < r[i] && vy[i] < 0) {
    y[i] = 2 * r[i] - y[i];
    if (bath.bottom !== undefined) {
      emit(gas, i, 'bottom', bath.bottom);
    } else {
      gas.impulse.bottom += 2 * m[i] * -vy[i];
      vy[i] = -vy[i];
    }
  }
  const roof = gas.height - r[i];
  if (y[i] > roof && vy[i] > 0) {
    y[i] = 2 * roof - y[i];
    if (bath.top !== undefined) {
      emit(gas, i, 'top', bath.top);
    } else {
      gas.impulse.top += 2 * m[i] * vy[i];
      vy[i] = -vy[i];
    }
  }
}

function meetPartition(gas: Gas, p: Partition, i: number, before: number): void {
  const { x, y, vx, vy, r } = gas;
  const distance = x[i] - p.x;
  const was = before - p.x;
  const reach = r[i];
  // Touching it, or jumped across it, this step?
  if (Math.abs(distance) >= reach && was * distance > 0) return;
  const inGap = y[i] - reach >= p.gapFrom && y[i] + reach <= p.gapTo;
  const straddling = Math.abs(was) < reach;
  if (straddling) {
    // Already in the doorway: its edges turn the disc back along y.
    if (!inGap && p.gapTo > p.gapFrom) {
      if (y[i] + reach > p.gapTo && vy[i] > 0) vy[i] = -vy[i];
      else if (y[i] - reach < p.gapFrom && vy[i] < 0) vy[i] = -vy[i];
      return;
    }
    if (p.gapTo > p.gapFrom) return;
  }
  const side = was < 0 ? -1 : 1;
  const approaching = side < 0 ? vx[i] > 0 : vx[i] < 0;
  if (!approaching) return;
  if (inGap && (!p.guard || p.guard(i, side < 0 ? 1 : -1))) return;
  x[i] = p.x + side * reach + (p.x + side * reach - x[i]);
  vx[i] = -vx[i];
}

/** Find touching pairs on a grid of cells and bounce them. */
function collidePairs(gas: Gas): void {
  const { n, x, y, r } = gas;
  let biggest = 0;
  for (let i = 0; i < n; i++) if (r[i] > biggest) biggest = r[i];
  if (!(biggest > 0)) return;
  const size = Math.max(2 * biggest, Math.sqrt((gas.width * gas.height) / (4 * Math.max(1, n))));
  const columns = Math.max(1, Math.floor(gas.width / size));
  const rows = Math.max(1, Math.floor(gas.height / size));
  const head = new Int32Array(columns * rows).fill(-1);
  const next = new Int32Array(n);
  const cell = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const cx = Math.min(columns - 1, Math.max(0, Math.floor((x[i] / gas.width) * columns)));
    const cy = Math.min(rows - 1, Math.max(0, Math.floor((y[i] / gas.height) * rows)));
    cell[i] = cy * columns + cx;
    next[i] = head[cell[i]];
    head[cell[i]] = i;
  }
  for (let i = 0; i < n; i++) {
    const cx = cell[i] % columns;
    const cy = (cell[i] - cx) / columns;
    for (let gy = Math.max(0, cy - 1); gy <= Math.min(rows - 1, cy + 1); gy++) {
      for (let gx = Math.max(0, cx - 1); gx <= Math.min(columns - 1, cx + 1); gx++) {
        for (let j = head[gy * columns + gx]; j !== -1; j = next[j]) if (j > i) bounce(gas, i, j);
      }
    }
  }
}

function bounce(gas: Gas, i: number, j: number): void {
  const { x, y, vx, vy, r, m, partition } = gas;
  let dx = x[j] - x[i];
  let dy = y[j] - y[i];
  const reach = r[i] + r[j];
  const d2 = dx * dx + dy * dy;
  if (d2 >= reach * reach) return;
  const wx = vx[j] - vx[i];
  const wy = vy[j] - vy[i];
  const closing = dx * wx + dy * wy;
  if (closing >= 0) return;
  // A shut partition keeps discs on its two sides from touching through it.
  if (partition && (x[i] - partition.x) * (x[j] - partition.x) < 0) {
    const mid = (y[i] + y[j]) / 2;
    if (mid < partition.gapFrom || mid > partition.gapTo) return;
  }
  // Back to the instant of contact: |d − w·τ| = reach.
  const w2 = wx * wx + wy * wy;
  const root = Math.sqrt(Math.max(0, closing * closing - w2 * (d2 - reach * reach)));
  const tau = (closing + root) / w2;
  x[i] -= vx[i] * tau;
  y[i] -= vy[i] * tau;
  x[j] -= vx[j] * tau;
  y[j] -= vy[j] * tau;
  dx = x[j] - x[i];
  dy = y[j] - y[i];
  const length = Math.hypot(dx, dy) || reach;
  const nx = dx / length;
  const ny = dy / length;
  const push = (2 * (wx * nx + wy * ny)) / (1 / m[i] + 1 / m[j]);
  vx[i] += (push / m[i]) * nx;
  vy[i] += (push / m[i]) * ny;
  vx[j] -= (push / m[j]) * nx;
  vy[j] -= (push / m[j]) * ny;
  x[i] += vx[i] * tau;
  y[i] += vy[i] * tau;
  x[j] += vx[j] * tau;
  y[j] += vy[j] * tau;
  gas.collisions++;
}

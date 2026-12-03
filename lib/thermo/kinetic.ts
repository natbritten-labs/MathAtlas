/**
 * Kinetic theory for "A Gas in a Box": measuring the pressure and the speeds of
 * the simulated gas of `gas.ts`, the predictions to set beside them, two bodies
 * of gas in thermal contact, and the same formulas for real molecules.
 *
 * The simulated gas is flat and has Boltzmann's constant k = 1. Functions about
 * real gases are three-dimensional and in SI units.
 */

import { K_B, ATM, DALTON } from './constants';
import { findRoot } from '@/lib/mechanics/numerics';
import { type Gas, type Wall, WALLS, createGas, hardDiscCompressibility, kineticEnergy, stepGas, temperatureOf } from './gas';

// ---------------------------------------------------------------------------
// Averages with honest errors

/**
 * A running mean of equal-length samples, with the standard error estimated
 * from at most 64 blocks. When they fill up, neighbours are merged, so on a long
 * run the blocks outlast any memory in the signal and the error can be trusted.
 */
export class RunningMean {
  private blocks: number[] = [];
  private size = 1;
  private partial = 0;
  private filled = 0;
  private sum = 0;
  private squares = 0;
  count = 0;

  add(value: number): void {
    this.count++;
    this.sum += value;
    this.squares += value * value;
    this.partial += value;
    if (++this.filled < this.size) return;
    this.blocks.push(this.partial / this.size);
    this.partial = 0;
    this.filled = 0;
    if (this.blocks.length < 64) return;
    this.blocks = Array.from({ length: 32 }, (_, i) => (this.blocks[2 * i] + this.blocks[2 * i + 1]) / 2);
    this.size *= 2;
  }

  /** NaN before the first sample. */
  get mean(): number {
    return this.count > 0 ? this.sum / this.count : NaN;
  }

  /** Standard error of the mean; NaN until there are eight blocks. */
  get error(): number {
    const n = this.blocks.length;
    if (n < 8) return NaN;
    const mean = this.blocks.reduce((s, b) => s + b, 0) / n;
    const variance = this.blocks.reduce((s, b) => s + (b - mean) ** 2, 0) / (n - 1);
    return Math.sqrt(variance / n);
  }

  /** Scatter of the single samples about their mean. */
  get deviation(): number {
    if (this.count < 2) return NaN;
    const mean = this.sum / this.count;
    return Math.sqrt(Math.max(0, this.squares / this.count - mean * mean) * (this.count / (this.count - 1)));
  }
}

/** The length of a wall that the discs' edges can reach: its own length less a radius at each end. */
export function wallLength(gas: Gas, wall: Wall): number {
  const r = gas.n > 0 ? gas.r[0] : 0;
  return (wall === 'left' || wall === 'right' ? gas.height : gas.width) - 2 * r;
}

/** Reads the pressure on each wall of a gas of equal discs from its impulse counters, one sample per call. */
export class WallGauge {
  readonly walls: Record<Wall, RunningMean> = {
    left: new RunningMean(),
    right: new RunningMean(),
    bottom: new RunningMean(),
    top: new RunningMean(),
  };
  /** The average over all four walls. */
  readonly all = new RunningMean();
  private last: Record<Wall, number>;
  private since: number;

  constructor(private gas: Gas) {
    this.last = { ...gas.impulse };
    this.since = gas.t;
  }

  sample(): void {
    const dt = this.gas.t - this.since;
    if (!(dt > 0)) return;
    let total = 0;
    let length = 0;
    for (const wall of WALLS) {
      const impulse = this.gas.impulse[wall] - this.last[wall];
      const reach = wallLength(this.gas, wall);
      this.walls[wall].add(impulse / (dt * reach));
      total += impulse;
      length += reach;
    }
    this.all.add(total / (dt * length));
    this.last = { ...this.gas.impulse };
    this.since = this.gas.t;
  }
}

// ---------------------------------------------------------------------------
// Predicted pressure and its scatter

/** NkT/A: the pressure of a flat ideal gas. */
export function idealPressure(n: number, temperature: number, width: number, height: number): number {
  return (n * temperature) / (width * height);
}

/**
 * The factor by which n discs of radius r press harder than points would in the
 * area their centres can reach. The middle of the box obeys Henderson's equation
 * of state; the discs also crowd against the walls, which thins out the middle,
 * by the amount given by scaled-particle theory. One disc has nothing to bump into.
 */
export function crowding(n: number, width: number, height: number, radius: number): number {
  const room = (width - 2 * radius) * (height - 2 * radius);
  if (n <= 1 || !(radius > 0)) return 1;
  const disc = Math.PI * radius * radius;
  const shortfall = (eta: number) =>
    (eta / disc) * (width * height - (2 * (width + height) * radius * (1 - eta)) / (1 + eta)) - n;
  const eta = findRoot(shortfall, 0, 0.9, 1e-12);
  const factor = ((eta / disc) * hardDiscCompressibility(eta) * room) / n;
  return 1 + ((factor - 1) * (n - 1)) / n;
}

/** Pressure of n hard discs, allowing for the room they take up from each other and at the walls. */
export function hardDiscPressure(n: number, temperature: number, width: number, height: number, radius: number): number {
  const room = (width - 2 * radius) * (height - 2 * radius);
  return ((n * temperature) / room) * crowding(n, width, height, radius);
}

/** The window over which a force is averaged when its scatter is measured, as a fraction of W/√(kT/m). */
export const SCATTER_WINDOW = 0.25;

/**
 * Relative scatter (standard deviation ÷ mean) of the force on one wall averaged
 * over the window above. Hits arrive at random at the rate N√(kT/m)/(√(2π)W), and
 * the kicks have ⟨J²⟩/⟨J⟩² = 4/π, so the squared scatter is 4/π per hit; the −1 is
 * because a disc that has hit cannot hit again in so short a time.
 */
export function forceScatter(n: number, crowd = 1): number {
  const hitsPerDisc = (SCATTER_WINDOW * crowd) / Math.sqrt(2 * Math.PI);
  return Math.sqrt((4 / Math.PI / hitsPerDisc - 1) / Math.max(1, n));
}

/** One disc crossing between walls a distance L apart at speed v: the kick, the hits per second and the average force. */
export function oneDiscForce(mass: number, speed: number, length: number): { kick: number; rate: number; force: number } {
  const kick = 2 * mass * speed;
  const rate = speed / (2 * length);
  return { kick, rate, force: kick * rate };
}

export interface PressureRun {
  gas: Gas;
  gauge: WallGauge;
  settleUntil: number;
  finishAt: number;
}

/** A pressure measurement to be advanced in slices: settle, then average over all four walls. */
export function createPressureRun(
  { n, width, temperature, radius, seed }: { n: number; width: number; temperature: number; radius: number; seed: number },
  settle = 1,
  measure = 20,
): PressureRun {
  const gas = createGas({ n, width, height: 1, radius, temperature, seed });
  // The same number of box crossings whatever the temperature.
  const unit = 1 / Math.sqrt(temperature);
  return { gas, gauge: new WallGauge(gas), settleUntil: settle * unit, finishAt: (settle + measure) * unit };
}

/** Advance a run by a short slice. Returns true when the measurement is complete. */
export function advancePressureRun(run: PressureRun): boolean {
  const { gas } = run;
  const slice = 0.05 / Math.sqrt(temperatureOf(gas));
  stepGas(gas, slice);
  if (gas.t < run.settleUntil) run.gauge = new WallGauge(gas);
  else run.gauge.sample();
  return gas.t >= run.finishAt;
}

// ---------------------------------------------------------------------------
// The distribution of velocities

/** Density of one component of velocity: a Gaussian of variance kT/m. `s2` is kT/m. */
export function componentDensity(v: number, s2: number): number {
  return Math.exp(-(v * v) / (2 * s2)) / Math.sqrt(2 * Math.PI * s2);
}

/** Density of speeds in a flat gas, with `s2` = kT/m. */
export function speedDensity2D(v: number, s2: number): number {
  return v <= 0 ? 0 : (v / s2) * Math.exp(-(v * v) / (2 * s2));
}

/** Maxwell's density of speeds in three dimensions, with `s2` = kT/m. */
export function speedDensity3D(v: number, s2: number): number {
  return v <= 0 ? 0 : Math.sqrt(2 / Math.PI) * (v * v) * s2 ** -1.5 * Math.exp(-(v * v) / (2 * s2));
}

export interface Speeds {
  mostLikely: number;
  mean: number;
  rms: number;
}

export function speeds2D(s2: number): Speeds {
  return { mostLikely: Math.sqrt(s2), mean: Math.sqrt((Math.PI * s2) / 2), rms: Math.sqrt(2 * s2) };
}

export function speeds3D(s2: number): Speeds {
  return { mostLikely: Math.sqrt(2 * s2), mean: Math.sqrt((8 * s2) / Math.PI), rms: Math.sqrt(3 * s2) };
}

/** erfc(x)·e^(x²) for x ≥ 0, from its integral representation. */
function scaledErfc(x: number): number {
  const top = 12 / (1 + x);
  const n = 240;
  const h = top / n;
  let s = 1 + Math.exp(-top * top - 2 * x * top);
  for (let i = 1; i < n; i++) {
    const t = i * h;
    s += (i % 2 ? 4 : 2) * Math.exp(-t * t - 2 * x * t);
  }
  return (2 / Math.sqrt(Math.PI)) * ((s * h) / 3);
}

/** Base-ten logarithm of the fraction of molecules (3D) faster than v; finite however far out the tail. */
export function logFractionFaster(v: number, s2: number): number {
  if (v <= 0) return 0;
  const x = v / Math.sqrt(2 * s2);
  return (-x * x + Math.log(scaledErfc(x) + (2 * x) / Math.sqrt(Math.PI))) * Math.LOG10E;
}

/** Fraction of molecules (3D) faster than v. */
export function fractionFaster(v: number, s2: number): number {
  return Math.min(1, 10 ** logFractionFaster(v, s2));
}

/** Counts in equal bins over [lo, hi); values beyond either end go into the end bins. */
export function histogram(values: ArrayLike<number>, count: number, lo: number, hi: number, bins: number): Float64Array {
  const out = new Float64Array(bins);
  for (let i = 0; i < count; i++) {
    const b = Math.floor(((values[i] - lo) / (hi - lo)) * bins);
    out[Math.min(bins - 1, Math.max(0, b))]++;
  }
  return out;
}

/** The speeds of all the discs. */
export function speedsOf(gas: Gas): Float64Array {
  const out = new Float64Array(gas.n);
  for (let i = 0; i < gas.n; i++) out[i] = Math.hypot(gas.vx[i], gas.vy[i]);
  return out;
}

/** ⟨v⁴⟩/⟨v²⟩²: 1 for equal speeds, 2 for the flat Maxwell distribution. */
export function speedSpread(gas: Gas): number {
  let second = 0;
  let fourth = 0;
  for (let i = 0; i < gas.n; i++) {
    const v2 = gas.vx[i] ** 2 + gas.vy[i] ** 2;
    second += v2;
    fourth += v2 * v2;
  }
  return second > 0 ? (fourth * gas.n) / (second * second) : 1;
}

/** Cells for Boltzmann's H: rings of equal area in the plane of velocities, each cut into four quarters. */
const H_RINGS = 9;
const H_RING = 0.7;
const H_QUARTERS = 4;
const H_CELL = H_RING / H_QUARTERS;

/**
 * Boltzmann's H = Σ f ln f × (cell area): how the velocities are spread over cells
 * of equal area, in units where the area of a ring is the spread of energies in
 * it, as multiples of kT. The outermost ring also collects everything beyond it.
 * In the limit of small cells and a large crowd Maxwell's distribution has the least H
 * of any with the same energy, −1; with these cells its value is −1.015.
 */
export function boltzmannH(gas: Gas, temperature: number): number {
  const counts = new Float64Array(H_RINGS * H_QUARTERS);
  for (let i = 0; i < gas.n; i++) {
    const u = (0.5 * gas.m[i] * (gas.vx[i] ** 2 + gas.vy[i] ** 2)) / temperature;
    const ring = Math.min(H_RINGS - 1, Math.floor(u / H_RING));
    // Quarters centred on the axes, so a crowd moving straight along one is not split.
    const turn = Math.atan2(gas.vy[i], gas.vx[i]) / (2 * Math.PI) + 1 + 0.5 / H_QUARTERS;
    counts[ring * H_QUARTERS + (Math.floor(turn * H_QUARTERS) % H_QUARTERS)]++;
  }
  let h = 0;
  for (const c of counts) if (c > 0) h += (c / gas.n) * Math.log(c / gas.n / H_CELL);
  return h;
}

/** H of Maxwell's distribution in the same cells, and the average H of n discs drawn from it, which few discs make larger. */
export function equilibriumH(n: number): { ideal: number; expected: number } {
  let ideal = 0;
  let expected = 0;
  for (let ring = 0; ring < H_RINGS; ring++) {
    const inner = Math.exp(-ring * H_RING);
    const outer = ring === H_RINGS - 1 ? 0 : Math.exp(-(ring + 1) * H_RING);
    const p = (inner - outer) / H_QUARTERS;
    ideal += H_QUARTERS * p * Math.log(p / H_CELL);
    // The exact mean of (c/n) ln(c/n) over the binomial counts c.
    let logTerm = n * Math.log(1 - p);
    for (let c = 1; c <= n; c++) {
      logTerm += Math.log((n - c + 1) / c) + Math.log(p) - Math.log(1 - p);
      expected += H_QUARTERS * Math.exp(logTerm) * (c / n) * Math.log(c / n / H_CELL);
    }
  }
  return { ideal, expected };
}

export type Start = 'equal' | 'two' | 'right' | 'one';

/** Replace the velocities by one of four far-from-equilibrium starts, all with total energy N·T. */
export function setStart(gas: Gas, start: Start, temperature: number): void {
  const { n, vx, vy, m, rng } = gas;
  let chosen = 0;
  for (let i = 1; i < n; i++) {
    const d = Math.hypot(gas.x[i] - gas.width / 2, gas.y[i] - gas.height / 2);
    if (d < Math.hypot(gas.x[chosen] - gas.width / 2, gas.y[chosen] - gas.height / 2)) chosen = i;
  }
  const direction = 2 * Math.PI * rng.uniform();
  for (let i = 0; i < n; i++) {
    const thermal = Math.sqrt((2 * temperature) / m[i]);
    let speed = thermal;
    let angle = 2 * Math.PI * rng.uniform();
    if (start === 'two') {
      // Speeds in the ratio 3 : 1, half of each; the odd disc out, if any, has the middle energy.
      if (i < 2 * Math.floor(n / 2)) speed = thermal * Math.sqrt(0.2) * (i % 2 === 0 ? 1 : 3);
    } else if (start === 'right') {
      angle = 0;
    } else if (start === 'one') {
      speed = i === chosen ? thermal * Math.sqrt(n) : 0;
      angle = direction;
    }
    vx[i] = speed * Math.cos(angle);
    vy[i] = speed * Math.sin(angle);
  }
}

/** Multiply every speed by a factor: an instant change of temperature. */
export function scaleVelocities(gas: Gas, factor: number): void {
  for (let i = 0; i < gas.n; i++) {
    gas.vx[i] *= factor;
    gas.vy[i] *= factor;
  }
}

/** Add an amount of heat by speeding every disc up in proportion. Never takes out more than there is. */
export function addHeat(gas: Gas, heat: number): void {
  const energy = kineticEnergy(gas);
  if (energy > 0) scaleVelocities(gas, Math.sqrt(Math.max(0, 1 + heat / energy)));
}

/** Root-mean-square speed of the discs a test picks out. */
export function rmsSpeed(gas: Gas, pick: (i: number) => boolean): number {
  let sum = 0;
  let count = 0;
  for (let i = 0; i < gas.n; i++) {
    if (!pick(i)) continue;
    sum += gas.vx[i] ** 2 + gas.vy[i] ** 2;
    count++;
  }
  return count > 0 ? Math.sqrt(sum / count) : 0;
}

// ---------------------------------------------------------------------------
// Two bodies of gas in contact

/** How two bodies of gas are kept apart. */
export type Contact = 'insulated' | 'conducting' | 'open';

/**
 * Two chambers of gas side by side, with a wall of atoms between them. Each atom
 * is a disc shut in a small cage of its own, so it can jiggle but not leave; gas
 * discs of either side bounce off it, and so pass energy through the wall.
 * Every bounce, off an atom or of an atom off its cage, is elastic, so the total
 * energy is conserved to rounding. With an insulating jacket on, the gas does
 * not reach the atoms. Open, the wall is gone and the gases mix.
 *
 * In the joined gas `kind` is 0 for the first body, 1 for the second, 2 for the wall.
 */
export interface ContactRig {
  gas: Gas;
  nA: number;
  nB: number;
  nWall: number;
  contact: Contact;
  /** Where the first chamber ends, and the second begins. */
  from: number;
  to: number;
  homeY: Float64Array;
}

const ATOMS_PER_HEIGHT = 16;
const ATOM_RADIUS = 0.027;
const CAGE_X = 0.012;
const CAGE_Y = 0.003;
/** Thickness of the insulating jacket over each face of the wall. */
const JACKET = 0.006;
export const WALL_THICKNESS = 2 * (ATOM_RADIUS + CAGE_X);

/** Put two gases of unit height side by side with a wall of atoms between. The gases themselves are not changed. */
export function joinBodies(a: Gas, b: Gas, contact: Contact, wallMass: number): ContactRig {
  const nWall = ATOMS_PER_HEIGHT;
  const n = a.n + b.n + nWall;
  const from = a.width;
  const to = a.width + WALL_THICKNESS;
  const gas: Gas = {
    ...a,
    n,
    x: new Float64Array(n),
    y: new Float64Array(n),
    vx: new Float64Array(n),
    vy: new Float64Array(n),
    r: new Float64Array(n),
    m: new Float64Array(n),
    kind: new Uint8Array(n),
    width: to + b.width,
    piston: { v: 0, mass: Infinity, force: 0, drag: 0, min: 0, max: Infinity },
    partition: null,
    bath: { left: a.bath.left, right: b.bath.right },
    t: 0,
    impulse: { left: 0, right: 0, bottom: 0, top: 0 },
    heat: { left: 0, right: 0, bottom: 0, top: 0 },
    work: 0,
    dissipated: 0,
    collisions: 0,
  };
  const copy = (source: Gas, at: number, shift: number, kind: number) => {
    for (let i = 0; i < source.n; i++) {
      gas.x[at + i] = source.x[i] + shift;
      gas.y[at + i] = source.y[i];
      gas.vx[at + i] = source.vx[i];
      gas.vy[at + i] = source.vy[i];
      gas.r[at + i] = source.r[i];
      gas.m[at + i] = source.m[i];
      gas.kind[at + i] = kind;
    }
  };
  copy(a, 0, 0, 0);
  copy(b, a.n, to, 1);
  // The atoms start with exactly the average energy per disc of the two gases, so they do not shift the prediction.
  const energy = kineticEnergy(a) + kineticEnergy(b);
  const mean = a.n + b.n > 0 ? energy / (a.n + b.n) : 0;
  const homeY = new Float64Array(nWall);
  for (let k = 0; k < nWall; k++) {
    const i = a.n + b.n + k;
    homeY[k] = ((k + 0.5) / nWall) * a.height;
    const angle = 2 * Math.PI * a.rng.uniform();
    const speed = Math.sqrt((2 * mean) / wallMass);
    gas.x[i] = (from + to) / 2;
    gas.y[i] = homeY[k];
    gas.vx[i] = speed * Math.cos(angle);
    gas.vy[i] = speed * Math.sin(angle);
    gas.r[i] = ATOM_RADIUS;
    gas.m[i] = wallMass;
    gas.kind[i] = 2;
  }
  return { gas, nA: a.n, nB: b.n, nWall, contact, from, to, homeY };
}

export interface BodyOptions {
  n: number;
  mass: number;
  radius: number;
  temperature: number;
  width: number;
}

/** Two fresh bodies of gas with a wall between them. */
export function createContactRig(a: BodyOptions, b: BodyOptions, contact: Contact, seed: number, wallMass = 2): ContactRig {
  return joinBodies(
    createGas({ ...a, height: 1, seed }),
    createGas({ ...b, height: 1, seed: seed + 1 }),
    contact,
    wallMass,
  );
}

/** Take the wall away. Its atoms leave with whatever energy they had. */
export function removeWall(rig: ContactRig): void {
  rig.contact = 'open';
  rig.gas.n = rig.nA + rig.nB;
  rig.nWall = 0;
}

/** Copy the two bodies' motions back out of a rig into the gases it was made from. */
export function separateBodies(rig: ContactRig, a: Gas, b: Gas): void {
  const { gas, nA, to } = rig;
  const copy = (target: Gas, at: number, shift: number) => {
    for (let i = 0; i < target.n; i++) {
      // A disc caught in a crevice of the wall is put back just inside its own box.
      target.x[i] = Math.min(target.width - target.r[i], Math.max(target.r[i], gas.x[at + i] - shift));
      target.y[i] = gas.y[at + i];
      target.vx[i] = gas.vx[at + i];
      target.vy[i] = gas.vy[at + i];
    }
  };
  copy(a, 0, 0);
  copy(b, nA, to);
}

/** Advance the rig by dt in short steps, reflecting wall atoms off their cages after each. */
export function stepContact(rig: ContactRig, dt: number): void {
  const { gas } = rig;
  let remaining = dt;
  while (remaining > 1e-15 * (1 + dt)) {
    let fastest = 1e-9;
    let smallest = ATOM_RADIUS;
    for (let i = 0; i < gas.n; i++) {
      const s = Math.hypot(gas.vx[i], gas.vy[i]);
      if (s > fastest) fastest = s;
      if (gas.r[i] < smallest) smallest = gas.r[i];
    }
    const h = Math.min(remaining, (0.24 * smallest) / fastest);
    stepGas(gas, h);
    if (rig.contact !== 'open') confine(rig);
    remaining -= h;
  }
}

function confine(rig: ContactRig): void {
  const { gas, nA, nB, nWall, from, to, homeY, contact } = rig;
  const { x, y, vx, vy, r } = gas;
  const middle = (from + to) / 2;
  // The furthest a gas disc may go: the jacket when insulated, and otherwise the mid-plane,
  // which it hardly ever reaches because the atoms stand too close together.
  for (let i = 0; i < nA; i++) {
    const limit = contact === 'insulated' ? from - JACKET - r[i] : middle;
    if (x[i] > limit && vx[i] > 0) {
      vx[i] = -vx[i];
      x[i] = 2 * limit - x[i];
    }
  }
  for (let i = nA; i < nA + nB; i++) {
    const limit = contact === 'insulated' ? to + JACKET + r[i] : middle;
    if (x[i] < limit && vx[i] < 0) {
      vx[i] = -vx[i];
      x[i] = 2 * limit - x[i];
    }
  }
  for (let k = 0; k < nWall; k++) {
    const i = nA + nB + k;
    const dx = x[i] - middle;
    if (Math.abs(dx) > CAGE_X && dx * vx[i] > 0) {
      vx[i] = -vx[i];
      x[i] = middle + Math.sign(dx) * (2 * CAGE_X - Math.abs(dx));
    }
    const dy = y[i] - homeY[k];
    if (Math.abs(dy) > CAGE_Y && dy * vy[i] > 0) {
      vy[i] = -vy[i];
      y[i] = homeY[k] + Math.sign(dy) * (2 * CAGE_Y - Math.abs(dy));
    }
  }
}

/** The temperature two bodies settle at: their energies shared equally among all the discs. */
export function sharedTemperature(nA: number, tA: number, nB: number, tB: number): number {
  return nA + nB > 0 ? (nA * tA + nB * tB) / (nA + nB) : 0;
}

// ---------------------------------------------------------------------------
// Real gases (3D, SI)

export interface RealGas {
  id: string;
  name: string;
  formula: string;
  /** Mass of one molecule, kg. */
  mass: number;
  /** Diameter for collisions, m, from the measured viscosity; good to about a tenth. */
  diameter: number;
  /** Ratio of heat capacities at room temperature, for the speed of sound. */
  gamma: number;
}

const real = (id: string, name: string, formula: string, daltons: number, nanometres: number, gamma: number): RealGas => ({
  id,
  name,
  formula,
  mass: daltons * DALTON,
  diameter: nanometres * 1e-9,
  gamma,
});

export const REAL_GASES: readonly RealGas[] = [
  real('h2', 'Hydrogen', 'H₂', 2.016, 0.27, 1.405),
  real('he', 'Helium', 'He', 4.0026, 0.22, 5 / 3),
  real('n2', 'Nitrogen', 'N₂', 28.014, 0.37, 1.4),
  real('ar', 'Argon', 'Ar', 39.948, 0.36, 5 / 3),
  real('co2', 'Carbon dioxide', 'CO₂', 44.009, 0.46, 1.29),
  real('xe', 'Xenon', 'Xe', 131.293, 0.49, 5 / 3),
];

/** The gas with this id, or nitrogen. */
export function realGas(id: string): RealGas {
  return REAL_GASES.find((g) => g.id === id) ?? REAL_GASES[2];
}

/** kT/m for a molecule of the given mass, m²/s². */
export function thermalSquare(temperature: number, mass: number): number {
  return (K_B * temperature) / mass;
}

/** Speed of sound √(γkT/m), m/s. */
export function soundSpeed(gas: RealGas, temperature: number): number {
  return Math.sqrt(gas.gamma * thermalSquare(temperature, gas.mass));
}

/** Average distance between collisions, kT/(√2 π d² P), m. */
export function meanFreePath(temperature: number, pressure: number, diameter: number): number {
  return (K_B * temperature) / (Math.SQRT2 * Math.PI * diameter * diameter * pressure);
}

/** Collisions each molecule has in a second: mean speed over mean free path. */
export function collisionRate(gas: RealGas, temperature: number, pressure = ATM): number {
  return speeds3D(thermalSquare(temperature, gas.mass)).mean / meanFreePath(temperature, pressure, gas.diameter);
}

/** Molecules striking each square metre of wall in a second: P/√(2πmkT). */
export function wallFlux(gas: RealGas, temperature: number, pressure = ATM): number {
  return pressure / Math.sqrt(2 * Math.PI * gas.mass * K_B * temperature);
}

const GRAVITY = 6.6743e-11;
const EARTH_MASS = 5.9722e24;
const EARTH_RADIUS = 6.371e6;

/** Escape speed from a height above the Earth's surface, m/s. */
export function escapeSpeed(height: number): number {
  return Math.sqrt((2 * GRAVITY * EARTH_MASS) / (EARTH_RADIUS + height));
}

/** Volume of one mole of ideal gas, m³. */
export function molarVolume(temperature: number, pressure = ATM): number {
  return (K_B * 6.02214076e23 * temperature) / pressure;
}

/** High in the atmosphere hydrogen is mostly single atoms. Mass of one, kg. */
export const HYDROGEN_ATOM_MASS = 1.008 * DALTON;

/**
 * The first law of thermodynamics, for the Heat and Work lesson.
 *
 * Three kinds of thing live here:
 *  - experiments on the simulated flat gas of `gas.ts` (k = 1): a piston moved
 *    at a set speed, the energy account, a heating run, and the predictions for
 *    a piston moved slowly, with or without an allowance for the discs' size;
 *  - a gas of rigid dumbbells in the plane, which can spin as well as fly;
 *  - formulas in real units for one mole of ideal gas (pressure in kPa, volume
 *    in litres, so that their product is in joules), for sound and rising air,
 *    for the warming of water, and for mixing and stirring.
 *
 * Signs: in an `EnergyAccount` of the simulated gas `work` is work done ON the gas.
 * In a `PathAccount` `workBy` is work done BY the gas, the area under its path.
 */

import { makeRng, integrate } from '@/lib/mechanics/numerics';
import { R_GAS } from './constants';
import { WALLS, createGas, hardDiscCompressibility, kineticEnergy, resetCounters, stepGas, temperatureOf, type Gas } from './gas';

// ---------------------------------------------------------------------------
// The simulated gas and its piston
// ---------------------------------------------------------------------------

/** Speed at which a molecule of speed v towards a wall leaves it, if the wall comes to meet it at u (negative: retreats). Null if it never reaches the wall. */
export function reboundSpeed(v: number, u: number): number | null {
  return v + u > 0 ? v + 2 * u : null;
}

/** Move the piston towards `target` at no more than `speed` for a time dt, then let it rest there for whatever time is left. */
export function drivePiston(gas: Gas, target: number, speed: number, dt: number): void {
  const gap = target - gas.width;
  let left = dt;
  if (Math.abs(gap) > 1e-12 && speed > 0) {
    const moving = Math.min(dt, Math.abs(gap) / speed);
    gas.piston.v = Math.sign(gap) * speed;
    stepGas(gas, moving);
    left -= moving;
    gas.piston.v = 0;
    if (left > 0) gas.width = target;
  }
  if (left > 0) stepGas(gas, left);
}

export interface EnergyAccount {
  /** Change in the gas's energy since it was `start`. */
  change: number;
  /** Heat given to the gas by its heat baths. */
  heat: number;
  /** Work done on the gas by the piston. */
  work: number;
  /** change − heat − work, which the first law says is zero. */
  residual: number;
}

export function heatIn(gas: Gas): number {
  return WALLS.reduce((sum, wall) => sum + gas.heat[wall], 0);
}

/** The account since the counters were reset, when the gas had energy `start`. */
export function energyAccount(gas: Gas, start: number): EnergyAccount {
  const change = kineticEnergy(gas) - start;
  const heat = heatIn(gas);
  const work = -gas.work;
  return { change, heat, work, residual: change - heat - work };
}

/** The gas whose slow behaviour is predicted: n discs of a given radius in a box of given height. A radius of 0 is the ideal gas. */
export interface DiscGas {
  n: number;
  radius: number;
  height: number;
}

/** Average force of the gas on the piston at width w and temperature T. The discs' centres have the box less a radius on each side. */
export function pistonForce({ n, radius, height }: DiscGas, width: number, temperature: number): number {
  const w = width - 2 * radius;
  const packing = (n * Math.PI * radius * radius) / (w * (height - 2 * radius));
  return (n * temperature * hardDiscCompressibility(packing)) / w;
}

/** ∫ force/(nT) over the width from w1 to w0: the number that governs slow moves from w0 to w1. For an ideal gas it is ln(w0/w1). */
function squeeze(gas: DiscGas, w0: number, w1: number): number {
  return integrate((w) => pistonForce(gas, w, 1) / gas.n, w1, w0, 60);
}

/** Temperature after a slow move with insulated walls. For an ideal flat gas, T × width stays constant. */
export function slowAdiabatTemperature(gas: DiscGas, t0: number, w0: number, w1: number): number {
  return t0 * Math.exp(squeeze(gas, w0, w1));
}

/** Work done on the gas in a slow move with insulated walls. */
export function slowAdiabatWork(gas: DiscGas, t0: number, w0: number, w1: number): number {
  return gas.n * (slowAdiabatTemperature(gas, t0, w0, w1) - t0);
}

/** Work done on the gas in a slow move with every wall kept at temperature T. */
export function slowIsothermWork(gas: DiscGas, temperature: number, w0: number, w1: number): number {
  return gas.n * temperature * squeeze(gas, w0, w1);
}

// ---------------------------------------------------------------------------
// Heating at constant area and at constant pressure
// ---------------------------------------------------------------------------

const RUN = { from: 1, to: 2.4, settle: 4, ramp: 16, hold: 6, width: 0.6 };
/** Simulated time one heating run takes. */
export const RUN_TIME = RUN.settle + RUN.ramp + RUN.hold;

export interface HeatingRun {
  gas: Gas;
  constantPressure: boolean;
  /** Time since the run began. */
  t: number;
  /** Averages over the settling and the holding stretches. */
  first: { time: number; temperature: number; heat: number };
  last: { time: number; temperature: number; heat: number };
  done: boolean;
}

/** A flat gas to be warmed by its floor and sides, with the piston locked or free to rise under a fixed force. */
export function createHeatingRun(constantPressure: boolean, seed: number, n = 150): HeatingRun {
  const radius = 0.008;
  const gas = createGas({ n, width: RUN.width, height: 1, radius, temperature: RUN.from, seed });
  gas.bath = { left: RUN.from, bottom: RUN.from, top: RUN.from };
  if (constantPressure) {
    const force = pistonForce({ n, radius, height: 1 }, RUN.width, RUN.from);
    gas.piston = { v: 0, mass: 40, force: -force, drag: 3, min: 0.25, max: 2.6 };
  }
  const none = () => ({ time: 0, temperature: 0, heat: 0 });
  return { gas, constantPressure, t: 0, first: none(), last: none(), done: false };
}

/** The temperature the heater is set to at time t of a run. */
export function heaterTemperature(t: number): number {
  return RUN.from + (RUN.to - RUN.from) * Math.min(1, Math.max(0, (t - RUN.settle) / RUN.ramp));
}

export function stepHeatingRun(run: HeatingRun, dt: number): void {
  let left = dt;
  while (left > 1e-12 && !run.done) {
    const h = Math.min(0.02, left, RUN_TIME - run.t);
    const T = heaterTemperature(run.t);
    run.gas.bath = { left: T, bottom: T, top: T };
    stepGas(run.gas, h);
    run.t += h;
    left -= h;
    const part = run.t <= RUN.settle ? run.first : run.t > RUN_TIME - RUN.hold + 1 ? run.last : null;
    if (part) {
      part.time += h;
      part.temperature += temperatureOf(run.gas) * h;
      part.heat += heatIn(run.gas) * h;
    }
    if (run.t >= RUN_TIME - 1e-9) run.done = true;
  }
}

/** Heat taken in per disc per unit rise of temperature, from the averages at the two ends. NaN until there is something to divide. */
export function measuredCapacity(run: HeatingRun): number {
  if (!(run.first.time > 0 && run.last.time > 0)) return NaN;
  const rise = run.last.temperature / run.last.time - run.first.temperature / run.first.time;
  return (run.last.heat / run.last.time - run.first.heat / run.first.time) / (run.gas.n * rise);
}

// ---------------------------------------------------------------------------
// Dumbbells: molecules that can spin
// ---------------------------------------------------------------------------

/**
 * Rigid dumbbells of unit mass in a square box of side 1: two discs a distance
 * `length` apart with all the mass at their centres. Collisions are smooth and
 * elastic, so energy is conserved to rounding.
 */
export interface Dumbbells {
  n: number;
  x: Float64Array;
  y: Float64Array;
  angle: Float64Array;
  vx: Float64Array;
  vy: Float64Array;
  spin: Float64Array;
  length: number;
  radius: number;
  /** Moment of inertia of one dumbbell. */
  inertia: number;
  t: number;
  collisions: number;
}

/** Dumbbells flying but not yet spinning: all their energy, `temperature` each, starts as straight-line motion. */
export function createDumbbells(n: number, temperature: number, seed: number, length = 0.035, radius = 0.012): Dumbbells {
  const rng = makeRng(seed);
  const d: Dumbbells = {
    n,
    x: new Float64Array(n),
    y: new Float64Array(n),
    angle: new Float64Array(n),
    vx: new Float64Array(n),
    vy: new Float64Array(n),
    spin: new Float64Array(n),
    length,
    radius,
    inertia: (length * length) / 4,
    t: 0,
    collisions: 0,
  };
  const columns = Math.ceil(Math.sqrt(n));
  if (1 / columns < length + 2 * radius) throw new Error('The dumbbells do not fit in the box');
  let energy = 0;
  for (let i = 0; i < n; i++) {
    d.x[i] = ((i % columns) + 0.5) / columns;
    d.y[i] = (Math.floor(i / columns) + 0.5) / columns;
    d.angle[i] = 2 * Math.PI * rng.uniform();
    d.vx[i] = rng.gaussian();
    d.vy[i] = rng.gaussian();
    energy += 0.5 * (d.vx[i] ** 2 + d.vy[i] ** 2);
  }
  const scale = Math.sqrt((temperature * n) / energy);
  for (let i = 0; i < n; i++) {
    d.vx[i] *= scale;
    d.vy[i] *= scale;
  }
  return d;
}

/** Average energy per dumbbell in each way of moving: across, up and down, and spinning. */
export function dumbbellEnergies(d: Dumbbells): { across: number; up: number; spin: number; total: number } {
  let across = 0;
  let up = 0;
  let spin = 0;
  for (let i = 0; i < d.n; i++) {
    across += 0.5 * d.vx[i] ** 2;
    up += 0.5 * d.vy[i] ** 2;
    spin += 0.5 * d.inertia * d.spin[i] ** 2;
  }
  return { across: across / d.n, up: up / d.n, spin: spin / d.n, total: (across + up + spin) / d.n };
}

/** Give energy to the straight-line motion only, `perMolecule` each on average. */
export function heatFlight(vx: Float64Array, vy: Float64Array, n: number, perMolecule: number): void {
  let energy = 0;
  for (let i = 0; i < n; i++) energy += 0.5 * (vx[i] ** 2 + vy[i] ** 2);
  const factor = Math.sqrt(1 + (perMolecule * n) / energy);
  for (let i = 0; i < n; i++) {
    vx[i] *= factor;
    vy[i] *= factor;
  }
}

export function stepDumbbells(d: Dumbbells, dt: number): void {
  let left = dt;
  while (left > 1e-15) {
    let fastest = 1e-9;
    for (let i = 0; i < d.n; i++) {
      const s = Math.hypot(d.vx[i], d.vy[i]) + (Math.abs(d.spin[i]) * d.length) / 2;
      if (s > fastest) fastest = s;
    }
    const h = Math.min(left, (0.2 * d.radius) / fastest);
    for (let i = 0; i < d.n; i++) {
      d.x[i] += d.vx[i] * h;
      d.y[i] += d.vy[i] * h;
      d.angle[i] += d.spin[i] * h;
    }
    meetBox(d);
    meetEachOther(d);
    d.t += h;
    left -= h;
  }
}

/** Bounce every end of every dumbbell off the four walls. */
function meetBox(d: Dumbbells): void {
  const { n, x, y, angle, vx, vy, spin, length, radius, inertia } = d;
  for (let i = 0; i < n; i++) {
    for (let end = -1; end <= 1; end += 2) {
      const ox = (end * length * Math.cos(angle[i])) / 2;
      const oy = (end * length * Math.sin(angle[i])) / 2;
      const px = x[i] + ox;
      const py = y[i] + oy;
      // The end moves at (vx − spin·oy, vy + spin·ox); a wall's normal n gives it an impulse along n.
      if ((px < radius && vx[i] - spin[i] * oy < 0) || (px > 1 - radius && vx[i] - spin[i] * oy > 0)) {
        const push = (-2 * (vx[i] - spin[i] * oy)) / (1 + (oy * oy) / inertia);
        vx[i] += push;
        spin[i] -= (push * oy) / inertia;
      }
      if ((py < radius && vy[i] + spin[i] * ox < 0) || (py > 1 - radius && vy[i] + spin[i] * ox > 0)) {
        const push = (-2 * (vy[i] + spin[i] * ox)) / (1 + (ox * ox) / inertia);
        vy[i] += push;
        spin[i] += (push * ox) / inertia;
      }
    }
  }
}

function meetEachOther(d: Dumbbells): void {
  const { n, x, y, length, radius } = d;
  const reach = length + 2 * radius;
  const cells = Math.max(1, Math.floor(1 / reach));
  const head = new Int32Array(cells * cells).fill(-1);
  const next = new Int32Array(n);
  const index = (v: number) => Math.min(cells - 1, Math.max(0, Math.floor(v * cells)));
  for (let i = 0; i < n; i++) {
    const c = index(y[i]) * cells + index(x[i]);
    next[i] = head[c];
    head[c] = i;
  }
  for (let i = 0; i < n; i++) {
    const cx = index(x[i]);
    const cy = index(y[i]);
    for (let gy = Math.max(0, cy - 1); gy <= Math.min(cells - 1, cy + 1); gy++) {
      for (let gx = Math.max(0, cx - 1); gx <= Math.min(cells - 1, cx + 1); gx++) {
        for (let j = head[gy * cells + gx]; j !== -1; j = next[j]) {
          if (j > i && (x[j] - x[i]) ** 2 + (y[j] - y[i]) ** 2 < reach * reach) bounceEnds(d, i, j);
        }
      }
    }
  }
}

/** Bounce any touching, closing ends of dumbbells i and j. */
function bounceEnds(d: Dumbbells, i: number, j: number): void {
  const { x, y, angle, vx, vy, spin, length, radius, inertia } = d;
  for (let a = -1; a <= 1; a += 2) {
    const ax = (a * length * Math.cos(angle[i])) / 2;
    const ay = (a * length * Math.sin(angle[i])) / 2;
    for (let b = -1; b <= 1; b += 2) {
      const bx = (b * length * Math.cos(angle[j])) / 2;
      const by = (b * length * Math.sin(angle[j])) / 2;
      const dx = x[j] + bx - x[i] - ax;
      const dy = y[j] + by - y[i] - ay;
      const distance = Math.hypot(dx, dy);
      if (distance >= 2 * radius || distance === 0) continue;
      const nx = dx / distance;
      const ny = dy / distance;
      const closing =
        (vx[j] - spin[j] * by - vx[i] + spin[i] * ay) * nx + (vy[j] + spin[j] * bx - vy[i] - spin[i] * ax) * ny;
      if (closing >= 0) continue;
      const ai = ax * ny - ay * nx;
      const bj = bx * ny - by * nx;
      const push = (-2 * closing) / (2 + (ai * ai + bj * bj) / inertia);
      vx[i] -= push * nx;
      vy[i] -= push * ny;
      spin[i] -= (push * ai) / inertia;
      vx[j] += push * nx;
      vy[j] += push * ny;
      spin[j] += (push * bj) / inertia;
      d.collisions++;
    }
  }
}

// ---------------------------------------------------------------------------
// One mole of ideal gas: kPa, litres, kelvin, joules
// ---------------------------------------------------------------------------

export interface State {
  /** Volume, litres. */
  V: number;
  /** Pressure, kPa. */
  P: number;
}

export type Leg = 'isotherm' | 'adiabat' | 'isobar' | 'isochore' | 'straight';

export const gammaOf = (f: number): number => 1 + 2 / f;
export const temperature = ({ V, P }: State): number => (P * V) / R_GAS;
/** Internal energy, J, of a mole with f degrees of freedom: ½fRT. */
export const internalEnergy = ({ V, P }: State, f: number): number => (f / 2) * P * V;

/** Pressure on the isotherm or adiabat through `from`, at volume V. */
export function curvePressure(kind: 'isotherm' | 'adiabat', from: State, V: number, f: number): number {
  return from.P * (from.V / V) ** (kind === 'isotherm' ? 1 : gammaOf(f));
}

export interface PathAccount {
  /** Work done by the gas, J: the area under the path. */
  workBy: number;
  /** Net heat into the gas, J. */
  heat: number;
  /** Change of internal energy, J. */
  change: number;
  /** Heat taken in and heat given out, each counted positive, J. */
  heatIn: number;
  heatOut: number;
}

/** Closed-form account of one leg. `to` must lie on the leg's curve. */
export function legAccount(kind: Leg, from: State, to: State, f: number): PathAccount {
  const change = internalEnergy(to, f) - internalEnergy(from, f);
  let workBy: number;
  if (kind === 'isotherm') workBy = from.P * from.V * Math.log(to.V / from.V);
  else if (kind === 'adiabat') workBy = -change;
  else workBy = ((from.P + to.P) / 2) * (to.V - from.V);
  const heat = kind === 'adiabat' ? 0 : change + workBy;
  return { workBy, heat, change, heatIn: Math.max(0, heat), heatOut: Math.max(0, -heat) };
}

/** Points along a leg, both ends included. */
export function legPoints(kind: Leg, from: State, to: State, f: number, steps = 80): State[] {
  const points: State[] = [];
  for (let i = 0; i <= steps; i++) {
    const s = i / steps;
    const V = from.V + (to.V - from.V) * s;
    if (kind === 'isotherm' || kind === 'adiabat') points.push({ V, P: curvePressure(kind, from, V, f) });
    else points.push({ V, P: from.P + (to.P - from.P) * s });
  }
  return points;
}

/** Running account of a path drawn as points joined by short straight lines. One entry per point; the first is all zeros. */
export function runningAccount(path: readonly State[], f: number): PathAccount[] {
  const out: PathAccount[] = [{ workBy: 0, heat: 0, change: 0, heatIn: 0, heatOut: 0 }];
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    const last = out[i - 1];
    const dW = ((a.P + b.P) / 2) * (b.V - a.V);
    const dQ = internalEnergy(b, f) - internalEnergy(a, f) + dW;
    out.push({
      workBy: last.workBy + dW,
      heat: last.heat + dQ,
      change: internalEnergy(b, f) - internalEnergy(path[0], f),
      heatIn: last.heatIn + Math.max(0, dQ),
      heatOut: last.heatOut + Math.max(0, -dQ),
    });
  }
  return out;
}

export function pathAccount(path: readonly State[], f: number): PathAccount {
  const running = runningAccount(path, f);
  return running[running.length - 1];
}

export interface Domain {
  V: [number, number];
  P: [number, number];
}

const clampTo = (v: number, [lo, hi]: [number, number]) => Math.min(hi, Math.max(lo, v));

/** Where a leg from `from` ends when the pointer is at `pointer`: on the leg's curve and inside the chart. */
export function legEnd(kind: Leg, from: State, pointer: State, f: number, domain: Domain): State {
  const V = clampTo(pointer.V, domain.V);
  const P = clampTo(pointer.P, domain.P);
  if (kind === 'straight') return { V, P };
  if (kind === 'isobar') return { V, P: from.P };
  if (kind === 'isochore') return { V: from.V, P };
  const power = kind === 'isotherm' ? 1 : gammaOf(f);
  const atPressure = (p: number) => from.V * (from.P / p) ** (1 / power);
  const end = clampTo(V, [Math.max(domain.V[0], atPressure(domain.P[1])), Math.min(domain.V[1], atPressure(domain.P[0]))]);
  return { V: end, P: curvePressure(kind, from, end, f) };
}

// ---------------------------------------------------------------------------
// Sound, rising air, pumps
// ---------------------------------------------------------------------------

/** Molar mass of dry air, kg/mol. */
const AIR_MOLAR_MASS = 0.028965;
/** Standard gravity, m/s². */
export const G_STANDARD = 9.80665;

/** Speed of sound, m/s, in an ideal gas: √(γRT/M). Pass γ = 1 for Newton's isothermal value. */
export function soundSpeed(gamma: number, kelvin: number, molarMass = AIR_MOLAR_MASS): number {
  return Math.sqrt((gamma * R_GAS * kelvin) / molarMass);
}

/** How fast dry air cools as it rises, K per metre: g/c_p. */
export function dryLapseRate(f = 5, molarMass = AIR_MOLAR_MASS): number {
  return G_STANDARD / (((f / 2 + 1) * R_GAS) / molarMass);
}

/** Temperature after a slow insulated squeeze to 1/ratio of the volume. */
export function squeezedTemperature(kelvin: number, ratio: number, f: number): number {
  return kelvin * ratio ** (gammaOf(f) - 1);
}

// ---------------------------------------------------------------------------
// Heat capacities of real things
// ---------------------------------------------------------------------------

export interface RealGas {
  name: string;
  formula: string;
  shape: 'single atom' | 'in a line' | 'bent or branched';
  /** Molar heat capacity at constant volume, 25 °C, low pressure, J/(mol K): the standard-state C_p less R. */
  cv: number;
}

const fromCp = (cp: number) => Number((cp - R_GAS).toFixed(1));

/** Standard-state molar C_p at 298.15 K (the values in the CODATA and NIST–JANAF tables), less R, to one decimal. */
export const REAL_GASES: readonly RealGas[] = [
  { name: 'helium', formula: 'He', shape: 'single atom', cv: fromCp(20.786) },
  { name: 'argon', formula: 'Ar', shape: 'single atom', cv: fromCp(20.786) },
  { name: 'hydrogen', formula: 'H₂', shape: 'in a line', cv: fromCp(28.836) },
  { name: 'nitrogen', formula: 'N₂', shape: 'in a line', cv: fromCp(29.124) },
  { name: 'oxygen', formula: 'O₂', shape: 'in a line', cv: fromCp(29.378) },
  { name: 'carbon dioxide', formula: 'CO₂', shape: 'in a line', cv: fromCp(37.135) },
  { name: 'water vapour', formula: 'H₂O', shape: 'bent or branched', cv: fromCp(33.59) },
  { name: 'methane', formula: 'CH₄', shape: 'bent or branched', cv: fromCp(35.69) },
];

/** Degrees of freedom of a molecule that flies and tumbles but does not flex. */
export function rigidFreedom(shape: RealGas['shape']): number {
  return shape === 'single atom' ? 3 : shape === 'in a line' ? 5 : 6;
}

/** Classical heat capacity at constant volume, J/(mol K): ½R for each degree of freedom. */
export const classicalCv = (f: number): number => (f / 2) * R_GAS;

/** Molar heat capacity (at constant pressure) of some solids at 25 °C, J/(mol K). Dulong and Petit's 3R is 24.9. */
export const REAL_SOLIDS: readonly { name: string; c: number }[] = [
  { name: 'aluminium', c: 24.2 },
  { name: 'iron', c: 25.1 },
  { name: 'copper', c: 24.4 },
  { name: 'silver', c: 25.4 },
  { name: 'gold', c: 25.4 },
  { name: 'diamond', c: 6.1 },
];

// ---------------------------------------------------------------------------
// Warming water
// ---------------------------------------------------------------------------

/** Specific heats in kJ/(kg K) and latent heats in kJ/kg at one atmosphere, each taken as constant. */
const WATER = { ice: 2.1, liquid: 4.18, steam: 2.0, melt: 334, boil: 2257 };
export const WARMING = { from: -20, to: 120 };

export interface Stage {
  name: string;
  /** Heat per kg taken by this stage, kJ. */
  heat: number;
  /** Temperature at its start and end, °C. */
  from: number;
  to: number;
}

export const WARMING_STAGES: readonly Stage[] = [
  { name: 'warming ice', heat: WATER.ice * -WARMING.from, from: WARMING.from, to: 0 },
  { name: 'melting', heat: WATER.melt, from: 0, to: 0 },
  { name: 'warming water', heat: WATER.liquid * 100, from: 0, to: 100 },
  { name: 'boiling', heat: WATER.boil, from: 100, to: 100 },
  { name: 'warming steam', heat: WATER.steam * (WARMING.to - 100), from: 100, to: WARMING.to },
];

/** Heat to take one kilogram the whole way, kJ. */
export const WARMING_TOTAL = WARMING_STAGES.reduce((sum, s) => sum + s.heat, 0);

/** Temperature, stage and make-up of 1 kg of water after `heat` kJ, starting as ice at −20 °C. */
export function warmedWater(heat: number): { celsius: number; stage: number; ice: number; liquid: number; steam: number } {
  let left = clampTo(heat, [0, WARMING_TOTAL]);
  let stage = 0;
  while (stage < WARMING_STAGES.length - 1 && left >= WARMING_STAGES[stage].heat) left -= WARMING_STAGES[stage++].heat;
  const { heat: size, from, to } = WARMING_STAGES[stage];
  const s = Math.min(1, left / size);
  const ice = stage === 0 ? 1 : stage === 1 ? 1 - s : 0;
  const steam = stage === 4 ? 1 : stage === 3 ? s : 0;
  return { celsius: from + (to - from) * s, stage, ice, liquid: 1 - ice - steam, steam };
}

// ---------------------------------------------------------------------------
// Mixing and stirring
// ---------------------------------------------------------------------------

export interface Substance {
  id: string;
  name: string;
  /** Specific heat, J/(kg K), near room temperature. */
  c: number;
}

export const SUBSTANCES: readonly Substance[] = [
  { id: 'water', name: 'water', c: 4184 },
  { id: 'aluminium', name: 'aluminium', c: 897 },
  { id: 'iron', name: 'iron', c: 449 },
  { id: 'copper', name: 'copper', c: 385 },
];

export interface Body {
  mass: number;
  c: number;
  celsius: number;
}

/** Common final temperature of two bodies that share heat with each other and nothing else. */
export function mixedTemperature(a: Body, b: Body): number {
  return (a.mass * a.c * a.celsius + b.mass * b.c * b.celsius) / (a.mass * a.c + b.mass * b.c);
}

/** Their temperatures after a time, with heat flowing in proportion to the difference (`conductance` in W/K). */
export function mixingTemperatures(a: Body, b: Body, conductance: number, seconds: number): [number, number] {
  const ca = a.mass * a.c;
  const cb = b.mass * b.c;
  const final = mixedTemperature(a, b);
  const gap = (a.celsius - b.celsius) * Math.exp(-conductance * seconds * (1 / ca + 1 / cb));
  return [final + (gap * cb) / (ca + cb), final - (gap * ca) / (ca + cb)];
}

/** Heat, J, to raise one kilogram of water by one degree Celsius. */
export const WATER_C = 4184;

/** Rise in temperature of `water` kg when a weight of `weight` kg falls `height` metres and stirs it, all the energy going to the water. */
export function paddleRise(weight: number, height: number, water: number): number {
  return (weight * G_STANDARD * height) / (water * WATER_C);
}

/** Joule's 1850 figure of 772 foot-pounds for a pound of water and a degree Fahrenheit, in J per kg per °C. */
export const JOULE_1850 = (772 * 0.3048 * G_STANDARD * 9) / 5;

/** A fresh gas with its account opened. */
export function openAccount(gas: Gas): number {
  resetCounters(gas);
  return kineticEnergy(gas);
}

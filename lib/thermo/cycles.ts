/**
 * Heat engines: closed cycles of an ideal gas as lists of legs, loops drawn
 * freely in the temperature–entropy plane, refrigerators and heat pumps,
 * engines that run in a finite time, the four-stroke engine, an account of
 * lost work, and an engine made of the simulated gas in `gas.ts`.
 *
 * Throughout this file work is counted positive when the gas does it, and heat
 * positive when the gas takes it in. The ideal-gas cycles hold one mole, in SI
 * units; the particle engine is in the simulation's units (k = 1, flat).
 */

import { makeRng } from '@/lib/mechanics/numerics';
import { ATM, R_GAS } from './constants';
import {
  createGas,
  hardDiscCompressibility,
  kineticEnergy,
  stepGas,
  WALLS,
  type Gas,
} from './gas';

// ---------------------------------------------------------------------------
// One mole of ideal gas
// ---------------------------------------------------------------------------

export interface State {
  /** Volume, m³. */
  V: number;
  /** Temperature, K. */
  T: number;
}

/** Pressure of one mole, Pa. */
export const pressureOf = (s: State): number => (R_GAS * s.T) / s.V;

/** Molar heat capacity at constant volume, J/(mol K). */
export const heatCapacityV = (gamma: number): number => R_GAS / (gamma - 1);

/** Entropy of one mole above that of the state `zero`, J/K. */
export function entropyAbove(s: State, zero: State, gamma: number): number {
  return heatCapacityV(gamma) * Math.log(s.T / zero.T) + R_GAS * Math.log(s.V / zero.V);
}

/** The state with entropy S above `zero` at temperature T. */
export function stateAt(S: number, T: number, zero: State, gamma: number): State {
  return { T, V: zero.V * Math.exp((S - heatCapacityV(gamma) * Math.log(T / zero.T)) / R_GAS) };
}

export type LegKind = 'isotherm' | 'adiabat' | 'isochore' | 'isobar';

export interface Leg {
  kind: LegKind;
  from: State;
  to: State;
  /** Work done by the gas, J. */
  work: number;
  /** Heat taken in by the gas, J. */
  heat: number;
  /** Change in the entropy of the gas, J/K. */
  entropy: number;
  /** Exchanged with a regenerator inside the engine, and not with either reservoir. */
  regenerated: boolean;
}

/** A leg from a state to a new volume (isotherm, adiabat) or a new temperature (isochore, isobar). */
export function makeLeg(kind: LegKind, from: State, target: number, gamma: number, regenerated = false): Leg {
  const cv = heatCapacityV(gamma);
  let to: State;
  let heat: number;
  let work: number;
  if (kind === 'isotherm') {
    to = { V: target, T: from.T };
    work = R_GAS * from.T * Math.log(target / from.V);
    heat = work;
  } else if (kind === 'adiabat') {
    to = { V: target, T: from.T * (from.V / target) ** (gamma - 1) };
    work = cv * (from.T - to.T);
    heat = 0;
  } else if (kind === 'isochore') {
    to = { V: from.V, T: target };
    work = 0;
    heat = cv * (target - from.T);
  } else {
    to = { V: (from.V * target) / from.T, T: target };
    work = R_GAS * (target - from.T);
    heat = gamma * cv * (target - from.T);
  }
  return { kind, from, to, work, heat, entropy: kind === 'adiabat' ? 0 : entropyAbove(to, from, gamma), regenerated };
}

/** n + 1 states along a leg, from its start to its end. */
export function legStates(leg: Leg, gamma: number, n: number): State[] {
  const out: State[] = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    if (leg.kind === 'isotherm' || leg.kind === 'adiabat') {
      const V = leg.from.V * (leg.to.V / leg.from.V) ** f;
      const T = leg.kind === 'isotherm' ? leg.from.T : leg.from.T * (leg.from.V / V) ** (gamma - 1);
      out.push({ V, T });
    } else {
      const T = leg.from.T * (leg.to.T / leg.from.T) ** f;
      out.push({ T, V: leg.kind === 'isochore' ? leg.from.V : (leg.from.V * T) / leg.from.T });
    }
  }
  return out;
}

export interface Totals {
  heatIn: number;
  heatOut: number;
  work: number;
  hottest: number;
  coldest: number;
  /** Work over heat in; meaningful when the loop runs as an engine (work > 0). */
  efficiency: number;
  /** 1 − coldest/hottest. */
  carnot: number;
  /** Entropy taken in with the heat (and given back with the rest, when every step is reversible). */
  entropyIn: number;
  entropyOut: number;
}

export const carnotEfficiency = (hot: number, cold: number): number => 1 - cold / hot;

/** Add up a closed list of legs. Regenerated heat stays inside the engine and is not counted. */
export function totals(legs: readonly Leg[]): Totals {
  let heatIn = 0;
  let heatOut = 0;
  let work = 0;
  let entropyIn = 0;
  let entropyOut = 0;
  let hottest = -Infinity;
  let coldest = Infinity;
  for (const leg of legs) {
    work += leg.work;
    hottest = Math.max(hottest, leg.from.T, leg.to.T);
    coldest = Math.min(coldest, leg.from.T, leg.to.T);
    if (leg.regenerated) continue;
    if (leg.heat > 0) {
      heatIn += leg.heat;
      entropyIn += leg.entropy;
    } else {
      heatOut -= leg.heat;
      entropyOut -= leg.entropy;
    }
  }
  return {
    heatIn,
    heatOut,
    work,
    hottest,
    coldest,
    efficiency: heatIn > 0 ? work / heatIn : 0,
    carnot: carnotEfficiency(hottest, coldest),
    entropyIn,
    entropyOut,
  };
}

export type CycleName = 'carnot' | 'stirling' | 'regenerated' | 'otto' | 'diesel' | 'brayton';

export interface CycleOptions {
  hot: number;
  cold: number;
  /** Volume ratio: of each isothermal leg (Carnot, Stirling), or of the compression (Otto, Diesel, Brayton). */
  ratio: number;
  gamma: number;
}

export interface Cycle {
  legs: Leg[];
  /** The volume ratio used: the requested one, unless these temperatures do not allow it. */
  ratio: number;
}

/**
 * The volume ratios a cycle can use between two temperatures. Compression alone
 * heats the gas, so Otto, Diesel and Brayton must stop before it passes `hot`;
 * a Diesel engine must also finish burning before the piston reaches the end.
 */
export function ratioLimits(name: CycleName, hot: number, cold: number, gamma: number): [number, number] {
  if (name === 'carnot' || name === 'stirling' || name === 'regenerated') return [1, Infinity];
  const most = (hot / cold) ** (0.97 / (gamma - 1));
  return [name === 'diesel' ? Math.min(most, (hot / cold) ** (1.03 / gamma)) : 1, most];
}

/** One mole taken round a named cycle; its coldest, most expanded state is at about one atmosphere. */
export function buildCycle(name: CycleName, { hot, cold, ratio, gamma }: CycleOptions): Cycle {
  const [least, most] = ratioLimits(name, hot, cold, gamma);
  const r = Math.min(most, Math.max(least, ratio));
  const v0 = (R_GAS * cold) / ATM;
  const legs: Leg[] = [];
  let at: State;
  const go = (kind: LegKind, target: number, regenerated = false) => {
    const leg = makeLeg(kind, at, target, gamma, regenerated);
    legs.push(leg);
    at = leg.to;
  };
  if (name === 'carnot') {
    const v2 = v0 * (cold / hot) ** (1 / (gamma - 1));
    at = { V: v2 / r, T: hot };
    go('isotherm', v2);
    go('adiabat', v0);
    go('isotherm', v0 / r);
    go('adiabat', v2 / r);
  } else if (name === 'stirling' || name === 'regenerated') {
    const inside = name === 'regenerated';
    at = { V: v0 / r, T: hot };
    go('isotherm', v0);
    go('isochore', cold, inside);
    go('isotherm', v0 / r);
    go('isochore', hot, inside);
  } else {
    at = { V: v0, T: cold };
    go('adiabat', v0 / r);
    go(name === 'otto' ? 'isochore' : 'isobar', hot);
    if (name === 'brayton') {
      go('adiabat', at.V * r);
      go('isobar', cold);
    } else {
      go('adiabat', v0);
      go('isochore', cold);
    }
  }
  return { legs, ratio: r };
}

/** Otto: 1 − r^(1−γ). */
export const ottoEfficiency = (r: number, gamma: number): number => 1 - r ** (1 - gamma);

/** Diesel with compression ratio r and cut-off ratio c (volume after burning over volume before). */
export function dieselEfficiency(r: number, cutoff: number, gamma: number): number {
  if (Math.abs(cutoff - 1) < 1e-9) return ottoEfficiency(r, gamma);
  return 1 - (r ** (1 - gamma) * (cutoff ** gamma - 1)) / (gamma * (cutoff - 1));
}

// ---------------------------------------------------------------------------
// A loop drawn in the temperature–entropy plane
// ---------------------------------------------------------------------------

export interface TSPoint {
  S: number;
  T: number;
}

/**
 * A closed polygon in the (S, T) plane, its last corner joined to its first.
 * On each straight edge the heat is the mean temperature times the change in
 * entropy, exactly; clockwise loops give work.
 */
export function drawnLoop(points: readonly TSPoint[]): Totals {
  let heatIn = 0;
  let heatOut = 0;
  let entropyIn = 0;
  let entropyOut = 0;
  let hottest = -Infinity;
  let coldest = Infinity;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const dS = b.S - a.S;
    const q = 0.5 * (a.T + b.T) * dS;
    if (dS > 0) {
      heatIn += q;
      entropyIn += dS;
    } else {
      heatOut -= q;
      entropyOut -= dS;
    }
    hottest = Math.max(hottest, a.T);
    coldest = Math.min(coldest, a.T);
  }
  const work = heatIn - heatOut;
  return {
    heatIn,
    heatOut,
    work,
    hottest,
    coldest,
    efficiency: heatIn > 0 ? work / heatIn : 0,
    carnot: points.length > 0 ? carnotEfficiency(hottest, coldest) : 0,
    entropyIn,
    entropyOut,
  };
}

// ---------------------------------------------------------------------------
// Two engines coupled together
// ---------------------------------------------------------------------------

export interface Coupled {
  /** Work passed from the forward engine to the backward one, J. */
  work: number;
  /** The engine running forwards. */
  forward: { fromHot: number; toCold: number };
  /** The engine running backwards as a refrigerator. */
  backward: { toHot: number; fromCold: number };
  /** Heat the pair moves from cold to hot; negative when it runs from hot to cold. */
  coldToHot: number;
  /** Heat climbs from cold to hot with nothing else changed: against Clausius. */
  forbidden: boolean;
}

/** An engine of efficiency `forward` takes `heat` joules and drives one of efficiency `backward` in reverse. */
export function coupleEngines(forward: number, backward: number, heat: number): Coupled {
  const work = heat * forward;
  const toHot = work / backward;
  const coldToHot = toHot - heat;
  return {
    work,
    forward: { fromHot: heat, toCold: heat - work },
    backward: { toHot, fromCold: toHot - work },
    coldToHot,
    forbidden: coldToHot > 1e-9 * heat,
  };
}

// ---------------------------------------------------------------------------
// Refrigerators and heat pumps
// ---------------------------------------------------------------------------

export const idealFridge = (hot: number, cold: number): number => cold / (hot - cold);
export const idealHeatPump = (hot: number, cold: number): number => hot / (hot - cold);

export interface FridgeOptions {
  hot: number;
  cold: number;
  /** Degrees by which the working fluid is colder than the cold side and hotter than the hot side. */
  gap: number;
  /** Ideal work over actual work for the fluid's own cycle: 1 is perfect. */
  quality: number;
}

export interface FridgeResult {
  /** Temperatures of the working fluid. */
  fluidHot: number;
  fluidCold: number;
  /** Heat lifted from the cold side per joule of work. */
  fridge: number;
  /** Heat delivered to the hot side per joule of work. */
  heatPump: number;
}

export function refrigerator({ hot, cold, gap, quality }: FridgeOptions): FridgeResult {
  const fluidHot = hot + gap;
  const fluidCold = cold - gap;
  const fridge = quality * idealFridge(fluidHot, fluidCold);
  return { fluidHot, fluidCold, fridge, heatPump: fridge + 1 };
}

export interface Kitchen {
  /** Average heat the refrigerator takes out of the room (through its walls, or its open door), W. */
  fromRoom: number;
  /** Average heat its coils give back to the room, W. */
  toRoom: number;
  /** Average electrical power used, W. */
  power: number;
  /** Fraction of the time the motor runs. */
  duty: number;
}

/**
 * A refrigerator standing in a kitchen, in a steady state. Shut, it runs just
 * long enough to pump out the heat that leaks through its walls; with the door
 * open it never gets cold enough to stop.
 */
export function kitchen(motor: number, cop: number, leak: number, doorOpen: boolean): Kitchen {
  const duty = doorOpen ? 1 : Math.min(1, leak / (motor * cop));
  const power = motor * duty;
  return { fromRoom: power * cop, toRoom: power * (cop + 1), power, duty };
}

// ---------------------------------------------------------------------------
// An engine that has to finish in a finite time
// ---------------------------------------------------------------------------

export interface FiniteTime {
  hot: number;
  cold: number;
  /** Thermal conductances of the two contacts, W/K. */
  kHot: number;
  kCold: number;
}

export interface FiniteTimeRun {
  power: number;
  efficiency: number;
  /** Fraction of the time spent in contact with the hot reservoir. */
  hotShare: number;
  /** Average heat rates from the hot and to the cold reservoir, W. */
  heatIn: number;
  heatOut: number;
}

/**
 * A Carnot cycle whose gas works between `warm` and `cool`, so that heat has to
 * cross the gaps hot → warm and cool → cold (Curzon and Ahlborn, 1975). The
 * contact times are shared so that the entropy taken in equals the entropy
 * given out; the adiabatic strokes are taken to be quick.
 */
export function finiteTimeEngine({ hot, cold, kHot, kCold }: FiniteTime, warm: number, cool: number): FiniteTimeRun {
  const inRate = (kHot * Math.max(0, hot - warm)) / warm;
  const outRate = (kCold * Math.max(0, cool - cold)) / cool;
  const sum = inRate + outRate;
  const hotShare = sum > 0 ? outRate / sum : 0.5;
  const entropyRate = sum > 0 ? (inRate * outRate) / sum : 0;
  return {
    power: entropyRate * (warm - cool),
    efficiency: 1 - cool / warm,
    hotShare,
    heatIn: entropyRate * warm,
    heatOut: entropyRate * cool,
  };
}

/** The most power obtainable at a given efficiency, over all working temperatures. */
export function bestPowerAt({ hot, cold, kHot, kCold }: FiniteTime, efficiency: number): number {
  const k = (kHot * kCold) / (Math.sqrt(kHot) + Math.sqrt(kCold)) ** 2;
  const ratio = 1 - efficiency;
  if (ratio <= 0) return 0;
  return Math.max(0, k * (hot - cold / ratio) * efficiency);
}

export const curzonAhlborn = (hot: number, cold: number): number => 1 - Math.sqrt(cold / hot);

/** The working temperatures of greatest power. */
export function bestWorkingTemperatures({ hot, cold, kHot, kCold }: FiniteTime): { warm: number; cool: number } {
  const a = Math.sqrt(kHot);
  const b = Math.sqrt(kCold);
  const c = (a * Math.sqrt(hot) + b * Math.sqrt(cold)) / (a + b);
  return { warm: c * Math.sqrt(hot), cool: c * Math.sqrt(cold) };
}

// ---------------------------------------------------------------------------
// Where the missing work went
// ---------------------------------------------------------------------------

export interface LedgerOptions {
  hot: number;
  cold: number;
  /** Heat drawn from the hot reservoir, J. */
  heat: number;
  /** Fraction of it that leaks straight to the cold reservoir. */
  leak: number;
  /** Temperature drops across the two heat exchangers, K. */
  hotGap: number;
  coldGap: number;
  /** Moles of gas throttled per cycle, and the pressure ratio lost in doing it. */
  throttledMoles: number;
  throttleRatio: number;
  /** Fraction of the engine's work rubbed away as heat at the cold temperature. */
  friction: number;
}

interface LedgerRow {
  name: string;
  /** Entropy generated, J/K. */
  entropy: number;
  /** Work lost: the entropy generated times the cold temperature, J. */
  lost: number;
}

export interface Ledger {
  /** What a reversible engine would have delivered, J. */
  ideal: number;
  /** What this one delivers, J. */
  work: number;
  heatOut: number;
  rows: LedgerRow[];
}

export function irreversibilityLedger(o: LedgerOptions): Ledger {
  const warm = o.hot - o.hotGap;
  const cool = o.cold + o.coldGap;
  const leaked = o.leak * o.heat;
  const taken = o.heat - leaked;
  const throttled = o.throttledMoles * R_GAS * Math.log(o.throttleRatio);
  const rejected = cool * (taken / warm + throttled);
  const indicated = taken - rejected;
  const rubbed = o.friction * Math.max(0, indicated);
  const rows = [
    { name: 'Heat leaking straight across', entropy: leaked / o.cold - leaked / o.hot },
    { name: 'Temperature drop at the hot end', entropy: taken / warm - taken / o.hot },
    { name: 'Throttling', entropy: throttled },
    { name: 'Temperature drop at the cold end', entropy: rejected / o.cold - rejected / cool },
    { name: 'Friction', entropy: rubbed / o.cold },
  ];
  return {
    ideal: o.heat * carnotEfficiency(o.hot, o.cold),
    work: indicated - rubbed,
    heatOut: leaked + rejected + rubbed,
    rows: rows.map((row) => ({ ...row, lost: row.entropy * o.cold })),
  };
}

// ---------------------------------------------------------------------------
// The four-stroke engine
// ---------------------------------------------------------------------------

export interface FourStrokeOptions {
  kind: 'otto' | 'diesel';
  ratio: number;
  /** Heat released by the fuel per kilogram of air, J/kg. */
  heatPerKg: number;
  /** Swept volume of the cylinder, m³. */
  swept: number;
  /** Crank radius over the length of the connecting rod. */
  rod: number;
  /** Temperature and pressure of the air drawn in. */
  intakeT: number;
  intakeP: number;
}

export const AIR_GAMMA = 1.4;
/** Gas constant of air per kilogram, J/(kg K): R over 28.96 g/mol. */
const AIR_R = R_GAS / 0.02896;

interface FourStrokeSample {
  /** Crank angle in degrees, 0 to 720, from the top at the start of the intake. */
  angle: number;
  V: number;
  P: number;
}

export interface FourStrokeRun {
  samples: FourStrokeSample[];
  /** Fuel heat and net work per cylinder per cycle, J. */
  heat: number;
  work: number;
  efficiency: number;
  /** Temperature at the end of the compression and the highest reached, K. */
  compressed: number;
  peak: number;
}

/** Piston height below the top of its travel over the stroke (0 at the top, 1 at the bottom). */
export function crankTravel(angle: number, rod: number): number {
  const a = (angle * Math.PI) / 180;
  const s = rod * Math.sin(a);
  return (1 - Math.cos(a) + (1 - Math.sqrt(1 - s * s)) / rod) / 2;
}

function cylinder(o: FourStrokeOptions) {
  const clearance = o.swept / (o.ratio - 1);
  const volume = (angle: number) => clearance + o.swept * crankTravel(angle, o.rod);
  const mass = (o.intakeP * (clearance + o.swept)) / (AIR_R * o.intakeT);
  return { clearance, volume, mass, heat: mass * o.heatPerKg, top: clearance, bottom: clearance + o.swept };
}

/** Cut-off ratio of the ideal Diesel cycle for this much fuel. */
export function dieselCutoff(ratio: number, heatPerKg: number, intakeT: number): number {
  const cp = (AIR_GAMMA * AIR_R) / (AIR_GAMMA - 1);
  return 1 + heatPerKg / (cp * intakeT * ratio ** (AIR_GAMMA - 1));
}

/** The textbook cycle: instant or constant-pressure burning, no losses. `perStroke` samples a stroke. */
export function idealFourStroke(o: FourStrokeOptions, perStroke = 90): FourStrokeRun {
  const c = cylinder(o);
  const g = AIR_GAMMA;
  const compressedP = o.intakeP * o.ratio ** g;
  const compressed = o.intakeT * o.ratio ** (g - 1);
  const cv = AIR_R / (g - 1);
  const otto = o.kind === 'otto';
  const cutoff = otto ? 1 : Math.min(0.98 * o.ratio, dieselCutoff(o.ratio, o.heatPerKg, o.intakeT));
  const peak = otto ? compressed + o.heatPerKg / cv : compressed * cutoff;
  const burntP = otto ? (compressedP * peak) / compressed : compressedP;
  const burntV = c.top * cutoff;
  const samples: FourStrokeSample[] = [];
  for (let stroke = 0; stroke < 4; stroke++) {
    for (let i = 0; i <= perStroke; i++) {
      const angle = 180 * (stroke + i / perStroke);
      const V = c.volume(angle);
      let P = o.intakeP;
      if (stroke === 1) P = o.intakeP * (c.bottom / V) ** g;
      if (stroke === 2) P = V < burntV ? burntP : burntP * (burntV / V) ** g;
      samples.push({ angle, V, P });
    }
  }
  const efficiency = otto ? ottoEfficiency(o.ratio, g) : dieselEfficiency(o.ratio, cutoff, g);
  return { samples, heat: c.heat, work: efficiency * c.heat, efficiency, compressed, peak };
}

/**
 * A rounded, schematic version. The fuel burns over some tens of degrees of
 * crank (an S-shaped, Wiebe-type release), gas loses heat to walls at a fixed
 * temperature, the exhaust valve opens early and the gas has to be pushed
 * through the valves. The equation of the closed part,
 * dP = −γP dV/V + (γ − 1) dQ/V, is stepped by the midpoint rule.
 */
export function roundedFourStroke(o: FourStrokeOptions, perStroke = 180): FourStrokeRun {
  const c = cylinder(o);
  const g = AIR_GAMMA;
  const diesel = o.kind === 'diesel';
  const start = diesel ? 352 : 342;
  const burn = diesel ? 75 : 50;
  const opens = 500;
  const wallT = 420;
  // Heat lost per degree of crank per kelvin above the walls, as a share of the charge's own heat capacity.
  const loss = 0.003 * (c.mass * AIR_R) / (g - 1);
  const intakeP = 0.9 * o.intakeP;
  const exhaustP = 1.12 * o.intakeP;
  const released = (angle: number) => {
    const x = (angle - start) / burn;
    return x <= 0 ? 0 : 1 - Math.exp(-5 * x ** (diesel ? 2 : 3));
  };
  const dA = 180 / perStroke;
  const samples: FourStrokeSample[] = [];
  let P = intakeP;
  let compressed = o.intakeT;
  let peak = 0;
  const temperature = (p: number, v: number) => (p * v) / (c.mass * AIR_R);
  const slope = (angle: number, p: number) => {
    const d = 0.01;
    const V = c.volume(angle);
    const dV = (c.volume(angle + d) - c.volume(angle - d)) / (2 * d);
    const dQ = (c.heat * (released(angle + d) - released(angle - d))) / (2 * d) - loss * (temperature(p, V) - wallT);
    return (-g * p * dV) / V + ((g - 1) * dQ) / V;
  };
  for (let i = 0; i <= 4 * perStroke; i++) {
    const angle = i * dA;
    const V = c.volume(angle);
    if (angle <= 180) {
      P = angle < 12 ? exhaustP + ((intakeP - exhaustP) * angle) / 12 : angle > 150 ? intakeP + ((o.intakeP - intakeP) * (angle - 150)) / 30 : intakeP;
    } else if (angle <= opens) {
      const before = angle - dA;
      const half = P + 0.5 * dA * slope(before, P);
      P += dA * slope(before + dA / 2, half);
      const T = temperature(P, V);
      if (angle <= start) compressed = T;
      peak = Math.max(peak, T);
    } else {
      P = exhaustP + (P - exhaustP) * Math.exp(-dA / 12);
    }
    samples.push({ angle, V, P });
  }
  const work = loopWork(samples);
  return { samples, heat: c.heat, work, efficiency: work / c.heat, compressed, peak };
}

/** Work done round a sampled loop, ∮P dV, by the trapezium rule. */
export function loopWork(samples: readonly { V: number; P: number }[]): number {
  let w = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = samples[i];
    const b = samples[(i + 1) % samples.length];
    w += 0.5 * (a.P + b.P) * (b.V - a.V);
  }
  return w;
}

// ---------------------------------------------------------------------------
// An engine made of particles
// ---------------------------------------------------------------------------

export type Contact = 'hot' | 'cold' | 'insulated';

/** The cylinder is one unit high; its length is the gas's width. */
export interface ParticleEngine {
  gas: Gas;
  hot: number;
  cold: number;
  contact: Contact;
  /** Heat taken from the hot reservoir and given to the cold one since `clearAccounts`. */
  fromHot: number;
  toCold: number;
  /** Work done by the gas, and the gas's energy when the account was opened. */
  work: number;
  startEnergy: number;
}

export interface ParticleEngineOptions {
  n?: number;
  radius?: number;
  hot: number;
  cold: number;
  width: number;
  /** Starting temperature. */
  temperature: number;
  seed?: number;
}

export const ENGINE_DISCS = 150;
export const ENGINE_RADIUS = 0.008;

export function createParticleEngine({
  n = ENGINE_DISCS,
  radius = ENGINE_RADIUS,
  hot,
  cold,
  width,
  temperature,
  seed = 1,
}: ParticleEngineOptions): ParticleEngine {
  const gas = createGas({ n, width, height: 1, radius, temperature, seed });
  const engine: ParticleEngine = { gas, hot, cold, contact: 'insulated', fromHot: 0, toCold: 0, work: 0, startEnergy: 0 };
  clearAccounts(engine);
  return engine;
}

export function clearAccounts(engine: ParticleEngine): void {
  engine.fromHot = 0;
  engine.toCold = 0;
  engine.work = 0;
  engine.startEnergy = kineticEnergy(engine.gas);
}

/** Touch the three fixed walls to a reservoir, or insulate them. */
export function setContact(engine: ParticleEngine, contact: Contact): void {
  engine.contact = contact;
  const T = contact === 'hot' ? engine.hot : engine.cold;
  engine.gas.bath = contact === 'insulated' ? {} : { left: T, bottom: T, top: T };
}

const heatTotal = (gas: Gas) => WALLS.reduce((s, w) => s + gas.heat[w], 0);

/** Advance by dt with the piston moving at `speed` (positive outwards), and book the heat and work. */
export function stepEngine(engine: ParticleEngine, dt: number, speed: number): void {
  const { gas } = engine;
  const heat = heatTotal(gas);
  const work = gas.work;
  gas.piston.v = speed;
  stepGas(gas, dt);
  gas.piston.v = 0;
  const q = heatTotal(gas) - heat;
  if (engine.contact === 'hot') engine.fromHot += q;
  if (engine.contact === 'cold') engine.toCold -= q;
  engine.work += gas.work - work;
}

/** Energy gained by the gas since the account was opened. */
export const energyGained = (engine: ParticleEngine): number => kineticEnergy(engine.gas) - engine.startEnergy;

/**
 * The quasi-static prediction, with the discs' own size allowed for: their
 * centres have the box less a radius at each wall, and the hard-disc equation
 * of state multiplies the pressure by Z(η).
 */
export interface DiscGas {
  n: number;
  radius: number;
}

const freeLength = (g: DiscGas, width: number) => width - 2 * g.radius;
const freeHeight = (g: DiscGas) => 1 - 2 * g.radius;
const packing = (g: DiscGas, width: number) =>
  (g.n * Math.PI * g.radius * g.radius) / (freeLength(g, width) * freeHeight(g));

/** Force on the piston per unit of its length (which is 1), for a gas at rest at temperature T. */
export function discPressure(g: DiscGas, width: number, T: number): number {
  return (g.n * T * hardDiscCompressibility(packing(g, width))) / freeLength(g, width);
}

/** ∫Z dη/η: the entropy per disc at constant temperature falls by this much as the gas is squeezed. */
function squeeze(eta: number): number {
  return Math.log(eta) - 0.875 * Math.log(1 - eta) + 1.125 / (1 - eta);
}

/** Entropy per disc gained in going from one length to another at constant temperature. */
export const isothermalEntropy = (g: DiscGas, from: number, to: number): number =>
  squeeze(packing(g, from)) - squeeze(packing(g, to));

/** Temperature after a slow insulated change of length. */
export const adiabaticTemperature = (g: DiscGas, from: number, to: number, T: number): number =>
  T * Math.exp(-isothermalEntropy(g, from, to));

/** The length at which a slow insulated expansion or compression from (from, T) reaches temperature `target`. */
export function adiabaticLength(g: DiscGas, from: number, T: number, target: number): number {
  let lo = 4 * g.radius;
  let hi = 4 * from * Math.max(1, T / target);
  for (let i = 0; i < 80; i++) {
    const mid = 0.5 * (lo + hi);
    if (adiabaticTemperature(g, from, mid, T) > target) lo = mid;
    else hi = mid;
  }
  return 0.5 * (lo + hi);
}

export interface Stroke {
  contact: Contact;
  /** Length to move the piston to. */
  to: number;
  duration: number;
  name: string;
}

export interface EnginePlan {
  /** Length and temperature to begin at. */
  width: number;
  temperature: number;
  strokes: Stroke[];
  /** The slow limit, per cycle, as (length, pressure) points and totals. */
  loop: { width: number; pressure: number }[];
  heatHot: number;
  heatCold: number;
  work: number;
}

/** Shortest length, and ratio of the isothermal strokes, of the guided cycles. */
export const ENGINE_MIN = 0.55;
const ISOTHERMAL_RATIO = 1.9;

export interface PlanOptions extends DiscGas {
  hot: number;
  cold: number;
  /** Speed of the piston in units of the thermal speed at the cold temperature, √(T_c/m). */
  speed: number;
}

export type GuidedCycle = 'carnot' | 'stirling' | 'fridge';

const STROKES: Record<GuidedCycle, { contact: Contact; name: string }[]> = {
  carnot: [
    { contact: 'hot', name: 'Expand, touching hot' },
    { contact: 'insulated', name: 'Expand, insulated' },
    { contact: 'cold', name: 'Squeeze, touching cold' },
    { contact: 'insulated', name: 'Squeeze, insulated' },
  ],
  stirling: [
    { contact: 'hot', name: 'Expand, touching hot' },
    { contact: 'cold', name: 'Cool at fixed size' },
    { contact: 'cold', name: 'Squeeze, touching cold' },
    { contact: 'hot', name: 'Warm at fixed size' },
  ],
  fridge: [
    { contact: 'insulated', name: 'Expand, insulated' },
    { contact: 'cold', name: 'Expand, touching cold' },
    { contact: 'insulated', name: 'Squeeze, insulated' },
    { contact: 'hot', name: 'Squeeze, touching hot' },
  ],
};

/**
 * A guided cycle and its slow-limit prediction: Carnot's four strokes, a
 * Stirling-like loop without a regenerator, or Carnot's strokes run backwards
 * as a refrigerator. Heat and work are those of the slow limit, as positive
 * amounts: hot side, cold side, and the work done (by the gas, or on it).
 */
export function planCycle(kind: GuidedCycle, { n, radius, hot, cold, speed }: PlanOptions): EnginePlan {
  const g = { n, radius };
  const u = speed * Math.sqrt(cold);
  const a = ENGINE_MIN;
  const b = a * ISOTHERMAL_RATIO;
  const stirling = kind === 'stirling';
  const corners = stirling
    ? [
        { width: a, T: hot },
        { width: b, T: hot },
        { width: b, T: cold },
        { width: a, T: cold },
      ]
    : [
        { width: a, T: hot },
        { width: b, T: hot },
        { width: adiabaticLength(g, b, hot, cold), T: cold },
        { width: adiabaticLength(g, a, hot, cold), T: cold },
      ];
  // The refrigerator visits the same corners in the other order.
  const order = kind === 'fridge' ? [0, 3, 2, 1] : [0, 1, 2, 3];
  const strokes: Stroke[] = [];
  const loop: EnginePlan['loop'] = [];
  STROKES[kind].forEach(({ contact, name }, k) => {
    const from = corners[order[k]];
    const to = corners[order[(k + 1) % 4]];
    const still = Math.abs(to.width - from.width) < 1e-9;
    // At fixed size, a pause for heat to cross: longer in a slower cycle.
    strokes.push({ contact, name, to: to.width, duration: still ? 0.5 / u : Math.abs(to.width - from.width) / u });
    for (let j = 0; j < 24; j++) {
      const f = j / 24;
      const width = from.width + (to.width - from.width) * f;
      const T = still
        ? from.T + (to.T - from.T) * f
        : contact === 'insulated'
          ? adiabaticTemperature(g, from.width, width, from.T)
          : from.T;
      loop.push({ width, pressure: discPressure(g, width, T) });
    }
  });
  const dS = n * isothermalEntropy(g, a, b);
  const shuttled = stirling ? n * (hot - cold) : 0;
  return {
    width: a,
    temperature: hot,
    strokes,
    loop,
    heatHot: hot * dS + shuttled,
    heatCold: cold * dS + shuttled,
    work: (hot - cold) * dS,
  };
}

/** How long one cycle takes. */
export const planPeriod = (strokes: readonly Stroke[]): number => strokes.reduce((s, k) => s + k.duration, 0);

/** A random closed loop in and out with one reservoir: touching it, or insulated, as chance decides. */
export function planOneReservoir(seed: number, start: number, speed: number, cold: number): Stroke[] {
  const rng = makeRng(seed);
  const u = speed * Math.sqrt(cold);
  const strokes: Stroke[] = [];
  let at = start;
  const add = (to: number, contact: Contact) => {
    const distance = Math.abs(to - at);
    strokes.push({
      contact,
      to,
      duration: Math.max(0.05, distance / u),
      name: `${to > at ? 'Expand' : 'Squeeze'}, ${contact === 'hot' ? 'touching hot' : 'insulated'}`,
    });
    at = to;
  };
  for (let k = 0; k < 3; k++) add(ENGINE_MIN + (1.8 - ENGINE_MIN) * rng.uniform(), rng.uniform() < 0.5 ? 'hot' : 'insulated');
  add(start, 'hot');
  // Stay in contact until the gas is back where it began.
  strokes.push({ contact: 'hot', to: start, duration: 4, name: 'Settle, touching hot' });
  return strokes;
}

export interface CycleRecord {
  fromHot: number;
  toCold: number;
  work: number;
}

/** Follows a list of strokes over and over, recording each completed cycle. */
export interface Runner {
  engine: ParticleEngine;
  strokes: Stroke[];
  index: number;
  remaining: number;
  records: CycleRecord[];
  /** The account when the current cycle began. */
  opened: CycleRecord;
}

const account = (e: ParticleEngine): CycleRecord => ({ fromHot: e.fromHot, toCold: e.toCold, work: e.work });

export function createRunner(engine: ParticleEngine, strokes: Stroke[]): Runner {
  setContact(engine, strokes[0].contact);
  return { engine, strokes, index: 0, remaining: strokes[0].duration, records: [], opened: account(engine) };
}

/** Begin a new list of strokes, keeping the gas and the records. */
export function loadStrokes(r: Runner, strokes: Stroke[]): void {
  r.strokes = strokes;
  r.index = 0;
  r.remaining = strokes[0].duration;
  r.opened = account(r.engine);
  setContact(r.engine, strokes[0].contact);
}

/** How far through the current cycle, from 0 to 1. */
export function runnerPhase(r: Runner): number {
  let done = r.strokes[r.index].duration - r.remaining;
  for (let i = 0; i < r.index; i++) done += r.strokes[i].duration;
  return done / planPeriod(r.strokes);
}

/** Advance by dt. Returns true if a cycle was completed on the way. */
export function advanceRunner(r: Runner, dt: number): boolean {
  let left = dt;
  let finished = false;
  while (left > 1e-12) {
    const stroke = r.strokes[r.index];
    const h = Math.min(left, r.remaining);
    // Steering by what is left of the stroke lands on its end exactly.
    stepEngine(r.engine, h, (stroke.to - r.engine.gas.width) / r.remaining);
    left -= h;
    r.remaining -= h;
    if (r.remaining < 1e-12) {
      r.index = (r.index + 1) % r.strokes.length;
      if (r.index === 0) {
        const now = account(r.engine);
        r.records.push({
          fromHot: now.fromHot - r.opened.fromHot,
          toCold: now.toCold - r.opened.toCold,
          work: now.work - r.opened.work,
        });
        r.opened = now;
        finished = true;
      }
      r.remaining = r.strokes[r.index].duration;
      setContact(r.engine, r.strokes[r.index].contact);
    }
  }
  return finished;
}

export interface Measured {
  cycles: number;
  heatIn: number;
  heatOut: number;
  work: number;
  /** Total work over total heat taken in, and its standard error. */
  efficiency: number;
  error: number;
}

/** Averages over completed cycles; the error on the ratio comes from the scatter between cycles. */
export function measureCycles(records: readonly CycleRecord[]): Measured {
  const k = records.length;
  const mean = (f: (r: CycleRecord) => number) => (k > 0 ? records.reduce((s, r) => s + f(r), 0) / k : 0);
  const heatIn = mean((r) => r.fromHot);
  const work = mean((r) => r.work);
  const efficiency = heatIn !== 0 ? work / heatIn : NaN;
  const spread = mean((r) => (r.work - efficiency * r.fromHot) ** 2);
  return {
    cycles: k,
    heatIn,
    heatOut: mean((r) => r.toCold),
    work,
    efficiency,
    error: k > 1 ? Math.sqrt(spread / (k - 1)) / Math.abs(heatIn) : NaN,
  };
}

/** Momentum given to all four walls so far. */
export const wallImpulse = (gas: Gas): number => WALLS.reduce((s, w) => s + gas.impulse[w], 0);

/** Force on the piston per unit of its length, from the momentum given to all the walls in a time dt. */
export function pressureFromImpulse(gas: Gas, impulse: number, dt: number): number {
  const r = gas.r[0];
  const reach = 2 * (gas.width - 2 * r) + 2 * (gas.height - 2 * r);
  return ((impulse / dt / reach) * (gas.height - 2 * r)) / gas.height;
}

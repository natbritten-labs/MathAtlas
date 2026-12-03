/**
 * The Boltzmann distribution, for the lesson of that name: counted from an
 * explicit finite bath, found in a gas under gravity, summed over any list of
 * levels (partition functions), and put to work on hydrogen gas, reaction
 * rates, stars, ion channels and magnets.
 *
 * Counted and simulated systems use k = 1, so a temperature is an energy.
 * Everything named after a real thing is in SI units.
 */

import { findRoot, makeRng, type Rng } from '@/lib/mechanics/numerics';
import { DALTON, H_PLANCK, K_B, R_GAS } from './constants';
import { type Body, entropyOf, lnChoose, slopeOf } from './entropy';
import { type Gas, createGas, temperatureOf } from './gas';

/** Charge of the electron, C; also one electronvolt in joules. Exact by definition. */
export const E_CHARGE = 1.602176634e-19;
const ELECTRON_MASS = 9.1093837139e-31;
/** The Bohr magneton, J/T. */
export const MU_BOHR = 9.2740100657e-24;
const G = 9.80665;

// ---------------------------------------------------------------------------
// A small system and a finite bath of oscillators, by counting

const bathOf = (n: number): Body => ({ kind: 'solid', n });

/** ln of the factor by which lending e of its q quanta cuts the arrangements of a bath of n oscillators. */
export function lnLoan(n: number, q: number, e: number): number {
  if (e > q) return -Infinity;
  return entropyOf(bathOf(n), q - e) - entropyOf(bathOf(n), q);
}

/** 1/kT of the bath: the slope of ln Ω at its full energy of q quanta. */
export const bathBeta = (n: number, q: number): number => slopeOf(bathOf(n), q);

/** Exact probability of each state of the small system when every arrangement of the pair is equally likely. */
export function loanProbabilities(energies: readonly number[], n: number, q: number): number[] {
  const weights = energies.map((e) => Math.exp(lnLoan(n, q, e)));
  const total = weights.reduce((a, b) => a + b, 0);
  return weights.map((w) => w / total);
}

/** A small system with a ladder of whole-number energies, and a bath with every quantum in a definite place. */
export interface Loan {
  energies: readonly number[];
  /** Which rung the small system is on. */
  level: number;
  bath: Int32Array;
  rng: Rng;
}

/** A bath holding all q quanta in a random arrangement, and the small system at the bottom of its ladder (energy 0). */
export function createLoan(energies: readonly number[], n: number, q: number, seed: number): Loan {
  const rng = makeRng(seed);
  const bath = new Int32Array(n);
  // Pólya's urn makes every arrangement of the bath equally likely.
  const where: number[] = [];
  for (let k = 0; k < q; k++) {
    const r = rng.int(n + k);
    const i = r < n ? r : where[r - n];
    where.push(i);
    bath[i]++;
  }
  return { energies, level: 0, bath, rng };
}

/**
 * Random exchanges. Half are a quantum hopping between two oscillators of the
 * bath; half are the small system trying to go one rung up or down, the energy
 * coming from or going to one random oscillator. Every move is as likely as its
 * reverse, so every arrangement of the pair is visited equally often in the end.
 * `tally`, if given, counts the rung after each try.
 */
export function stepLoan(s: Loan, tries: number, tally?: Float64Array): void {
  const { energies, bath, rng } = s;
  const n = bath.length;
  for (let t = 0; t < tries; t++) {
    const r = rng.uniform();
    if (r < 0.5) {
      const i = rng.int(n);
      const j = rng.int(n);
      if (bath[i] > 0) {
        bath[i]--;
        bath[j]++;
      }
    } else {
      const to = s.level + (r < 0.75 ? 1 : -1);
      if (to >= 0 && to < energies.length) {
        const cost = energies[to] - energies[s.level];
        const k = rng.int(n);
        if (bath[k] >= cost) {
          bath[k] -= cost;
          s.level = to;
        }
      }
    }
    if (tally && s.level < tally.length) tally[s.level]++;
  }
}

/** Energy of the pair, which never changes. */
export function loanEnergy(s: Loan): number {
  let e = s.energies[s.level];
  for (const q of s.bath) e += q;
  return e;
}

// ---------------------------------------------------------------------------
// Discs under gravity

/** Average height when heights go as e^{−y/H} between 0 and L. */
export function meanHeight(H: number, L: number): number {
  const x = L / H;
  if (x < 1e-4) return L / 2 - (L * x) / 12;
  return H - L / Math.expm1(x);
}

/** Density of heights at y, when they go as e^{−y/H} between 0 and L. */
export function heightDensity(y: number, H: number, L: number): number {
  const x = L / H;
  if (x < 1e-6) return 1 / L;
  return Math.exp(-y / H) / (H * -Math.expm1(-x));
}

export interface ColumnOptions {
  n: number;
  width: number;
  height: number;
  radius: number;
  temperature: number;
  gravity: number;
  /** Mass of the heavy half; the others have mass 1. */
  heavy: number;
  seed: number;
  /** Start at the predicted spread, or lifted: spread evenly over the whole height. */
  start: 'settled' | 'lifted';
}

/** A tall box of light (kind 0) and heavy (kind 1) discs, with gravity on and a warm floor. */
export function createColumn(o: ColumnOptions): Gas {
  const gas = createGas({ n: o.n, width: o.width, height: o.height, radius: o.radius, temperature: o.temperature, seed: o.seed });
  const rng = makeRng(o.seed + 7919);
  gas.gravity = o.gravity;
  gas.bath = { bottom: o.temperature };
  for (let i = 0; i < o.n; i++) {
    gas.kind[i] = i % 2;
    gas.m[i] = i % 2 ? o.heavy : 1;
    const s = Math.sqrt(o.temperature / gas.m[i]);
    gas.vx[i] = s * rng.gaussian();
    gas.vy[i] = s * rng.gaussian();
  }
  // Each kind starts at exactly the stated temperature, since a chance excess would take long to drain away.
  for (const kind of [0, 1]) {
    const excess = temperatureOf(gas, (i) => gas.kind[i] === kind) / o.temperature;
    for (let i = kind; i < o.n; i += 2) {
      gas.vx[i] /= Math.sqrt(excess);
      gas.vy[i] /= Math.sqrt(excess);
    }
  }
  if (o.start === 'lifted') return gas;
  const L = o.height - 2 * o.radius;
  for (let i = 0; i < o.n; i++) {
    for (let attempt = 0; attempt < 200; attempt++) {
      const H = o.gravity > 0 ? o.temperature / (gas.m[i] * o.gravity) : Infinity;
      const u = rng.uniform();
      const rise = Number.isFinite(H) && L / H > 1e-6 ? -H * Math.log1p(u * Math.expm1(-L / H)) : u * L;
      gas.x[i] = o.radius + rng.uniform() * (o.width - 2 * o.radius);
      gas.y[i] = o.radius + rise;
      let clear = true;
      for (let j = 0; j < i && clear; j++) clear = Math.hypot(gas.x[i] - gas.x[j], gas.y[i] - gas.y[j]) > 2.02 * o.radius;
      if (clear) break;
    }
  }
  return gas;
}

/** Counts and kinetic energies of each kind of disc, in slices of height, added up over many moments. */
export class ColumnTally {
  readonly counts: [Float64Array, Float64Array];
  readonly energy: [Float64Array, Float64Array];
  /** Sum of heights of each kind, and how many were summed. */
  readonly rise: [number, number] = [0, 0];
  readonly seen: [number, number] = [0, 0];

  constructor(readonly slices: number) {
    this.counts = [new Float64Array(slices), new Float64Array(slices)];
    this.energy = [new Float64Array(slices), new Float64Array(slices)];
  }

  add(gas: Gas): void {
    for (let i = 0; i < gas.n; i++) {
      const L = gas.height - 2 * gas.r[i];
      const y = Math.min(L, Math.max(0, gas.y[i] - gas.r[i]));
      const b = Math.min(this.slices - 1, Math.floor((y / L) * this.slices));
      const k = gas.kind[i];
      this.counts[k][b]++;
      this.energy[k][b] += 0.5 * gas.m[i] * (gas.vx[i] ** 2 + gas.vy[i] ** 2);
      this.rise[k] += y;
      this.seen[k]++;
    }
  }

  /** Average height of a kind; NaN before anything is counted. */
  meanRise(kind: 0 | 1): number {
    return this.seen[kind] > 0 ? this.rise[kind] / this.seen[kind] : NaN;
  }

  /** Density of heights of a kind, per unit of height. */
  density(kind: 0 | 1, L: number): Float64Array {
    const w = L / this.slices;
    return this.counts[kind].map((c) => (this.seen[kind] > 0 ? c / (this.seen[kind] * w) : 0));
  }
}

// ---------------------------------------------------------------------------
// Real air

export interface Airborne {
  id: string;
  name: string;
  /** Weight per particle when floating in what surrounds it, as a mass in kg. */
  mass: number;
}

const colloid = (radius: number, excess: number) => ((4 / 3) * Math.PI * radius ** 3 * excess);

/** Average mass of an air molecule, kg (28.9644 daltons). */
export const AIR_MASS = 28.9644 * DALTON;

export const AIRBORNE: readonly Airborne[] = [
  { id: 'air', name: 'Air', mass: AIR_MASS },
  { id: 'h2', name: 'Hydrogen', mass: 2.016 * DALTON },
  { id: 'he', name: 'Helium', mass: 4.0026 * DALTON },
  { id: 'co2', name: 'Carbon dioxide', mass: 44.009 * DALTON },
  { id: 'grain', name: 'Grains in water', mass: colloid(0.2e-6, 200) },
];

/** Height over which the density falls by a factor e: kT/mg, in metres. */
export const scaleHeight = (mass: number, kelvin: number): number => (K_B * kelvin) / (mass * G);

/** Sea-level temperature and fall of temperature with height in the International Standard Atmosphere. */
export const STANDARD = { kelvin: 288.15, lapse: 0.0065, tropopause: 11_000 };

/** Pressure over its sea-level value in the standard atmosphere, up to 20 km: cooling 6.5 K per km to 11 km, then steady. */
export function standardPressure(height: number): number {
  const below = (h: number) => (1 - (STANDARD.lapse * h) / STANDARD.kelvin) ** ((G * AIR_MASS) / (K_B * STANDARD.lapse));
  if (height <= STANDARD.tropopause) return below(height);
  const cold = STANDARD.kelvin - STANDARD.lapse * STANDARD.tropopause;
  return below(STANDARD.tropopause) * Math.exp(-(height - STANDARD.tropopause) / scaleHeight(AIR_MASS, cold));
}

// ---------------------------------------------------------------------------
// Any list of levels

/** Energy levels, lowest first, and how many states share each. */
export interface Levels {
  e: readonly number[];
  g: readonly number[];
}

export interface Thermal {
  /** Probability of each level. */
  p: number[];
  /** Partition function with energies reckoned from the lowest level. */
  Z: number;
  /** ln of that. */
  lnZ: number;
  U: number;
  S: number;
  C: number;
  F: number;
  /** Variance of the energy. */
  variance: number;
}

/** Everything that follows from the levels at temperature T > 0. Energies U and F are on the levels' own scale. */
export function thermal({ e, g }: Levels, T: number): Thermal {
  const base = e[0];
  let Z = 0;
  const p = e.map((x, i) => {
    const w = g[i] * Math.exp(-(x - base) / T);
    Z += w;
    return w;
  });
  let mean = 0;
  let square = 0;
  for (let i = 0; i < p.length; i++) {
    p[i] /= Z;
    mean += p[i] * (e[i] - base);
  }
  for (let i = 0; i < p.length; i++) square += p[i] * (e[i] - base - mean) ** 2;
  const lnZ = Math.log(Z);
  return { p, Z, lnZ, U: base + mean, S: lnZ + mean / T, C: square / (T * T), F: base - T * lnZ, variance: square };
}

const ladder = (n: number) => Array.from({ length: n }, (_, i) => i);
/** Enough rungs, e(i) < reach, for sums up to the temperature wanted. */
const rungs = (reach: number, energy: (i: number) => number) => {
  let n = 2;
  while (n < 4000 && energy(n - 1) < reach) n++;
  return n;
};
/** Sums run to this many kT. */
const TAIL = 30;

/** A harmonic oscillator above its lowest level, with enough levels for temperatures up to tMax. */
export function oscillatorLevels(spacing: number, tMax: number): Levels {
  const e = ladder(rungs(TAIL * tMax, (i) => i * spacing)).map((i) => i * spacing);
  return { e, g: e.map(() => 1) };
}

/** A rigid rotor in three dimensions: energies unit·J(J+1), each shared by 2J + 1 states. */
export function rotorLevels(unit: number, tMax: number): Levels {
  const J = ladder(rungs(TAIL * tMax, (j) => unit * j * (j + 1)));
  return { e: J.map((j) => unit * j * (j + 1)), g: J.map((j) => 2 * j + 1) };
}

/** A particle in a one-dimensional box, above its lowest level: unit·(n² − 1). */
export function boxLevels(unit: number, tMax: number): Levels {
  const e = ladder(rungs(TAIL * tMax, (i) => unit * i * (i + 2))).map((i) => unit * i * (i + 2));
  return { e, g: e.map(() => 1) };
}

/** Heat capacity of a harmonic oscillator over k, for kT/spacing = t (Einstein, 1907). */
export function einsteinCapacity(t: number): number {
  const x = 1 / t;
  if (x > 700) return 0;
  const s = Math.sinh(x / 2);
  return (x / (2 * s)) ** 2;
}

/** Heat capacity of a two-level system over k, for kT/gap = t (Schottky's hump). */
export function schottkyCapacity(t: number): number {
  const x = 1 / t;
  if (x > 700) return 0;
  const c = Math.cosh(x / 2);
  return (x / (2 * c)) ** 2;
}

/** Temperature at which one low state and g states an energy `gap` higher are equally favoured. */
export const crossingTemperature = (gap: number, g: number): number => (g > 1 ? gap / Math.log(g) : Infinity);

/** A crowd of separate copies of one system, each on one of the levels, hopping in contact with a bath. */
export interface Hoppers {
  levels: Levels;
  at: Int32Array;
  rng: Rng;
}

export function createHoppers(levels: Levels, n: number, seed: number): Hoppers {
  return { levels, at: new Int32Array(n), rng: makeRng(seed) };
}

/**
 * Metropolis hops. Each try picks a copy and a level, uniformly from those
 * within 25 kT of the lowest, and accepts with the ratio of g·e^{−E/kT} if that
 * is below one, so that at balance as many go each way between any two levels.
 */
export function hopLevels(h: Hoppers, T: number, tries: number): void {
  const { levels, at, rng } = h;
  const { e, g } = levels;
  let reach = e.length;
  while (reach > 1 && e[reach - 1] - e[0] > 25 * T) reach--;
  if (reach < 2) reach = Math.min(2, e.length);
  for (let t = 0; t < tries; t++) {
    const i = rng.int(at.length);
    const from = at[i];
    const to = rng.int(reach);
    const ratio = (g[to] / g[from]) * Math.exp(-(e[to] - e[from]) / T);
    if (ratio >= 1 || rng.uniform() < ratio) at[i] = to;
  }
}

export function occupation(h: Hoppers): Float64Array {
  const counts = new Float64Array(h.levels.e.length);
  for (const i of h.at) counts[i]++;
  return counts;
}

/** Energy, entropy and variance of energy from a record of how often each level was found occupied. */
export function measuredThermal({ e, g }: Levels, counts: ArrayLike<number>): { U: number; S: number; variance: number } {
  let total = 0;
  let U = 0;
  for (let i = 0; i < e.length; i++) total += counts[i];
  if (!(total > 0)) return { U: NaN, S: NaN, variance: NaN };
  for (let i = 0; i < e.length; i++) U += (counts[i] / total) * e[i];
  let S = 0;
  let variance = 0;
  for (let i = 0; i < e.length; i++) {
    const p = counts[i] / total;
    if (p > 0) S -= p * Math.log(p / g[i]);
    variance += p * (e[i] - U) ** 2;
  }
  return { U, S, variance };
}

/** What each member of a crowd is: two levels one quantum apart, or an oscillator. */
export type Member = 'two' | 'oscillator';

/** ln of the number of ways n members can hold q quanta between them. */
export const lnCrowdWays = (kind: Member, n: number, q: number): number =>
  q < 0 ? -Infinity : kind === 'two' ? lnChoose(n, q) : lnChoose(q + n - 1, q);

/** ln of the chance that n members at temperature T hold q quanta: the ways, times e^{−q/T}, over Z to the nth. */
export function lnCrowdChance(kind: Member, n: number, q: number, T: number): number {
  const lnZ = kind === 'two' ? Math.log1p(Math.exp(-1 / T)) : -Math.log(-Math.expm1(-1 / T));
  return lnCrowdWays(kind, n, q) - q / T - n * lnZ;
}

// ---------------------------------------------------------------------------
// The most even spread with a given average

/** Entropy −Σ p ln p of a list of shares; NaN if any share is negative. */
export function shareEntropy(p: readonly number[]): number {
  let s = 0;
  for (const x of p) {
    if (x < 0) return NaN;
    if (x > 0) s -= x * Math.log(x);
  }
  return s;
}

/** The inverse temperature at which levels 0, 1, … n − 1 have average energy u, strictly between 0 and (n − 1)/2. */
export function betaForMean(n: number, u: number): number {
  const e = ladder(n);
  const mean = (b: number) => {
    let z = 0;
    let s = 0;
    for (const x of e) {
      const w = Math.exp(-b * x);
      z += w;
      s += w * x;
    }
    return s / z;
  };
  return findRoot((b) => mean(b) - u, 0, 60, 1e-13, 200);
}

/** Boltzmann shares of levels 0, 1, … n − 1 at inverse temperature β. */
export function boltzmannShares(n: number, beta: number): number[] {
  const w = ladder(n).map((x) => Math.exp(-beta * x));
  const z = w.reduce((a, b) => a + b, 0);
  return w.map((x) => x / z);
}

/** Four shares moved off `p` by two exchanges that keep both the number and the energy: two neighbours step apart, or together. */
export function exchange(p: readonly number[], a: number, b: number): number[] {
  return [p[0] + a, p[1] - 2 * a + b, p[2] + a - 2 * b, p[3] + b];
}

// ---------------------------------------------------------------------------
// Heat capacity of a gas of two-atom molecules

export interface Diatomic {
  id: string;
  name: string;
  /** Temperatures at which kT equals the rotational unit (energy per J(J + 1)) and the vibrational quantum, K. */
  rotation: number;
  vibration: number;
}

export const DIATOMICS: readonly Diatomic[] = [
  { id: 'h2', name: 'Hydrogen, H₂', rotation: 85.3, vibration: 6300 },
  { id: 'n2', name: 'Nitrogen, N₂', rotation: 2.88, vibration: 3370 },
  { id: 'cl2', name: 'Chlorine, Cl₂', rotation: 0.35, vibration: 805 },
];

/**
 * How the nuclear spins of hydrogen are treated. The two spins are parallel
 * (ortho, three states, odd J) or opposed (para, one state, even J), and a
 * molecule hardly ever changes over by itself: normal hydrogen is a fixed
 * three-to-one mixture. `blind` ignores the nuclei, as suits a molecule of two
 * unlike atoms, or any gas well above its rotational temperature.
 */
export type NuclearSpins = 'normal' | 'equilibrium' | 'para' | 'blind';

interface Moments {
  z: number;
  mean: number;
  square: number;
}

function rotorMoments(theta: number, T: number, step: 1 | 2, from: 0 | 1, weight: (j: number) => number = () => 1): Moments {
  let z = 0;
  let mean = 0;
  let square = 0;
  const base = theta * from * (from + 1);
  for (let j = from; ; j += step) {
    const x = (theta * j * (j + 1) - base) / T;
    if (x > 60) break;
    const w = weight(j) * (2 * j + 1) * Math.exp(-x);
    z += w;
    mean += w * x;
    square += w * x * x;
  }
  return { z, mean: mean / z, square: square / z };
}

const capacityOfMoments = (m: Moments) => m.square - m.mean * m.mean;

/** Heat capacity of rotation per molecule, over k. */
export function rotationCapacity(theta: number, T: number, spins: NuclearSpins): number {
  if (spins === 'blind') {
    // Far above θ the sum has hundreds of terms and the expansion is better than a part in a million.
    if (T > 60 * theta) return 1 + (theta / T) ** 2 / 45;
    return capacityOfMoments(rotorMoments(theta, T, 1, 0));
  }
  if (spins === 'equilibrium') return capacityOfMoments(rotorMoments(theta, T, 1, 0, (j) => (j % 2 ? 3 : 1)));
  const even = capacityOfMoments(rotorMoments(theta, T, 2, 0));
  if (spins === 'para') return even;
  return 0.25 * even + 0.75 * capacityOfMoments(rotorMoments(theta, T, 2, 1));
}

/** Share of hydrogen molecules in each rotational level J = 0, 1, … */
export function rotorShares(theta: number, T: number, spins: NuclearSpins, count: number): number[] {
  const x = (j: number) => (2 * j + 1) * Math.exp((-theta * j * (j + 1)) / T);
  const J = ladder(Math.max(count, 2 + Math.ceil(Math.sqrt((60 * T) / theta))));
  const sum = (pick: (j: number) => number) => J.reduce((s, j) => s + pick(j), 0);
  if (spins === 'blind') {
    const z = sum(x);
    return ladder(count).map((j) => x(j) / z);
  }
  if (spins === 'equilibrium') {
    const w = (j: number) => (j % 2 ? 3 : 1) * x(j);
    const z = sum(w);
    return ladder(count).map((j) => w(j) / z);
  }
  // The odd levels are reckoned from J = 1, so that they survive the cold.
  const even = sum((j) => (j % 2 ? 0 : x(j)));
  const oddX = (j: number) => (2 * j + 1) * Math.exp((-theta * (j * (j + 1) - 2)) / T);
  const odd = sum((j) => (j % 2 ? oddX(j) : 0));
  const share = spins === 'para' ? 0 : 0.75;
  return ladder(count).map((j) => (j % 2 ? (share * oddX(j)) / odd : ((1 - share) * x(j)) / even));
}

/** Molar heat capacity at constant volume in units of R, split into flight, rotation and vibration. */
export function diatomicCapacity(m: Diatomic, T: number, spins: NuclearSpins): { flight: number; rotation: number; vibration: number; total: number } {
  const rotation = rotationCapacity(m.rotation, T, spins);
  const vibration = einsteinCapacity(T / m.vibration);
  return { flight: 1.5, rotation, vibration, total: 1.5 + rotation + vibration };
}

// ---------------------------------------------------------------------------
// Climbing a barrier

/** How many times faster at T2 than at T1 a process with the given barrier (J/mol) goes. */
export const arrheniusFactor = (barrier: number, T1: number, T2: number): number => Math.exp((barrier / R_GAS) * (1 / T1 - 1 / T2));

/** The barrier (J/mol) at which going from T1 to T2 multiplies the rate by `factor`. */
export const barrierFor = (factor: number, T1: number, T2: number): number => (R_GAS * Math.log(factor)) / (1 / T1 - 1 / T2);

/** A double well of barrier B, with its floors at x = ±1. */
export const wellEnergy = (x: number, barrier: number): number => barrier * (x * x - 1) ** 2;

/**
 * Mean time to get from the bottom of one well to the bottom of the other, for
 * a particle in thick liquid with unit friction: the exact double integral
 * (1/kT) ∫ e^{U(y)/kT} ∫_{−∞}^y e^{−U(z)/kT} dz dy.
 */
export function crossingTime(barrier: number, T: number): number {
  const LO = -3;
  const steps = 1200;
  const h = (1 - LO) / steps;
  let inner = 0;
  let outer = 0;
  let before = Math.exp(-wellEnergy(LO, barrier) / T);
  let last = 0;
  for (let i = 1; i <= steps; i++) {
    const x = LO + i * h;
    const here = Math.exp(-wellEnergy(x, barrier) / T);
    inner += ((before + here) / 2) * h;
    before = here;
    if (x < -1 - 1e-9) continue;
    const f = Math.exp(wellEnergy(x, barrier) / T) * inner;
    if (x > -1 + 1e-9) outer += ((last + f) / 2) * h;
    last = f;
  }
  return outer / T;
}

/** Kramers’s estimate of the rate for a high barrier: (√32 B/2π) e^{−B/kT}. */
export const kramersRate = (barrier: number, T: number): number => ((Math.sqrt(32) * barrier) / (2 * Math.PI)) * Math.exp(-barrier / T);

/** Separate particles jostled in the double well. */
export interface Jostled {
  x: Float64Array;
  /** The well each was last at the bottom of: −1 or +1. */
  home: Int8Array;
  hops: number;
  /** Particles × time since the counters were zeroed. */
  time: number;
  rng: Rng;
}

export function createJostled(n: number, seed: number): Jostled {
  return { x: new Float64Array(n).fill(-1), home: new Int8Array(n).fill(-1), hops: 0, time: 0, rng: makeRng(seed) };
}

/** Time step of the jostling. */
export const JOSTLE_STEP = 0.002;

/** Steps of x += −U′(x) h + √(2T h) × (a bell-curve number), counting arrivals at the bottom of the other well. */
export function jostle(s: Jostled, barrier: number, T: number, steps: number): void {
  const { x, home, rng } = s;
  const h = JOSTLE_STEP;
  const kick = Math.sqrt(2 * T * h);
  for (let k = 0; k < steps; k++) {
    for (let i = 0; i < x.length; i++) {
      const at = x[i];
      const next = at - 4 * barrier * at * (at * at - 1) * h + kick * rng.gaussian();
      x[i] = next;
      if (home[i] < 0 ? next >= 1 : next <= -1) {
        home[i] = home[i] < 0 ? 1 : -1;
        s.hops++;
      }
    }
  }
  s.time += x.length * steps * h;
}

// ---------------------------------------------------------------------------
// Hydrogen in stars

/** Ratio of atoms that have lost one electron to those that have not (Saha), at electron pressure pe in Pa and ionisation energy chi in eV. */
function sahaRatio(T: number, pe: number, chi: number, zNeutral: number, zIon: number): number {
  const density = ((2 * Math.PI * ELECTRON_MASS * K_B * T) / (H_PLANCK * H_PLANCK)) ** 1.5;
  return ((2 * K_B * T) / pe) * (zIon / zNeutral) * density * Math.exp((-chi * E_CHARGE) / (K_B * T));
}

/** Ionisation energy of hydrogen and height of its second level, eV. */
const RYDBERG = 13.5984;
export const SECOND_LEVEL = 0.75 * RYDBERG;

export interface HydrogenStates {
  /** Of the neutral atoms, the share in the second level. */
  excited: number;
  /** Share of all atoms that are neutral. */
  neutral: number;
  /** Share of all atoms that are neutral and in the second level: the ones that make the Balmer lines. */
  ready: number;
}

/** Hydrogen at temperature T and electron pressure pe (Pa), taking neutral atoms to be in the first two levels. */
export function hydrogenStates(T: number, pe: number): HydrogenStates {
  // Eight states at n = 2 against two at n = 1.
  const ratio = 4 * Math.exp((-SECOND_LEVEL * E_CHARGE) / (K_B * T));
  const excited = ratio / (1 + ratio);
  const neutral = 1 / (1 + sahaRatio(T, pe, RYDBERG, 2, 1));
  return { excited, neutral, ready: excited * neutral };
}

/** Temperature at which the share ready to make Balmer lines is greatest. */
export function balmerPeak(pe: number): number {
  let a = 3000;
  let b = 40_000;
  const r = (Math.sqrt(5) - 1) / 2;
  const f = (T: number) => hydrogenStates(T, pe).ready;
  while (b - a > 0.5) {
    const c = b - r * (b - a);
    const d = a + r * (b - a);
    if (f(c) > f(d)) b = d;
    else a = c;
  }
  return (a + b) / 2;
}

/** Share of calcium atoms that have lost exactly one electron and can absorb the H and K lines (partition functions held at their values near 5800 K). */
export function calciumReady(T: number, pe: number): number {
  const first = sahaRatio(T, pe, 6.113, 1.32, 2.3);
  const second = sahaRatio(T, pe, 11.872, 2.3, 1);
  return (2 / 2.3) / (1 + second + 1 / first);
}

/** Wavelength in nm of the Balmer line from level n to level 2. */
export const balmerWavelength = (n: number): number => 364.6 / (1 - 4 / (n * n));

// ---------------------------------------------------------------------------
// Ion channels

/** Chance that a two-state channel is open at voltage v (mV), half-open at v0, with z electron charges crossing the membrane's field. */
export function openProbability(v: number, v0: number, z: number, kelvin: number): number {
  return 1 / (1 + Math.exp((-z * E_CHARGE * (v - v0) * 1e-3) / (K_B * kelvin)));
}

/** kT/ze in millivolts. */
export const thermalVoltage = (z: number, kelvin: number): number => (1e3 * K_B * kelvin) / (z * E_CHARGE);

/** Channels that flicker open and shut independently. */
export interface Channels {
  open: Uint8Array;
  rng: Rng;
}

export function createChannels(n: number, seed: number): Channels {
  return { open: new Uint8Array(n), rng: makeRng(seed) };
}

/** Advance by dt, with p the chance of being open at balance and `rate` the total rate of flipping at p = ½, held the same either way up. Returns the number open. */
export function flickerChannels(c: Channels, p: number, rate: number, dt: number): number {
  // Opening and shutting rates (rate/2)·√(p/(1−p)) and its reciprocal: their ratio is the Boltzmann factor.
  const r = Math.sqrt(Math.max(1e-12, p) / Math.max(1e-12, 1 - p));
  const total = (rate / 2) * (r + 1 / r);
  const decay = Math.exp(-total * dt);
  let count = 0;
  for (let i = 0; i < c.open.length; i++) {
    const chance = p + (c.open[i] - p) * decay;
    c.open[i] = c.rng.uniform() < chance ? 1 : 0;
    count += c.open[i];
  }
  return count;
}

// ---------------------------------------------------------------------------
// Magnets

/** Magnetisation over its greatest value, for μB/kT = x. */
export const magnetisation = (x: number): number => Math.tanh(x);

/** Entropy per spin, in k, for μB/kT = x. */
export function spinEntropy(x: number): number {
  const a = Math.abs(x);
  // ln(2 cosh a) − a tanh a, written so that a large a cancels nothing.
  return Math.log1p(Math.exp(-2 * a)) + a * (1 - Math.tanh(a));
}

/** Field (T) that the spins feel: the applied one and a residual one of their own making, at right angles. */
export const feltField = (applied: number, residual: number): number => Math.hypot(applied, residual);

/** Temperature after an insulated change of field from b0 to b1: the spins keep their entropy, so T follows the field felt. */
export function demagnetised(T: number, b0: number, b1: number, residual: number): number {
  return (T * feltField(b1, residual)) / feltField(b0, residual);
}

/** μB/kT for an electron spin, field in tesla. */
export const spinRatio = (field: number, kelvin: number): number => (MU_BOHR * field) / (K_B * kelvin);

/** Spins that flip up and down in contact with a bath. */
export interface Spins {
  up: Uint8Array;
  rng: Rng;
}

export function createSpins(n: number, seed: number): Spins {
  const rng = makeRng(seed);
  return { up: Uint8Array.from({ length: n }, () => (rng.uniform() < 0.5 ? 1 : 0)), rng };
}

/** Let `tries` randomly chosen spins be reset by the bath, up with the Boltzmann chance. Returns the magnetisation now. */
export function flipSpins(s: Spins, x: number, tries: number): number {
  const chance = 1 / (1 + Math.exp(-2 * x));
  for (let t = 0; t < tries; t++) s.up[s.rng.int(s.up.length)] = s.rng.uniform() < chance ? 1 : 0;
  let up = 0;
  for (const u of s.up) up += u;
  return (2 * up) / s.up.length - 1;
}

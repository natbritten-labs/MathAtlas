/**
 * Entropy for the lesson "Temperature and the Second Law": counted exactly for
 * blocks of oscillators and spins, from the Sackur–Tetrode formula for a real
 * gas, as a running account of real processes, and as a measure of mixing.
 *
 * Counted entropies are in units of Boltzmann's constant and counted energies
 * in quanta, so a temperature is in quanta per k. Everything else is in SI.
 */

import { makeRng, type Rng } from '@/lib/mechanics/numerics';
import { createGas, type Gas } from './gas';
import { C_LIGHT, H_PLANCK, K_B, N_A, R_GAS, ZERO_C } from './constants';

// ---------------------------------------------------------------------------
// Counting

const FACTORIALS = (() => {
  const table = new Float64Array(257);
  for (let n = 2; n < table.length; n++) table[n] = table[n - 1] + Math.log(n);
  return table;
})();

/** ln n! for a whole number n: summed for small n, Stirling's series above. */
function lnFactorial(n: number): number {
  if (n < FACTORIALS.length) return FACTORIALS[n];
  const inv = 1 / n;
  return n * Math.log(n) - n + 0.5 * Math.log(2 * Math.PI * n) + inv / 12 - inv ** 3 / 360 + inv ** 5 / 1260;
}

/** ln of the number of ways to choose k things from n; −Infinity when there are none. */
export function lnChoose(n: number, k: number): number {
  if (k < 0 || k > n) return -Infinity;
  return lnFactorial(n) - lnFactorial(k) - lnFactorial(n - k);
}

/** A body of n oscillators that hold any number of quanta each, or n spins that hold at most one. */
export interface Body {
  kind: 'solid' | 'spins';
  n: number;
}

/** The most quanta a body can hold. */
export const capacityOf = (b: Body): number => (b.kind === 'spins' ? b.n : Infinity);

/** Entropy, ln Ω, of a body holding q quanta. */
export function entropyOf(b: Body, q: number): number {
  return b.kind === 'spins' ? lnChoose(b.n, q) : q < 0 ? -Infinity : lnChoose(q + b.n - 1, q);
}

/** Slope of entropy against energy, 1/T: the change over the two quanta around q, or over the one quantum at an end of the range. */
export function slopeOf(b: Body, q: number): number {
  const lo = Math.max(0, q - 1);
  const hi = Math.min(capacityOf(b), q + 1);
  return (entropyOf(b, hi) - entropyOf(b, lo)) / (hi - lo);
}

/** Temperature, in quanta per k: the reciprocal of the slope, infinite where the slope is zero. */
export function temperatureAt(b: Body, q: number): number {
  const slope = slopeOf(b, q);
  return Math.abs(slope) < 1e-12 ? Infinity : 1 / slope;
}

export interface Splits {
  /** Fewest and most quanta the first body can hold. */
  lo: number;
  hi: number;
  /** Total entropy for each number of quanta in the first body, from lo to hi. */
  total: number[];
  /** The first body's quanta at the greatest total. */
  peak: number;
}

/** Every way of sharing q quanta between two bodies. */
export function splitsOf(a: Body, b: Body, q: number): Splits {
  const lo = Math.max(0, q - Math.min(q, capacityOf(b)));
  const hi = Math.min(q, capacityOf(a));
  const total: number[] = [];
  let best = lo;
  for (let qA = lo; qA <= hi; qA++) {
    total.push(entropyOf(a, qA) + entropyOf(b, q - qA));
    if (total[qA - lo] > total[best - lo]) best = qA;
  }
  return { lo, hi, total, peak: best };
}

/** Mean and standard deviation of the first body's quanta when every arrangement of the pair is equally likely. */
export function splitSpread({ lo, total, peak }: Splits): { mean: number; sd: number } {
  let weight = 0;
  let first = 0;
  let second = 0;
  total.forEach((s, i) => {
    const w = Math.exp(s - total[peak - lo]);
    weight += w;
    first += w * (lo + i);
    second += w * (lo + i) ** 2;
  });
  const mean = first / weight;
  return { mean, sd: Math.sqrt(Math.max(0, second / weight - mean * mean)) };
}

/** Two bodies in contact, with every quantum in a definite place. */
export interface Pair {
  a: Body;
  b: Body;
  /** Quanta in each unit: the first a.n belong to the first body. */
  quanta: Int32Array;
  qA: number;
  qB: number;
  rng: Rng;
}

/** A pair whose two bodies are each in a random arrangement with the given number of quanta. */
export function createPair(a: Body, b: Body, qA: number, qB: number, seed: number): Pair {
  const rng = makeRng(seed);
  const quanta = new Int32Array(a.n + b.n);
  const fill = (body: Body, at: number, q: number) => {
    if (body.kind === 'spins') {
      // A random set of q spins, by shuffling.
      const order = Array.from({ length: body.n }, (_, i) => i);
      for (let i = 0; i < q; i++) {
        const j = i + rng.int(body.n - i);
        [order[i], order[j]] = [order[j], order[i]];
        quanta[at + order[i]] = 1;
      }
    } else {
      // Pólya's urn: each quantum joins a fresh oscillator or copies an earlier one, which makes all arrangements equally likely.
      const where: number[] = [];
      for (let k = 0; k < q; k++) {
        const r = rng.int(body.n + k);
        const i = r < body.n ? r : where[r - body.n];
        where.push(i);
        quanta[at + i]++;
      }
    }
  };
  fill(a, 0, qA);
  fill(b, a.n, qB);
  return { a, b, quanta, qA, qB, rng };
}

/**
 * Try `tries` hops of one quantum from a random unit to a random unit anywhere
 * in the pair. A hop and its reverse are equally likely, so in the long run
 * every arrangement with the same total energy is visited equally often.
 */
export function hop(pair: Pair, tries: number): void {
  const { a, b, quanta, rng } = pair;
  const n = quanta.length;
  for (let t = 0; t < tries; t++) {
    const i = rng.int(n);
    const j = rng.int(n);
    if (i === j || quanta[i] === 0) continue;
    if ((j < a.n ? a.kind : b.kind) === 'spins' && quanta[j] > 0) continue;
    quanta[i]--;
    quanta[j]++;
    if (i < a.n) pair.qA--;
    else pair.qB--;
    if (j < a.n) pair.qA++;
    else pair.qB++;
  }
}

// ---------------------------------------------------------------------------
// Large bodies, per unit

/** Entropy per unit of a large body with u quanta per unit. */
export function bulkEntropy(kind: Body['kind'], u: number): number {
  const xlnx = (x: number) => (x > 0 ? x * Math.log(x) : 0);
  return kind === 'solid' ? xlnx(1 + u) - xlnx(u) : -xlnx(u) - xlnx(1 - u);
}

/** Energy per unit of a large body at temperature T > 0. */
export function bulkEnergy(kind: Body['kind'], T: number): number {
  const x = 1 / T;
  return kind === 'solid' ? 1 / Math.expm1(x) : 1 / (Math.exp(x) + 1);
}

/** Heat capacity per unit of a large body at temperature T > 0. */
export function bulkCapacity(kind: Body['kind'], T: number): number {
  const x = 1 / T;
  if (x > 300) return 0;
  const half = kind === 'solid' ? Math.sinh(x / 2) : Math.cosh(x / 2);
  return (x / (2 * half)) ** 2;
}

/** Heat capacity per unit from counting alone: one step of energy over the change of 1/slope it makes. */
export function countedCapacity(b: Body, q: number): number {
  return 2 / (temperatureAt(b, q + 1) - temperatureAt(b, q - 1)) / b.n;
}

// ---------------------------------------------------------------------------
// The entropy of a real gas

/** Sackur–Tetrode entropy of a monatomic ideal gas, J/(mol K). Mass in kg per atom. */
export function sackurTetrode(mass: number, T: number, pressure: number): number {
  const thermal = H_PLANCK / Math.sqrt(2 * Math.PI * mass * K_B * T);
  const volumePerAtom = (K_B * T) / pressure;
  return R_GAS * (Math.log(volumePerAtom / thermal ** 3) + 2.5);
}

/** Entropy gained by n discs of a flat gas at fixed area as their temperature goes from t0 to T, in units of k: n ln(T/t0). */
export const discEntropyGain = (n: number, T: number, t0: number): number => n * Math.log(T / t0);

// ---------------------------------------------------------------------------
// Accounts of real processes. Each takes p, how far the process has gone, from
// 0 to 1, and returns the entropy each body has gained so far, in J/K.

/** Latent heat of melting ice, J/kg, and the specific heat of water, J/(kg K). */
export const MELTING_HEAT = 334_000;
const WATER_HEAT = 4184;
const G = 9.80665;

interface Entry {
  name: string;
  gain: number;
}

export interface Account {
  entries: Entry[];
  total: number;
}

const account = (entries: Entry[]): Account => ({ entries, total: entries.reduce((s, e) => s + e.gain, 0) });

/** Where two bodies of fixed heat capacities end up, K. */
export const finalTemperature = (cA: number, tA: number, cB: number, tB: number): number => (cA * tA + cB * tB) / (cA + cB);

/** A hot block and a cold block in contact. Heat capacities in J/K; p is the share of the heat that has crossed. */
export function conduction({ cA, tA, cB, tB }: { cA: number; tA: number; cB: number; tB: number }, p: number) {
  const end = finalTemperature(cA, tA, cB, tB);
  const a = tA + (end - tA) * p;
  const b = tB + (end - tB) * p;
  return {
    ...account([
      { name: 'block A', gain: cA * Math.log(a / tA) },
      { name: 'block B', gain: cB * Math.log(b / tB) },
    ]),
    a,
    b,
    heat: cA * (tA - a),
  };
}

/** Ice at 0 °C melting in a room, and the water then warming to the room. */
export function melting({ mass, room }: { mass: number; room: number }, p: number) {
  const roomK = room + ZERO_C;
  const melt = mass * MELTING_HEAT;
  const heat = p * (melt + mass * WATER_HEAT * room);
  const melted = Math.min(1, heat / melt);
  const water = ZERO_C + Math.max(0, heat - melt) / (mass * WATER_HEAT);
  return {
    ...account([
      { name: 'the ice, melting', gain: Math.min(heat, melt) / ZERO_C },
      { name: 'the water, warming', gain: mass * WATER_HEAT * Math.log(water / ZERO_C) },
      { name: 'the room', gain: -heat / roomK },
    ]),
    heat,
    melted,
    water,
  };
}

/** A gas at the temperature of its surroundings, expanding by a factor. `share` is the fraction of the greatest possible work it does: 0 into a vacuum, 1 infinitely slowly. */
export function expansion({ moles, ratio, share, T }: { moles: number; ratio: number; share: number; T: number }, p: number) {
  const volume = 1 + (ratio - 1) * p;
  const gain = moles * R_GAS * Math.log(volume);
  return {
    ...account([
      { name: 'the gas', gain },
      { name: 'the surroundings', gain: -share * gain },
    ]),
    volume,
    work: share * T * gain,
  };
}

/** A weight falling into a lake. Mass in kg, height in m, lake in °C. */
export function fallingWeight({ mass, height, lake }: { mass: number; height: number; lake: number }, p: number) {
  const heat = mass * G * height * p;
  return {
    ...account([
      { name: 'the weight', gain: 0 },
      { name: 'the lake', gain: heat / (lake + ZERO_C) },
    ]),
    heat,
  };
}

/** Water at 0 °C frozen in a freezer. `quality` is the machine's performance as a fraction of Carnot's. */
export function freezing({ mass, cabinet, room, quality }: { mass: number; cabinet: number; room: number; quality: number }, p: number) {
  const heat = mass * MELTING_HEAT * p;
  const cold = cabinet + ZERO_C;
  const work = (heat * Math.max(0, room - cabinet)) / cold / quality;
  return {
    ...account([
      { name: 'the water', gain: -heat / ZERO_C },
      { name: 'the room', gain: (heat + work) / (room + ZERO_C) },
    ]),
    heat,
    work,
  };
}

/** An engine between two reservoirs doing a fraction of Carnot's work. */
export function engine({ hot, cold, heat, fraction }: { hot: number; cold: number; heat: number; fraction: number }, p: number) {
  return claimedEngine({ hot, cold, heat, efficiency: fraction * (1 - cold / hot) }, p);
}

/** An engine that claims any efficiency from 0 to 1, possible or not. */
export function claimedEngine({ hot, cold, heat, efficiency }: { hot: number; cold: number; heat: number; efficiency: number }, p: number) {
  const taken = heat * p;
  const work = efficiency * taken;
  return {
    ...account([
      { name: 'hot reservoir', gain: -taken / hot },
      { name: 'cold reservoir', gain: (taken - work) / cold },
    ]),
    taken,
    work,
  };
}

/** Heat moved from a cold body to a hot one with a given amount of work, possible or not. */
export function uphill({ hot, cold, heat, work }: { hot: number; cold: number; heat: number; work: number }, p: number) {
  return {
    ...account([
      { name: 'cold body', gain: (-heat * p) / cold },
      { name: 'hot body', gain: ((heat + work) * p) / hot },
    ]),
    /** The least work that would keep the total from falling. */
    needed: heat * (hot / cold - 1),
  };
}

/** Sunlight arriving at the top of the atmosphere, W/m² (facing the Sun). */
const SOLAR_CONSTANT = 1361;
/** Stefan–Boltzmann constant, W/(m² K⁴). */
const STEFAN = (2 * Math.PI ** 5 * K_B ** 4) / (15 * H_PLANCK ** 3 * C_LIGHT ** 2);
/** Mean energy of a photon of thermal light, in units of kT: Γ(4)ζ(4) / Γ(3)ζ(3). */
const MEAN_PHOTON = Math.PI ** 4 / (30 * 1.2020569031595942);
const DAY = 86_400;

/**
 * An average square metre of the Earth over one day: sunlight in, the same
 * energy out as infrared. The entropy of thermal radiation carrying energy E at
 * temperature T is 4E/3T.
 */
export function earth({ sun, albedo }: { sun: number; albedo: number }, p: number) {
  const flux = (SOLAR_CONSTANT * (1 - albedo)) / 4;
  const glow = (flux / STEFAN) ** 0.25;
  const energy = flux * DAY * p;
  return {
    ...account([
      { name: 'sunlight, used up', gain: (-4 * energy) / (3 * sun) },
      { name: 'infrared, sent out', gain: (4 * energy) / (3 * glow) },
    ]),
    flux,
    glow,
    energy,
    /** Photons sent out for each one that arrives. */
    photons: sun / glow,
    photonsIn: (flux * DAY) / (MEAN_PHOTON * K_B * sun),
  };
}

// ---------------------------------------------------------------------------
// Mixing two gases

const xlnx = (x: number) => (x > 0 ? x * Math.log(x) : 0);

/** Entropy of mixing of nA and nB particles, in units of k, from their proportions alone. */
export const idealMixing = (nA: number, nB: number): number => xlnx(nA + nB) - xlnx(nA) - xlnx(nB);

/** Two equal gases of discs in the halves of one box of unit height, with a partition between them. Kind 0 starts in the first half. */
export function createHalves(n: number, half: number, radius: number, seed: number): Gas {
  const each = n / 2;
  const gas = createGas({ n, width: 2 * half, height: 1, radius, temperature: 1, seed });
  for (const kind of [0, 1]) {
    const part = createGas({ n: each, width: half, height: 1, radius, temperature: 1, seed: seed + 1 + kind });
    for (let i = 0; i < each; i++) {
      gas.x[kind * each + i] = part.x[i] + kind * half;
      gas.y[kind * each + i] = part.y[i];
      gas.kind[kind * each + i] = kind;
    }
  }
  gas.partition = { x: half, gapFrom: 0, gapTo: 0 };
  return gas;
}

export interface MixingMeasure {
  /** Entropy of mixing seen on this grid, in units of k. */
  entropy: number;
  /** What the same grid would show on average if the labels were dealt out at random. */
  shuffled: number;
}

/** Mixing as seen on a grid that records only how many of each kind are in each cell. Kind 1 is the second gas. */
export function measureMixing(
  x: ArrayLike<number>,
  y: ArrayLike<number>,
  kind: ArrayLike<number>,
  n: number,
  box: { width: number; height: number },
  columns: number,
  rows: number,
): MixingMeasure {
  const first = new Int32Array(columns * rows);
  const second = new Int32Array(columns * rows);
  let nB = 0;
  for (let i = 0; i < n; i++) {
    const cx = Math.min(columns - 1, Math.max(0, Math.floor((x[i] / box.width) * columns)));
    const cy = Math.min(rows - 1, Math.max(0, Math.floor((y[i] / box.height) * rows)));
    if (kind[i] === 1) {
      second[cy * columns + cx]++;
      nB++;
    } else {
      first[cy * columns + cx]++;
    }
  }
  const known = new Map<number, number>();
  let entropy = 0;
  let shuffled = 0;
  for (let c = 0; c < first.length; c++) {
    const size = first[c] + second[c];
    if (size === 0) continue;
    entropy += idealMixing(first[c], second[c]);
    let mean = known.get(size);
    if (mean === undefined) {
      mean = shuffledMixing(n - nB, nB, size);
      known.set(size, mean);
    }
    shuffled += mean;
  }
  return { entropy, shuffled };
}

/** Average entropy of mixing of a cell of `size` particles drawn at random from nA + nB. */
function shuffledMixing(nA: number, nB: number, size: number): number {
  const all = lnChoose(nA + nB, size);
  let mean = 0;
  for (let k = Math.max(0, size - nB); k <= Math.min(size, nA); k++) {
    mean += Math.exp(lnChoose(nA, k) + lnChoose(nB, size - k) - all) * idealMixing(k, size - k);
  }
  return mean;
}

/**
 * Particles on a lattice of two halves with `sites` cells each, at most one
 * particle per cell and `n` particles in each half. ln of the number of
 * arrangements before the partition is pulled out, and after.
 */
export interface GibbsCount {
  before: number;
  after: number;
  change: number;
}

export type Particles = 'identical' | 'different' | 'labelled';

export function gibbsCount(particles: Particles, n: number, sites: number): GibbsCount {
  let before = 2 * lnChoose(sites, n);
  let after = lnChoose(2 * sites, 2 * n);
  // Which of the occupied cells hold the first gas?
  if (particles === 'different') after += lnChoose(2 * n, n);
  // Which particle is in which occupied cell?
  if (particles === 'labelled') {
    before += 2 * lnFactorial(n);
    after += lnFactorial(2 * n);
  }
  return { before, after, change: after - before };
}

/** One arrangement on a small lattice: for each cell 0 empty, 1 first gas, 2 second gas; and whether it was possible before mixing. */
export interface Arrangement {
  cells: number[];
  before: boolean;
}

/** Every arrangement of a small lattice after the partition is out, in full. */
export function listArrangements(particles: 'identical' | 'different', n: number, sites: number): Arrangement[] {
  const out: Arrangement[] = [];
  const cells = new Array<number>(2 * sites).fill(0);
  const place = (at: number, leftA: number, leftB: number) => {
    if (leftA + leftB > cells.length - at) return;
    if (at === cells.length) {
      const inFirst = (kind: number) => cells.slice(0, sites).filter((c) => c === kind).length;
      const before = particles === 'identical' ? inFirst(1) === n : inFirst(1) === n && inFirst(2) === 0;
      out.push({ cells: cells.slice(), before });
      return;
    }
    place(at + 1, leftA, leftB);
    if (leftA > 0) {
      cells[at] = 1;
      place(at + 1, leftA - 1, leftB);
    }
    if (leftB > 0) {
      cells[at] = 2;
      place(at + 1, leftA, leftB - 1);
    }
    cells[at] = 0;
  };
  if (particles === 'identical') place(0, 2 * n, 0);
  else place(0, n, n);
  return out;
}

// ---------------------------------------------------------------------------
// Stirring

/** Short slides that make up one stroke of the stirrer. */
export const TICKS_PER_STROKE = 24;
const STROKES = 24;
/** The furthest a stirring can go, in ticks. */
export const MAX_TICKS = TICKS_PER_STROKE * STROKES;
const WHOLE = 2 ** 32;

/**
 * Dye stirred in a square whose opposite edges are joined. Each stroke slides
 * the rows (or, by turns, the columns) by a sine of their height, so no patch
 * changes its area. Positions are whole numbers of 2⁻³² of the side: a stroke
 * backwards undoes a stroke forwards to the last digit.
 */
export interface Dye {
  n: number;
  x: Uint32Array;
  y: Uint32Array;
  tick: number;
  /** Phase of each stroke's sine, as a fraction of a turn. */
  phases: Float64Array;
  /** How far the stirrer slides a row at most in a stroke, as a fraction of the side. */
  strength: number;
  rng: Rng;
}

export function createDye(n: number, centre: [number, number], radius: number, strength: number, seed: number): Dye {
  const rng = makeRng(seed);
  const dye: Dye = {
    n,
    x: new Uint32Array(n),
    y: new Uint32Array(n),
    tick: 0,
    phases: Float64Array.from({ length: STROKES }, () => rng.uniform()),
    strength,
    rng,
  };
  for (let i = 0; i < n; i++) {
    const r = radius * Math.sqrt(rng.uniform());
    const angle = 2 * Math.PI * rng.uniform();
    dye.x[i] = Math.round((centre[0] + r * Math.cos(angle)) * WHOLE);
    dye.y[i] = Math.round((centre[1] + r * Math.sin(angle)) * WHOLE);
  }
  return dye;
}

/** One short slide, forwards (+1) or backwards (−1). `jiggle` is the standard deviation of a random step added to each point, as a fraction of the side. Returns false at either end of the stirring. */
export function stir(dye: Dye, direction: 1 | -1, jiggle = 0): boolean {
  if (direction > 0 ? dye.tick >= MAX_TICKS : dye.tick <= 0) return false;
  const index = direction > 0 ? dye.tick : dye.tick - 1;
  const stroke = Math.floor(index / TICKS_PER_STROKE);
  const [moving, still] = stroke % 2 === 0 ? [dye.x, dye.y] : [dye.y, dye.x];
  const reach = (dye.strength / TICKS_PER_STROKE) * WHOLE;
  const turn = (2 * Math.PI) / WHOLE;
  const phase = 2 * Math.PI * dye.phases[stroke];
  for (let i = 0; i < dye.n; i++) {
    moving[i] += direction * Math.round(reach * Math.sin(turn * still[i] + phase));
    if (jiggle > 0) {
      dye.x[i] += Math.round(dye.rng.gaussian() * jiggle * WHOLE);
      dye.y[i] += Math.round(dye.rng.gaussian() * jiggle * WHOLE);
    }
  }
  dye.tick += direction;
  return true;
}

/** Position of one point of dye, from 0 to 1 each way. */
export const dyePoint = (dye: Dye, i: number): [number, number] => [dye.x[i] / WHOLE, dye.y[i] / WHOLE];

/** Coarse-grained entropy of the dye on a grid of cells × cells, in units of k per point. */
export function dyeEntropy(dye: Dye, cells: number): number {
  const counts = new Int32Array(cells * cells);
  for (let i = 0; i < dye.n; i++) {
    counts[Math.floor((dye.y[i] / WHOLE) * cells) * cells + Math.floor((dye.x[i] / WHOLE) * cells)]++;
  }
  let sum = 0;
  for (let c = 0; c < counts.length; c++) sum += xlnx(counts[c]);
  return dye.n > 0 ? Math.log(dye.n) - sum / dye.n : 0;
}

/** Average of dyeEntropy for n points scattered at random: a little under 2 ln(cells), because the points are few. */
export function scatteredEntropy(n: number, cells: number): number {
  const total = cells * cells;
  const p = 1 / total;
  if (total === 1) return 0;
  const mean = n * p;
  const reach = 12 * Math.sqrt(mean) + 30;
  let sum = 0;
  for (let k = Math.max(2, Math.floor(mean - reach)); k <= Math.min(n, mean + reach); k++) {
    sum += Math.exp(lnChoose(n, k) + k * Math.log(p) + (n - k) * Math.log1p(-p)) * xlnx(k);
  }
  return Math.log(n) - (total * sum) / n;
}

/**
 * How far stirring has stretched a tiny circle of dye at each of a sample of
 * starting points: the longer axis of the ellipse over the radius. The product
 * of the two axes is the area, which each slide leaves alone.
 */
export function stretches(dye: Dye, start: readonly [number, number][]): { stretch: number; area: number }[] {
  return start.map(([x0, y0]) => {
    let x = x0;
    let y = y0;
    let [a, b, c, d] = [1, 0, 0, 1];
    for (let t = 0; t < dye.tick; t++) {
      const stroke = Math.floor(t / TICKS_PER_STROKE);
      const reach = dye.strength / TICKS_PER_STROKE;
      const phase = 2 * Math.PI * dye.phases[stroke];
      if (stroke % 2 === 0) {
        const angle = 2 * Math.PI * y + phase;
        const k = 2 * Math.PI * reach * Math.cos(angle);
        x += reach * Math.sin(angle);
        a += k * c;
        b += k * d;
      } else {
        const angle = 2 * Math.PI * x + phase;
        const k = 2 * Math.PI * reach * Math.cos(angle);
        y += reach * Math.sin(angle);
        c += k * a;
        d += k * b;
      }
    }
    const area = a * d - b * c;
    const sum = a * a + b * b + c * c + d * d;
    return { stretch: Math.sqrt((sum + Math.sqrt(Math.max(0, sum * sum - 4 * area * area))) / 2), area };
  });
}

// ---------------------------------------------------------------------------
// Work from mixing

/** Work a gas does on a membrane that only it cannot pass, expanding slowly by a factor at constant temperature, J. */
export const membraneWork = (moles: number, T: number, factor: number): number => moles * R_GAS * T * Math.log(factor);

const SALT_MOLAR_MASS = 0.058_44; // kg/mol, sodium chloride

/** Osmotic pressure of salt water, Pa: van ’t Hoff’s ideal law, two ions per unit of salt, times a correction for real solutions. */
export function osmoticPressure(gramsPerLitre: number, T: number, correction = 1): number {
  return correction * 2 * (gramsPerLitre / SALT_MOLAR_MASS) * R_GAS * T;
}

/** Greatest work from letting a volume of fresh water into a volume of salt water, J (volumes in m³; a dilute solution). */
export function saltWork(river: number, sea: number, pressure: number): number {
  return sea > 0 ? pressure * sea * Math.log1p(river / sea) : 0;
}

/** Entropy per particle in units of k, from an entropy per mole. */
export const perParticle = (perMole: number): number => perMole / (K_B * N_A);

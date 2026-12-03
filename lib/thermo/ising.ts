/**
 * The Ising model: spins s = ±1 on a periodic lattice, each bond between
 * neighbours worth −J s s′ and each spin worth −h s in a field.
 *
 * Units: k = 1 and, unless a J is passed, J = 1, so temperatures are in units
 * of J/k and energies in units of J. Energies and magnetisations are per spin
 * unless a name says otherwise.
 *
 * In this file:
 *  - the lattice, in any number of dimensions (a square lattice of side L has
 *    site i = x + L·y), with three updates that each leave the Boltzmann
 *    distribution alone: Metropolis and heat bath (one spin at a time, sites
 *    chosen at random, so each step obeys detailed balance) and Wolff's
 *    clusters;
 *  - measurement: energy, magnetisation, staggered magnetisation, the
 *    correlation function, a tally that turns a run into ⟨E⟩, ⟨|m|⟩, heat
 *    capacity, susceptibility and Binder cumulant with errors, and the
 *    autocorrelation time of a series;
 *  - what is known exactly for the infinite square lattice: T_c, Onsager's
 *    energy and heat capacity, Yang's magnetisation, the tension of a wall
 *    and the correlation length above T_c; and the mean-field answer.
 *
 * Exact counts on small lattices, strips, chains and polygons are in
 * `ising-counting.ts`.
 */

import { fitLine } from './brownian';

/* ------------------------------------------------------------------ */
/* The lattice                                                         */
/* ------------------------------------------------------------------ */

export interface Lattice {
  /** Side, in spins. */
  L: number;
  /** Number of dimensions. */
  d: number;
  /** Number of spins, L^d. */
  N: number;
  /** The spins, each +1 or −1. */
  s: Int8Array;
  /** The 2d neighbours of site i are nb[2d·i … 2d·i + 2d − 1]. */
  nb: Int32Array;
  /** State of the random number generator. */
  rng: Int32Array;
  /** Scratch space for clusters. */
  stack: Int32Array;
}

export type Start = 'up' | 'down' | 'random';

/** A periodic lattice of side L in d dimensions. A side of 2 gives every pair of neighbours two bonds. */
export function createLattice(L: number, seed: number, start: Start = 'random', d = 2): Lattice {
  const N = L ** d;
  const z = 2 * d;
  const nb = new Int32Array(N * z);
  let stride = 1;
  for (let axis = 0; axis < d; axis++) {
    for (let i = 0; i < N; i++) {
      const c = Math.floor(i / stride) % L;
      nb[z * i + 2 * axis] = c === L - 1 ? i - (L - 1) * stride : i + stride;
      nb[z * i + 2 * axis + 1] = c === 0 ? i + (L - 1) * stride : i - stride;
    }
    stride *= L;
  }
  const rng = new Int32Array([0x9e3779b9, Math.imul(seed, 0x6d2b79f5), seed ^ 0x5bd1e995, 1]);
  for (let i = 0; i < 16; i++) nextInt(rng);
  const lat: Lattice = { L, d, N, s: new Int8Array(N), nb, rng, stack: new Int32Array(N) };
  fill(lat, start);
  return lat;
}

/** Set every spin: all up, all down, or each at random. */
export function fill(lat: Lattice, start: Start): void {
  for (let i = 0; i < lat.N; i++) lat.s[i] = start === 'up' ? 1 : start === 'down' ? -1 : nextInt(lat.rng) & 1 ? 1 : -1;
}

/** A whole number on [0, 2³²), by Doty-Humphrey's small fast counter (sfc32). */
function nextInt(r: Int32Array): number {
  const t = (((r[0] + r[1]) | 0) + r[3]) | 0;
  r[3] = (r[3] + 1) | 0;
  r[0] = r[1] ^ (r[1] >>> 9);
  r[1] = (r[2] + (r[2] << 3)) | 0;
  r[2] = (r[2] << 21) | (r[2] >>> 11);
  r[2] = (r[2] + t) | 0;
  return t >>> 0;
}

/** A random number on [0, 1) from the lattice's own generator. */
export function uniform(lat: Lattice): number {
  return nextInt(lat.rng) / 4294967296;
}

/* ------------------------------------------------------------------ */
/* Updates                                                             */
/* ------------------------------------------------------------------ */

/** A temperature, a coupling between neighbours and a field. T = 0 is allowed. */
export interface Conditions {
  T: number;
  J?: number;
  h?: number;
}

export type Rule = 'metropolis' | 'heat-bath';

/** Energy needed to turn over a spin s whose neighbours sum to `sum`. */
export function flipCost(s: number, sum: number, J = 1, h = 0): number {
  return 2 * s * (J * sum + h);
}

/** Metropolis's chance of turning a spin over at an energy cost ΔE. */
export function metropolisChance(cost: number, T: number): number {
  if (cost <= 0) return 1;
  return T > 0 ? Math.exp(-cost / T) : 0;
}

/** The heat bath's chance: the spin is drawn afresh from its two Boltzmann weights. */
export function heatBathChance(cost: number, T: number): number {
  if (T > 0) return 1 / (1 + Math.exp(cost / T));
  return cost < 0 ? 1 : cost > 0 ? 0 : 0.5;
}

/** Sum of the neighbours of site i. */
export function neighbourSum(lat: Lattice, i: number): number {
  const z = 2 * lat.d;
  let sum = 0;
  for (let k = z * i; k < z * i + z; k++) sum += lat.s[lat.nb[k]];
  return sum;
}

export interface Trial {
  cost: number;
  chance: number;
  /** The random number drawn: the spin turns over if it is below the chance. */
  draw: number;
  flipped: boolean;
}

/** One trial on the spin at site i, reported in full. */
export function tryFlip(lat: Lattice, i: number, { T, J = 1, h = 0 }: Conditions, rule: Rule = 'metropolis'): Trial {
  const cost = flipCost(lat.s[i], neighbourSum(lat, i), J, h);
  const chance = rule === 'metropolis' ? metropolisChance(cost, T) : heatBathChance(cost, T);
  const draw = uniform(lat);
  const flipped = draw < chance;
  if (flipped) lat.s[i] = -lat.s[i];
  return { cost, chance, draw, flipped };
}

/**
 * Try to turn over `attempts` spins (by default one per site, a sweep), each
 * chosen at random. Returns the total change of energy, which is the heat
 * taken from the bath.
 */
export function sweep(lat: Lattice, { T, J = 1, h = 0 }: Conditions, rule: Rule = 'metropolis', attempts = lat.N): number {
  const { L, d, N, s, nb, rng } = lat;
  const z = 2 * d;
  const width = z + 1;
  // Chances as thresholds for a 32-bit random number, indexed by the spin and its neighbours' sum.
  const threshold = new Float64Array(2 * width);
  const costs = new Float64Array(2 * width);
  for (let up = 0; up < 2; up++) {
    for (let k = 0; k < width; k++) {
      const cost = flipCost(up ? 1 : -1, 2 * k - z, J, h);
      costs[up * width + k] = cost;
      threshold[up * width + k] = 4294967296 * (rule === 'metropolis' ? metropolisChance(cost, T) : heatBathChance(cost, T));
    }
  }
  let change = 0;
  if (d === 2) {
    for (let a = 0; a < attempts; a++) {
      const r = nextInt(rng);
      const i = ((((r >>> 16) * L) >>> 16) * L + (((r & 0xffff) * L) >>> 16)) | 0;
      const j = 4 * i;
      const si = s[i];
      const index = (si > 0 ? 5 : 0) + ((s[nb[j]] + s[nb[j + 1]] + s[nb[j + 2]] + s[nb[j + 3]] + 4) >> 1);
      if (nextInt(rng) < threshold[index]) {
        s[i] = -si;
        change += costs[index];
      }
    }
    return change;
  }
  for (let a = 0; a < attempts; a++) {
    const i = Math.floor((nextInt(rng) / 4294967296) * N);
    let sum = 0;
    for (let k = z * i; k < z * i + z; k++) sum += s[nb[k]];
    const index = (s[i] > 0 ? width : 0) + ((sum + z) >> 1);
    if (nextInt(rng) < threshold[index]) {
      s[i] = -s[i];
      change += costs[index];
    }
  }
  return change;
}

/**
 * One cluster of Wolff's algorithm (J = 1, no field): from a random seed, each
 * like neighbour of a member joins with probability 1 − e^(−2/T), and the
 * whole cluster turns over. Returns the number of spins turned.
 */
export function wolffStep(lat: Lattice, T: number): number {
  const { d, N, s, nb, rng, stack } = lat;
  const z = 2 * d;
  const join = T > 0 ? 4294967296 * -Math.expm1(-2 / T) : 4294967296;
  const seed = Math.floor((nextInt(rng) / 4294967296) * N);
  const old = s[seed];
  s[seed] = -old;
  stack[0] = seed;
  let top = 1;
  let size = 1;
  while (top > 0) {
    const j = z * stack[--top];
    for (let k = j; k < j + z; k++) {
      const n = nb[k];
      if (s[n] === old && nextInt(rng) < join) {
        s[n] = -old;
        stack[top++] = n;
        size++;
      }
    }
  }
  return size;
}

/** A fixed number of Wolff clusters. Returns the number of spins turned over. */
export function wolffSteps(lat: Lattice, T: number, clusters: number): number {
  let turned = 0;
  for (let k = 0; k < clusters; k++) turned += wolffStep(lat, T);
  return turned;
}

/**
 * Settle a lattice with Wolff clusters, turning over about `sweeps` × N spins,
 * and return how many clusters make about one sweep, for `wolffSteps` between
 * samples. (That number has to be fixed beforehand: stopping each time N spins
 * have been turned stops more often just after a large cluster, and the
 * samples then favour ordered states, badly so on a small lattice.)
 */
export function wolffSettle(lat: Lattice, T: number, sweeps: number): number {
  // The first half, whose clusters may be of another size, is not counted.
  for (let turned = 0; turned < (sweeps * lat.N) / 2; ) turned += wolffStep(lat, T);
  let turned = 0;
  let clusters = 0;
  while (turned < (sweeps * lat.N) / 2) {
    turned += wolffStep(lat, T);
    clusters++;
  }
  return Math.max(1, Math.round((lat.N * clusters) / turned));
}

/* ------------------------------------------------------------------ */
/* Measuring                                                           */
/* ------------------------------------------------------------------ */

/** Mean spin, from −1 to 1. */
export function magnetisation(lat: Lattice): number {
  let sum = 0;
  for (let i = 0; i < lat.N; i++) sum += lat.s[i];
  return sum / lat.N;
}

/** Mean spin with every other site counted backwards: the order of an antiferromagnet on a square lattice. */
export function staggeredMagnetisation(lat: Lattice): number {
  const { L, N, s } = lat;
  let sum = 0;
  for (let i = 0; i < N; i++) sum += ((i % L) + Math.floor(i / L)) & 1 ? -s[i] : s[i];
  return sum / N;
}

/** Energy per spin. */
export function energy(lat: Lattice, J = 1, h = 0): number {
  const { d, N, s, nb } = lat;
  const z = 2 * d;
  let bonds = 0;
  let field = 0;
  for (let i = 0; i < N; i++) {
    let ahead = 0;
    for (let k = z * i; k < z * i + z; k += 2) ahead += s[nb[k]];
    bonds += s[i] * ahead;
    field += s[i];
  }
  return (-J * bonds - h * field) / N;
}

/** ⟨s_i s_(i+r)⟩ of one configuration of a square lattice, along rows and columns, for r = 0 … rMax (at most L/2). */
export function correlation(lat: Lattice, rMax: number): Float64Array {
  const { L, N, s } = lat;
  const out = new Float64Array(Math.min(rMax, Math.floor(L / 2)) + 1);
  for (let r = 0; r < out.length; r++) {
    let sum = 0;
    for (let y = 0; y < L; y++) {
      const row = L * y;
      const below = L * ((y + r) % L);
      for (let x = 0; x < L; x++) sum += s[row + x] * (s[row + ((x + r) % L)] + s[below + x]);
    }
    out[r] = sum / (2 * N);
  }
  return out;
}

/** A measured value and its standard error (NaN while there is too little to judge by). */
export interface Measured {
  value: number;
  error: number;
}

export interface Observables {
  /** Energy per spin. */
  e: Measured;
  /** ⟨|m|⟩. */
  m: Measured;
  /** Heat capacity per spin, N(⟨e²⟩ − ⟨e⟩²)/T². */
  C: Measured;
  /** Susceptibility per spin, N(⟨m²⟩ − ⟨|m|⟩²)/T. */
  chi: Measured;
  /** Binder's cumulant, 1 − ⟨m⁴⟩/3⟨m²⟩². */
  U: Measured;
}

/** Sums of e, e², |m|, m², m⁴. */
const MOMENTS = 5;

/** Energy, magnetisation, C, χ and U from the averages of e, e², |m|, m² and m⁴ over N spins at temperature T. */
export function fromMoments(a: ArrayLike<number>, N: number, T: number): [number, number, number, number, number] {
  return [a[0], a[2], (N * (a[1] - a[0] * a[0])) / (T * T), (N * (a[3] - a[2] * a[2])) / T, a[3] > 0 ? 1 - a[4] / (3 * a[3] * a[3]) : 0];
}

/**
 * Collects (e, m) from a run and turns them into averages. Errors come from
 * 32 to 64 blocks, which grow as the run does, by leaving out one block at a
 * time (the jackknife), so that they allow for successive samples being alike.
 */
export class Tally {
  private blocks: Float64Array[] = [];
  private size = 1;
  private current = new Float64Array(MOMENTS);
  private filled = 0;
  private total = new Float64Array(MOMENTS);
  count = 0;

  constructor(
    private N: number,
    private T: number,
  ) {}

  add(e: number, m: number): void {
    const m2 = m * m;
    const row = [e, e * e, Math.abs(m), m2, m2 * m2];
    for (let k = 0; k < MOMENTS; k++) {
      this.current[k] += row[k];
      this.total[k] += row[k];
    }
    this.count++;
    if (++this.filled < this.size) return;
    this.blocks.push(this.current);
    this.current = new Float64Array(MOMENTS);
    this.filled = 0;
    if (this.blocks.length < 64) return;
    this.blocks = Array.from({ length: 32 }, (_, i) => this.blocks[2 * i].map((v, k) => v + this.blocks[2 * i + 1][k]));
    this.size *= 2;
  }

  results(): Observables {
    const n = this.blocks.length;
    const value = fromMoments(this.total.map((v) => v / this.count), this.N, this.T);
    const spread = new Float64Array(MOMENTS);
    if (n >= 8) {
      const sum = new Float64Array(MOMENTS);
      for (const b of this.blocks) for (let k = 0; k < MOMENTS; k++) sum[k] += b[k];
      const without = this.blocks.map((b) => fromMoments(sum.map((v, k) => (v - b[k]) / ((n - 1) * this.size)), this.N, this.T));
      for (let k = 0; k < MOMENTS; k++) {
        const mean = without.reduce((acc, w) => acc + w[k], 0) / n;
        spread[k] = Math.sqrt(((n - 1) / n) * without.reduce((acc, w) => acc + (w[k] - mean) ** 2, 0));
      }
    } else spread.fill(NaN);
    const at = (k: number): Measured => ({ value: value[k], error: spread[k] });
    return { e: at(0), m: at(1), C: at(2), chi: at(3), U: at(4) };
  }
}

/**
 * The integrated autocorrelation time of a series, in samples: ½ + Σ ρ(t),
 * summed until t is six times the answer so far. Independent samples give ½.
 * A run needs to be a few hundred times longer than this to judge it.
 * The error is Madras and Sokal's estimate for that window.
 */
export function autocorrelationTime(series: ArrayLike<number>): Measured {
  const n = series.length;
  let mean = 0;
  for (let i = 0; i < n; i++) mean += series[i] / n;
  let variance = 0;
  for (let i = 0; i < n; i++) variance += (series[i] - mean) ** 2 / n;
  if (!(variance > 0)) return { value: NaN, error: NaN };
  let tau = 0.5;
  for (let t = 1; t < n / 2 && t < 6 * tau + 1; t++) {
    let sum = 0;
    for (let i = 0; i + t < n; i++) sum += (series[i] - mean) * (series[i + t] - mean);
    tau += sum / ((n - t) * variance);
  }
  return { value: tau, error: tau * Math.sqrt((2 * (12 * tau + 1)) / n) };
}

/**
 * Where two measured curves cross: the zero of a parabola fitted to a − b over
 * the temperatures given (at least four, close to the crossing), each point
 * weighted by its error. NaN if the parabola has no zero between them.
 */
export function crossing(Ts: readonly number[], a: readonly Measured[], b: readonly Measured[]): Measured {
  const none = { value: NaN, error: NaN };
  const n = Ts.length;
  if (n < 4) return none;
  const mid = (Ts[0] + Ts[n - 1]) / 2;
  const half = (Ts[n - 1] - Ts[0]) / 2;
  // Normal equations in x = (T − mid)/half, beside the identity, so that elimination leaves the covariances.
  const rows = [0, 1, 2].map((i) => [0, 0, 0, 0, ...[0, 1, 2].map((j) => (i === j ? 1 : 0))]);
  for (let k = 0; k < n; k++) {
    const weight = 1 / (a[k].error ** 2 + b[k].error ** 2);
    if (!Number.isFinite(weight)) continue;
    const x = (Ts[k] - mid) / half;
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) rows[i][j] += weight * x ** (i + j);
      rows[i][3] += weight * x ** i * (a[k].value - b[k].value);
    }
  }
  for (let i = 0; i < 3; i++) {
    const pivot = rows[i][i];
    if (!(Math.abs(pivot) > 0)) return none;
    for (let j = 0; j < 7; j++) rows[i][j] /= pivot;
    for (let r = 0; r < 3; r++) {
      if (r === i) continue;
      const f = rows[r][i];
      for (let j = 0; j < 7; j++) rows[r][j] -= f * rows[i][j];
    }
  }
  const [c0, c1, c2] = rows.map((r) => r[3]);
  const f = (x: number) => c0 + x * (c1 + x * c2);
  if (!(f(-1) * f(1) < 0)) return none;
  let lo = -1;
  let hi = 1;
  for (let k = 0; k < 60; k++) {
    const m = (lo + hi) / 2;
    if (f(m) * f(lo) > 0) lo = m;
    else hi = m;
  }
  const x = (lo + hi) / 2;
  const powers = [1, x, x * x];
  let variance = 0;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) variance += powers[i] * powers[j] * rows[i][4 + j];
  return { value: mid + half * x, error: (half * Math.sqrt(variance)) / Math.abs(c1 + 2 * c2 * x) };
}

/** Fit y = amplitude × x^exponent to measured values, weighted by their relative errors. */
export function powerLaw(xs: readonly number[], ys: readonly Measured[]): { amplitude: number; exponent: Measured } {
  const points = xs.map((x, i) => ({ x: Math.log(x), y: Math.log(ys[i].value), error: ys[i].error / ys[i].value }));
  const { intercept, slope, error } = fitLine(points.filter((p) => Number.isFinite(p.y) && p.error > 0));
  return { amplitude: Math.exp(intercept), exponent: { value: slope, error } };
}

/** Counts how often the magnetisation crosses from beyond one threshold to beyond the other. */
export class FlipCounter {
  private side = 0;
  flips = 0;
  samples = 0;

  constructor(private threshold: number) {}

  add(m: number): void {
    this.samples++;
    const now = m > this.threshold ? 1 : m < -this.threshold ? -1 : 0;
    if (now === 0 || now === this.side) return;
    if (this.side !== 0) this.flips++;
    this.side = now;
  }

  /** Samples per flip, and its standard error for flips that come at random; NaN before the first. */
  get wait(): Measured {
    if (this.flips === 0) return { value: NaN, error: NaN };
    const value = this.samples / this.flips;
    return { value, error: value / Math.sqrt(this.flips) };
  }
}

/** Area inside a closed loop of points (x, y), positive if it runs anticlockwise. */
export function loopArea(points: ArrayLike<[number, number]>): number {
  let area = 0;
  for (let i = 0; i < points.length; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[(i + 1) % points.length];
    area += (x0 * y1 - x1 * y0) / 2;
  }
  return area;
}

/* ------------------------------------------------------------------ */
/* The infinite square lattice, exactly                                */
/* ------------------------------------------------------------------ */

/** The critical temperature of the square lattice, 2/ln(1 + √2) = 2.26919 (in units of J/k): sinh(2/T) = 1. */
export const ISING_TC = 2 / Math.log(1 + Math.SQRT2);

/** Complete elliptic integrals K and E, from the complementary modulus k′ (so k² = 1 − k′²), by the arithmetic–geometric mean. */
export function ellipticKE(kPrime: number): { K: number; E: number } {
  let a = 1;
  let b = Math.abs(kPrime);
  if (b === 0) return { K: Infinity, E: 1 };
  let c = Math.sqrt(Math.max(0, 1 - b * b));
  let sum = (c * c) / 2;
  let power = 0.5;
  while (Math.abs(a - b) > 1e-15 * a) {
    const next = (a + b) / 2;
    c = (a - b) / 2;
    b = Math.sqrt(a * b);
    a = next;
    power *= 2;
    sum += power * c * c;
  }
  const K = Math.PI / (2 * a);
  return { K, E: K * (1 - sum) };
}

/** Onsager's energy per spin (1944). It is −√2 at T_c and −2 at T = 0. */
export function onsagerEnergy(T: number): number {
  if (T <= 0) return -2;
  const K = 1 / T;
  const kPrime = 2 * Math.tanh(2 * K) ** 2 - 1;
  const coth = 1 / Math.tanh(2 * K);
  if (kPrime === 0) return -coth;
  return -coth * (1 + (2 / Math.PI) * kPrime * ellipticKE(kPrime).K);
}

/** Onsager's heat capacity per spin, in units of k. Infinite at T_c, where it grows as −(8/π)K_c² ln|T − T_c|. */
export function onsagerHeatCapacity(T: number): number {
  if (T <= 0.05) return 0;
  const K = 1 / T;
  const kPrime = 2 * Math.tanh(2 * K) ** 2 - 1;
  if (kPrime === 0) return Infinity;
  const { K: K1, E: E1 } = ellipticKE(kPrime);
  return (2 / Math.PI) * (K / Math.tanh(2 * K)) ** 2 * (2 * K1 - 2 * E1 - (1 - kPrime) * (Math.PI / 2 + kPrime * K1));
}

/** Yang's spontaneous magnetisation (1952), (1 − sinh⁻⁴(2/T))^(1/8) below T_c and 0 above. */
export function yangMagnetisation(T: number): number {
  if (T >= ISING_TC) return 0;
  if (T <= 0) return 1;
  return (1 - Math.sinh(2 / T) ** -4) ** 0.125;
}

/** Free energy per unit length of a straight wall between up and down (Onsager 1944), 2 + T ln tanh(1/T): 2 at T = 0, and 0 from T_c upwards. */
export function wallTension(T: number): number {
  if (T >= ISING_TC) return 0;
  if (T <= 0) return 2;
  return 2 + T * Math.log(Math.tanh(1 / T));
}

/** Correlation length along a row above T_c, in lattice spacings: 1/ξ = −ln tanh(1/T) − 2/T. Infinite at T_c and below. */
export function correlationLength(T: number): number {
  const inverse = -Math.log(Math.tanh(1 / T)) - 2 / T;
  return T > ISING_TC && inverse > 0 ? 1 / inverse : Infinity;
}

/**
 * The mean-field magnetisation: the largest solution of m = tanh((z m + h)/T),
 * where each spin feels the average of its z neighbours. Orders below T = z.
 */
export function meanFieldMagnetisation(T: number, z = 4, h = 0): number {
  if (T <= 0) return 1;
  if (h === 0 && T >= z) return 0;
  // f(m) = tanh((z m + h)/T) − m is positive below the largest root and negative above it.
  let lo = 0;
  let hi = 1;
  if (h === 0) lo = Math.sqrt(Math.max(0, Math.min(1, 1 - T / z))) * 1e-3;
  for (let i = 0; i < 200 && hi - lo > 1e-15; i++) {
    const m = (lo + hi) / 2;
    if (Math.tanh((z * m + h) / T) > m) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}

/** Entropy per spin of N spins with mean m and no other constraint, in units of k. */
export function mixingEntropy(m: number): number {
  const term = (p: number) => (p > 0 ? -p * Math.log(p) : 0);
  return term((1 + m) / 2) + term((1 - m) / 2);
}

/** Mean-field free energy per spin at fixed m: −z m²/2 − h m − T × the entropy of mixing. */
export function meanFieldFreeEnergy(m: number, T: number, z = 4, h = 0): number {
  return (-z * m * m) / 2 - h * m - T * mixingEntropy(m);
}

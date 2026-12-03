/**
 * Critical points: pictures at every magnification, correlations, light
 * scattering, critical exponents and the collapse of data from several sizes.
 *
 * The simulations are those of `ising.ts` (k = 1, J = 1, periodic edges); here
 * are the measurements a critical point calls for, what is known exactly, and
 * the variations — other lattices, three colours, everyone a neighbour — that
 * show which details matter. Percolation, branching and sandpiles are in
 * `percolation.ts`.
 */

import { fft2dInPlace } from '@/lib/fourier/fft';
import { findRoot } from '@/lib/mechanics/numerics';
import { type Lattice, type Measured, createLattice, uniform } from './ising';

/* ------------------------------------------------------------------ */
/* Averages of a list of numbers, with errors                          */
/* ------------------------------------------------------------------ */

/** Averages of vectors sampled in a run, with errors from 32 to 64 blocks that grow as the run does. */
export class Averages {
  private blocks: Float64Array[] = [];
  private size = 1;
  private current: Float64Array;
  private filled = 0;
  private total: Float64Array;
  count = 0;

  constructor(private width: number) {
    this.current = new Float64Array(width);
    this.total = new Float64Array(width);
  }

  add(row: ArrayLike<number>): void {
    for (let k = 0; k < this.width; k++) {
      this.current[k] += row[k];
      this.total[k] += row[k];
    }
    this.count++;
    if (++this.filled < this.size) return;
    this.blocks.push(this.current);
    this.current = new Float64Array(this.width);
    this.filled = 0;
    if (this.blocks.length < 64) return;
    this.blocks = Array.from({ length: 32 }, (_, i) => this.blocks[2 * i].map((v, k) => v + this.blocks[2 * i + 1][k]));
    this.size *= 2;
  }

  mean(): Float64Array {
    return this.total.map((v) => v / Math.max(1, this.count));
  }

  /** Any numbers worked out from the averages, with errors by leaving out one block at a time (NaN below eight blocks). */
  derive(f: (mean: Float64Array) => ArrayLike<number>): Measured[] {
    const value = Array.from(f(this.mean()));
    const n = this.blocks.length;
    if (n < 8) return value.map((v) => ({ value: v, error: NaN }));
    const sum = new Float64Array(this.width);
    for (const b of this.blocks) for (let k = 0; k < this.width; k++) sum[k] += b[k];
    const without = this.blocks.map((b) => f(sum.map((v, k) => (v - b[k]) / ((n - 1) * this.size))));
    return value.map((v, k) => {
      let mean = 0;
      for (const w of without) mean += w[k] / n;
      let spread = 0;
      for (const w of without) spread += (w[k] - mean) ** 2;
      return { value: v, error: Math.sqrt(((n - 1) / n) * spread) };
    });
  }

  results(): Measured[] {
    return this.derive((m) => m);
  }
}

/* ------------------------------------------------------------------ */
/* Zooming out                                                         */
/* ------------------------------------------------------------------ */

/** Half the side: each 2 × 2 block votes, and a tied vote goes to its first spin. The side must be even. */
export function coarsen(s: Int8Array, L: number): Int8Array {
  const half = L >> 1;
  const out = new Int8Array(half * half);
  for (let y = 0; y < half; y++) {
    for (let x = 0; x < half; x++) {
      const i = 2 * x + L * 2 * y;
      const vote = s[i] + s[i + 1] + s[i + L] + s[i + L + 1];
      out[x + half * y] = vote > 0 ? 1 : vote < 0 ? -1 : s[i];
    }
  }
  return out;
}

/** The share of neighbouring pairs that agree, on a square with opposite edges joined. */
export function agreement(s: Int8Array, L: number): number {
  let same = 0;
  for (let y = 0; y < L; y++) {
    const below = L * ((y + 1) % L);
    for (let x = 0; x < L; x++) {
      const here = s[x + L * y];
      if (here === s[((x + 1) % L) + L * y]) same++;
      if (here === s[x + below]) same++;
    }
  }
  return same / (2 * L * L);
}

/* ------------------------------------------------------------------ */
/* Correlations                                                        */
/* ------------------------------------------------------------------ */

/**
 * ⟨s₀ s_r⟩ along a row of the infinite square lattice, r = 0 … rMax, at any
 * T > 0: an r × r determinant with the same number along each diagonal
 * (Kaufman and Onsager 1949; Montroll, Potts and Ward 1963).
 */
export function exactCorrelation(T: number, rMax: number): Float64Array {
  const out = new Float64Array(rMax + 1);
  out[0] = 1;
  const z = Math.tanh(1 / T);
  const w = Math.exp(-2 / T);
  const a1 = z * w;
  const a2 = w / z;
  // The numbers on the diagonals are Fourier coefficients of e^(iψ(θ)). Midpoints crowd towards θ = 0, where ψ turns fast near T_c.
  const n = 3000;
  const a = new Float64Array(2 * rMax + 1);
  for (let k = 0; k < n; k++) {
    const u = (k + 0.5) / n;
    const theta = Math.PI * u * u * u;
    const weight = (3 * u * u) / n;
    const sin = Math.sin(theta);
    const cos = Math.cos(theta);
    const psi = Math.atan2(-a1 * sin, 1 - a1 * cos) - Math.atan2(-a2 * sin, 1 - a2 * cos);
    for (let m = -rMax; m <= rMax; m++) a[m + rMax] += weight * Math.cos(psi - m * theta);
  }
  // Elimination without exchanges: the product of the first r pivots is the r × r determinant.
  const M = Float64Array.from({ length: rMax * rMax }, (_, i) => a[Math.floor(i / rMax) - (i % rMax) + rMax]);
  let det = 1;
  for (let i = 0; i < rMax; i++) {
    const pivot = M[i * rMax + i];
    det *= pivot;
    out[i + 1] = Math.max(0, det);
    if (!(Math.abs(pivot) > 0)) break;
    for (let r = i + 1; r < rMax; r++) {
      const f = M[r * rMax + i] / pivot;
      if (f === 0) continue;
      for (let c = i; c < rMax; c++) M[r * rMax + c] -= f * M[i * rMax + c];
    }
  }
  return out;
}

/** At T_c the correlation along a row tends to this times r^(−1/4): e^¼ 2^(5/24) A⁻³, with A Glaisher's constant. */
export const CRITICAL_AMPLITUDE = (Math.exp(0.25) * 2 ** (5 / 24)) / 1.2824271291006226 ** 3;

/** θ₁ to θ₄ at nome e^(−π), the one that belongs to a square. */
function theta(which: 1 | 2 | 3 | 4, z: number): number {
  const q = Math.exp(-Math.PI);
  let sum = 0;
  for (let n = 0; n < 8; n++) {
    const odd = q ** ((n + 0.5) ** 2);
    if (which === 1) sum += 2 * (n % 2 ? -1 : 1) * odd * Math.sin((2 * n + 1) * z);
    else if (which === 2) sum += 2 * odd * Math.cos((2 * n + 1) * z);
    else if (n > 0) sum += 2 * (which === 4 && n % 2 ? -1 : 1) * q ** (n * n) * Math.cos(2 * n * z);
  }
  return which > 2 ? 1 + sum : sum;
}

/**
 * The same at T_c on an L × L square with opposite edges joined, for distances
 * of many sites (the conformal theory of the Ising model on a torus).
 */
export function torusCorrelation(r: number, L: number): number {
  const z = (Math.PI * r) / L;
  const d = 1e-4;
  const slope = theta(1, d) / d;
  const all = (x: number) => Math.abs(theta(1, x)) + Math.abs(theta(2, x)) + Math.abs(theta(3, x)) + Math.abs(theta(4, x));
  return CRITICAL_AMPLITUDE * (Math.PI / L) ** 0.25 * Math.abs(slope / theta(1, z)) ** 0.25 * (all(z / 2) / all(0));
}

/**
 * How the average of one line of spins goes with that of a parallel line r
 * away, for r = 0 … L/2, over rows and columns of one configuration. Averaging
 * along the lines leaves a plain exponential, e^(−r/ξ), above T_c.
 */
export function lineCorrelation(lat: Lattice): Float64Array {
  const { L, N, s } = lat;
  const rows = new Float64Array(L);
  const columns = new Float64Array(L);
  for (let i = 0; i < N; i++) {
    columns[i % L] += s[i] / L;
    rows[Math.floor(i / L)] += s[i] / L;
  }
  const out = new Float64Array((L >> 1) + 1);
  for (let r = 0; r < out.length; r++) {
    let sum = 0;
    for (let x = 0; x < L; x++) sum += rows[x] * rows[(x + r) % L] + columns[x] * columns[(x + r) % L];
    out[r] = sum / 2;
  }
  return out;
}

/**
 * The correlation length from an averaged line correlation: the ξ for which
 * cosh((L/2 − r)/ξ), an exponential going both ways round, has the measured
 * ratio between r ≈ ξ/2 and r ≈ 2ξ. NaN if there is none.
 */
export function lengthFromLines(g: ArrayLike<number>, L: number): number {
  let xi = 2;
  for (let pass = 0; pass < 12; pass++) {
    const a = Math.max(1, Math.min(Math.round(L / 8), Math.round(xi / 2)));
    const b = Math.max(a + 1, Math.min(Math.round(L / 3), Math.round(2 * xi)));
    const target = g[b] / g[a];
    if (!(g[a] > 0) || !(target > 0) || !(target < 1)) return NaN;
    const ratio = (inverse: number) => {
      const wave = (r: number) => Math.exp(-r * inverse) + Math.exp(-(L - r) * inverse);
      return wave(b) / wave(a) - target;
    };
    if (ratio(1e-6) * ratio(20) >= 0) return NaN;
    const next = 1 / findRoot(ratio, 1e-6, 20, 1e-10);
    if (Math.abs(next - xi) < 1e-3 * xi) return next;
    xi = next;
  }
  return xi;
}

/* ------------------------------------------------------------------ */
/* Light                                                               */
/* ------------------------------------------------------------------ */

/** |Σ s e^(iqr)|²/N for one configuration, at each (kx, ky) of a square whose side is a power of two; zero at q = 0 (light that goes straight on). */
export function structureFactor(s: Int8Array, L: number): Float64Array {
  const re = Float64Array.from(s);
  const im = new Float64Array(re.length);
  fft2dInPlace(re, im, L, L);
  const out = new Float64Array(re.length);
  for (let i = 1; i < re.length; i++) out[i] = (re[i] * re[i] + im[i] * im[i]) / re.length;
  return out;
}

/** The average over directions: entry k is the mean for wave numbers nearest to 2πk/L, k = 0 … L/2. */
export function radialAverage(S: Float64Array, L: number): Float64Array {
  const bins = (L >> 1) + 1;
  const sum = new Float64Array(bins);
  const count = new Float64Array(bins);
  for (let y = 0; y < L; y++) {
    const ky = y < L / 2 ? y : y - L;
    for (let x = 0; x < L; x++) {
      const kx = x < L / 2 ? x : x - L;
      const k = Math.round(Math.hypot(kx, ky));
      if (k === 0 || k >= bins) continue;
      sum[k] += S[x + L * y];
      count[k]++;
    }
  }
  return sum.map((v, k) => (count[k] ? v / count[k] : 0));
}

/** The brightness at wave number q = (4π/λ) sin(θ/2) for light of wavelength λ (in spacings) turned through an angle θ. */
export function scatteredAt(radial: ArrayLike<number>, L: number, wavelength: number, angle: number): number {
  const k = (2 * L * Math.abs(Math.sin(angle / 2))) / wavelength;
  if (k <= 1) return radial[1];
  const i = Math.min(radial.length - 2, Math.floor(k));
  const f = Math.min(1, k - i);
  return radial[i] * (1 - f) + radial[i + 1] * f;
}

/** Light scattered, averaged over all directions: what makes the sample look milky. */
export function turbidity(radial: ArrayLike<number>, L: number, wavelength: number): number {
  const n = 180;
  let sum = 0;
  for (let i = 0; i < n; i++) sum += scatteredAt(radial, L, wavelength, (Math.PI * (i + 0.5)) / n);
  return sum / n;
}

/* ------------------------------------------------------------------ */
/* Other models                                                        */
/* ------------------------------------------------------------------ */

/** The critical temperature of the Ising model on a triangular lattice, 4/ln 3. */
export const TRIANGULAR_TC = 4 / Math.log(3);
/** And on a simple cubic one, from simulation. */
export const CUBIC_TC = 4.5115232;

/** A triangular lattice: a square one with a bond along one diagonal of every square. It can be used wherever a square one can. */
export function triangularLattice(L: number, seed: number, start: 'up' | 'random' = 'up'): Lattice {
  const square = createLattice(L, seed, start);
  const N = square.N;
  const nb = new Int32Array(6 * N);
  for (let i = 0; i < N; i++) {
    const x = i % L;
    const y = Math.floor(i / L);
    const right = (x + 1) % L;
    const left = (x + L - 1) % L;
    const down = (y + 1) % L;
    const up = (y + L - 1) % L;
    nb.set([right + L * y, left + L * y, x + L * down, x + L * up, right + L * down, left + L * up], 6 * i);
  }
  // Six neighbours to a site, as on a cubic lattice; that number is all that `d` is used for.
  return { ...square, d: 3, nb };
}

/** The exact magnetisation of the triangular lattice (Potts 1952). */
export function triangularMagnetisation(T: number): number {
  if (T >= TRIANGULAR_TC) return 0;
  if (T <= 0) return 1;
  const x2 = Math.exp(-4 / T);
  return Math.max(0, 1 - (16 * x2 ** 3) / ((1 + 3 * x2) * (1 - x2) ** 3)) ** 0.125;
}

/** The critical temperature of the q-colour Potts model on the square lattice, in units of the energy saved by a matching pair. */
export function pottsTc(q: number): number {
  return 1 / Math.log(1 + Math.sqrt(q));
}

/** Colour every site 0 (or at random) for a Potts model. */
export function fillColours(lat: Lattice, q: number, random: boolean): void {
  for (let i = 0; i < lat.N; i++) lat.s[i] = random ? Math.floor(uniform(lat) * q) : 0;
}

/** One Wolff cluster of the q-colour Potts model, in which a matching pair of neighbours saves energy 1. Returns its size. */
export function pottsStep(lat: Lattice, q: number, T: number): number {
  const { d, N, s, nb, stack } = lat;
  const z = 2 * d;
  const join = T > 0 ? -Math.expm1(-1 / T) : 1;
  const seed = Math.floor(uniform(lat) * N);
  const old = s[seed];
  const fresh = (old + 1 + Math.floor(uniform(lat) * (q - 1))) % q;
  s[seed] = fresh;
  stack[0] = seed;
  let top = 1;
  let size = 1;
  while (top > 0) {
    const j = z * stack[--top];
    for (let k = j; k < j + z; k++) {
      const n = nb[k];
      if (s[n] === old && uniform(lat) < join) {
        s[n] = fresh;
        stack[top++] = n;
        size++;
      }
    }
  }
  return size;
}

/** The order of a q-colour lattice: 0 when the colours are equally common, 1 when there is only one. */
export function pottsOrder(s: Int8Array, q: number): number {
  const counts = new Float64Array(q);
  for (let i = 0; i < s.length; i++) counts[s[i]]++;
  return ((q * Math.max(...counts)) / s.length - 1) / (q - 1);
}

/**
 * The lattice gas: atoms n = 0 or 1 that save energy ε = 4 by being neighbours
 * on the square lattice, at the chemical potential μ. Its −Σ ε n n′ − μ Σ n is
 * the Ising energy with field h = μ/2 + 4, less a constant, if s = 2n − 1.
 */
export function latticeGasEnergy(atoms: ArrayLike<number>, lat: Lattice, mu: number): number {
  let pairs = 0;
  let count = 0;
  for (let i = 0; i < lat.N; i++) {
    count += atoms[i];
    for (let k = 4 * i; k < 4 * i + 4; k += 2) pairs += atoms[i] * atoms[lat.nb[k]];
  }
  return -4 * pairs - mu * count;
}

/* ------------------------------------------------------------------ */
/* Exponents                                                           */
/* ------------------------------------------------------------------ */

export interface Exponents {
  name: string;
  /** Number of dimensions that the last relation uses. */
  d: number;
  alpha: number;
  beta: number;
  gamma: number;
  delta: number;
  nu: number;
  eta: number;
}

/** The three-dimensional ones follow from the two that the conformal bootstrap gives to five figures. */
function fromBootstrap(nu: number, eta: number): Exponents {
  return { name: 'Ising, three dimensions', d: 3, nu, eta, alpha: 2 - 3 * nu, beta: (nu * (1 + eta)) / 2, gamma: nu * (2 - eta), delta: (5 - eta) / (1 + eta) };
}

export const EXPONENTS = {
  ising2: { name: 'Ising, two dimensions', d: 2, alpha: 0, beta: 1 / 8, gamma: 7 / 4, delta: 15, nu: 1, eta: 1 / 4 },
  potts3: { name: 'three colours, two dimensions', d: 2, alpha: 1 / 3, beta: 1 / 9, gamma: 13 / 9, delta: 14, nu: 5 / 6, eta: 4 / 15 },
  percolation2: { name: 'percolation, two dimensions', d: 2, alpha: -2 / 3, beta: 5 / 36, gamma: 43 / 18, delta: 91 / 5, nu: 4 / 3, eta: 5 / 24 },
  ising3: fromBootstrap(0.62997, 0.0363),
  meanField: { name: 'mean field', d: 4, alpha: 0, beta: 1 / 2, gamma: 1, delta: 3, nu: 1 / 2, eta: 0 },
} satisfies Record<string, Exponents>;

/** Four relations between the exponents, as amounts by which they fail: Rushbrooke's, Widom's, Fisher's and Josephson's. */
export function scalingRelations({ alpha, beta, gamma, delta, nu, eta, d }: Exponents): [number, number, number, number] {
  return [alpha + 2 * beta + gamma - 2, gamma - beta * (delta - 1), gamma - nu * (2 - eta), 2 - alpha - d * nu];
}

export interface SizeCurve {
  L: number;
  T: number[];
  y: Measured[];
}

/** Rescale a curve: temperature to (T − T_c)/T × L^a (the change in 1/T, which is the more natural variable), and the measured values by L^b. */
export function rescale(curve: SizeCurve, Tc: number, a: number, b: number): { x: number; y: number; error: number }[] {
  return curve.T.map((T, i) => ({ x: ((T - Tc) / T) * curve.L ** a, y: curve.y[i].value * curve.L ** b, error: curve.y[i].error * curve.L ** b }));
}

/**
 * How badly rescaled curves fail to lie on one another: the typical gap, as a
 * fraction, between each point and every other size's curve at the same x
 * (straight lines between its points). NaN when fewer than two in five points
 * have anything to be compared with.
 */
export function collapseGap(curves: readonly SizeCurve[], Tc: number, a: number, b: number): number {
  const scaled = curves.map((c) => rescale(c, Tc, a, b));
  let sum = 0;
  let compared = 0;
  let possible = 0;
  for (let i = 0; i < scaled.length; i++) {
    for (const p of scaled[i]) {
      for (let j = 0; j < scaled.length; j++) {
        if (j === i) continue;
        possible++;
        const other = scaled[j];
        if (!(p.x >= other[0].x) || !(p.x <= other[other.length - 1].x)) continue;
        let k = 0;
        while (k < other.length - 2 && other[k + 1].x < p.x) k++;
        const f = (p.x - other[k].x) / (other[k + 1].x - other[k].x);
        const y = other[k].y + f * (other[k + 1].y - other[k].y);
        const gap = (2 * (p.y - y)) / (p.y + y);
        if (!Number.isFinite(gap)) continue;
        sum += gap * gap;
        compared++;
      }
    }
  }
  return compared >= 0.4 * possible && compared > 0 ? Math.sqrt(sum / compared) : NaN;
}

/* ------------------------------------------------------------------ */
/* Real fluids                                                         */
/* ------------------------------------------------------------------ */

/**
 * Guggenheim's 1945 fit to the liquid and gas densities of eight simple
 * substances, in units of the critical density, at T/T_c below 1.
 */
export function guggenheim(tau: number): { liquid: number; gas: number } {
  const t = Math.max(0, 1 - tau);
  return { liquid: 1 + 0.75 * t + 1.75 * Math.cbrt(t), gas: 1 + 0.75 * t - 1.75 * Math.cbrt(t) };
}

/** Densities of water and its vapour in balance, in units of the critical density, at T/T_c from 0.43 to 1 (Wagner and Pruß's equations, 1993). */
export function waterDensities(tau: number): { liquid: number; gas: number } {
  const t = Math.max(0, 1 - tau);
  const u = Math.cbrt(t);
  const liquid =
    1 + 1.99274064 * u + 1.09965342 * u ** 2 - 0.510839303 * u ** 5 - 1.75493479 * u ** 16 - 45.5170352 * u ** 43 - 6.7469445e5 * u ** 110;
  const v = Math.sqrt(u);
  const logGas =
    -2.0315024 * v ** 2 - 2.6830294 * v ** 4 - 5.38626492 * v ** 8 - 17.2991605 * v ** 18 - 44.7586581 * v ** 37 - 63.9201063 * v ** 71;
  return { liquid, gas: Math.exp(logGas) };
}

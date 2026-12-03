/**
 * Quantum gases: light, vibrations, electrons and cold atoms, all by counting.
 *
 * SI units for anything real. The small models (a cavity, a ladder of levels,
 * a trap) use k = 1 and a natural spacing, as noted at each. Sources for the
 * measured figures are given beside them.
 */

import { findRoot, integrate, makeRng, type Rng } from '@/lib/mechanics/numerics';
import { C_LIGHT, DALTON, H_PLANCK, K_B, R_GAS } from './constants';
import { binomial } from './counting';
import { E_CHARGE, einsteinCapacity } from './partition';

const HBAR = H_PLANCK / (2 * Math.PI);
const M_E = 9.1093837139e-31;
const G_NEWTON = 6.6743e-11;
/** IAU 2015 Resolution B3 nominal values: https://www.pas.rochester.edu/~emamajek/IAU/IAUres_B3.pdf */
export const SUN = { gm: 1.3271244e20, radius: 6.957e8, temperature: 5772 };
const M_SUN = SUN.gm / G_NEWTON;
export const ZETA_32 = 2.612375348685488;
const ZETA_3 = 1.2020569031595942;

// ——————————————————————————————————————————————————————————————— light

/** Average number of quanta in an oscillator whose quantum is x kT. */
export const meanQuanta = (x: number): number => 1 / Math.expm1(x);

/** Planck's spectral radiance per unit wavelength, W/(m² sr m). `h` multiplies Planck's constant. */
export function planck(wavelength: number, T: number, h = 1): number {
  const x = (h * H_PLANCK * C_LIGHT) / (wavelength * K_B * T);
  if (x > 700) return 0;
  return (2 * h * H_PLANCK * C_LIGHT ** 2) / wavelength ** 5 / Math.expm1(x);
}

/** The classical law, kT to every wave: no h in it, and no end. */
export const rayleighJeans = (wavelength: number, T: number): number => (2 * C_LIGHT * K_B * T) / wavelength ** 4;

/** Wien's law of 1896, right for short waves only. */
export function wien(wavelength: number, T: number, h = 1): number {
  return ((2 * h * H_PLANCK * C_LIGHT ** 2) / wavelength ** 5) * Math.exp(-(h * H_PLANCK * C_LIGHT) / (wavelength * K_B * T));
}

/** Where x e^x/(e^x − 1) = n: the peak of x^n/(e^x − 1). */
const peakOf = (n: number): number => findRoot((x) => n * -Math.expm1(-x) - x, 0.5, n + 1);
/** Wien's displacement constant, m K. */
export const WIEN_B = (H_PLANCK * C_LIGHT) / (K_B * peakOf(5));
/** Wavelength at which the radiance per unit wavelength is greatest, m. */
export const peakWavelength = (T: number, h = 1): number => (h * WIEN_B) / T;
/** Frequency at which the radiance per unit frequency is greatest, Hz. */
export const peakFrequency = (T: number): number => (peakOf(3) * K_B * T) / H_PLANCK;

/** The Stefan–Boltzmann constant, W/(m² K⁴). */
export const SIGMA = (2 * Math.PI ** 5 * K_B ** 4) / (15 * H_PLANCK ** 3 * C_LIGHT ** 2);
/** Power radiated by a black surface, W/m². */
export const radiatedPower = (T: number, h = 1): number => (SIGMA * T ** 4) / h ** 3;
/** Photons leaving a black surface, per m² per second. */
export const photonFlux = (T: number, h = 1): number => (4 * Math.PI * ZETA_3 * (K_B * T) ** 3) / ((h * H_PLANCK) ** 3 * C_LIGHT ** 2);

/** Share of the radiated power between two wavelengths. */
export function powerShare(from: number, to: number, T: number, h = 1): number {
  // In u = ln λ the integrand is smooth over any range.
  const part = integrate((u) => planck(Math.exp(u), T, h) * Math.exp(u), Math.log(from), Math.log(to), 200);
  return (Math.PI * part) / radiatedPower(T, h);
}

const lobe = (nm: number, centre: number, left: number, right: number): number => Math.exp(-0.5 * ((nm - centre) * (nm < centre ? left : right)) ** 2);
/**
 * The CIE 1931 colour-matching functions, by the multi-lobe Gaussian fit of
 * Wyman, Sloan and Shirley (2013), coefficients as listed at
 * https://en.wikipedia.org/wiki/CIE_1931_color_space
 */
function cie(nm: number): [number, number, number] {
  return [
    1.056 * lobe(nm, 599.8, 0.0264, 0.0323) + 0.362 * lobe(nm, 442, 0.0624, 0.0374) - 0.065 * lobe(nm, 501.1, 0.049, 0.0382),
    0.821 * lobe(nm, 568.8, 0.0213, 0.0247) + 0.286 * lobe(nm, 530.9, 0.0613, 0.0322),
    1.217 * lobe(nm, 437, 0.0845, 0.0278) + 0.681 * lobe(nm, 459, 0.0385, 0.0725),
  ];
}

/** Tristimulus values of thermal light, up to a common factor (the spectrum is scaled to its largest visible value). */
function blackbodyXYZ(T: number, h = 1): [number, number, number] {
  const out: [number, number, number] = [0, 0, 0];
  // Work with logarithms so that a cold body, with next to no visible light, still has a colour.
  const ln = (nm: number) => {
    const x = (h * H_PLANCK * C_LIGHT) / (nm * 1e-9 * K_B * T);
    return -5 * Math.log(nm) - x - Math.log(-Math.expm1(-x));
  };
  let top = -Infinity;
  for (let nm = 380; nm <= 780; nm += 5) top = Math.max(top, ln(nm));
  for (let nm = 380; nm <= 780; nm += 5) {
    const p = Math.exp(ln(nm) - top);
    cie(nm).forEach((c, i) => (out[i] += c * p));
  }
  return out;
}

export function chromaticity(T: number): [number, number] {
  const [X, Y, Z] = blackbodyXYZ(T);
  return [X / (X + Y + Z), Y / (X + Y + Z)];
}

/** The sRGB colour of thermal light (0–255), its brightest channel set to full; colours a screen cannot show are clipped. */
export function blackbodyRgb(T: number, h = 1): [number, number, number] {
  const [X, Y, Z] = blackbodyXYZ(T, h);
  const rgb = [3.2404542 * X - 1.5371385 * Y - 0.4985314 * Z, -0.969266 * X + 1.8760108 * Y + 0.041556 * Z, 0.0556434 * X - 0.2040259 * Y + 1.0572252 * Z];
  const most = Math.max(...rgb);
  return rgb.map((v) => {
    const c = Math.max(0, v / most);
    return Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055));
  }) as [number, number, number];
}

/** A cube with mirror walls, its standing light waves, and the quanta in each. Frequencies are in units of c/2L. */
export interface Cavity {
  f: Float64Array;
  /** Frequency rounded to the nearest whole number. */
  shell: Int32Array;
  quanta: Int32Array;
  /** Waves counted in each shell. */
  modes: Float64Array;
  rng: Rng;
}

/**
 * Every standing wave below frequency `top` + ½: whole numbers of half-waves
 * along each side, at most one of them zero, with two polarisations (one if a
 * number is zero).
 */
export function createCavity(top: number, seed: number): Cavity {
  const f: number[] = [];
  const limit = (top + 0.5) ** 2;
  for (let a = 0; a * a < limit; a++)
    for (let b = 0; a * a + b * b < limit; b++)
      for (let c = 0; a * a + b * b + c * c < limit; c++) {
        const zeros = Number(a === 0) + Number(b === 0) + Number(c === 0);
        if (zeros > 1) continue;
        const r = Math.sqrt(a * a + b * b + c * c);
        f.push(r);
        if (zeros === 0) f.push(r);
      }
  f.sort((p, q) => p - q);
  const modes = new Float64Array(top + 1);
  const shell = Int32Array.from(f, (r) => Math.floor(r + 0.5));
  shell.forEach((s) => modes[s]++);
  return { f: Float64Array.from(f), shell, quanta: new Int32Array(f.length), modes, rng: makeRng(seed) };
}

/**
 * Quanta hop between each wave and walls at temperature kT. The hop is of ±1
 * quantum, or up to kT's worth if a quantum is smaller than that, and is
 * accepted by the Metropolis rule, so the balance is Boltzmann's.
 */
export function stepCavity(c: Cavity, kT: number, h: number, sweeps: number): void {
  const { f, quanta, rng } = c;
  for (let s = 0; s < sweeps; s++) {
    for (let i = 0; i < f.length; i++) {
      const x = (h * f[i]) / kT;
      const reach = Math.max(1, Math.round(1 / x));
      const jump = reach === 1 ? 1 : 1 + rng.int(reach);
      if (rng.uniform() < 0.5) {
        if (rng.uniform() < Math.exp(-x * jump)) quanta[i] += jump;
      } else if (quanta[i] >= jump) quanta[i] -= jump;
    }
  }
}

/** Energy now in each shell of the cavity. */
export function cavityEnergies(c: Cavity, h: number): Float64Array {
  const e = new Float64Array(c.modes.length);
  for (let i = 0; i < c.f.length; i++) e[c.shell[i]] += h * c.f[i] * c.quanta[i];
  return e;
}

/** The predicted average of the same, with Planck's average for every wave. */
export function cavityPrediction(c: Cavity, kT: number, h: number): Float64Array {
  const e = new Float64Array(c.modes.length);
  for (let i = 0; i < c.f.length; i++) e[c.shell[i]] += h * c.f[i] * meanQuanta((h * c.f[i]) / kT);
  return e;
}

// —————————————————————————————————————————————————————————————— solids

/** Heat capacity of a solid over 3R in Debye's theory, for T/θ = t. */
export function debyeCapacity(t: number): number {
  if (t <= 0) return 0;
  const top = Math.min(1 / t, 60);
  const f = (x: number) => (x < 1e-4 ? x * x : (x ** 4 * Math.exp(x)) / Math.expm1(x) ** 2);
  return 3 * t ** 3 * integrate(f, 0, top, 240);
}

/** Einstein's, with his one frequency chosen so that the two agree when warm. */
export const einsteinSolid = (t: number): number => (t <= 0 ? 0 : einsteinCapacity(t / Math.sqrt(0.6)));

export interface Solid {
  name: string;
  /** Debye temperature from the coldest measurements, K (Kittel's table, as listed at https://en.wikipedia.org/wiki/Debye_model). */
  theta: number;
  /** Electrons' share, J/(mol K²), measured (https://en.wikipedia.org/wiki/Electron_heat_capacity). */
  gamma: number;
  /** Measured [T in K, heat capacity at constant pressure in J/(mol K)]. */
  data: readonly (readonly [number, number])[];
}

/*
 * Copper: White & Collocott, J. Phys. Chem. Ref. Data 13, 1251 (1984), https://srd.nist.gov/jpcrdreprint/1.555728.pdf
 * Lead and diamond: Corruccini & Gniewek, NBS Monograph 21 (1960), https://nvlpubs.nist.gov/nistpubs/Legacy/MONO/nbsmonograph21.pdf
 * (tabulated per gram; converted here with the atomic weights).
 */
const perMole = (weight: number, rows: [number, number][]): [number, number][] => rows.map(([T, c]) => [T, c * weight]);
export const SOLIDS: readonly Solid[] = [
  {
    name: 'Lead',
    theta: 105,
    gamma: 2.98e-3,
    data: perMole(207.2, [
      [8, 0.0073], [10, 0.0137], [15, 0.0335], [20, 0.0531], [30, 0.0796], [40, 0.0944], [50, 0.103], [70, 0.112], [100, 0.118], [140, 0.121], [200, 0.125], [300, 0.13],
    ]),
  },
  {
    name: 'Copper',
    theta: 343,
    gamma: 0.695e-3,
    data: [
      [1, 0.000743], [2, 0.00177], [3, 0.00337], [4, 0.00582], [6, 0.0145], [8, 0.0301], [10, 0.0555], [14, 0.149], [20, 0.462], [30, 1.693], [40, 3.74],
      [50, 6.15], [70, 10.86], [100, 16.01], [140, 19.87], [200, 22.63], [300, 24.45], [500, 25.91], [1000, 28.66],
    ],
  },
  {
    name: 'Diamond',
    theta: 2230,
    gamma: 0,
    data: perMole(12.011, [
      [20, 0.000122], [25, 0.000235], [40, 0.000979], [50, 0.00195], [70, 0.00592], [100, 0.0204], [140, 0.0658], [200, 0.195], [240, 0.314], [300, 0.518],
    ]),
  },
];

/** Heat capacity in the model chosen, J/(mol K). */
export function solidCapacity(model: 'debye' | 'einstein', T: number, theta: number, gamma = 0): number {
  return 3 * R_GAS * (model === 'debye' ? debyeCapacity(T / theta) : einsteinSolid(T / theta)) + gamma * T;
}

/** Root-mean-square miss of a model over the measured points, J/(mol K). */
export function solidMisfit(s: Solid, model: 'debye' | 'einstein', theta: number, gamma = 0): number {
  return Math.sqrt(s.data.reduce((sum, [T, c]) => sum + (solidCapacity(model, T, theta, gamma) - c) ** 2, 0) / s.data.length);
}

// ————————————————————————————————————————————— counting identical things

export type Kind = 'labelled' | 'bosons' | 'fermions';

/** How many states N particles have in M places. */
export function countStates(kind: Kind, N: number, M: number): number {
  return kind === 'labelled' ? M ** N : kind === 'bosons' ? binomial(N + M - 1, N) : binomial(M, N);
}

export interface TileState {
  /** How many particles are in each place. */
  occupation: number[];
  /** Which place each particle is in, if they can be told apart. */
  places: number[] | null;
  energy: number;
}

/** Every state, listed outright. The place numbered i has energy i. */
export function listStates(kind: Kind, N: number, M: number): TileState[] {
  const out: TileState[] = [];
  const places: number[] = [];
  const visit = () => {
    if (places.length === N) {
      const occupation = new Array<number>(M).fill(0);
      places.forEach((p) => occupation[p]++);
      out.push({ occupation, places: kind === 'labelled' ? [...places] : null, energy: places.reduce((a, b) => a + b, 0) });
      return;
    }
    const last = places.length ? places[places.length - 1] : 0;
    const from = kind === 'labelled' ? 0 : kind === 'bosons' ? last : places.length ? last + 1 : 0;
    for (let p = from; p < M; p++) {
      places.push(p);
      visit();
      places.pop();
    }
  };
  visit();
  return out;
}

/** Boltzmann's chance of each state. T may be infinite: every state alike. */
export function stateChances(states: readonly TileState[], T: number): number[] {
  if (states.length === 0) return [];
  const least = Math.min(...states.map((s) => s.energy));
  const w = states.map((s) => Math.exp(-(s.energy - least) / T));
  const z = w.reduce((a, b) => a + b, 0);
  return w.map((x) => x / z);
}

const crowded = (s: TileState): number => Math.max(...s.occupation);
/** Chance that all the particles are in one place. */
export function togetherChance(states: readonly TileState[], chances: readonly number[], N: number): number {
  return states.reduce((sum, s, i) => sum + (crowded(s) === N ? chances[i] : 0), 0);
}

/** Choose a state by its chance. */
export function drawState(chances: readonly number[], rng: Rng): number {
  let u = rng.uniform();
  for (let i = 0; i < chances.length; i++) {
    u -= chances[i];
    if (u < 0) return i;
  }
  return chances.length - 1;
}

const logAdd = (a: number, b: number): number => {
  if (a === -Infinity) return b;
  if (b === -Infinity) return a;
  const hi = Math.max(a, b);
  return hi + Math.log1p(Math.exp(Math.min(a, b) - hi));
};

export interface Canonical {
  lnZ: number;
  occupation: Float64Array;
  energy: number;
}

/**
 * Exactly N particles on the given levels at temperature T (k = 1): the sum
 * over states built one level at a time, in logarithms, with every term
 * positive. No averaging over N is involved.
 */
export function canonical(kind: Kind, levels: readonly number[], N: number, T: number): Canonical {
  const L = levels.length;
  const occupation = new Float64Array(L);
  const lnx = levels.map((e) => -e / T);
  let lnZ = 0;
  if (kind === 'labelled') {
    const lnZ1 = lnx.reduce(logAdd, -Infinity);
    for (let i = 0; i < L; i++) occupation[i] = N * Math.exp(lnx[i] - lnZ1);
    lnZ = N * lnZ1;
  } else if (kind === 'bosons') {
    const z = new Float64Array(N + 1).fill(-Infinity);
    z[0] = 0;
    for (let i = 0; i < L; i++) for (let n = 1; n <= N; n++) z[n] = logAdd(z[n], lnx[i] + z[n - 1]);
    lnZ = z[N];
    // The chance of at least k in a level is x^k Z(N − k)/Z(N), and the average is the sum of those.
    for (let i = 0; i < L; i++) {
      let sum = 0;
      for (let k = 1; k <= N; k++) {
        const term = Math.exp(k * lnx[i] + z[N - k] - lnZ);
        sum += term;
        if (term < 1e-17) break;
      }
      occupation[i] = sum;
    }
  } else {
    if (N > L) throw new Error('canonical: more fermions than levels');
    // below[i][n]: n fermions on levels before i.  above: on levels from i on.
    const W = N + 1;
    const below = new Float64Array((L + 1) * W).fill(-Infinity);
    const above = new Float64Array((L + 1) * W).fill(-Infinity);
    below[0] = 0;
    above[L * W] = 0;
    for (let i = 0; i < L; i++) {
      for (let n = 0; n <= N; n++) {
        const stay = below[i * W + n];
        below[(i + 1) * W + n] = n === 0 ? stay : logAdd(stay, lnx[i] + below[i * W + n - 1]);
      }
    }
    for (let i = L - 1; i >= 0; i--) {
      for (let n = 0; n <= N; n++) {
        const stay = above[(i + 1) * W + n];
        above[i * W + n] = n === 0 ? stay : logAdd(stay, lnx[i] + above[(i + 1) * W + n - 1]);
      }
    }
    lnZ = below[L * W + N];
    for (let i = 0; i < L; i++) {
      let sum = 0;
      for (let n = 0; n < N; n++) sum += Math.exp(lnx[i] + below[i * W + n] + above[(i + 1) * W + N - 1 - n] - lnZ);
      occupation[i] = sum;
    }
  }
  return { lnZ, occupation, energy: occupation.reduce((s, n, i) => s + n * levels[i], 0) };
}

/** Average number in a state x = (E − μ)/kT above the chemical potential. */
export function occupationAt(kind: Kind, x: number): number {
  if (kind === 'labelled') return Math.exp(-x);
  if (kind === 'fermions') return x > 0 ? Math.exp(-x) / (1 + Math.exp(-x)) : 1 / (Math.exp(x) + 1);
  return x > 0 ? 1 / Math.expm1(x) : Infinity;
}

/** The chemical potential at which the open formula gives N particles on average. */
export function chemicalPotential(kind: Kind, levels: readonly number[], N: number, T: number): number {
  const lowest = Math.min(...levels);
  if (kind === 'labelled') return T * (Math.log(N) - levels.map((e) => -e / T).reduce(logAdd, -Infinity));
  const total = (mu: number) => levels.reduce((s, e) => s + occupationAt(kind, (e - mu) / T), 0);
  if (kind === 'fermions') {
    let lo = lowest - T * 60;
    let hi = Math.max(...levels) + T * 60;
    for (let i = 0; i < 200; i++) {
      const mid = (lo + hi) / 2;
      if (total(mid) < N) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  }
  // Bosons: the gap below the lowest level, in kT, found on a logarithmic scale.
  let lo = Math.log(1e-13);
  let hi = Math.log(80);
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (total(lowest - T * Math.exp(mid)) > N) lo = mid;
    else hi = mid;
  }
  return lowest - T * Math.exp((lo + hi) / 2);
}

/** N particles hopping between neighbouring levels 0, 1, 2, … of an evenly spaced ladder (a trap in one dimension). */
export interface Hopping {
  kind: Kind;
  occupation: Int32Array;
  /** Level of each particle, if labelled. */
  at: Int32Array;
  tally: Float64Array;
  samples: number;
  rng: Rng;
}

export function createHopping(kind: Kind, N: number, L: number, seed: number): Hopping {
  const occupation = new Int32Array(L);
  const at = new Int32Array(N);
  for (let i = 0; i < N; i++) {
    const level = kind === 'fermions' ? i : 0;
    at[i] = level;
    occupation[level]++;
  }
  return { kind, occupation, at, tally: new Float64Array(L), samples: 0, rng: makeRng(seed) };
}

/**
 * Metropolis hops between states. For identical particles a hop changes the
 * occupation numbers, and picks a pair of levels, not a particle: each state is
 * one state however many ways there would be to label it.
 */
export function stepHopping(s: Hopping, T: number, tries: number): void {
  const { kind, occupation, at, rng } = s;
  const L = occupation.length;
  const reach = Math.max(1, Math.round(T));
  for (let t = 0; t < tries; t++) {
    const jump = (1 + rng.int(reach)) * (rng.uniform() < 0.5 ? -1 : 1);
    const who = kind === 'labelled' ? rng.int(at.length) : 0;
    const from = kind === 'labelled' ? at[who] : rng.int(L);
    const to = from + jump;
    if (to < 0 || to >= L || occupation[from] === 0) continue;
    if (kind === 'fermions' && occupation[to] > 0) continue;
    if (jump > 0 && rng.uniform() >= Math.exp(-jump / T)) continue;
    occupation[from]--;
    occupation[to]++;
    if (kind === 'labelled') at[who] = to;
  }
}

export function tallyHopping(s: Hopping): void {
  for (let i = 0; i < s.occupation.length; i++) s.tally[i] += s.occupation[i];
  s.samples++;
}

// ————————————————————————————————————————————————— electrons in metals

/** Fermi energy of free electrons, J, from their number per cubic metre. */
export const fermiEnergy = (n: number, mass = M_E): number => (HBAR ** 2 / (2 * mass)) * (3 * Math.PI ** 2 * n) ** (2 / 3);
/** Pressure of a Fermi gas at absolute zero, Pa. */
export const degeneracyPressure = (n: number, mass = M_E): number => 0.4 * n * fermiEnergy(n, mass);
/** Electronvolts. */
export const inEv = (joules: number): number => joules / E_CHARGE;

export interface Metal {
  name: string;
  /** Free electrons per m³, and per atom. */
  n: number;
  valence: number;
  /** Measured electron heat capacity coefficient, J/(mol K²). */
  gamma: number;
}

/*
 * Densities (Ashcroft & Mermin) as listed at https://hyperphysics.gsu.edu/hbase/Tables/fermi.html;
 * sodium's is the one that gives its listed 3.24 eV. Coefficients: https://en.wikipedia.org/wiki/Electron_heat_capacity
 */
export const METALS: readonly Metal[] = [
  { name: 'Sodium', n: 2.65e28, valence: 1, gamma: 1.38e-3 },
  { name: 'Silver', n: 5.86e28, valence: 1, gamma: 0.646e-3 },
  { name: 'Copper', n: 8.47e28, valence: 1, gamma: 0.695e-3 },
  { name: 'Aluminium', n: 18.1e28, valence: 3, gamma: 1.35e-3 },
];

/** Integrals over a Fermi gas in units of E_F, at t = T/T_F: ∫ x^p f dx. */
function fermiIntegral(p: 0.5 | 1.5, mu: number, t: number): number {
  if (mu > 40 * t) {
    // Up to μ exactly, plus the softened edge (the far side of which starts at x = 0, beyond 40 kT away).
    const g = (x: number) => (x > 0 ? x ** p : 0);
    return mu ** (p + 1) / (p + 1) + t * integrate((s) => (g(mu + t * s) - g(mu - t * s)) / (Math.exp(s) + 1), 0, 40, 400);
  }
  // x = y² takes the root out of the integrand.
  const top = Math.sqrt(Math.max(0, mu) + 45 * t);
  return integrate((y) => 2 * y ** (2 * p + 1) * occupationAt('fermions', (y * y - mu) / t), 0, top, 2000);
}

const fermiMuCache = new Map<number, number>();
/** Chemical potential of a Fermi gas over E_F, at t = T/T_F. */
export function fermiMu(t: number): number {
  if (t <= 0) return 1;
  const known = fermiMuCache.get(t);
  if (known !== undefined) return known;
  const lo = t > 0.3 ? -t * (30 + 3 * Math.log(1 + t)) : t < 0.02 ? 0.9 : -0.5;
  // The logarithm is nearly straight where the gas is thin.
  const mu = findRoot((m) => Math.log(1.5 * fermiIntegral(0.5, m, t)), lo, 1.01, 1e-13);
  if (fermiMuCache.size > 4000) fermiMuCache.clear();
  fermiMuCache.set(t, mu);
  return mu;
}

/** Average energy per particle over E_F, at t = T/T_F. */
export const fermiGasEnergy = (t: number): number => (t <= 0 ? 0.6 : 1.5 * fermiIntegral(1.5, fermiMu(t), t));

/** Heat capacity per particle over k, at t = T/T_F: near π²t/2 when cold, 3/2 when hot. */
export function fermiGasCapacity(t: number): number {
  if (t <= 0) return 0;
  // Below this the difference would be lost in rounding; the next term in Sommerfeld's series is 3π²t²/10 of it.
  if (t < 1e-3) return (Math.PI ** 2 / 2) * t * (1 - (3 * Math.PI ** 2 * t * t) / 10);
  const d = 0.02 * t;
  return (fermiGasEnergy(t + d) - fermiGasEnergy(t - d)) / (2 * d);
}

/** Share of a Fermi gas that has been lifted above E_F, at t = T/T_F. */
export function shareAbove(t: number): number {
  if (t <= 0) return 0;
  const mu = fermiMu(t);
  return 1.5 * t * integrate((s) => Math.sqrt(1 + t * s) * occupationAt('fermions', (1 - mu) / t + s), 0, 45, 600);
}

/** Electron heat capacity of a metal in the free-electron model, J/(mol K) per mole of atoms. */
export const electronCapacity = (m: Metal, T: number): number => m.valence * R_GAS * fermiGasCapacity((T * K_B) / fermiEnergy(m.n));

/** Levels of a particle in a box of length L, in units of h²/8m: n²/L². */
export const boxLevels = (L: number, count: number): number[] => Array.from({ length: count }, (_, i) => ((i + 1) / L) ** 2);

// —————————————————————————————————————————————————————————— white dwarfs

/** Solve Lane–Emden for a polytrope of index n: the surface ξ₁ and −ξ₁²θ′(ξ₁). */
export function laneEmden(n: number, step = 1e-3): { xi: number; mass: number } {
  const h = step;
  let xi = h;
  let y = 1 - (h * h) / 6 + (n * h ** 4) / 120;
  let v = -h / 3 + (n * h ** 3) / 30;
  const dv = (x: number, yy: number, vv: number) => -(Math.max(0, yy) ** n) - (2 * vv) / x;
  for (let i = 0; i < 1e6; i++) {
    const k1 = v;
    const l1 = dv(xi, y, v);
    const k2 = v + (h / 2) * l1;
    const l2 = dv(xi + h / 2, y + (h / 2) * k1, v + (h / 2) * l1);
    const k3 = v + (h / 2) * l2;
    const l3 = dv(xi + h / 2, y + (h / 2) * k2, v + (h / 2) * l2);
    const k4 = v + h * l3;
    const l4 = dv(xi + h, y + h * k3, v + h * l3);
    const next = y + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    const nextV = v + (h / 6) * (l1 + 2 * l2 + 2 * l3 + l4);
    if (next <= 0) {
      const f = y / (y - next);
      const at = xi + f * h;
      const slope = v + f * (nextV - v);
      return { xi: at, mass: -at * at * slope };
    }
    xi += h;
    y = next;
    v = nextV;
  }
  return { xi, mass: -xi * xi * v };
}

/** Mass per electron, in atomic mass units: 2 for helium, carbon or oxygen. */
const MU_E = 2;
const PER_ELECTRON = MU_E * DALTON;
const LANE_EMDEN_3 = laneEmden(3);
/** Chandrasekhar's limiting mass for cold matter with two mass units per electron, in Suns. */
export const CHANDRASEKHAR = ((Math.sqrt(3 * Math.PI) / 2) * LANE_EMDEN_3.mass * ((HBAR * C_LIGHT) / G_NEWTON) ** 1.5) / PER_ELECTRON ** 2 / M_SUN;

export interface WhiteDwarf {
  /** Solar masses. */
  mass: number;
  /** m. */
  radius: number;
  /** Density at the centre, kg/m³. */
  centre: number;
  /** Speed of the fastest electrons there, over that of light. */
  speed: number;
  /** [distance from the centre over the radius, density over the central density]. */
  profile: [number, number][];
}

const A_WD = (Math.PI * M_E ** 4 * C_LIGHT ** 5) / (3 * H_PLANCK ** 3);
const B_WD = (8 * Math.PI * M_E ** 3 * C_LIGHT ** 3 * PER_ELECTRON) / (3 * H_PLANCK ** 3);

/**
 * A cold white dwarf whose fastest electrons at the centre have momentum x m_e c.
 * Chandrasekhar's equation: the pressure of a Fermi gas at absolute zero, at any
 * speed, balanced against Newton's gravity, integrated by RK4 from the centre.
 */
export function whiteDwarf(x: number, steps = 900): WhiteDwarf {
  const y0 = Math.sqrt(1 + x * x);
  const alpha = Math.sqrt((2 * A_WD) / (Math.PI * G_NEWTON)) / (B_WD * y0);
  const floor = 1 / (y0 * y0);
  const source = (phi: number) => Math.max(0, phi * phi - floor) ** 1.5;
  const surface = 1 / y0;
  const s0 = source(1);
  // A first guess at the radius sets the step: between the two polytropes, both scaled to this equation.
  const h = (8 / Math.max(s0 ** (1 / 3), 1e-9) / steps) * (x < 1 ? 1 : 0.7);
  let eta = h;
  let phi = 1 - (s0 * h * h) / 6;
  let v = (-s0 * h) / 3;
  const dv = (e: number, p: number, w: number) => -source(p) - (2 * w) / e;
  const raw: [number, number][] = [[0, 1]];
  for (let i = 0; i < 40 * steps; i++) {
    raw.push([eta, source(phi) / s0]);
    const l1 = dv(eta, phi, v);
    const l2 = dv(eta + h / 2, phi + (h / 2) * v, v + (h / 2) * l1);
    const l3 = dv(eta + h / 2, phi + (h / 2) * (v + (h / 2) * l1), v + (h / 2) * l2);
    const l4 = dv(eta + h, phi + h * (v + (h / 2) * l2), v + h * l3);
    const next = phi + h * v + ((h * h) / 6) * (l1 + l2 + l3);
    const nextV = v + (h / 6) * (l1 + 2 * l2 + 2 * l3 + l4);
    if (next <= surface) {
      const f = (phi - surface) / (phi - next);
      eta += f * h;
      v += f * (nextV - v);
      break;
    }
    eta += h;
    phi = next;
    v = nextV;
  }
  const mass = (4 * Math.PI * alpha ** 3 * B_WD * y0 ** 3 * -(eta * eta * v)) / M_SUN;
  return {
    mass,
    radius: alpha * eta,
    centre: B_WD * x ** 3,
    speed: x / y0,
    profile: raw.filter((_, i) => i % Math.ceil(raw.length / 60) === 0).map(([e, r]): [number, number] => [e / eta, r]),
  };
}

/** The white dwarf of a given mass (in Suns), or null if there is none. */
export function whiteDwarfOfMass(mass: number): WhiteDwarf | null {
  if (!(mass > 0) || mass >= CHANDRASEKHAR * 0.9985) return null;
  let lo = Math.log(0.02);
  let hi = Math.log(400);
  for (let i = 0; i < 45; i++) {
    const mid = (lo + hi) / 2;
    if (whiteDwarf(Math.exp(mid)).mass < mass) lo = mid;
    else hi = mid;
  }
  return whiteDwarf(Math.exp((lo + hi) / 2));
}

/** Radius, m, if electrons obeyed no speed limit: the polytrope of index 3/2, at any mass at all. */
export function slowElectronRadius(mass: number): number {
  const K = ((3 / Math.PI) ** (2 / 3) * H_PLANCK ** 2) / (20 * M_E * PER_ELECTRON ** (5 / 3));
  const { xi, mass: m } = LANE_EMDEN_32;
  // M = 4π a³ ρ m and R = aξ with a² = 5K ρ^(−1/3)/8πG; eliminate ρ.
  const c = (5 * K) / (8 * Math.PI * G_NEWTON);
  const rho = ((mass * M_SUN) / (4 * Math.PI * c ** 1.5 * m)) ** 2;
  return Math.sqrt(c * rho ** (-1 / 3)) * xi;
}
const LANE_EMDEN_32 = laneEmden(1.5);

/** Measured white dwarfs: [name, mass in Suns, its error, radius in Suns, its error]. */
export const DWARFS: readonly { name: string; mass: number; massError: number; radius: number; radiusError: number; source: string }[] = [
  { name: 'Sirius B', mass: 1.018, massError: 0.011, radius: 0.008098, radiusError: 0.000046, source: 'Bond et al. 2017, https://arxiv.org/pdf/1703.10625' },
  { name: 'Procyon B', mass: 0.592, massError: 0.006, radius: 0.01232, radiusError: 0.00032, source: 'Bond et al. 2015, https://arxiv.org/pdf/1510.00485' },
  { name: '40 Eridani B', mass: 0.573, massError: 0.018, radius: 0.01308, radiusError: 0.0002, source: 'Bond et al. 2017, https://arxiv.org/pdf/1709.00478' },
];

// ——————————————————————————————————————————————————————————— cold atoms

/** Mass of an atom of rubidium-87, sodium-23 and helium-4, kg (atomic masses in u: 86.9092, 22.9898, 4.0026). */
export const ATOMS = { rubidium: 86.9092 * DALTON, sodium: 22.9898 * DALTON, helium: 4.0026 * DALTON };

/** Thermal de Broglie wavelength, m. */
export const thermalWavelength = (mass: number, T: number): number => H_PLANCK / Math.sqrt(2 * Math.PI * mass * K_B * T);
/** Condensation temperature of an ideal gas in a box, K, from the number per m³. */
export const boxTc = (n: number, mass: number): number => (H_PLANCK ** 2 / (2 * Math.PI * mass * K_B)) * (n / ZETA_32) ** (2 / 3);
/** Condensation temperature in a harmonic trap with angular frequency ω, K. */
export const trapTc = (N: number, omega: number): number => ((HBAR * omega) / K_B) * (N / ZETA_3) ** (1 / 3);

/** Share in the lowest state, for an endless number of atoms, at t = T/T_c. */
export const boxFraction = (t: number): number => (t >= 1 ? 0 : 1 - t ** 1.5);
export const trapFraction = (t: number): number => (t >= 1 ? 0 : 1 - t ** 3);

/** The Bose function Σ z^k/k^s, 0 ≤ z ≤ 1, for s ≥ 2. */
export function boseG(s: number, z: number): number {
  if (z <= 0) return 0;
  let sum = 0;
  let zk = 1;
  const top = 80;
  for (let k = 1; k <= top; k++) {
    zk *= z;
    sum += zk / k ** s;
    if (zk < 1e-14) return sum;
  }
  // The rest, as an integral (exact at z = 1 to a part in 10⁶; a bound otherwise).
  const a = -Math.log(z);
  const m = top + 0.5;
  return sum + integrate((u) => (Math.exp(-a * m * u) * m ** (1 - s)) / u ** s, 1, 60, 400) + (z === 1 ? (60 * m) ** (1 - s) / (s - 1) : 0);
}

/** Fugacity of a trapped ideal gas at t = T/T_c. */
export function trapFugacity(t: number): number {
  if (t <= 1) return 1;
  const want = ZETA_3 / t ** 3;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (boseG(3, mid) < want) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export type Trap = 'trap3' | 'box3' | 'trap2' | 'trap1';

/** Sum over the states of one atom at inverse temperature β (in units of the level spacing), counted from the lowest. */
export function oneAtomSum(kind: Trap, beta: number): number {
  if (kind === 'box3') {
    // A cube with hard walls: n² − 1 along each side, in units of h²/8mL².
    let s = 0;
    for (let n = 1; n < 4000; n++) {
      const term = Math.exp(-beta * (n * n - 1));
      s += term;
      if (term < 1e-16) break;
    }
    return s ** 3;
  }
  return (1 / -Math.expm1(-beta)) ** (kind === 'trap3' ? 3 : kind === 'trap2' ? 2 : 1);
}

/** Temperature scale (in level spacings) for N atoms: T_c for an endless gas, or where the lowest level begins to fill. */
export function scaleTemperature(kind: Trap, N: number): number {
  if (kind === 'trap3') return (N / ZETA_3) ** (1 / 3);
  if (kind === 'trap2') return Math.sqrt(N / (Math.PI ** 2 / 6));
  if (kind === 'box3') return (4 / Math.PI) * (N / ZETA_32) ** (2 / 3);
  // One dimension: no transition. The usual crossover scale, N = T ln 2T.
  return findRoot((T) => T * Math.log(2 * T) - N, 0.51, N + 10);
}

/**
 * Exactly N ideal bosons: the ratios Z(N − k)/Z(N), k = 0…N, by the recursion
 * N Z(N) = Σ Z₁(kβ) Z(N − k). Every term is positive, so it is stable.
 */
export function bosonRatios(kind: Trap, N: number, T: number): Float64Array {
  const z1 = new Float64Array(N + 1);
  for (let k = 1; k <= N; k++) z1[k] = oneAtomSum(kind, k / T);
  const z = new Float64Array(N + 1);
  z[0] = 1;
  for (let n = 1; n <= N; n++) {
    let s = 0;
    for (let k = 1; k <= n; k++) s += z1[k] * z[n - k];
    z[n] = s / n;
    if (z[n] > 1e150) for (let k = 0; k <= n; k++) z[k] *= 1e-150;
  }
  return Float64Array.from({ length: N + 1 }, (_, k) => z[N - k] / z[N]);
}

/** Average number in a single state of energy e, from the ratios. */
export function bosonOccupation(ratios: Float64Array, e: number, T: number): number {
  let s = 0;
  for (let k = 1; k < ratios.length; k++) {
    const boltzmann = Math.exp((-k * e) / T);
    if (boltzmann < 1e-18) break;
    s += boltzmann * ratios[k];
  }
  return s;
}

/** Share of exactly N atoms in the lowest state. */
export const groundShare = (kind: Trap, N: number, T: number): number => bosonOccupation(bosonRatios(kind, N, T), 0, T) / N;

/** A cloud released from a trap: root-mean-square half-widths, m, after t seconds, for ideal (non-interacting) atoms. */
export function releasedWidth(mass: number, omega: number, T: number, t: number, condensate: boolean): number {
  const start = condensate ? HBAR / (2 * mass * omega) : (K_B * T) / (mass * omega * omega);
  return Math.sqrt(start * (1 + (omega * t) ** 2));
}

/** Thermal cloud seen from the side: column density over its peak, at scaled distance² s = x²/σx² + y²/σy². */
export const thermalColumn = (z: number, s: number): number => boseG(2, z * Math.exp(-s / 2)) / boseG(2, z);

/** Atoms in a round harmonic trap, cooled by lowering its edge. Units: mass 1, trap frequency 1, kT = 1 at the start. */
export interface Evaporation {
  n: number;
  /** Interleaved x y z positions and velocities. */
  x: Float64Array;
  v: Float64Array;
  time: number;
  collisions: number;
  start: number;
  rng: Rng;
  head: Int32Array;
  next: Int32Array;
}

const GRID = 16;
export function createEvaporation(n: number, seed: number): Evaporation {
  const rng = makeRng(seed);
  return {
    n,
    x: Float64Array.from({ length: 3 * n }, () => rng.gaussian()),
    v: Float64Array.from({ length: 3 * n }, () => rng.gaussian()),
    time: 0,
    collisions: 0,
    start: n,
    rng,
    head: new Int32Array(GRID ** 3),
    next: new Int32Array(n),
  };
}

export function atomEnergy(s: Evaporation, i: number): number {
  let e = 0;
  for (let k = 3 * i; k < 3 * i + 3; k++) e += s.x[k] ** 2 + s.v[k] ** 2;
  return e / 2;
}

/** Average energy over 3k: the temperature, once the cloud has settled. */
export function cloudTemperature(s: Evaporation): number {
  let e = 0;
  for (let i = 0; i < s.n; i++) e += atomEnergy(s, i);
  return s.n > 0 ? e / (3 * s.n) : NaN;
}

/** Phase-space density at the centre, over its value at the start: (N/T³) over the same. */
export const phaseSpaceGain = (s: Evaporation): number => s.n / s.start / cloudTemperature(s) ** 3;

const CROSS_SECTION = 0.006;
/**
 * One step: the atoms swing in the trap (exactly), atoms with more energy than
 * the edge are gone, and atoms in the same small cell collide at random, with
 * chance proportional to their relative speed. A collision keeps the pair's
 * momentum and energy and turns their relative velocity to any direction.
 */
export function stepEvaporation(s: Evaporation, dt: number, edge: number, collide = true): void {
  const { x, v, rng, head, next } = s;
  const c = Math.cos(dt);
  const d = Math.sin(dt);
  for (let k = 0; k < 3 * s.n; k++) {
    const a = x[k];
    x[k] = a * c + v[k] * d;
    v[k] = v[k] * c - a * d;
  }
  for (let i = s.n - 1; i >= 0; i--) {
    if (atomEnergy(s, i) <= edge) continue;
    s.n--;
    x.copyWithin(3 * i, 3 * s.n, 3 * s.n + 3);
    v.copyWithin(3 * i, 3 * s.n, 3 * s.n + 3);
  }
  s.time += dt;
  if (!collide || s.n < 2) return;
  const T = cloudTemperature(s);
  const cell = 0.6 * Math.sqrt(T);
  const vMax = 6 * Math.sqrt(2 * T);
  const volume = cell ** 3;
  head.fill(-1);
  const at = (q: number) => Math.max(0, Math.min(GRID - 1, Math.floor(q / cell) + GRID / 2));
  const counts = new Int32Array(GRID ** 3);
  for (let i = 0; i < s.n; i++) {
    const b = at(x[3 * i]) + GRID * (at(x[3 * i + 1]) + GRID * at(x[3 * i + 2]));
    next[i] = head[b];
    head[b] = i;
    counts[b]++;
  }
  const members: number[] = [];
  for (let b = 0; b < counts.length; b++) {
    const m = counts[b];
    if (m < 2) continue;
    members.length = 0;
    for (let i = head[b]; i >= 0; i = next[i]) members.push(i);
    const wanted = (0.5 * m * (m - 1) * CROSS_SECTION * vMax * dt) / volume;
    let tries = Math.floor(wanted) + (rng.uniform() < wanted % 1 ? 1 : 0);
    // Never more than everyone a few times over: enough to settle a cell within a step.
    tries = Math.min(tries, 4 * m);
    for (let q = 0; q < tries; q++) {
      const i = members[rng.int(m)];
      const j = members[rng.int(m)];
      if (i === j) continue;
      const rx = v[3 * i] - v[3 * j];
      const ry = v[3 * i + 1] - v[3 * j + 1];
      const rz = v[3 * i + 2] - v[3 * j + 2];
      const r = Math.hypot(rx, ry, rz);
      if (rng.uniform() * vMax > r) continue;
      const cosine = 2 * rng.uniform() - 1;
      const sine = Math.sqrt(1 - cosine * cosine);
      const angle = 2 * Math.PI * rng.uniform();
      const u = [r * sine * Math.cos(angle), r * sine * Math.sin(angle), r * cosine];
      for (let k = 0; k < 3; k++) {
        const mean = (v[3 * i + k] + v[3 * j + k]) / 2;
        v[3 * i + k] = mean + u[k] / 2;
        v[3 * j + k] = mean - u[k] / 2;
      }
      s.collisions++;
    }
  }
}

export interface Rung {
  name: string;
  kelvin: number;
  note: string;
}

/*
 * Temperatures, hot to cold. Sources:
 *  Sun's core and surface: https://en.wikipedia.org/wiki/Sun , IAU 2015 B3 (above); lava: https://usgs.gov/observatories/calvo/news/how-hot-hot-when-it-comes-volcanoes
 *  background: Fixsen 2009, https://arxiv.org/abs/0911.1955 ; Boomerang Nebula: https://arxiv.org/pdf/1308.4360 ; lambda point: https://en.wikipedia.org/wiki/Lambda_point
 *  rubidium 1995: Anderson et al., Science 269, 198 ; sodium 1995: Davis et al., PRL 75, 3969
 *  38 pK: Deppner et al., PRL 127, 100401 (2021) ; 9.7 pK: Xiong et al., Science, 5 November 2026, doi 10.1126/science.aea5324,
 *  as reported at https://sciencenews.org/article/lowest-temperature-china-space-station
 */
export const COLD_LADDER: readonly Rung[] = [
  { name: 'The Sun’s core', kelvin: 1.57e7, note: 'Hot enough for protons to fuse. Its thermal light is X-rays.' },
  { name: 'The Sun’s surface', kelvin: 5772, note: 'Thermal light with its peak in the visible. Copper’s electrons, at 81 600 K of Fermi temperature, would still count as cold here.' },
  { name: 'Lava', kelvin: 1450, note: 'Glows orange: basalt comes out at about 1100 to 1250 °C.' },
  { name: 'A room', kelvin: 293, note: 'Everything in it glows, in the infrared.' },
  { name: 'The sky', kelvin: 2.7255, note: 'The cosmic microwave background, left from the early Universe.' },
  { name: 'Helium flows freely', kelvin: 2.17, note: 'Liquid helium-4 becomes a superfluid. The ideal-gas formula, at the same density, would say 3.1 K.' },
  { name: 'The Boomerang Nebula', kelvin: 1, note: 'Gas rushing out of a dying star, cooled by its own expansion to about 1 K: the coldest natural place known.' },
  { name: 'Sodium condenses, 1995', kelvin: 2e-6, note: 'At MIT, up to half a million atoms in the condensate.' },
  { name: 'Rubidium condenses, 1995', kelvin: 170e-9, note: 'In Boulder, Colorado. First seen at 170 billionths of a kelvin; the purest condensate had 2000 atoms.' },
  { name: 'A drop tower, 2021', kelvin: 38e-12, note: 'Rubidium released in Bremen’s drop tower and focused by a magnetic lens, so that it hardly spread: an effective temperature.' },
  { name: 'An orbiting laboratory, 2026', kelvin: 9.7e-12, note: 'Some 20 000 rubidium atoms on the Tiangong space station, reported in November 2026: 9.7 pK, between 7.0 and 12.9, from how slowly the cloud spread. Announced results like this await repetition.' },
];

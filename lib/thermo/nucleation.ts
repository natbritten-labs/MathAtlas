/**
 * How a phase change gets started: the cost of a small nucleus, the random
 * walk of a cluster over that barrier, real barriers in water and champagne,
 * and the alternative without a barrier, a field that separates everywhere at
 * once.
 *
 * The cluster model is in units of kT = 1 with the volume of one molecule 1.
 * The last section's field is in its own units.
 */

import { findRoot, makeRng, type Rng } from '@/lib/mechanics/numerics';
import { ATM, K_B, ZERO_C } from './constants';
import { WATER } from './van-der-waals';

/* ---------------------------------------------------------- The cost of a nucleus */

/** Free energy of a ball of radius r: gain per volume g, cost per area γ. */
export function nucleusEnergy(r: number, g: number, gamma: number): number {
  return -(4 / 3) * Math.PI * r ** 3 * g + 4 * Math.PI * r * r * gamma;
}

/** Radius at which a nucleus is as likely to shrink as to grow. */
export function criticalRadius(g: number, gamma: number): number {
  return (2 * gamma) / g;
}

/** Height of the barrier. */
export function nucleusBarrier(g: number, gamma: number): number {
  return (16 * Math.PI * gamma ** 3) / (3 * g * g);
}

/** Fraction of the barrier left on a flat surface that the nucleus meets at this contact angle. */
export function contactFactor(angle: number): number {
  const c = Math.cos(angle);
  return ((2 + c) * (1 - c) ** 2) / 4;
}

/* -------------------------------------------------- Clusters that gain and lose one */

export interface ClusterLaw {
  g: number;
  gamma: number;
  /** Fraction of the surface cost that counts: 1 in the bulk, less on a seed. */
  seed: number;
}

/** Volume-to-area constant: a ball of n unit volumes has area AREA n^{2/3}. */
const AREA = (36 * Math.PI) ** (1 / 3);

/**
 * Free energy of a cluster of n molecules over that of a lone one, in kT. On a
 * seed the nucleus is a cap with the same radius of curvature and only the
 * fraction `seed` of a ball's volume, so its area cost falls as seed^{1/3}.
 */
export function clusterEnergy(n: number, law: ClusterLaw): number {
  const a = AREA * law.gamma * Math.cbrt(law.seed);
  return -law.g * (n - 1) + a * (n ** (2 / 3) - 1);
}

/** The size at the top of the barrier (may be below 1, when there is none). */
export function criticalSize(law: ClusterLaw): number {
  return ((2 * AREA * law.gamma * Math.cbrt(law.seed)) / (3 * law.g)) ** 3;
}

/** The barrier seen from a single molecule, in kT. */
export function clusterBarrier(law: ClusterLaw): number {
  const n = criticalSize(law);
  return n <= 1 ? 0 : clusterEnergy(n, law);
}

/** Molecules joining per unit time: in proportion to the surface. */
export function joinRate(n: number): number {
  return n ** (2 / 3);
}

/** Molecules leaving: fixed by detailed balance between n and n − 1. */
export function leaveRate(n: number, law: ClusterLaw): number {
  return n <= 1 ? 0 : joinRate(n - 1) * Math.exp(clusterEnergy(n, law) - clusterEnergy(n - 1, law));
}

/** A size from which a cluster hardly ever comes back: where the energy has dropped 4 kT below the top, at least 10 molecules on. */
export function safeSize(law: ClusterLaw): number {
  const top = clusterBarrier(law);
  let n = Math.max(1, Math.ceil(criticalSize(law)));
  const least = n + 10;
  while (n < 100_000 && (n < least || clusterEnergy(n, law) > top - 4)) n++;
  return n;
}

/** Exact mean time for a cluster to get from one molecule to `target`. */
export function waitingTime(law: ClusterLaw, target = safeSize(law)): number {
  let inner = 0;
  let total = 0;
  for (let n = 1; n < target; n++) {
    inner += Math.exp(-clusterEnergy(n, law));
    total += (inner * Math.exp(clusterEnergy(n, law))) / joinRate(n);
  }
  return total;
}

/**
 * The classical estimate e^{barrier} ÷ (rate of joining at the top × the Zeldovich
 * factor) × (the weight of the small clusters). Good when the barrier is many kT.
 */
export function classicalWaitingTime(law: ClusterLaw): number {
  const n = criticalSize(law);
  if (n <= 1) return NaN;
  const a = AREA * law.gamma * Math.cbrt(law.seed);
  const curvature = (2 / 9) * a * n ** (-4 / 3);
  let weight = 0;
  for (let k = 1; k < n; k++) weight += Math.exp(-clusterEnergy(k, law));
  return (weight * Math.exp(clusterEnergy(n, law))) / (joinRate(n) * Math.sqrt(curvature / (2 * Math.PI)));
}

export interface Walker {
  n: number;
  t: number;
  born: number;
}

/**
 * Let a cluster gain and lose molecules at random until `steps` events have
 * passed, or it reaches `target`; returns whether it did.
 */
export function walkCluster(w: Walker, law: ClusterLaw, rng: Rng, target: number, steps: number): boolean {
  for (let s = 0; s < steps; s++) {
    const up = joinRate(w.n);
    const down = leaveRate(w.n, law);
    w.t -= Math.log(1 - rng.uniform()) / (up + down);
    w.n += rng.uniform() * (up + down) < up ? 1 : -1;
    if (w.n >= target) return true;
  }
  return false;
}

/** The same, until the clock reaches `until`; a step that would pass it is not taken. */
export function walkUntil(w: Walker, law: ClusterLaw, rng: Rng, target: number, until: number, maxSteps = 20_000): boolean {
  for (let s = 0; s < maxSteps; s++) {
    const up = joinRate(w.n);
    const down = leaveRate(w.n, law);
    const dt = -Math.log(1 - rng.uniform()) / (up + down);
    if (w.t + dt > until) {
      // Waiting times have no memory, so the part of this one already spent need not be kept.
      w.t = until;
      return false;
    }
    w.t += dt;
    w.n += rng.uniform() * (up + down) < up ? 1 : -1;
    if (w.n >= target) return true;
  }
  w.t = until;
  return false;
}

/* ------------------------------------------------------------------- Real barriers */

export interface RealBarrier {
  /** Critical radius, m. */
  radius: number;
  /** Barrier over kT. */
  barrier: number;
  /** Nuclei per cubic metre per second, as a base-ten logarithm. */
  logRate: number;
}

const ICE = { melts: 273.15, latent: 333_550, density: 917, capacityGap: 2000 };
/** Attempts per cubic metre per second: a round figure, and as uncertain as that sounds. */
const LOG_ATTEMPTS_ICE = 41;

/**
 * Ice in supercooled water: gain per volume from the latent heat, corrected for
 * water's heat capacity being larger than ice's by about 2 kJ/(kg K); the
 * surface cost γ (J/m²) is the reader's to choose.
 */
export function iceNucleus(celsius: number, gamma: number): RealBarrier {
  const T = ZERO_C + celsius;
  const below = ICE.melts - T;
  if (below <= 0) return { radius: Infinity, barrier: Infinity, logRate: -Infinity };
  // Δg = ∫ (L(T′)/T′) dT′, with L falling by capacityGap per kelvin.
  const L0 = ICE.latent - ICE.capacityGap * ICE.melts;
  const gain = ICE.density * T * (L0 * (1 / T - 1 / ICE.melts) + ICE.capacityGap * Math.log(ICE.melts / T));
  return real(gain, gamma, T, LOG_ATTEMPTS_ICE);
}

/** Surface tension of water against its vapour (IAPWS), N/m. */
export function waterTension(T: number): number {
  const x = Math.max(0, 1 - T / 647.096);
  return 0.2358 * x ** 1.256 * (1 - 0.625 * x);
}

const WATER_MOLECULE = 2.9915e-26;

/** A bubble of steam in superheated water at a pressure of one atmosphere, with the liquid's own pull neglected. */
export function steamBubble(celsius: number): RealBarrier {
  const T = ZERO_C + celsius;
  if (T >= WATER.critical.T) return { radius: 0, barrier: 0, logRate: Infinity };
  const excess = WATER.vapour(T) - ATM;
  if (excess <= 0) return { radius: Infinity, barrier: Infinity, logRate: -Infinity };
  const gamma = waterTension(T);
  // Molecules per volume times the rate at which one of them strikes; the density is a straight-line stand-in (it enters as a logarithm).
  const perVolume = 2.5e28;
  return real(excess, gamma, T, Math.log10(perVolume * Math.sqrt((2 * gamma) / (Math.PI * WATER_MOLECULE))));
}

/** A bubble of carbon dioxide in champagne in an open glass, for a given pressure (Pa) that the gas would have in balance. */
export function champagneBubble(pressure: number): RealBarrier {
  const excess = pressure - ATM;
  if (excess <= 0) return { radius: Infinity, barrier: Infinity, logRate: -Infinity };
  return real(excess, 0.047, 283, 40);
}

function real(gain: number, gamma: number, T: number, logAttempts: number): RealBarrier {
  const barrier = nucleusBarrier(gain, gamma) / (K_B * T);
  return { radius: criticalRadius(gain, gamma), barrier, logRate: logAttempts - barrier * Math.LOG10E };
}

/** log₁₀ of the mean wait in seconds for the first nucleus in a ball of the given diameter (m). */
export function logWaitInDrop(b: RealBarrier, diameter: number): number {
  return -b.logRate - Math.log10((Math.PI / 6) * diameter ** 3);
}

/** The temperature at which a drop waits one second on average, found between two bounds, or null. */
export function oneSecondTemperature(nucleus: (celsius: number) => RealBarrier, diameter: number, lo: number, hi: number): number | null {
  const f = (c: number) => Math.max(-1e6, Math.min(1e6, logWaitInDrop(nucleus(c), diameter)));
  let a = lo;
  let b = hi;
  if (f(a) * f(b) > 0) return null;
  for (let i = 0; i < 60; i++) {
    const m = (a + b) / 2;
    if (f(a) * f(m) <= 0) b = m;
    else a = m;
  }
  return (a + b) / 2;
}

/* ---------------------------------------------------- Separating everywhere at once */

/**
 * A mixture described by one number c at each point of a periodic square: −1 is
 * one phase, +1 the other. It obeys Cahn and Hilliard's equation
 *   ∂c/∂t = ∇²(c³ − c − ∇²c) + random currents,
 * which moves c about without making or destroying any.
 */
export interface Mixture {
  size: number;
  c: Float64Array;
  mu: Float64Array;
  t: number;
  noise: number;
  rng: Rng;
}

export const MIX_STEP = 0.02;
/** Random currents are drawn once in this many steps, that many times as strong in variance. */
const NOISE_EVERY = 5;
/** Off this composition the uniform mixture is unstable: the spinodal, 1/√3. */
export const MIX_SPINODAL = 1 / Math.sqrt(3);

export function createMixture(size: number, mean: number, noise: number, seed: number, ripple = 0.05): Mixture {
  const rng = makeRng(seed);
  const c = new Float64Array(size * size);
  let sum = 0;
  for (let i = 0; i < c.length; i++) {
    c[i] = ripple * rng.gaussian();
    sum += c[i];
  }
  for (let i = 0; i < c.length; i++) c[i] += mean - sum / c.length;
  return { size, c, mu: new Float64Array(size * size), t: 0, noise, rng };
}

export function stepMixture(m: Mixture, steps = 1): void {
  const { size, c, mu, rng } = m;
  for (let s = 0; s < steps; s++) {
    for (let y = 0; y < size; y++) {
      const row = y * size;
      const up = ((y + 1) % size) * size;
      const down = ((y + size - 1) % size) * size;
      for (let x = 0; x < size; x++) {
        const i = row + x;
        const v = c[i];
        const lap = c[row + (x + 1 === size ? 0 : x + 1)] + c[row + (x === 0 ? size - 1 : x - 1)] + c[up + x] + c[down + x] - 4 * v;
        mu[i] = v * v * v - v - lap;
      }
    }
    for (let y = 0; y < size; y++) {
      const row = y * size;
      const up = ((y + 1) % size) * size;
      const down = ((y + size - 1) % size) * size;
      for (let x = 0; x < size; x++) {
        const i = row + x;
        c[i] += MIX_STEP * (mu[row + (x + 1 === size ? 0 : x + 1)] + mu[row + (x === 0 ? size - 1 : x - 1)] + mu[up + x] + mu[down + x] - 4 * mu[i]);
      }
    }
    m.t += MIX_STEP;
    if (m.noise > 0 && Math.round(m.t / MIX_STEP) % NOISE_EVERY === 0) {
      // A random amount carried across each edge, taken from one cell and given to the next.
      const amount = Math.sqrt(2 * m.noise * MIX_STEP * NOISE_EVERY);
      // Uniform numbers of the right variance serve as well as bell-shaped ones here.
      const spread = amount * Math.sqrt(12);
      for (let y = 0; y < size; y++) {
        const row = y * size;
        const up = ((y + 1) % size) * size;
        for (let x = 0; x < size; x++) {
          const a = spread * (rng.uniform() - 0.5);
          const b = spread * (rng.uniform() - 0.5);
          c[row + x] -= a + b;
          c[row + (x + 1 === size ? 0 : x + 1)] += a;
          c[up + x] += b;
        }
      }
    }
  }
}

/** Energy of a unit length of finished boundary. */
const EDGE = (2 * Math.SQRT2) / 3;

/**
 * Radius at which a round drop of the +1 phase neither grows nor shrinks in a
 * mixture of the given mean: boundary cost ÷ gain per area (the plane's version
 * of 2γ/Δg), taking the boundary to be thin. NaN where there is no barrier.
 */
export function seedRadius(mean: number): number {
  if (mean <= -1 || mean >= -MIX_SPINODAL) return NaN;
  const mu = mean ** 3 - mean;
  const f = (c: number) => (c * c - 1) ** 2 / 4 - mu * c;
  const plus = findRoot((c) => c ** 3 - c - mu, 1, 2, 1e-12);
  return EDGE / (f(mean) - f(plus));
}

/**
 * Put a round drop of the +1 phase into the mixture, taking its extra evenly
 * from everywhere else. Returns false, and does nothing, if the rest has not
 * enough to give.
 */
export function addSeed(m: Mixture, cx: number, cy: number, radius: number): boolean {
  const { size, c } = m;
  let added = 0;
  let outside = 0;
  let left = 0;
  const weight = new Float64Array(c.length);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let dx = Math.abs(x - cx);
      let dy = Math.abs(y - cy);
      dx = Math.min(dx, size - dx);
      dy = Math.min(dy, size - dy);
      const w = 0.5 - 0.5 * Math.tanh((Math.hypot(dx, dy) - radius) / Math.SQRT2);
      weight[y * size + x] = w;
      outside += 1 - w;
      if (c[y * size + x] < 0) left += (1 - w) * (c[y * size + x] + 1);
      added += (1 - c[y * size + x]) * w;
    }
  }
  if (added > left + 0.06 * outside) return false;
  for (let i = 0; i < c.length; i++) c[i] += (1 - c[i]) * weight[i] - (added * (1 - weight[i])) / outside;
  return true;
}

/** Fraction of the square in the +1 phase. */
export function plusFraction(m: Mixture): number {
  let k = 0;
  for (let i = 0; i < m.c.length; i++) if (m.c[i] > 0) k++;
  return k / m.c.length;
}

/**
 * Size of the domains: area over length of boundary. The length is π/4 times the
 * number of edges of the grid the boundary crosses, which is right on average
 * over its directions; infinite while there is no boundary.
 */
export function domainSize(m: Mixture): number {
  const { size, c } = m;
  let crossings = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const here = c[y * size + x] > 0;
      if (c[y * size + ((x + 1) % size)] > 0 !== here) crossings++;
      if (c[((y + 1) % size) * size + x] > 0 !== here) crossings++;
    }
  }
  return crossings ? c.length / ((Math.PI / 4) * crossings) : Infinity;
}

/** Slope of a straight line through points (least squares), with its standard error. */
export function fitLine(points: readonly [number, number][]): { slope: number; error: number; intercept: number } {
  const n = points.length;
  if (n < 2) return { slope: NaN, error: NaN, intercept: NaN };
  let mx = 0;
  let my = 0;
  for (const [x, y] of points) {
    mx += x / n;
    my += y / n;
  }
  let sxx = 0;
  let sxy = 0;
  for (const [x, y] of points) {
    sxx += (x - mx) ** 2;
    sxy += (x - mx) * (y - my);
  }
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  let rest = 0;
  for (const [x, y] of points) rest += (y - intercept - slope * x) ** 2;
  return { slope, intercept, error: n > 2 ? Math.sqrt(rest / (n - 2) / sxx) : NaN };
}

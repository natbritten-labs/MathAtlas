/**
 * The vacuum of a free field, as numbers: how much a field averaged over a
 * region fluctuates, how the fluctuations at two places are correlated, and
 * the Casimir energy that those fluctuations leave between two plates.
 *
 * Natural units ħ = c = 1 and lattice units (spacing 1) throughout, except
 * for `casimirPressure`, which is in SI units.
 */
import { fft2, integrate, jackknife, mean, variance } from './numerics';
import { effectiveMass } from './scalar-lattice';

// ---------------------------------------------------------------------------
// The continuum two-point function in two dimensions
// ---------------------------------------------------------------------------

const EULER_GAMMA = 0.5772156649015329;

/**
 * The modified Bessel function K₀(x) for x > 0. Small arguments use the
 * power series K₀ = −(ln(x/2) + γ) I₀(x) + Σ (x²/4)^k H_k/(k!)²; larger ones
 * the integral K₀(x) = ∫₀^∞ e^(−x cosh t) dt.
 */
export function besselK0(x: number): number {
  if (!(x > 0)) return Infinity;
  if (x <= 2) {
    const q = (x * x) / 4;
    let term = 1;
    let i0 = 1;
    let harmonic = 0;
    let tail = 0;
    for (let k = 1; k <= 30; k++) {
      term *= q / (k * k);
      harmonic += 1 / k;
      i0 += term;
      tail += term * harmonic;
    }
    return -(Math.log(x / 2) + EULER_GAMMA) * i0 + tail;
  }
  const tMax = Math.acosh(1 + 40 / x);
  return Math.exp(-x) * integrate((t) => Math.exp(-x * (Math.cosh(t) - 1)), 0, tMax, 400);
}

/**
 * ⟨φ(0) φ(r)⟩ for a free field of mass m in two continuous Euclidean
 * dimensions: K₀(mr)/(2π). It diverges logarithmically as r → 0.
 */
export function continuumPropagator2D(m: number, r: number): number {
  return besselK0(m * r) / (2 * Math.PI);
}

// ---------------------------------------------------------------------------
// Smeared fields on an n × n periodic lattice
// ---------------------------------------------------------------------------

/** Lattice sites within distance R of the origin (R = 0 is the single site). */
export function discOffsets(R: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  const k = Math.floor(R);
  for (let dy = -k; dy <= k; dy++) {
    for (let dx = -k; dx <= k; dx++) {
      if (dx * dx + dy * dy <= R * R + 1e-9) out.push([dx + 0, dy + 0]);
    }
  }
  return out;
}

/** The field averaged over the disc of the given offsets centred at (cx, cy). */
export function discAverage(
  n: number,
  phi: Float64Array,
  cx: number,
  cy: number,
  offsets: Array<[number, number]>,
): number {
  let s = 0;
  for (const [dx, dy] of offsets) {
    const x = (((cx + dx) % n) + n) % n;
    const y = (((cy + dy) % n) + n) % n;
    s += phi[x + n * y];
  }
  return s / offsets.length;
}

/**
 * |f̂(p)|² for the smearing function f that is 1/N on the N sites of a disc
 * of radius R and zero elsewhere. Every second moment of the smeared field
 * is a sum over modes weighted by this.
 */
export function kernelPower(n: number, R: number): Float64Array {
  const re = new Float64Array(n * n);
  const im = new Float64Array(n * n);
  const offsets = discOffsets(R);
  for (const [dx, dy] of offsets) {
    const x = ((dx % n) + n) % n;
    const y = ((dy % n) + n) % n;
    re[x + n * y] += 1 / offsets.length;
  }
  fft2(re, im, n, n);
  for (let i = 0; i < re.length; i++) re[i] = re[i] * re[i] + im[i] * im[i];
  return re;
}

/** |φ̂(p)|² of one configuration, with φ̂(p) = Σ φ(x) e^(−ip·x). */
export function fieldPower(n: number, phi: Float64Array): Float64Array {
  const re = Float64Array.from(phi);
  const im = new Float64Array(n * n);
  fft2(re, im, n, n);
  for (let i = 0; i < re.length; i++) re[i] = re[i] * re[i] + im[i] * im[i];
  return re;
}

/** The exact vacuum expectation ⟨|φ̂(p)|²⟩ = V/(p̂² + m²) of the free field. */
export function expectedPower(n: number, m2: number): Float64Array {
  const out = new Float64Array(n * n);
  const s = new Float64Array(n);
  for (let k = 0; k < n; k++) s[k] = 4 * Math.sin((Math.PI * k) / n) ** 2;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) out[x + n * y] = (n * n) / (s[x] + s[y] + m2);
  }
  return out;
}

/**
 * The covariance of two copies of a smeared field whose centres are d sites
 * apart along x, averaged over every position of the pair:
 * (1/V²) Σ_p |f̂(p)|² |φ̂(p)|² cos(p_x d). With d = 0 this is the variance.
 * Pass `expectedPower` for the exact answer, or the power of sampled
 * configurations for a measurement.
 */
export function smearedCovariance(n: number, kernel: Float64Array, power: Float64Array, d = 0): number {
  let s = 0;
  if (d === 0) {
    for (let i = 0; i < kernel.length; i++) s += kernel[i] * power[i];
  } else {
    const c = new Float64Array(n);
    for (let k = 0; k < n; k++) c[k] = Math.cos((2 * Math.PI * k * d) / n);
    for (let y = 0; y < n; y++) {
      const row = n * y;
      for (let x = 0; x < n; x++) s += kernel[row + x] * power[row + x] * c[x];
    }
  }
  return s / (n * n) / (n * n);
}

/** The exact ⟨φ(x)²⟩ at one site of an n × n lattice: (1/V) Σ_p 1/(p̂² + m²). */
export function siteVariance(n: number, m2: number): number {
  const s = new Float64Array(n);
  for (let k = 0; k < n; k++) s[k] = 4 * Math.sin((Math.PI * k) / n) ** 2;
  let total = 0;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) total += 1 / (s[x] + s[y] + m2);
  }
  return total / (n * n);
}

/**
 * Running sums of |φ̂(p)|² over independent samples, kept in a fixed number
 * of bins so that any smeared quantity can be estimated afterwards with an
 * error bar, whatever radius or separation the reader then chooses.
 */
export interface PowerBins {
  /** Number of configurations added. */
  count: number;
  sums: Float64Array[];
  counts: number[];
}

export function makePowerBins(volume: number, bins = 20): PowerBins {
  return {
    count: 0,
    sums: Array.from({ length: bins }, () => new Float64Array(volume)),
    counts: new Array<number>(bins).fill(0),
  };
}

export function addPower(acc: PowerBins, power: Float64Array): void {
  const b = acc.count % acc.sums.length;
  const sum = acc.sums[b];
  for (let i = 0; i < sum.length; i++) sum[i] += power[i];
  acc.counts[b]++;
  acc.count++;
}

/** One smeared covariance per non-empty bin. */
function binValues(n: number, kernel: Float64Array, acc: PowerBins, d: number): number[] {
  const out: number[] = [];
  for (let b = 0; b < acc.sums.length; b++) {
    if (acc.counts[b] > 0) out.push(smearedCovariance(n, kernel, acc.sums[b], d) / acc.counts[b]);
  }
  return out;
}

export interface Estimate {
  value: number;
  /** One standard error; NaN until there are at least two bins of data. */
  error: number;
}

/** Sampled variance (d = 0) or covariance of the smeared field, with its standard error. */
export function sampledCovariance(n: number, kernel: Float64Array, acc: PowerBins, d = 0): Estimate {
  const v = binValues(n, kernel, acc, d);
  if (v.length === 0) return { value: NaN, error: NaN };
  return { value: mean(v), error: v.length > 1 ? Math.sqrt(variance(v) / v.length) : NaN };
}

/**
 * Sampled correlation coefficient between two discs d sites apart,
 * covariance/variance, with a jackknife error (it is a ratio of averages).
 */
export function sampledCorrelation(n: number, kernel: Float64Array, acc: PowerBins, d: number): Estimate {
  const cov = binValues(n, kernel, acc, d);
  const vars = binValues(n, kernel, acc, 0);
  if (cov.length === 0) return { value: NaN, error: NaN };
  return jackknife([cov, vars], ([c, v]) => c / v, cov.length);
}

/**
 * The effective mass between time slices t and t + 1 of a periodic
 * correlator of extent T, from the time series of C(t) and C(t + 1), with a
 * jackknife error.
 */
export function effectiveMassEstimate(
  seriesT: ArrayLike<number>,
  seriesNext: ArrayLike<number>,
  t: number,
  T: number,
  bins = 20,
): Estimate {
  const c = new Array<number>(T).fill(0);
  return jackknife(
    [seriesT, seriesNext],
    ([a, b]) => {
      c[t] = a;
      c[t + 1] = b;
      return effectiveMass(c, t);
    },
    bins,
  );
}

// ---------------------------------------------------------------------------
// The Casimir energy of a massless field on a line
// ---------------------------------------------------------------------------

/**
 * How the high-frequency modes are switched off. Each weight g(ω/Λ) is 1 for
 * ω ≪ Λ and 0 for ω ≫ Λ. 'sharp' drops every mode above Λ outright.
 */
export type Regulator = 'exponential' | 'gaussian' | 'quartic' | 'sharp';

export function regulatorWeight(reg: Regulator, u: number): number {
  if (reg === 'exponential') return Math.exp(-u);
  if (reg === 'gaussian') return Math.exp(-u * u);
  if (reg === 'quartic') return Math.exp(-u * u * u * u);
  return u <= 1 ? 1 : 0;
}

/** ∫₀^∞ u g(u) du: it fixes the coefficient of the divergence, Λ²L·(this)/(2π). */
export function regulatorMoment(reg: Regulator): number {
  if (reg === 'exponential') return 1;
  if (reg === 'quartic') return Math.sqrt(Math.PI) / 4;
  return 0.5;
}

/** Beyond this value of ω/Λ the weight is below 10⁻¹⁸ and the sum is cut. */
const WEIGHT_RANGE: Record<Regulator, number> = { exponential: 42, gaussian: 6.5, quartic: 2.6, sharp: 1 };

/**
 * The regulated zero-point energy ½ Σ ω_n g(ω_n/Λ) of the modes ω_n = πn/L
 * between two plates a distance L apart. It grows like Λ² without limit.
 */
export function plateEnergy(L: number, cutoff: number, reg: Regulator): number {
  const w = Math.PI / L;
  if (reg === 'exponential') {
    // Σ n e^(−an) = 1/(4 sinh²(a/2)), with a = π/(LΛ).
    const sh = Math.sinh(w / cutoff / 2);
    return (w / 2) / (4 * sh * sh);
  }
  const nMax = Math.floor((WEIGHT_RANGE[reg] * cutoff) / w + 1e-12);
  if (reg === 'sharp') return (w / 2) * ((nMax * (nMax + 1)) / 2);
  let s = 0;
  for (let n = nMax; n >= 1; n--) s += n * regulatorWeight(reg, (n * w) / cutoff);
  return (w / 2) * s;
}

/** Regulated zero-point energy per unit length of empty space: Λ² ∫u g du / (2π). */
export function vacuumEnergyDensity(cutoff: number, reg: Regulator): number {
  return (cutoff * cutoff * regulatorMoment(reg)) / (2 * Math.PI);
}

/**
 * The part of the regulated energy that depends on where the plate is. A box
 * of length B has walls at 0 and B and a movable plate at L; the energy with
 * the plate at L minus the energy with the plate at the centre is
 * E(L) + E(B − L) − 2E(B/2). With B = Infinity this becomes E(L) − L·ε(Λ),
 * the energy between the plates minus that of the same length of empty space.
 */
export function casimirEnergyDifference(L: number, cutoff: number, reg: Regulator, B = Infinity): number {
  if (!Number.isFinite(B)) return plateEnergy(L, cutoff, reg) - L * vacuumEnergyDensity(cutoff, reg);
  return plateEnergy(L, cutoff, reg) + plateEnergy(B - L, cutoff, reg) - 2 * plateEnergy(B / 2, cutoff, reg);
}

/** The cutoff-independent limit of `casimirEnergyDifference` for a smooth regulator. */
export function casimirEnergyExact(L: number, B = Infinity): number {
  if (!Number.isFinite(B)) return -Math.PI / (24 * L);
  return (-Math.PI / 24) * (1 / L + 1 / (B - L) - 4 / B);
}

/** Its limit for the force on the plate, −dE/dL (negative: pulled towards the wall at 0). */
export function casimirForceExact(L: number, B = Infinity): number {
  if (!Number.isFinite(B)) return -Math.PI / (24 * L * L);
  return (-Math.PI / 24) * (1 / (L * L) - 1 / ((B - L) * (B - L)));
}

/** The regulated force on the plate, −d/dL of the regulated energy, by a central difference. */
export function casimirForce(L: number, cutoff: number, reg: Regulator, B = Infinity): number {
  const h = 1e-4 * L;
  return (
    -(casimirEnergyDifference(L + h, cutoff, reg, B) - casimirEnergyDifference(L - h, cutoff, reg, B)) / (2 * h)
  );
}

// ---------------------------------------------------------------------------
// A chain of oscillators with a pinned site: the lattice as a regulator
// ---------------------------------------------------------------------------

/**
 * Normal-mode frequencies of a segment of M unit springs joining M − 1 unit
 * masses, with both ends held fixed: ω_k = 2 sin(πk/(2M)), k = 1 … M − 1.
 */
export function segmentFrequencies(M: number): number[] {
  const out: number[] = [];
  for (let k = 1; k < M; k++) out.push(2 * Math.sin((Math.PI * k) / (2 * M)));
  return out;
}

/** Zero-point energy ½ Σ ω of such a segment, summed mode by mode. */
export function segmentZeroPointEnergy(M: number): number {
  let s = 0;
  for (const w of segmentFrequencies(M)) s += w / 2;
  return s;
}

/**
 * The same sum in closed form: ½ cot(π/(4M)) − ½ = 2M/π − ½ − π/(24M) − …
 * The first term is the energy of empty chain, the second belongs to the two
 * pinned ends, and the third is the Casimir energy.
 */
export function segmentZeroPointEnergyClosed(M: number): number {
  return 0.5 / Math.tan(Math.PI / (4 * M)) - 0.5;
}

/** Zero-point energy of a chain with fixed ends at 0 and N and one more site pinned at j. */
export function pinnedChainEnergy(N: number, j: number): number {
  return segmentZeroPointEnergy(j) + segmentZeroPointEnergy(N - j);
}

/**
 * The force on the pinned site: minus the change in zero-point energy per
 * site moved, by a central difference over one site either way.
 */
export function pinnedChainForce(N: number, j: number): number {
  return -(pinnedChainEnergy(N, j + 1) - pinnedChainEnergy(N, j - 1)) / 2;
}

// ---------------------------------------------------------------------------
// The electromagnetic Casimir pressure between perfect mirrors, in SI units
// ---------------------------------------------------------------------------

/** ħ in joule seconds (exact in the 2019 SI). */
export const HBAR_SI = 1.054571817e-34;
/** c in metres per second (exact). */
export const C_SI = 299792458;
/** One standard atmosphere in pascals. */
export const ATMOSPHERE_PA = 101325;

/**
 * Casimir's 1948 result for two perfectly conducting parallel plates a
 * distance d (metres) apart at zero temperature: an attractive pressure
 * π²ħc/(240 d⁴), in pascals.
 */
export function casimirPressure(d: number): number {
  return (Math.PI * Math.PI * HBAR_SI * C_SI) / (240 * d ** 4);
}

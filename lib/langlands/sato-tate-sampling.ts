/**
 * Sampling for the Sato–Tate lesson.
 *
 *  - `AngleAccumulator` computes the Frobenius angles of an elliptic curve one
 *    prime at a time, so that a demo can advance it in small slices and keep
 *    running sums as it goes.
 *  - `haarSamples` draws Haar-random elements of SU(2) as unit quaternions.
 *  - `ksDistance` measures how far an empirical distribution is from a law.
 *  - `symmetricPowerEigenvalues` lists the Satake parameters of Sym^k.
 *
 * Normalisation throughout: x_p = a_p / (2√p) = cos θ_p, with θ_p in [0, π].
 */

import { primesUpTo } from './arith';
import { discriminant, traceOfFrobenius, type Curve } from './elliptic';
import {
  cmContinuousDensity,
  cmMoment,
  satoTateAngleDensity,
  satoTateMoment,
  semicircleDensity,
  type FrobeniusAngle,
} from './satotate';

/** The highest symmetric power (and the highest moment) the accumulator tracks. */
export const MAX_SYM = 8;

export interface SymSnapshot {
  /** The last prime included. */
  p: number;
  /** Number of good primes included. */
  n: number;
  /** averages[k] = mean of U_k(cos θ_p) so far, for k = 0 … MAX_SYM. */
  averages: number[];
}

const primeCache = new Map<number, number[]>();

function cachedPrimes(limit: number): number[] {
  let primes = primeCache.get(limit);
  if (!primes) {
    primes = primesUpTo(limit);
    primeCache.set(limit, primes);
  }
  return primes;
}

/**
 * Frobenius angles of a curve at the good primes up to `limit`, computed
 * incrementally. Each prime costs O(p), so callers advance it a slice at a
 * time. The result is the same list as `frobeniusAngles(E, limit)`.
 */
export class AngleAccumulator {
  /** The angles found so far, in order of p. */
  readonly angles: FrobeniusAngle[] = [];
  /** powerSums[k] = Σ (a_p / √p)^k = Σ (2 cos θ_p)^k. */
  readonly powerSums = new Float64Array(MAX_SYM + 1);
  /** symSums[k] = Σ U_k(cos θ_p), the trace of the k-th symmetric power. */
  readonly symSums = new Float64Array(MAX_SYM + 1);
  /** Snapshots of the running averages, when `historyStride` > 0. */
  readonly history: SymSnapshot[] = [];
  /** Number of good primes with a_p = 0. */
  zeroTraces = 0;

  private readonly primes: number[];
  private readonly disc: number;
  private readonly historyStride: number;
  private next = 0;

  constructor(
    readonly curve: Curve,
    readonly limit: number,
    { historyStride = 0 }: { historyStride?: number } = {},
  ) {
    this.primes = cachedPrimes(limit);
    this.disc = discriminant(curve);
    this.historyStride = historyStride;
  }

  /** Number of good primes included so far. */
  get count(): number {
    return this.angles.length;
  }

  /** True once every prime up to the limit has been examined. */
  get done(): boolean {
    return this.next >= this.primes.length;
  }

  /** The largest prime examined so far (0 before the first). */
  get reached(): number {
    return this.next === 0 ? 0 : this.primes[this.next - 1];
  }

  /** Fraction of the primes up to the limit that have been examined. */
  get progress(): number {
    return this.primes.length === 0 ? 1 : this.next / this.primes.length;
  }

  /** Add up to `maxPrimes` more good primes; returns how many were added. */
  advance(maxPrimes = Infinity): number {
    let added = 0;
    while (added < maxPrimes && this.next < this.primes.length) {
      added += this.step();
    }
    return added;
  }

  /**
   * Add good primes until `budgetMs` has passed or `maxPrimes` have been
   * added, whichever comes first. Always makes progress when it can.
   */
  advanceFor(budgetMs: number, maxPrimes = Infinity): number {
    const start = performance.now();
    let added = 0;
    while (added < maxPrimes && this.next < this.primes.length) {
      added += this.step();
      if (performance.now() - start >= budgetMs) break;
    }
    return added;
  }

  /**
   * Examine every prime up to and including `bound`, stopping early once
   * `budgetMs` has passed; returns how many good primes were added.
   */
  advanceThrough(bound: number, budgetMs = Infinity): number {
    const timed = Number.isFinite(budgetMs);
    const start = timed ? performance.now() : 0;
    let added = 0;
    while (this.next < this.primes.length && this.primes[this.next] <= bound) {
      added += this.step();
      if (timed && performance.now() - start >= budgetMs) break;
    }
    return added;
  }

  /** True when every prime up to and including `bound` (or the limit) has been examined. */
  isThrough(bound: number): boolean {
    return this.next >= this.primes.length || this.primes[this.next] > bound;
  }

  /** The mean of (a_p / √p)^k over the primes so far. */
  moment(k: number): number {
    return this.count === 0 ? 0 : this.powerSums[k] / this.count;
  }

  /** The mean of U_k(cos θ_p) over the primes so far. */
  symAverage(k: number): number {
    return this.count === 0 ? 0 : this.symSums[k] / this.count;
  }

  /** The fraction of primes so far with a_p = 0. */
  get zeroFraction(): number {
    return this.count === 0 ? 0 : this.zeroTraces / this.count;
  }

  private snapshot(p: number): SymSnapshot {
    const n = this.count;
    return { p, n, averages: Array.from(this.symSums, (s) => s / n) };
  }

  /** Examine one prime; returns 1 if it was good and was added, else 0. */
  private step(): number {
    const p = this.primes[this.next++];
    let added = 0;
    if (this.disc % p !== 0) {
      const ap = traceOfFrobenius(this.curve, p);
      const x = Math.max(-1, Math.min(1, ap / (2 * Math.sqrt(p))));
      this.angles.push({ p, ap, x, theta: Math.acos(x) });
      if (ap === 0) this.zeroTraces++;
      // powers of the trace t = 2x, and U_k(x) by U_k = t·U_(k−1) − U_(k−2)
      const t = 2 * x;
      let power = 1;
      let u0 = 1;
      let u1 = t;
      for (let k = 0; k <= MAX_SYM; k++) {
        this.powerSums[k] += power;
        power *= t;
        if (k === 0) this.symSums[0] += 1;
        else {
          this.symSums[k] += u1;
          [u0, u1] = [u1, t * u1 - u0];
        }
      }
      added = 1;
      const n = this.count;
      if (this.historyStride > 0 && (n <= 64 || n % this.historyStride === 0)) {
        this.history.push(this.snapshot(p));
      }
    }
    if (added && this.historyStride > 0 && this.done) {
      const last = this.history[this.history.length - 1];
      if (!last || last.n !== this.count) this.history.push(this.snapshot(p));
    }
    return added;
  }
}

// ---------------------------------------------------------------------------
// Random matrices
// ---------------------------------------------------------------------------

/** A small seeded generator of uniform numbers in [0, 1) (mulberry32). */
export function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * `n` Haar-random elements of SU(2), as unit quaternions a + bi + cj + dk
 * packed four to a sample: [a₀, b₀, c₀, d₀, a₁, …]. The matrix is
 * [[a + bi, c + di], [−c + di, a − bi]], with trace 2a.
 *
 * Haar measure on SU(2) is the uniform measure on the unit 3-sphere, and a
 * vector of four independent Gaussians, normalised, is uniform on it.
 */
export function haarSamples(n: number, seed: number): Float64Array {
  const rng = seededRandom(seed);
  const out = new Float64Array(4 * n);
  for (let i = 0; i < n; i++) {
    let norm = 0;
    while (norm < 1e-12) {
      // Box–Muller, twice: four independent standard Gaussians
      for (let j = 0; j < 4; j += 2) {
        const r = Math.sqrt(-2 * Math.log(1 - rng()));
        const phi = 2 * Math.PI * rng();
        out[4 * i + j] = r * Math.cos(phi);
        out[4 * i + j + 1] = r * Math.sin(phi);
      }
      norm = Math.hypot(out[4 * i], out[4 * i + 1], out[4 * i + 2], out[4 * i + 3]);
    }
    for (let j = 0; j < 4; j++) out[4 * i + j] /= norm;
  }
  return out;
}

/**
 * A point on the vertical chord of the unit disc above x, at the fraction u
 * of the way up it (u in [0, 1]). Used to spread the primes over the disc:
 * the first coordinate is real data, the second is artificial.
 */
export function chordPoint(x: number, u: number): number {
  return (2 * u - 1) * Math.sqrt(Math.max(0, 1 - x * x));
}

/** Length of the vertical chord of the unit disc above x: 2√(1 − x²). */
export function chordLength(x: number): number {
  return 2 * Math.sqrt(Math.max(0, 1 - x * x));
}

// ---------------------------------------------------------------------------
// Empirical distributions
// ---------------------------------------------------------------------------

/** Counts of the first `n` values in equal-width bins across [lo, hi]. */
export function binCounts(values: ArrayLike<number>, n: number, lo: number, hi: number, bins: number): number[] {
  const counts = new Array<number>(bins).fill(0);
  const scale = bins / (hi - lo);
  for (let i = 0; i < n; i++) {
    const b = Math.min(bins - 1, Math.max(0, Math.floor((values[i] - lo) * scale)));
    counts[b]++;
  }
  return counts;
}

/** The mean of (2x)^k over the first `n` values x: a moment of the trace. */
export function traceMomentOf(xs: ArrayLike<number>, n: number, k: number): number {
  if (n === 0) return 0;
  let sum = 0;
  for (let i = 0; i < n; i++) sum += (2 * xs[i]) ** k;
  return sum / n;
}

/** Sato–Tate distribution function of x = cos θ: the area of the semicircle to the left of x. */
export function semicircleCdf(x: number): number {
  if (x <= -1) return 0;
  if (x >= 1) return 1;
  return 0.5 + (x * Math.sqrt(1 - x * x) + Math.asin(x)) / Math.PI;
}

/**
 * Distribution function of x for a curve with complex multiplication: half
 * the mass sits at x = 0 and the other half follows the arcsine law.
 */
export function cmCdf(x: number): number {
  if (x <= -1) return 0;
  if (x >= 1) return 1;
  return 0.5 * (0.5 + Math.asin(x) / Math.PI) + (x >= 0 ? 0.5 : 0);
}

/** The limit of `cmCdf` from the left, which differs from it only at the atom x = 0. */
export function cmCdfLeft(x: number): number {
  return x === 0 ? 0.25 : cmCdf(x);
}

/** Density of the angle θ on [0, π] for a CM curve, away from the atom at π/2: uniform, 1/(2π). */
const CM_ANGLE_DENSITY = 1 / (2 * Math.PI);

/**
 * Kolmogorov–Smirnov distance between the first `n` values and a law with
 * distribution function `cdf`: the largest gap between the fraction of the
 * values at or below x and cdf(x). Pass `cdfLeft` when the law has atoms.
 */
export function ksDistance(
  values: ArrayLike<number>,
  n: number,
  cdf: (x: number) => number,
  cdfLeft: (x: number) => number = cdf,
): number {
  if (n === 0) return 1;
  const sorted = new Float64Array(n);
  for (let i = 0; i < n; i++) sorted[i] = values[i];
  sorted.sort();
  let worst = 0;
  let i = 0;
  while (i < n) {
    const v = sorted[i];
    let j = i;
    while (j < n && sorted[j] === v) j++;
    // i values lie strictly below v, j lie at or below it
    worst = Math.max(worst, Math.abs(i / n - cdfLeft(v)), Math.abs(j / n - cdf(v)));
    i = j;
  }
  return worst;
}

/**
 * A limiting distribution for the normalised traces: its continuous density
 * in x = cos θ and in θ, the mass of its atom at x = 0 (θ = π/2), its
 * distribution function in x, and the moments of the trace 2x.
 */
export interface TraceLaw {
  name: string;
  density: (x: number) => number;
  angleDensity: (theta: number) => number;
  /** Mass concentrated at x = 0, not included in the densities. */
  atom: number;
  cdf: (x: number) => number;
  cdfLeft: (x: number) => number;
  moment: (k: number) => number;
}

/** The Sato–Tate law, for curves without complex multiplication. */
export const SATO_TATE_LAW: TraceLaw = {
  name: 'Sato–Tate law',
  density: semicircleDensity,
  angleDensity: satoTateAngleDensity,
  atom: 0,
  cdf: semicircleCdf,
  cdfLeft: semicircleCdf,
  moment: satoTateMoment,
};

/** The law for curves with complex multiplication. */
export const CM_LAW: TraceLaw = {
  name: 'CM law',
  density: cmContinuousDensity,
  angleDensity: () => CM_ANGLE_DENSITY,
  atom: 0.5,
  cdf: cmCdf,
  cdfLeft: cmCdfLeft,
  moment: cmMoment,
};

/**
 * The mass a law gives to the bin [lo, hi) of x (view 'x') or of the angle θ
 * (view 'theta', where x = cos θ runs backwards). The last bin of a histogram
 * is closed at its upper end, which matters only for an atom sitting there.
 */
export function lawBinMass(law: TraceLaw, view: 'x' | 'theta', lo: number, hi: number): number {
  if (view === 'x') return law.cdfLeft(hi) - law.cdfLeft(lo);
  // θ in [lo, hi) ⇔ x in (cos hi, cos lo]
  return law.cdf(Math.cos(lo)) - law.cdf(Math.cos(hi));
}

/** The largest gap between the distribution functions of two laws, on a fine grid. */
export function lawDistance(a: TraceLaw, b: TraceLaw, steps = 4000): number {
  let worst = 0;
  for (let i = 0; i <= steps; i++) {
    const x = -1 + (2 * i) / steps;
    worst = Math.max(worst, Math.abs(a.cdf(x) - b.cdf(x)), Math.abs(a.cdfLeft(x) - b.cdfLeft(x)));
  }
  return worst;
}

// ---------------------------------------------------------------------------
// Symmetric powers
// ---------------------------------------------------------------------------

export interface UnitEigenvalue {
  /** The multiple m of θ: the eigenvalue is e^(imθ). */
  exponent: number;
  re: number;
  im: number;
}

/**
 * Eigenvalues of the k-th symmetric power of a matrix in SU(2) with
 * eigenvalues e^(±iθ): the k + 1 numbers e^(ikθ), e^(i(k−2)θ), …, e^(−ikθ).
 * For θ = θ_p these are the normalised Satake parameters of Sym^k at p.
 */
export function symmetricPowerEigenvalues(theta: number, k: number): UnitEigenvalue[] {
  const out: UnitEigenvalue[] = [];
  for (let m = k; m >= -k; m -= 2) out.push({ exponent: m, re: Math.cos(m * theta), im: Math.sin(m * theta) });
  return out;
}

/** The trace of Sym^k, summed directly from its eigenvalues (the imaginary parts cancel). */
export function symmetricPowerTrace(theta: number, k: number): number {
  let sum = 0;
  for (const e of symmetricPowerEigenvalues(theta, k)) sum += e.re;
  return sum;
}

/**
 * The limit of the average of U_k(cos θ_p) for a CM curve, k ≥ 1: 1 when k is
 * a multiple of 4, and 0 otherwise. (For a curve without CM every limit is 0.)
 */
export function cmSymmetricLimit(k: number): number {
  return k > 0 && k % 4 === 0 ? 1 : 0;
}

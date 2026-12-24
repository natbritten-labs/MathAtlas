/**
 * The circle method, computed.
 *
 *     S(α) = Σ_{p ≤ N} log p · e(pα),    e(x) = exp(2πix)
 *
 * The weighted number of ways to write n as a sum of k primes ≤ N is ∫₀¹ S(α)^k e(−nα) dα. S^k is a
 * trigonometric polynomial, so averaging over M > kN equally spaced points gives that integral
 * exactly. The demos split those M points into major arcs (near a fraction with denominator ≤ Q)
 * and minor arcs (the rest), and the two contributions add up to the true count to rounding error.
 */
import { fftInPlace } from '@/lib/fourier/fft';
import { factorNumber, primesUpTo } from '@/lib/abc/factor';
import { singularSeries } from './series';
import { nextPowerOfTwo } from './partitions';

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

export interface Circle {
  N: number;
  /** Number of sample points. */
  M: number;
  re: Float64Array;
  im: Float64Array;
  /** |S| at each point. */
  size: Float64Array;
  /** S(0) = Σ log p. */
  peak: number;
}

/** S at M equally spaced points, with M a power of two above 3N so that k = 2 and 3 are both exact. */
export function primeCircle(N: number): Circle {
  const M = nextPowerOfTwo(3 * N + 1) * 2;
  const re = new Float64Array(M);
  const im = new Float64Array(M);
  for (const p of primesUpTo(N)) re[p] = Math.log(p);
  // The inverse transform has e(+jk/M); undo its 1/M.
  fftInPlace(re, im, true);
  const size = new Float64Array(M);
  for (let j = 0; j < M; j++) {
    re[j] *= M;
    im[j] *= M;
    size[j] = Math.hypot(re[j], im[j]);
  }
  return { N, M, re, im, size, peak: re[0] };
}

export interface Fraction {
  a: number;
  q: number;
}

/** Fractions a/q in [0, 1) in lowest terms with q ≤ Q. */
export function farey(Q: number): Fraction[] {
  const out: Fraction[] = [];
  for (let q = 1; q <= Q; q++) for (let a = 0; a < q; a++) if (gcd(a, q) === 1) out.push({ a, q });
  return out.sort((u, v) => u.a / u.q - v.a / v.q);
}

/** Mark the sample points within width/N of a fraction with denominator ≤ Q. */
export function majorMask(c: Circle, Q: number, width: number): Uint8Array {
  const mask = new Uint8Array(c.M);
  if (Q < 1) return mask;
  const half = (width / c.N) * c.M;
  for (const { a, q } of farey(Q)) {
    const mid = (a / q) * c.M;
    for (let j = Math.ceil(mid - half); j <= Math.floor(mid + half); j++) mask[((j % c.M) + c.M) % c.M] = 1;
  }
  return mask;
}

/** (1/M) Σ S^k e(−nj/M) over the masked points, for every n < M at once. */
export function arcCounts(c: Circle, k: 2 | 3, mask?: Uint8Array): Float64Array {
  const re = new Float64Array(c.M);
  const im = new Float64Array(c.M);
  for (let j = 0; j < c.M; j++) {
    if (mask && !mask[j]) continue;
    const a = c.re[j];
    const b = c.im[j];
    let x = a * a - b * b;
    let y = 2 * a * b;
    if (k === 3) [x, y] = [x * a - y * b, x * b + y * a];
    re[j] = x / c.M;
    im[j] = y / c.M;
  }
  fftInPlace(re, im);
  return re;
}

/** The weighted count Σ log p₁…log p_k over p₁ + … + p_k = n, added up directly. */
export function weightedCount(n: number, k: 2 | 3, N: number): number {
  const primes = primesUpTo(Math.min(n, N));
  const logs = new Float64Array(Math.max(n, 2) + 1);
  for (const p of primes) logs[p] = Math.log(p);
  const two = (m: number) => {
    let s = 0;
    for (const p of primes) {
      if (p >= m) break;
      s += logs[p] * logs[m - p];
    }
    return s;
  };
  return k === 2 ? two(n) : primes.reduce((s, p) => (p < n ? s + logs[p] * two(n - p) : s), 0);
}

/** 𝔖₃(n) = ∏_{p | n} (1 − 1/(p − 1)²) ∏_{p ∤ n} (1 + 1/(p − 1)³); 0 for even n. */
export function ternarySeries(n: number): number {
  if (n % 2 === 0) return 0;
  // ∏ over all p ≥ 2 of 1 + 1/(p − 1)³.
  let s = TERNARY_CONSTANT;
  for (const [p] of factorNumber(n)) s *= (1 - 1 / (p - 1) ** 2) / (1 + 1 / (p - 1) ** 3);
  return s;
}

const TERNARY_CONSTANT = primesUpTo(200_000).reduce((s, p) => s * (1 + 1 / (p - 1) ** 3), 1);

/** Main terms: 𝔖(n)·n for two primes, 𝔖₃(n)·n²/2 for three. */
export const mainTerm = (n: number, k: 2 | 3): number => (k === 2 ? singularSeries(n) * n : (ternarySeries(n) * n * n) / 2);

export interface MinorReport {
  /** Largest |S| on the minor arcs. */
  sup: number;
  /** Mean of |S|² over the whole circle, which is Σ log² p. */
  energy: number;
  /** The part of that mean lying on the minor arcs. */
  minorEnergy: number;
  /** Share of the circle that is major. */
  majorShare: number;
}

/**
 * What size alone gives: the minor arcs change the count for k = 2 by at most minorEnergy, and for
 * k = 3 by at most sup · minorEnergy.
 */
export function minorReport(c: Circle, mask: Uint8Array): MinorReport {
  let sup = 0;
  let energy = 0;
  let minorEnergy = 0;
  let major = 0;
  for (let j = 0; j < c.M; j++) {
    const s2 = c.size[j] ** 2;
    energy += s2;
    if (mask[j]) major++;
    else {
      minorEnergy += s2;
      sup = Math.max(sup, c.size[j]);
    }
  }
  return { sup, energy: energy / c.M, minorEnergy: minorEnergy / c.M, majorShare: major / c.M };
}

/** S(α) at one point, with the running sums that trace the walk. */
export function primeWalk(alpha: number, primes: readonly number[], weighted = false): [number, number][] {
  const out: [number, number][] = [[0, 0]];
  let x = 0;
  let y = 0;
  for (const p of primes) {
    const w = weighted ? Math.log(p) : 1;
    const t = 2 * Math.PI * ((p * alpha) % 1);
    x += w * Math.cos(t);
    y += w * Math.sin(t);
    out.push([x, y]);
  }
  return out;
}

/** μ(q)/φ(q): the height of S at a/q as a share of S(0), in the limit. */
export function peakHeight(q: number): number {
  let phi = q;
  let mu = 1;
  for (const [p, e] of factorNumber(q)) {
    phi *= 1 - 1 / p;
    mu = e > 1 ? 0 : -mu;
  }
  return mu / Math.round(phi);
}

export interface AverageReport {
  N: number;
  /** Even numbers in (N/2, N]. */
  numbers: number;
  /** At most this many of them can be exceptions, from the true average squared error. */
  actual: number;
  /** The same from size alone: the average squared error is at most sup² · minorEnergy. */
  provable: number;
}

/**
 * The averaging argument for “almost all”. An exception n has a minor-arc error at least as large as
 * its major-arc part. The sum of all squared errors is at most sup² · minorEnergy, so only so many
 * numbers can have a large one.
 */
export function averageErrors(N: number, Q: number, width = 6): AverageReport {
  const c = primeCircle(N);
  const mask = majorMask(c, Q, width);
  const all = arcCounts(c, 2);
  const major = arcCounts(c, 2, mask);
  const { sup, minorEnergy } = minorReport(c, mask);
  let squares = 0;
  let least = Infinity;
  let numbers = 0;
  for (let n = N; n > N / 2; n -= 2) {
    squares += (all[n] - major[n]) ** 2;
    least = Math.min(least, major[n]);
    numbers++;
  }
  const safe = Math.max(1e-9, least);
  return { N, numbers, actual: Math.min(numbers, squares / safe ** 2), provable: Math.min(numbers, (sup * sup * minorEnergy) / safe ** 2) };
}

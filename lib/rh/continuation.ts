/**
 * Analytic continuation of the zeta function, done several ways.
 *
 *  - The partial sums of Σ n^(−s) as a path in the plane, and the same sums
 *    with the terms of the Euler–Maclaurin formula subtracted one at a time.
 *    Each term moves the edge of convergence further left.
 *  - The alternating series η(s) = Σ (−1)^(n−1) n^(−s), raw and with Peter
 *    Borwein's Chebyshev weights, and ζ(s) = η(s)/(1 − 2^(1−s)).
 *  - The functional equation used as a road: ζ(s) = χ(s) ζ(1 − s), with the
 *    right-hand side computed at the mirror point.
 *  - Smoothed sums Σ nᵏ w(n/N) for a family of cutoffs w, whose constant term
 *    is ζ(−k) whichever smooth cutoff is used.
 *  - Bernoulli numbers as exact fractions and ζ at the negative integers.
 *
 * Everything is double precision. Where rounding limits a method (sums whose
 * terms are vastly larger than the answer), the functions here report an
 * estimate of the damage instead of hiding it.
 */
import { Complex, cabs, cdiv, cmul, realPow } from './complex';
import { chi, zetaEulerMaclaurin } from './zeta';

// ---------------------------------------------------------------------------
// Bernoulli numbers
// ---------------------------------------------------------------------------

/** An exact fraction in lowest terms with a positive denominator. */
export interface Fraction {
  num: bigint;
  den: bigint;
}

const B0 = BigInt(0);
const B1 = BigInt(1);

function gcd(a: bigint, b: bigint): bigint {
  let x = a < B0 ? -a : a;
  let y = b < B0 ? -b : b;
  while (y !== B0) [x, y] = [y, x % y];
  return x;
}

function fraction(num: bigint, den: bigint): Fraction {
  if (den < B0) [num, den] = [-num, -den];
  const g = gcd(num, den) || B1;
  return { num: num / g, den: den / g };
}

const addFractions = (a: Fraction, b: Fraction) => fraction(a.num * b.den + b.num * a.den, a.den * b.den);
const mulFractions = (a: Fraction, b: Fraction) => fraction(a.num * b.num, a.den * b.den);

let bernoulliCache: Fraction[] = [];

/**
 * The Bernoulli numbers B₀ … B_max as exact fractions, with the convention
 * B₁ = +½ (so that ζ(−k) = −B₍ₖ₊₁₎/(k + 1) holds for k = 0 as well).
 * From the recurrence Σ_{j ≤ m} C(m + 1, j) B_j = 0, which gives B₁ = −½;
 * the sign of B₁ is then flipped.
 */
export function bernoulliNumbers(max: number): Fraction[] {
  if (bernoulliCache.length <= max) {
    const b: Fraction[] = [fraction(B1, B1)];
    for (let m = 1; m <= max; m++) {
      let sum = fraction(B0, B1);
      let binomial = B1; // C(m + 1, j)
      for (let j = 0; j < m; j++) {
        sum = addFractions(sum, mulFractions(fraction(binomial, B1), b[j]));
        binomial = (binomial * BigInt(m + 1 - j)) / BigInt(j + 1);
      }
      b.push(mulFractions(sum, fraction(-B1, BigInt(m + 1))));
    }
    if (max >= 1) b[1] = fraction(B1, BigInt(2));
    bernoulliCache = b;
  }
  return bernoulliCache.slice(0, max + 1);
}

/** A fraction as a double. */
export function fractionValue(f: Fraction): number {
  return Number(f.num) / Number(f.den);
}

/** A fraction as text with a true minus sign: "−691/2730", "0", "1/120". */
export function formatFraction(f: Fraction): string {
  const sign = f.num < B0 ? '−' : '';
  const num = (f.num < B0 ? -f.num : f.num).toString();
  return f.den === B1 ? sign + num : `${sign}${num}/${f.den.toString()}`;
}

/** ζ(−k) = −B₍ₖ₊₁₎/(k + 1) for k = 0, 1, 2, …, as an exact fraction. */
export function zetaAtNegativeInteger(k: number): Fraction {
  const b = bernoulliNumbers(k + 1)[k + 1];
  return fraction(-b.num, b.den * BigInt(k + 1));
}

// ---------------------------------------------------------------------------
// Partial sums and their Euler–Maclaurin corrections
// ---------------------------------------------------------------------------

/** The largest number of Bernoulli terms `correctedPartialSums` will apply. */
export const MAX_BERNOULLI_TERMS = 8;

/** B₂ₖ/(2k)! for k = 1 … MAX_BERNOULLI_TERMS. */
const BERNOULLI_OVER_FACTORIAL = (() => {
  const b = bernoulliNumbers(2 * MAX_BERNOULLI_TERMS);
  const out: number[] = [];
  let factorial = 1;
  for (let k = 1; k <= MAX_BERNOULLI_TERMS; k++) {
    factorial *= (2 * k - 1) * (2 * k);
    out.push(fractionValue(b[2 * k]) / factorial);
  }
  return out;
})();

/**
 * The j-th correction to the partial sum S_N = Σ_{n ≤ N} n^(−s), given
 * N^(−s). Adding corrections 1 … L to S_N gives ζ(s) up to an error of the
 * size of correction L + 1:
 *   j = 1:  −N^(1−s)/(1 − s)          (what the integral of x^(−s) predicts)
 *   j = 2:  −½ N^(−s)                 (the sum counts its last term in full)
 *   j ≥ 3:  B₂ₖ/(2k)! · s(s+1)…(s+2k−2) · N^(−s−2k+1),  k = j − 2.
 */
function correction(s: Complex, N: number, nPowMinusS: Complex, j: number): Complex {
  if (j === 1) {
    const q = cdiv(nPowMinusS, { re: 1 - s.re, im: -s.im });
    return { re: -N * q.re, im: -N * q.im };
  }
  if (j === 2) return { re: -nPowMinusS.re / 2, im: -nPowMinusS.im / 2 };
  const k = j - 2;
  let product: Complex = s;
  for (let i = 1; i <= 2 * k - 2; i++) product = cmul(product, { re: s.re + i, im: s.im });
  const c = BERNOULLI_OVER_FACTORIAL[k - 1] * Math.pow(N, 1 - 2 * k);
  const term = cmul(product, nPowMinusS);
  return { re: c * term.re, im: c * term.im };
}

/** The j-th Euler–Maclaurin correction to Σ_{n ≤ N} n^(−s) (see `correctedPartialSums`). */
export function eulerMaclaurinCorrection(s: Complex, N: number, j: number): Complex {
  return correction(s, N, realPow(N, { re: -s.re, im: -s.im }), j);
}

/**
 * With `level` corrections switched on, the corrected sums converge to ζ(s) as
 * N → ∞ exactly when Re s is greater than this: 1 for the raw series, 0 with
 * the integral term, −1 with the half term, then two units further left for
 * each Bernoulli term (−3, −5, …), because the odd Bernoulli numbers vanish.
 */
export function convergenceAbscissa(level: number): number {
  if (level <= 0) return 1;
  if (level === 1) return 0;
  return 3 - 2 * level;
}

export interface PartialSumTable {
  /** re[level][n], im[level][n] for n = 1 … nMax; level 0 is the raw partial sum. Index 0 is unused. */
  re: Float64Array[];
  im: Float64Array[];
}

/**
 * The partial sums S_n = Σ_{m ≤ n} m^(−s) for n = 1 … nMax as points in the
 * plane (level 0), and the same sums with the first 1, 2, …, maxLevel
 * Euler–Maclaurin corrections added. Sums are compensated (Neumaier), so that
 * left of Re s = 0, where the terms grow, the rounding error stays near one
 * part in 10¹⁶ of the largest partial sum.
 */
export function correctedPartialSums(s: Complex, nMax: number, maxLevel: number): PartialSumTable {
  const levels = Math.min(maxLevel, MAX_BERNOULLI_TERMS + 2);
  const re: Float64Array[] = [];
  const im: Float64Array[] = [];
  for (let l = 0; l <= levels; l++) {
    re.push(new Float64Array(nMax + 1));
    im.push(new Float64Array(nMax + 1));
  }
  let sumRe = 0;
  let sumIm = 0;
  let compRe = 0;
  let compIm = 0;
  for (let n = 1; n <= nMax; n++) {
    const p = realPow(n, { re: -s.re, im: -s.im });
    let t = sumRe + p.re;
    compRe += Math.abs(sumRe) >= Math.abs(p.re) ? sumRe - t + p.re : p.re - t + sumRe;
    sumRe = t;
    t = sumIm + p.im;
    compIm += Math.abs(sumIm) >= Math.abs(p.im) ? sumIm - t + p.im : p.im - t + sumIm;
    sumIm = t;
    re[0][n] = sumRe + compRe;
    im[0][n] = sumIm + compIm;
    // Add the corrections smallest first would be ideal; they are added in
    // order to the difference from the first one, which is where the
    // cancellation happens.
    let accRe = sumRe;
    let accIm = sumIm;
    let lowRe = compRe;
    let lowIm = compIm;
    for (let l = 1; l <= levels; l++) {
      const c = correction(s, n, p, l);
      if (l === 1) {
        accRe += c.re;
        accIm += c.im;
      } else {
        lowRe += c.re;
        lowIm += c.im;
      }
      re[l][n] = accRe + lowRe;
      im[l][n] = accIm + lowIm;
    }
  }
  return { re, im };
}

// ---------------------------------------------------------------------------
// Three roads to ζ(s)
// ---------------------------------------------------------------------------

/**
 * Why a road gives no trustworthy number at a point:
 *  - 'diverges': the series does not converge there;
 *  - 'cancellation': it converges on paper, but terms far larger than the
 *    answer must cancel and double precision loses the answer;
 *  - 'blocked': the road divides by a factor that vanishes there;
 *  - 'pole': a factor is infinite there.
 */
type RoadStatus = 'ok' | 'diverges' | 'cancellation' | 'blocked' | 'pole';

export interface RoadResult {
  status: RoadStatus;
  /** ζ(s) by this road, or null when the status is not 'ok'. */
  value: Complex | null;
  /** How many terms of a series were added up. */
  terms: number;
  /** A rough estimate of the absolute error (rounding and truncation). */
  errorEstimate: number;
}

/** A road is shown only if its estimated error is below this, relative to max(1, |ζ|). */
export const ROAD_TOLERANCE = 1e-8;

const EPS = 1.2e-16;

function judged(value: Complex, terms: number, errorEstimate: number, tolerance = ROAD_TOLERANCE): RoadResult {
  if (!Number.isFinite(value.re) || !Number.isFinite(value.im) || !Number.isFinite(errorEstimate)) {
    return { status: 'pole', value: null, terms, errorEstimate: Infinity };
  }
  if (errorEstimate > tolerance * Math.max(1, cabs(value))) {
    return { status: 'cancellation', value: null, terms, errorEstimate };
  }
  return { status: 'ok', value, terms, errorEstimate };
}

/** How many terms `zetaEulerMaclaurin` adds up at s by default. */
export function eulerMaclaurinTerms(s: Complex): number {
  return Math.max(12, Math.ceil(Math.hypot(s.re, s.im)) + 12);
}

/**
 * The size of what Euler–Maclaurin summation at s has to cancel: the sum of
 * |n^(−s)| over the terms it adds, plus the integral term. Times 10⁻¹⁶, this
 * is the rounding error to expect.
 */
function eulerMaclaurinScale(s: Complex, N: number): number {
  let scale = 0;
  for (let n = 1; n < N; n++) scale += Math.pow(n, -s.re);
  return scale + Math.pow(N, 1 - s.re) / Math.hypot(s.re - 1, s.im);
}

/**
 * Road 1: Euler–Maclaurin summation at s itself (the library's
 * `zetaEulerMaclaurin`). Right of Re s = 0 it is accurate to about twelve
 * figures. Further left the formula is still valid, but the terms it adds
 * grow like N^(−Re s) while ζ(s) does not, and the digits are lost.
 */
export function roadEulerMaclaurin(s: Complex): RoadResult {
  const N = eulerMaclaurinTerms(s);
  if (s.re === 1 && s.im === 0) return { status: 'pole', value: null, terms: N, errorEstimate: Infinity };
  const value = zetaEulerMaclaurin(s, N);
  return judged(value, N, 4 * EPS * eulerMaclaurinScale(s, N));
}

/** The partial sum Σ_{n ≤ terms} (−1)^(n−1) n^(−s) of the alternating series for η(s). */
export function etaPartialSum(s: Complex, terms: number): Complex {
  let re = 0;
  let im = 0;
  for (let n = 1; n <= terms; n++) {
    const r = Math.exp(-s.re * Math.log(n));
    const phase = -s.im * Math.log(n);
    const sign = n % 2 ? 1 : -1;
    re += sign * r * Math.cos(phase);
    im += sign * r * Math.sin(phase);
  }
  return { re, im };
}

/**
 * log₁₀ of the number of terms the raw alternating series needs to reach
 * `digits` decimal places of η(s). Its error after N terms is close to
 * ½ N^(−Re s) (the next term, halved), so N ≈ (½ · 10^digits)^(1/Re s).
 */
export function log10EtaTermsNeeded(sigma: number, digits: number): number {
  if (!(sigma > 0)) return Infinity;
  return (digits - Math.log10(2)) / sigma;
}

/** How many weighted terms `etaAccelerated` uses at s by default: 24 + ⌈|Im s|⌉. */
export function acceleratedEtaTerms(s: Complex): number {
  return 24 + Math.ceil(Math.abs(s.im));
}

const borweinCache = new Map<number, Float64Array>();

/**
 * Borwein's weights for n terms: w_k = 1 − d_k/d_n, where
 * d_k = n Σ_{i ≤ k} (n + i − 1)! 4^i / ((n − i)! (2i)!) comes from the
 * Chebyshev polynomial of degree n. They fall smoothly from 1 to 0.
 */
function borweinWeights(n: number): Float64Array {
  let w = borweinCache.get(n);
  if (!w) {
    const d = new Float64Array(n + 1);
    let term = 1 / n;
    let acc = 0;
    for (let i = 0; i <= n; i++) {
      if (i > 0) term *= (4 * (n + i - 1) * (n - i + 1)) / (2 * i * (2 * i - 1));
      acc += term;
      d[i] = acc;
    }
    w = new Float64Array(n);
    for (let k = 0; k < n; k++) w[k] = 1 - d[k] / d[n];
    if (borweinCache.size > 400) borweinCache.clear();
    borweinCache.set(n, w);
  }
  return w;
}

/**
 * η(s) from n terms of the alternating series, each multiplied by Borwein's
 * weight (P. Borwein, 2000): Σ_{k < n} (−1)^k w_k (k + 1)^(−s). The error
 * falls like (3 + √8)^(−n) ≈ 5.8^(−n) for fixed s, and about one extra term
 * per unit of |Im s| is needed to offset the growth of 1/|Γ(s)|.
 */
export function etaAccelerated(s: Complex, terms?: number): Complex {
  const n = terms ?? acceleratedEtaTerms(s);
  const w = borweinWeights(n);
  let re = 0;
  let im = 0;
  for (let k = 0; k < n; k++) {
    const r = Math.exp(-s.re * Math.log(k + 1));
    const phase = -s.im * Math.log(k + 1);
    const c = (k % 2 ? -w[k] : w[k]) * r;
    re += c * Math.cos(phase);
    im += c * Math.sin(phase);
  }
  return { re, im };
}

/** 1 − 2^(1−s), the factor in η(s) = (1 − 2^(1−s)) ζ(s). It vanishes at s = 1 + 2πik/ln 2. */
export function etaFactor(s: Complex): Complex {
  const p = realPow(2, { re: 1 - s.re, im: -s.im });
  return { re: 1 - p.re, im: -p.im };
}

/** The accelerated alternating series is trusted for Re s above this (tested); further left rounding takes over. */
export const ACCELERATED_ETA_LEFT_EDGE = -2;

/**
 * Road 2: ζ(s) = η(s)/(1 − 2^(1−s)) with η from the alternating series.
 * Raw (`accelerated` false): `rawTerms` terms, meaningful only for Re s > 0
 * and then only to about ½ rawTerms^(−Re s). Accelerated: Borwein's weights,
 * which also sum the series a little way left of Re s = 0. Either way the
 * road is blocked where 1 − 2^(1−s) vanishes, and within about 0.01 of such
 * a point: η is zero there and ζ is not.
 */
export function roadAlternating(s: Complex, accelerated: boolean, rawTerms = 10_000): RoadResult {
  const factor = etaFactor(s);
  const size = cabs(factor);
  const terms = accelerated ? acceleratedEtaTerms(s) : rawTerms;
  if (accelerated ? s.re <= ACCELERATED_ETA_LEFT_EDGE : s.re <= 0) {
    return { status: 'diverges', value: null, terms, errorEstimate: Infinity };
  }
  if (size < 1e-2) return { status: 'blocked', value: null, terms, errorEstimate: Infinity };
  if (accelerated) {
    let scale = 0;
    for (let k = 1; k <= terms; k++) scale += Math.pow(k, -s.re);
    const value = cdiv(etaAccelerated(s, terms), factor);
    return judged(value, terms, (1e-12 + 4 * EPS * scale) / size);
  }
  const value = cdiv(etaPartialSum(s, terms), factor);
  // The raw series is shown whatever its error: that error is the point.
  return judged(value, terms, (0.5 * Math.pow(terms, -s.re)) / size, Infinity);
}

/**
 * Road 3: the functional equation, ζ(s) = χ(s) ζ(1 − s), with ζ(1 − s)
 * computed by Euler–Maclaurin summation at the mirror point. It is at its
 * best left of Re s = ½, where the mirror point is on the easy side, and
 * fails at s = 0 (the mirror point is the pole), at s = 1, 3, 5, … (χ has
 * poles there, cancelled on paper by the trivial zeros) and at s = 2, 4, 6, …
 * (inside χ a zero of the sine meets a pole of Γ).
 */
export function roadMirror(s: Complex): RoadResult {
  const mirror = { re: 1 - s.re, im: -s.im };
  const N = eulerMaclaurinTerms(mirror);
  if (mirror.re === 1 && mirror.im === 0) return { status: 'pole', value: null, terms: N, errorEstimate: Infinity };
  // At s = 1, 2, 3, … the factors sin(πs/2) and Γ(1 − s) of χ are 0 and ∞ in
  // some combination; close to those points χ loses digits in proportion.
  const nearest = Math.max(1, Math.round(s.re));
  const gap = Math.hypot(s.re - nearest, s.im);
  if (gap < 1e-9) return { status: 'pole', value: null, terms: N, errorEstimate: Infinity };
  const factor = chi(s);
  const far = zetaEulerMaclaurin(mirror, N);
  const value = cmul(factor, far);
  const size = cabs(factor);
  // χ itself is good to about twelve figures; the far value carries its own rounding.
  const errorEstimate = size * 4 * EPS * eulerMaclaurinScale(mirror, N) + (2e-12 + 4e-15 / gap) * cabs(value);
  const result = judged(value, N, errorEstimate);
  // Near s = 1, 3, 5, … a huge χ multiplies a tiny ζ(1 − s).
  if (result.status === 'cancellation' && size > 1e6) return { ...result, status: 'pole' };
  return result;
}

// ---------------------------------------------------------------------------
// Smoothed sums
// ---------------------------------------------------------------------------

export type CutoffId = 'sharp' | 'exponential' | 'gaussian' | 'bump' | 'quadratic' | 'ramp';

export interface Cutoff {
  id: CutoffId;
  /** The cutoff function: w(0) = 1, falling to 0. */
  w: (x: number) => number;
  /** w(x) is zero, or below 10⁻³⁰, beyond this x. */
  support: number;
  /** True when w is infinitely differentiable on x ≥ 0, which is what the theorem needs. */
  smooth: boolean;
}

export const CUTOFFS: Record<CutoffId, Cutoff> = {
  /** Stop dead at N: the ordinary partial sum. */
  sharp: { id: 'sharp', w: (x) => (x <= 1 ? 1 : 0), support: 1, smooth: false },
  /** e^(−x). */
  exponential: { id: 'exponential', w: (x) => Math.exp(-x), support: 90, smooth: true },
  /** e^(−x²). */
  gaussian: { id: 'gaussian', w: (x) => Math.exp(-x * x), support: 10, smooth: true },
  /**
   * exp(−4x²/(1 − x²)) for x < 1 and 0 beyond: infinitely differentiable, and
   * exactly zero from x = 1 on. (The 4 makes it flat enough near x = 1 that
   * the smoothed sum settles at the small N that double precision allows.)
   */
  bump: { id: 'bump', w: (x) => (x < 1 ? Math.exp((-4 * x * x) / (1 - x * x)) : 0), support: 1, smooth: true },
  /** (1 − x)² for x < 1: its second derivative jumps at x = 1. */
  quadratic: { id: 'quadratic', w: (x) => (x < 1 ? (1 - x) * (1 - x) : 0), support: 1, smooth: false },
  /** 1 − x for x < 1: a straight ramp with a corner at x = 1. */
  ramp: { id: 'ramp', w: (x) => (x < 1 ? 1 - x : 0), support: 1, smooth: false },
};

/** Five-point Gauss–Legendre nodes and weights on [−1, 1]. */
const GL_NODES = (() => {
  const a = Math.sqrt(5 - 2 * Math.sqrt(10 / 7)) / 3;
  const b = Math.sqrt(5 + 2 * Math.sqrt(10 / 7)) / 3;
  const wa = (322 + 13 * Math.sqrt(70)) / 900;
  const wb = (322 - 13 * Math.sqrt(70)) / 900;
  return [
    [0, 128 / 225],
    [-a, wa],
    [a, wa],
    [-b, wb],
    [b, wb],
  ] as const;
})();

/** ∫ₐᵇ f by five-point Gauss–Legendre quadrature on `panels` equal panels. */
export function gaussLegendre(f: (x: number) => number, a: number, b: number, panels: number): number {
  const h = (b - a) / panels;
  let total = 0;
  for (let i = 0; i < panels; i++) {
    const mid = a + (i + 0.5) * h;
    let s = 0;
    for (const [x, w] of GL_NODES) s += w * f(mid + 0.5 * h * x);
    total += s;
  }
  return 0.5 * h * total;
}

/** C_w = ∫₀^∞ xᵏ w(x) dx by quadrature over the cutoff's support. */
export function cutoffMomentByQuadrature(cutoff: Cutoff, k: number, panels = 40 * cutoff.support + 400): number {
  return gaussLegendre((x) => Math.pow(x, k) * cutoff.w(x), 0, cutoff.support, panels);
}

function factorial(n: number): number {
  let f = 1;
  for (let i = 2; i <= n; i++) f *= i;
  return f;
}

const momentCache = new Map<string, number>();

/**
 * C_w = ∫₀^∞ xᵏ w(x) dx: the coefficient of N^(k+1) in the smoothed sum. In
 * closed form where there is one (k! for e^(−x); ½Γ((k + 1)/2) for e^(−x²);
 * 1/(k + 1) for the sharp cutoff; 2k!/(k + 3)! for (1 − x)²; 1/((k + 1)(k + 2))
 * for the ramp) and by quadrature for the bump.
 */
export function cutoffMoment(cutoff: Cutoff, k: number): number {
  switch (cutoff.id) {
    case 'sharp':
      return 1 / (k + 1);
    case 'exponential':
      return factorial(k);
    case 'gaussian': {
      // ½ Γ((k + 1)/2): Γ(½) = √π, Γ(1) = 1, Γ(x + 1) = xΓ(x).
      let g = k % 2 ? 1 : Math.sqrt(Math.PI);
      for (let x = k % 2 ? 1 : 0.5; x < (k + 1) / 2 - 1e-9; x += 1) g *= x;
      return g / 2;
    }
    case 'quadratic':
      return 2 / ((k + 1) * (k + 2) * (k + 3));
    case 'ramp':
      return 1 / ((k + 1) * (k + 2));
    case 'bump': {
      const key = `bump:${k}`;
      let c = momentCache.get(key);
      if (c === undefined) {
        c = cutoffMomentByQuadrature(cutoff, k, 2000);
        momentCache.set(key, c);
      }
      return c;
    }
  }
}

/**
 * The largest cutoff scale N at which `smoothedConstant` is trustworthy for
 * the exponent k. The constant is what is left after a term of size
 * C_w N^(k+1) is removed, and every term of the sum is only known to one part
 * in 10¹⁶, so N has to shrink as k grows.
 */
export function maxCutoffScale(k: number): number {
  return [2000, 2000, 500, 200, 80, 40][k] ?? 40;
}

export interface SmoothedSum {
  /** S_w(N) = Σ_{n ≥ 1} nᵏ w(n/N). */
  sum: number;
  /** The divergent part C_w N^(k+1). */
  main: number;
  /** S_w(N) − C_w N^(k+1), computed without losing the low digits of the sum. */
  constant: number;
  /** How many terms were added. */
  terms: number;
}

/**
 * The smoothed sum Σ_{n ≥ 1} nᵏ w(n/N), its divergent part, and what is left
 * when that is removed. N need not be an integer. The sum is accumulated with
 * an exact running error term, so that the subtraction of two nearly equal
 * numbers does not cost any digits.
 */
export function smoothedSum(k: number, cutoff: Cutoff, N: number): SmoothedSum {
  const last = Math.floor(cutoff.support * N);
  let hi = 0;
  let lo = 0;
  for (let n = 1; n <= last; n++) {
    const term = Math.pow(n, k) * cutoff.w(n / N);
    const t = hi + term;
    lo += Math.abs(hi) >= Math.abs(term) ? hi - t + term : term - t + hi;
    hi = t;
  }
  const main = cutoffMoment(cutoff, k) * Math.pow(N, k + 1);
  return { sum: hi + lo, main, constant: hi - main + lo, terms: last };
}

/** Σ_{n ≤ N} nᵏ: the ordinary partial sum, which just grows. */
export function powerSum(k: number, N: number): number {
  let s = 0;
  for (let n = 1; n <= N; n++) s += Math.pow(n, k);
  return s;
}

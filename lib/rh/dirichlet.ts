/**
 * Euler's product and the dictionary of Dirichlet series.
 *
 * Partial sums and partial Euler products of ζ(s) with rigorous tail bounds;
 * Euler's proof of the product as a sieve on the coefficients of a series;
 * Mertens' three theorems as running sums over a segmented sieve; coprimality
 * and power-free densities by exact count and by sampling; the arithmetic
 * functions μ, d, σ, φ, Λ, λ with Dirichlet convolution; and the evaluation of
 * a Dirichlet series Σ a(n) n^(−s) with a bound on what the truncation leaves
 * out. ζ′ comes from differentiating the Euler–Maclaurin formula term by term.
 */
import { type Complex, ONE, cdiv, cmul, complex, cscale, realPow } from './complex';
import type { Rng } from './numerics';
import { divisorSums, mobius, primesUpTo, vonMangoldt } from './primes';
import { zeta } from './zeta';

/** The Meissel–Mertens constant M in Σ_{p ≤ x} 1/p = ln ln x + M + o(1). */
export const MEISSEL_MERTENS = 0.2614972128476428;

// ---------------------------------------------------------------------------
// The sum and the product
// ---------------------------------------------------------------------------

/** The partial sum Σ_{n ≤ N} n^(−s). */
export function zetaPartialSum(s: Complex, N: number): Complex {
  let re = 0;
  let im = 0;
  for (let n = 1; n <= N; n++) {
    const ln = Math.log(n);
    const r = Math.exp(-s.re * ln);
    re += r * Math.cos(s.im * ln);
    im -= r * Math.sin(s.im * ln);
  }
  return { re, im };
}

/** The partial Euler product Π (1 − p^(−s))^(−1) over the first `count` of the given primes. */
export function eulerPartialProduct(s: Complex, primes: ArrayLike<number>, count = primes.length): Complex {
  let product: Complex = ONE;
  for (let i = 0; i < count; i++) {
    const power = realPow(primes[i], { re: -s.re, im: -s.im });
    product = cdiv(product, { re: 1 - power.re, im: -power.im });
  }
  return product;
}

/**
 * A bound on what the partial sum leaves out, for σ = Re s > 1:
 * |ζ(s) − Σ_{n ≤ N} n^(−s)| ≤ Σ_{n > N} n^(−σ) ≤ ∫_N^∞ x^(−σ) dx = N^(1−σ)/(σ − 1).
 */
export function sumTailBound(sigma: number, N: number): number {
  return Math.pow(N, 1 - sigma) / (sigma - 1);
}

/**
 * A bound on the relative error of the partial product over the primes p ≤ P,
 * for σ = Re s > 1. ζ(s) divided by that product is the sum of n^(−s) over the
 * n with no prime factor ≤ P, which is 1 plus terms that all have n > P, so
 * |ζ(s)/Π_P − 1| ≤ Σ_{n > P} n^(−σ) ≤ P^(1−σ)/(σ − 1).
 */
export function productTailBound(sigma: number, P: number): number {
  return Math.pow(P, 1 - sigma) / (sigma - 1);
}

export interface SumProductTrace {
  /** sums[n] = Σ_{m ≤ n} m^(−s). */
  sums: Float64Array;
  /** products[n] = Π_{p ≤ n} (1 − p^(−s))^(−1). */
  products: Float64Array;
}

/** The sum and the product for a real exponent s, after each n up to N. */
export function sumProductTrace(s: number, N: number): SumProductTrace {
  const sums = new Float64Array(N + 1);
  const products = new Float64Array(N + 1).fill(1);
  const isPrime = new Uint8Array(N + 1).fill(1);
  for (let n = 1; n <= N; n++) {
    const term = Math.pow(n, -s);
    sums[n] = sums[n - 1] + term;
    products[n] = products[n - 1] || 1;
    if (n >= 2 && isPrime[n]) {
      products[n] /= 1 - term;
      for (let m = n * n; m <= N; m += n) isPrime[m] = 0;
    }
  }
  products[0] = 1;
  return { sums, products };
}

// ---------------------------------------------------------------------------
// Euler's proof as a sieve
// ---------------------------------------------------------------------------

/**
 * Multiply the Dirichlet series with coefficients c(1) … c(N) by (1 − p^(−s)).
 * The product has coefficients c(n) − c(n/p) (the second term only when p
 * divides n), and those for n ≤ N depend only on the c(m) with m ≤ N, so the
 * truncated result is exact. Index 0 is unused.
 */
export function multiplyByEulerFactor(coefficients: Float64Array, p: number): Float64Array {
  const out = Float64Array.from(coefficients);
  for (let n = p; n < out.length; n += p) out[n] -= coefficients[n / p];
  return out;
}

export interface SievedSum {
  /** Σ c(n) n^(−s) over the stored coefficients. */
  partial: number;
  /** An estimate of the terms beyond the stored ones (see `sievedSeriesSum`). */
  tail: number;
  total: number;
  /** How many stored coefficients are non-zero. */
  survivors: number;
}

/**
 * The sum of the series left after ζ(s) has been multiplied by (1 − p^(−s))
 * for each prime in `primesUsed`: the stored coefficients are added up and the
 * rest is estimated as density × N^(1−s)/(s − 1), where density = Π (1 − 1/p)
 * is the proportion of whole numbers with none of those primes as a factor.
 * When N is a multiple of every prime used the estimate is off by O(N^(−s−1));
 * otherwise by a small fraction of the tail itself.
 */
export function sievedSeriesSum(s: number, coefficients: Float64Array, primesUsed: readonly number[]): SievedSum {
  const N = coefficients.length - 1;
  let partial = 0;
  let survivors = 0;
  // Smallest terms first, so that rounding does not swamp them.
  for (let n = N; n >= 1; n--) {
    const c = coefficients[n];
    if (c === 0) continue;
    survivors++;
    partial += c * Math.exp(-s * Math.log(n));
  }
  let density = 1;
  for (const p of primesUsed) density *= 1 - 1 / p;
  const tail = (density * Math.pow(N, 1 - s)) / (s - 1);
  return { partial, tail, total: partial + tail, survivors };
}

/** Π (1 − p^(−s)) over the given primes, for real s. */
export function eulerFactorProduct(s: number, primes: readonly number[]): number {
  let product = 1;
  for (const p of primes) product *= 1 - Math.pow(p, -s);
  return product;
}

/** The prime factorisation of n ≥ 1 as [prime, exponent] pairs in increasing order. */
export function factorise(n: number): [number, number][] {
  const out: [number, number][] = [];
  let m = n;
  for (let p = 2; p * p <= m; p++) {
    if (m % p) continue;
    let e = 0;
    while (m % p === 0) {
      m /= p;
      e++;
    }
    out.push([p, e]);
  }
  if (m > 1) out.push([m, 1]);
  return out;
}

// ---------------------------------------------------------------------------
// Mertens' theorems, computed
// ---------------------------------------------------------------------------

export interface MertensSample {
  x: number;
  /** π(x). */
  primeCount: number;
  /** Σ_{p ≤ x} 1/p (second theorem: ln ln x + M). */
  reciprocalSum: number;
  /** Σ_{p ≤ x} ln p / p (first theorem: ln x + O(1)). */
  logSum: number;
  /** Π_{p ≤ x} (1 − 1/p) (third theorem: e^(−γ)/ln x). */
  product: number;
}

export interface PrimeScan {
  limit: number;
  /** Every n ≤ reached has been sieved. */
  reached: number;
  primeCount: number;
  reciprocalSum: number;
  logSum: number;
  product: number;
  /** The running totals at logarithmically spaced x, in increasing order. */
  samples: MertensSample[];
  basePrimes: number[];
  checkpoints: number[];
  nextCheckpoint: number;
}

const SCAN_BLOCK = 1 << 15;

/**
 * Start a segmented sieve up to `limit` that keeps the three running totals of
 * Mertens' theorems and records them at `samplesPerDecade` points per factor
 * of ten. Nothing is sieved until `advancePrimeScan` is called.
 */
export function makePrimeScan(limit: number, samplesPerDecade = 12): PrimeScan {
  const checkpoints: number[] = [];
  for (let k = 0; ; k++) {
    const x = Math.round(Math.pow(10, k / samplesPerDecade));
    if (x > limit) break;
    if (x >= 2 && x !== checkpoints[checkpoints.length - 1]) checkpoints.push(x);
  }
  if (checkpoints[checkpoints.length - 1] !== limit) checkpoints.push(limit);
  return {
    limit,
    reached: 1,
    primeCount: 0,
    reciprocalSum: 0,
    logSum: 0,
    product: 1,
    samples: [],
    basePrimes: primesUpTo(Math.floor(Math.sqrt(limit)) + 1),
    checkpoints,
    nextCheckpoint: 0,
  };
}

/** Sieve further blocks for about `budgetMs`. Returns false once the limit is reached. */
export function advancePrimeScan(scan: PrimeScan, budgetMs = 8): boolean {
  const start = performance.now();
  const flags = new Uint8Array(SCAN_BLOCK);
  while (scan.reached < scan.limit) {
    const lo = scan.reached + 1;
    const hi = Math.min(scan.limit, lo + SCAN_BLOCK - 1);
    flags.fill(1, 0, hi - lo + 1);
    for (const p of scan.basePrimes) {
      if (p * p > hi) break;
      for (let m = Math.max(p * p, Math.ceil(lo / p) * p); m <= hi; m += p) flags[m - lo] = 0;
    }
    for (let n = lo; n <= hi; n++) {
      if (flags[n - lo]) {
        scan.primeCount++;
        scan.reciprocalSum += 1 / n;
        scan.logSum += Math.log(n) / n;
        scan.product *= 1 - 1 / n;
      }
      if (n === scan.checkpoints[scan.nextCheckpoint]) {
        scan.nextCheckpoint++;
        scan.samples.push({
          x: n,
          primeCount: scan.primeCount,
          reciprocalSum: scan.reciprocalSum,
          logSum: scan.logSum,
          product: scan.product,
        });
      }
    }
    scan.reached = hi;
    if (performance.now() - start >= budgetMs) break;
  }
  return scan.reached < scan.limit;
}

/**
 * The density of primes near x that treating divisibility by each prime as an
 * independent event would predict: Π_{p ≤ √x} (1 − 1/p), the "chance" that a
 * number near x has no prime factor up to its square root. `primes` must be
 * sorted and reach √x.
 */
export function independenceDensity(x: number, primes: ArrayLike<number>): number {
  const root = Math.sqrt(x);
  let product = 1;
  for (let i = 0; i < primes.length && primes[i] <= root; i++) product *= 1 - 1 / primes[i];
  return product;
}

// ---------------------------------------------------------------------------
// Sharing no factor
// ---------------------------------------------------------------------------

export function gcd(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return a;
}

/**
 * The proportion of k-tuples of whole numbers from 1 … N with no common
 * factor above 1, exactly: Σ_d μ(d) ⌊N/d⌋^k / N^k (Möbius inversion over the
 * common factor d). `mu` must reach N.
 */
export function coprimeFraction(N: number, k: number, mu: ArrayLike<number>): number {
  let sum = 0;
  for (let d = N; d >= 1; d--) if (mu[d]) sum += mu[d] * Math.pow(Math.floor(N / d) / N, k);
  return sum;
}

/** The number of pairs (a, b) with 1 ≤ a, b ≤ N and gcd(a, b) = 1, as an exact integer. */
export function coprimePairCount(N: number, mu: ArrayLike<number>): number {
  let count = 0;
  for (let d = 1; d <= N; d++) {
    const q = Math.floor(N / d);
    count += mu[d] * q * q;
  }
  return count;
}

/**
 * The number of n ≤ N divisible by no k-th power above 1 (k = 2: squarefree),
 * exactly: Σ_d μ(d) ⌊N/d^k⌋. `mu` must reach the k-th root of N.
 */
export function powerFreeCount(N: number, k: number, mu: ArrayLike<number>): number {
  let count = 0;
  for (let d = 1; Math.pow(d, k) <= N; d++) count += mu[d] * Math.floor(N / Math.pow(d, k));
  return count;
}

/** Draw `samples` random k-tuples from 1 … range and count those with no common factor. */
export function sampleCoprimeTuples(rng: Rng, k: number, range: number, samples: number): number {
  let hits = 0;
  for (let i = 0; i < samples; i++) {
    let g = rng.int(range) + 1;
    for (let j = 1; j < k; j++) g = gcd(g, rng.int(range) + 1);
    if (g === 1) hits++;
  }
  return hits;
}

// ---------------------------------------------------------------------------
// Arithmetic functions and Dirichlet convolution
// ---------------------------------------------------------------------------

export type SequenceId = 'one' | 'mu' | 'd' | 'sigma' | 'phi' | 'absMu' | 'liouville' | 'lambda' | 'unit' | 'n' | 'log';

/** Euler's φ(n) for every n up to `limit`. */
export function totients(limit: number): Float64Array {
  const phi = new Float64Array(limit + 1);
  for (let n = 0; n <= limit; n++) phi[n] = n;
  for (let p = 2; p <= limit; p++) {
    if (phi[p] !== p) continue; // not prime
    for (let m = p; m <= limit; m += p) phi[m] -= phi[m] / p;
  }
  return phi;
}

/** The values a(1) … a(limit) of a named arithmetic function (index 0 is unused and zero). */
export function arithmeticTable(id: SequenceId, limit: number): Float64Array {
  const out = new Float64Array(limit + 1);
  switch (id) {
    case 'one':
      out.fill(1, 1);
      break;
    case 'unit':
      if (limit >= 1) out[1] = 1;
      break;
    case 'n':
      for (let n = 1; n <= limit; n++) out[n] = n;
      break;
    case 'log':
      for (let n = 1; n <= limit; n++) out[n] = Math.log(n);
      break;
    case 'mu':
      out.set(mobius(limit));
      break;
    case 'absMu': {
      const mu = mobius(limit);
      for (let n = 1; n <= limit; n++) out[n] = Math.abs(mu[n]);
      break;
    }
    case 'd':
      for (let k = 1; k <= limit; k++) for (let m = k; m <= limit; m += k) out[m]++;
      break;
    case 'sigma':
      out.set(divisorSums(limit));
      break;
    case 'phi':
      out.set(totients(limit));
      out[0] = 0;
      break;
    case 'lambda':
      out.set(vonMangoldt(limit));
      break;
    case 'liouville': {
      // λ(n) = (−1)^Ω(n) is completely multiplicative: flip the sign once for each prime power dividing n.
      out.fill(1, 1);
      for (const p of primesUpTo(limit)) {
        for (let q = p; q <= limit; q *= p) for (let m = q; m <= limit; m += q) out[m] = -out[m];
      }
      break;
    }
  }
  return out;
}

/** The Dirichlet convolution (a ∗ b)(n) = Σ_{d | n} a(d) b(n/d) for n ≤ limit. */
export function dirichletConvolve(a: ArrayLike<number>, b: ArrayLike<number>, limit: number): Float64Array {
  const out = new Float64Array(limit + 1);
  for (let d = 1; d <= limit; d++) {
    const ad = a[d];
    if (ad === 0) continue;
    for (let q = 1, m = d; m <= limit; q++, m += d) out[m] += ad * b[q];
  }
  return out;
}

/** The individual terms a(d)·b(n/d) of (a ∗ b)(n), one for each divisor d of n. */
export function convolutionTerms(
  a: ArrayLike<number>,
  b: ArrayLike<number>,
  n: number
): { d: number; a: number; b: number }[] {
  const out: { d: number; a: number; b: number }[] = [];
  for (let d = 1; d <= n; d++) if (n % d === 0) out.push({ d, a: a[d], b: b[n / d] });
  return out;
}

/** Whether two tables agree for 1 ≤ n ≤ limit, to rounding error. */
export function sameSequence(a: ArrayLike<number>, b: ArrayLike<number>, limit: number): boolean {
  for (let n = 1; n <= limit; n++) if (Math.abs(a[n] - b[n]) > 1e-9 * Math.max(1, Math.abs(b[n]))) return false;
  return true;
}

// ---------------------------------------------------------------------------
// ζ′ and the logarithmic derivative
// ---------------------------------------------------------------------------

/** B₂ₖ/(2k)! for k = 1 … 10. */
const BERNOULLI_OVER_FACTORIAL = (() => {
  const bernoulli = [1 / 6, -1 / 30, 1 / 42, -1 / 30, 5 / 66, -691 / 2730, 7 / 6, -3617 / 510, 43867 / 798, -174611 / 330];
  let factorial = 1;
  return bernoulli.map((b, i) => {
    factorial *= (2 * i + 1) * (2 * i + 2);
    return b / factorial;
  });
})();

/**
 * ζ(s) and ζ′(s) together, by differentiating the Euler–Maclaurin formula
 *   ζ(s) = Σ_{n<N} n^(−s) + N^(1−s)/(s − 1) + N^(−s)/2
 *          + Σ_k B₂ₖ/(2k)! · s(s+1)…(s+2k−2) · N^(−s−2k+1)
 * term by term in s (no finite differences). Accurate to about eleven figures
 * for Re s ≥ 0, s ≠ 1; the cost grows in proportion to |s|.
 */
export function zetaWithDerivative(s: Complex): { value: Complex; derivative: Complex } {
  const N = Math.max(12, Math.ceil(Math.hypot(s.re, s.im)) + 12);
  let vr = 0;
  let vi = 0;
  let dr = 0;
  let di = 0;
  for (let n = 1; n < N; n++) {
    const ln = Math.log(n);
    const r = Math.exp(-s.re * ln);
    const c = r * Math.cos(s.im * ln);
    const sn = -r * Math.sin(s.im * ln);
    vr += c;
    vi += sn;
    dr -= ln * c;
    di -= ln * sn;
  }
  const lnN = Math.log(N);
  const nPow = realPow(N, { re: -s.re, im: -s.im }); // N^(−s)
  const sMinus1 = { re: s.re - 1, im: s.im };
  const a = cdiv(cscale(nPow, N), sMinus1); // N^(1−s)/(s − 1)
  const aOver = cdiv(a, sMinus1);
  vr += a.re + nPow.re / 2;
  vi += a.im + nPow.im / 2;
  dr += -lnN * a.re - aOver.re - (lnN * nPow.re) / 2;
  di += -lnN * a.im - aOver.im - (lnN * nPow.im) / 2;
  let product: Complex = s; // P(s) = s(s+1)…(s+2k−2)
  let slope: Complex = ONE; // P′(s)
  let power = 1 / N; // N^(1−2k)
  for (let k = 1; k <= BERNOULLI_OVER_FACTORIAL.length; k++) {
    if (k > 1) {
      for (const shift of [2 * k - 3, 2 * k - 2]) {
        const factor = { re: s.re + shift, im: s.im };
        const next = cmul(slope, factor);
        slope = { re: next.re + product.re, im: next.im + product.im };
        product = cmul(product, factor);
      }
      power /= N * N;
    }
    const coefficient = BERNOULLI_OVER_FACTORIAL[k - 1] * power;
    const term = cmul(product, nPow);
    const dTerm = cmul({ re: slope.re - lnN * product.re, im: slope.im - lnN * product.im }, nPow);
    vr += coefficient * term.re;
    vi += coefficient * term.im;
    dr += coefficient * dTerm.re;
    di += coefficient * dTerm.im;
  }
  return { value: { re: vr, im: vi }, derivative: { re: dr, im: di } };
}

/** The logarithmic derivative ζ′(s)/ζ(s). Its negative is the Dirichlet series of Λ(n). */
export function zetaLogDerivative(s: Complex): Complex {
  const { value, derivative } = zetaWithDerivative(s);
  return cdiv(derivative, value);
}

// ---------------------------------------------------------------------------
// The dictionary
// ---------------------------------------------------------------------------

/** |a(n)| ≤ constant · n^power · (1 + ln n if `log`), for every n ≥ 1. */
export interface Growth {
  constant: number;
  power: number;
  log: boolean;
}

export interface DictionaryRow {
  id: SequenceId;
  /** The sequence, as a label (rendered through MathText). */
  sequence: string;
  name: string;
  /** The closed form of Σ a(n) n^(−s), as a label. */
  closedForm: string;
  /** The series converges absolutely for Re s greater than this. */
  abscissa: number;
  growth: Growth;
}

/** Sequences on the left, functions built from ζ on the right. */
export const DICTIONARY: readonly DictionaryRow[] = [
  { id: 'one', sequence: '1', name: 'the constant 1', closedForm: 'ζ(s)', abscissa: 1, growth: { constant: 1, power: 0, log: false } },
  { id: 'mu', sequence: 'μ(n)', name: 'Möbius', closedForm: '1/ζ(s)', abscissa: 1, growth: { constant: 1, power: 0, log: false } },
  // d(n) ≤ 2√n: divisors pair up as (d, n/d) with the smaller at most √n.
  { id: 'd', sequence: 'd(n)', name: 'number of divisors', closedForm: 'ζ(s)²', abscissa: 1, growth: { constant: 2, power: 0.5, log: false } },
  // σ(n) ≤ n(1 + 1/2 + … + 1/n) ≤ n(1 + ln n).
  { id: 'sigma', sequence: 'σ(n)', name: 'sum of divisors', closedForm: 'ζ(s)·ζ(s − 1)', abscissa: 2, growth: { constant: 1, power: 1, log: true } },
  { id: 'phi', sequence: 'φ(n)', name: 'Euler’s totient', closedForm: 'ζ(s − 1)/ζ(s)', abscissa: 2, growth: { constant: 1, power: 1, log: false } },
  { id: 'absMu', sequence: '|μ(n)|', name: 'squarefree indicator', closedForm: 'ζ(s)/ζ(2s)', abscissa: 1, growth: { constant: 1, power: 0, log: false } },
  { id: 'liouville', sequence: 'λ(n)', name: 'Liouville', closedForm: 'ζ(2s)/ζ(s)', abscissa: 1, growth: { constant: 1, power: 0, log: false } },
  { id: 'lambda', sequence: 'Λ(n)', name: 'von Mangoldt', closedForm: '−ζ′(s)/ζ(s)', abscissa: 1, growth: { constant: 1, power: 0, log: true } },
];

/** The right-hand side of a dictionary row at s, from the computed ζ (and ζ′ for Λ). */
export function closedForm(id: SequenceId, s: Complex): Complex {
  const sMinus1 = { re: s.re - 1, im: s.im };
  const twoS = { re: 2 * s.re, im: 2 * s.im };
  switch (id) {
    case 'one':
      return zeta(s);
    case 'mu':
      return cdiv(ONE, zeta(s));
    case 'd': {
      const z = zeta(s);
      return cmul(z, z);
    }
    case 'sigma':
      return cmul(zeta(s), zeta(sMinus1));
    case 'phi':
      return cdiv(zeta(sMinus1), zeta(s));
    case 'absMu':
      return cdiv(zeta(s), zeta(twoS));
    case 'liouville':
      return cdiv(zeta(twoS), zeta(s));
    case 'lambda':
      return cscale(zetaLogDerivative(s), -1);
    case 'unit':
      return ONE;
    case 'n':
      return zeta(sMinus1);
    case 'log':
      return cscale(zetaWithDerivative(s).derivative, -1);
  }
}

/** The truncated Dirichlet series Σ_{n ≤ N} a(n) n^(−s). */
export function dirichletSeries(a: ArrayLike<number>, s: Complex, N = a.length - 1): Complex {
  let re = 0;
  let im = 0;
  for (let n = N; n >= 1; n--) {
    const an = a[n];
    if (an === 0) continue;
    const ln = Math.log(n);
    const r = an * Math.exp(-s.re * ln);
    re += r * Math.cos(s.im * ln);
    im -= r * Math.sin(s.im * ln);
  }
  return { re, im };
}

/**
 * Several truncated Dirichlet series at the same point: n^(−s) is worked out
 * once for each n and shared, so the cost barely grows with the number of
 * sequences.
 */
export function dirichletSeriesMany(sequences: readonly ArrayLike<number>[], s: Complex, N: number): Complex[] {
  const re = new Float64Array(sequences.length);
  const im = new Float64Array(sequences.length);
  for (let n = N; n >= 1; n--) {
    const ln = Math.log(n);
    const r = Math.exp(-s.re * ln);
    const c = r * Math.cos(s.im * ln);
    const sn = -r * Math.sin(s.im * ln);
    for (let j = 0; j < sequences.length; j++) {
      const an = sequences[j][n];
      re[j] += an * c;
      im[j] += an * sn;
    }
  }
  return Array.from(re, (value, j) => ({ re: value, im: im[j] }));
}

/**
 * A bound on what the truncation leaves out: with |a(n)| ≤ C n^α (1 + ln n)
 * and β = σ − α > 1,
 *   |Σ_{n > N} a(n) n^(−s)| ≤ C ∫_N^∞ x^(−β)(1 + ln x) dx
 *                           = C N^(1−β)/(β − 1) · (1 + ln N + 1/(β − 1)),
 * and without the logarithm C N^(1−β)/(β − 1). Infinite when β ≤ 1.
 */
export function dirichletTailBound(growth: Growth, sigma: number, N: number): number {
  const beta = sigma - growth.power;
  if (!(beta > 1)) return Infinity;
  const base = (growth.constant * Math.pow(N, 1 - beta)) / (beta - 1);
  return growth.log ? base * (1 + Math.log(N) + 1 / (beta - 1)) : base;
}

/** |ζ′/ζ(σ + it)| at evenly spaced heights 0 … tMax (the first at t = 0). */
export function logDerivativeProfile(sigma: number, tMax: number, points: number): Float64Array {
  const out = new Float64Array(points);
  for (let i = 0; i < points; i++) {
    const q = zetaLogDerivative(complex(sigma, (tMax * i) / (points - 1)));
    out[i] = Math.hypot(q.re, q.im);
  }
  return out;
}

/**
 * The Riemann hypothesis in disguise: statements equivalent to it that never
 * mention a zero, and the arithmetic needed to test each one.
 *
 *  - Mertens' function M(x) as a walk, sieved a segment at a time, beside a
 *    random walk that steps at the same (squarefree) places;
 *  - the Redheffer matrix, whose determinant is M(n), by exact elimination;
 *  - Farey sequences by the next-term recurrence, and the Franel–Landau sums
 *    that measure how far they are from evenly spaced;
 *  - σ(n), harmonic numbers, and the inequalities of Robin and Lagarias, with
 *    a resumable scan that records the exceptions and the record-holders;
 *  - superabundant and colossally abundant numbers, written down from their
 *    prime exponents;
 *  - the Li coefficients, from zeros on the critical line, with the size of
 *    the truncated tail.
 */
import { EULER_GAMMA, primesUpTo } from './primes';
import type { Rng } from './numerics';
import { zeroCountSmooth } from './zeta';

// ---------------------------------------------------------------------------
// Walks: Mertens' function and its random twin
// ---------------------------------------------------------------------------

/** Walk values are summarised in blocks of this many steps, so that any window can be drawn quickly. */
const WALK_BLOCK = 1024;

/** Records of W(x)/√x are kept from this x on; below it a handful of small numbers decide everything. */
export const RATIO_FROM = 200;

interface WalkExtremes {
  /** Largest W(x)/√x for RATIO_FROM ≤ x ≤ filled, and where. */
  max: number;
  maxAt: number;
  /** Smallest W(x)/√x over the same range, and where. */
  min: number;
  minAt: number;
}

/**
 * A walk on the integers: W(x) = Σ_{n ≤ x} steps[n], with every step −1, 0 or
 * +1. Only the steps are stored; block summaries give the value, minimum and
 * maximum over any range without adding up millions of terms.
 */
export interface Walk {
  limit: number;
  /** steps[n] for 0 ≤ n ≤ limit; steps[0] = 0. */
  steps: Int8Array;
  /** W(x) is known for every x ≤ filled. */
  filled: number;
  /** W(filled). */
  value: number;
  /** W just before each block, and the smallest and largest value inside it. */
  blockStart: Int32Array;
  blockMin: Int32Array;
  blockMax: Int32Array;
  extremes: WalkExtremes;
  /** The primes up to √limit, for the sieve. */
  primes: number[];
}

export function makeWalk(limit: number): Walk {
  const blocks = Math.floor(limit / WALK_BLOCK) + 1;
  return {
    limit,
    steps: new Int8Array(limit + 1),
    filled: 0,
    value: 0,
    blockStart: new Int32Array(blocks),
    blockMin: new Int32Array(blocks),
    blockMax: new Int32Array(blocks),
    extremes: { max: -Infinity, maxAt: 0, min: Infinity, minAt: 0 },
    primes: primesUpTo(Math.floor(Math.sqrt(limit)) + 1),
  };
}

/** Add up the steps already written for filled < n ≤ upTo, keeping the summaries and records current. */
function absorb(walk: Walk, upTo: number) {
  const { steps, blockStart, blockMin, blockMax, extremes } = walk;
  let value = walk.value;
  for (let n = walk.filled + 1; n <= upTo; n++) {
    const block = Math.floor(n / WALK_BLOCK);
    if (n % WALK_BLOCK === 0 || n === 1) {
      blockStart[block] = value;
      blockMin[block] = n === 1 ? Math.min(0, value + steps[n]) : value + steps[n];
      blockMax[block] = n === 1 ? Math.max(0, value + steps[n]) : value + steps[n];
    }
    value += steps[n];
    if (value < blockMin[block]) blockMin[block] = value;
    if (value > blockMax[block]) blockMax[block] = value;
    // Between steps |W|/√x only shrinks, so a record can be set only at a step or at the first x counted.
    if (n >= RATIO_FROM && (steps[n] !== 0 || n === RATIO_FROM)) {
      const ratio = value / Math.sqrt(n);
      if (ratio > extremes.max) {
        extremes.max = ratio;
        extremes.maxAt = n;
      }
      if (ratio < extremes.min) {
        extremes.min = ratio;
        extremes.minAt = n;
      }
    }
  }
  walk.value = value;
  walk.filled = upTo;
}

/**
 * Extend a walk whose steps are the Möbius function, μ(n), as far as `upTo`:
 * afterwards W(x) is Mertens' function M(x). A segmented sieve: every prime
 * p ≤ √upTo flips the sign of its multiples and p² wipes out its own; a number
 * whose sieved prime factors do not multiply up to it has one more, larger,
 * prime factor, and is flipped once more.
 */
export function extendMobiusWalk(walk: Walk, upTo: number): Walk {
  const hi = Math.min(walk.limit, Math.floor(upTo));
  const lo = walk.filled + 1;
  if (hi < lo) return walk;
  const { steps, primes } = walk;
  const product = new Float64Array(hi - lo + 1).fill(1);
  steps.fill(1, lo, hi + 1);
  for (const p of primes) {
    if (p * p > hi) break;
    for (let m = Math.ceil(lo / p) * p; m <= hi; m += p) {
      steps[m] = -steps[m];
      product[m - lo] *= p;
    }
    const square = p * p;
    for (let m = Math.ceil(lo / square) * square; m <= hi; m += square) steps[m] = 0;
  }
  for (let n = lo; n <= hi; n++) if (steps[n] !== 0 && product[n - lo] < n) steps[n] = -steps[n];
  absorb(walk, hi);
  return walk;
}

/**
 * Extend a walk that takes an independent fair step of ±1 wherever `pattern`
 * is non-zero and stands still elsewhere. With the Möbius function as the
 * pattern this is Denjoy's coin-flipping model of M(x): the same squarefree
 * step places, with the signs replaced by coin tosses.
 */
export function extendRandomWalk(walk: Walk, pattern: Int8Array, rng: Rng, upTo: number): Walk {
  const hi = Math.min(walk.limit, pattern.length - 1, Math.floor(upTo));
  const { steps } = walk;
  for (let n = walk.filled + 1; n <= hi; n++) steps[n] = pattern[n] === 0 ? 0 : rng.uniform() < 0.5 ? 1 : -1;
  if (hi > walk.filled) absorb(walk, hi);
  return walk;
}

/** W(x) for 0 ≤ x ≤ filled. */
export function walkAt(walk: Walk, x: number): number {
  const n = Math.max(0, Math.min(walk.filled, Math.floor(x)));
  if (n === 0) return 0;
  const block = Math.floor(n / WALK_BLOCK);
  let value = walk.blockStart[block];
  for (let m = Math.max(1, block * WALK_BLOCK); m <= n; m++) value += walk.steps[m];
  return value;
}

/** The smallest and largest of W(n) over the whole numbers a ≤ n ≤ b (clipped to what has been computed). */
export function walkRange(walk: Walk, a: number, b: number): [number, number] {
  const from = Math.max(0, Math.ceil(a));
  const to = Math.min(walk.filled, Math.floor(b));
  if (to < from) {
    const v = walkAt(walk, Math.min(Math.max(a, 0), walk.filled));
    return [v, v];
  }
  let value = walkAt(walk, from);
  let min = value;
  let max = value;
  let n = from + 1;
  while (n <= to) {
    if (n % WALK_BLOCK === 0 && n + WALK_BLOCK - 1 <= to) {
      const block = n / WALK_BLOCK;
      if (walk.blockMin[block] < min) min = walk.blockMin[block];
      if (walk.blockMax[block] > max) max = walk.blockMax[block];
      n += WALK_BLOCK;
      value = n <= walk.filled ? walk.blockStart[n / WALK_BLOCK] : walk.value;
      // The last block summary may be the one still being filled.
      if (n > walk.filled) break;
    } else {
      value += walk.steps[n];
      if (value < min) min = value;
      if (value > max) max = value;
      n++;
    }
  }
  return [min, max];
}

// ---------------------------------------------------------------------------
// The Redheffer matrix
// ---------------------------------------------------------------------------

/**
 * Redheffer's n × n matrix of 0s and 1s (1977): the entry in row i, column j
 * (both counted from 1) is 1 when j = 1 or i divides j. Its determinant is M(n).
 */
export function redhefferMatrix(n: number): number[][] {
  const rows: number[][] = [];
  for (let i = 1; i <= n; i++) {
    const row = new Array<number>(n).fill(0);
    row[0] = 1;
    for (let j = i; j <= n; j += i) row[j - 1] = 1;
    rows.push(row);
  }
  return rows;
}

const SAFE = 2 ** 53;

/** Bareiss elimination in doubles; null as soon as a product could leave the range where integers are exact. */
function bareissSafe(matrix: number[][]): number | null {
  const n = matrix.length;
  const a = matrix.map((row) => Float64Array.from(row));
  let sign = 1;
  let previous = 1;
  for (let k = 0; k < n - 1; k++) {
    if (a[k][k] === 0) {
      let swap = -1;
      for (let i = k + 1; i < n; i++) {
        if (a[i][k] !== 0) {
          swap = i;
          break;
        }
      }
      if (swap < 0) return 0;
      [a[k], a[swap]] = [a[swap], a[k]];
      sign = -sign;
    }
    const pivot = a[k][k];
    const pivotRow = a[k];
    for (let i = k + 1; i < n; i++) {
      const row = a[i];
      const lead = row[k];
      for (let j = k + 1; j < n; j++) {
        const left = row[j] * pivot;
        const right = lead * pivotRow[j];
        if (Math.abs(left) >= SAFE || Math.abs(right) >= SAFE) return null;
        row[j] = (left - right) / previous;
      }
      row[k] = 0;
    }
    previous = pivot;
  }
  return n === 0 ? 1 : sign * a[n - 1][n - 1];
}

/** The same elimination in arbitrary-precision integers. */
function bareissBig(matrix: number[][]): bigint {
  const n = matrix.length;
  const zero = BigInt(0);
  const a = matrix.map((row) => row.map((v) => BigInt(v)));
  let negative = false;
  let previous = BigInt(1);
  for (let k = 0; k < n - 1; k++) {
    if (a[k][k] === zero) {
      let swap = -1;
      for (let i = k + 1; i < n; i++) {
        if (a[i][k] !== zero) {
          swap = i;
          break;
        }
      }
      if (swap < 0) return zero;
      [a[k], a[swap]] = [a[swap], a[k]];
      negative = !negative;
    }
    const pivot = a[k][k];
    for (let i = k + 1; i < n; i++) {
      const lead = a[i][k];
      for (let j = k + 1; j < n; j++) a[i][j] = (a[i][j] * pivot - lead * a[k][j]) / previous;
      a[i][k] = zero;
    }
    previous = pivot;
  }
  const det = n === 0 ? BigInt(1) : a[n - 1][n - 1];
  return negative ? -det : det;
}

/**
 * The determinant of a square matrix of whole numbers, exactly. Bareiss's
 * fraction-free elimination keeps every intermediate value an integer (each is
 * a minor of the matrix); it runs in doubles while every product stays below
 * 2⁵³, where they are exact, and is redone in big integers otherwise.
 */
export function integerDeterminant(matrix: number[][], forceBig = false): bigint {
  if (!forceBig) {
    const fast = bareissSafe(matrix);
    if (fast !== null) return BigInt(fast);
  }
  return bareissBig(matrix);
}

/** det of the n × n Redheffer matrix, by exact elimination (not by summing μ). */
export function redhefferDeterminant(n: number): number {
  return Number(integerDeterminant(redhefferMatrix(n)));
}

// ---------------------------------------------------------------------------
// Farey sequences
// ---------------------------------------------------------------------------

/** Euler's totient φ(k) for every k up to `limit`. */
export function totients(limit: number): Int32Array {
  const phi = new Int32Array(limit + 1);
  for (let k = 0; k <= limit; k++) phi[k] = k;
  for (let p = 2; p <= limit; p++) {
    if (phi[p] !== p) continue;
    for (let m = p; m <= limit; m += p) phi[m] -= phi[m] / p;
  }
  return phi;
}

/**
 * The number of Farey fractions of order k in (0, 1], for every k up to
 * `limit`: A(k) = φ(1) + … + φ(k). The Farey sequence itself, which starts at
 * 0/1, has A(k) + 1 terms.
 */
export function fareyCounts(limit: number): Float64Array {
  const phi = totients(limit);
  const out = new Float64Array(limit + 1);
  for (let k = 1; k <= limit; k++) out[k] = out[k - 1] + phi[k];
  return out;
}

/**
 * The Farey sequence of order n, from 0/1 to 1/1, generated in order by the
 * next-term recurrence: after a/b, c/d comes (kc − a)/(kd − b) with
 * k = ⌊(n + b)/d⌋. No sorting and no greatest common divisors.
 */
export function fareySequence(n: number): [number, number][] {
  const out: [number, number][] = [[0, 1]];
  let a = 0;
  let b = 1;
  let c = 1;
  let d = n;
  while (c <= n) {
    out.push([c, d]);
    const k = Math.floor((n + b) / d);
    [a, b, c, d] = [c, d, k * c - a, k * d - b];
  }
  return out;
}

/**
 * One pass along the Farey sequence of order n that can be run a slice at a
 * time. With A = A(n) fractions f₁ < … < f_A = 1 in (0, 1], it accumulates
 *   absSum    = Σ |f_k − k/A|      (the Franel–Landau sum D(n))
 *   squareSum = Σ (f_k − k/A)²     (Franel's sum)
 *   cosSum, sinSum = Σ cos 2πf, Σ sin 2πf over the whole sequence, 0/1 included
 *                    (so cosSum should come to M(n) + 1 and sinSum to 0).
 */
export interface FareyScan {
  n: number;
  /** A(n): how many fractions there are in (0, 1]. */
  total: number;
  /** How many of them have been visited. */
  count: number;
  absSum: number;
  squareSum: number;
  maxAbs: number;
  cosSum: number;
  sinSum: number;
  trig: boolean;
  done: boolean;
  /** The last two fractions visited, a/b < c/d. */
  a: number;
  b: number;
  c: number;
  d: number;
}

export function makeFareyScan(n: number, total: number, trig = true): FareyScan {
  return { n, total, count: 0, absSum: 0, squareSum: 0, maxAbs: 0, cosSum: 1, sinSum: 0, trig, done: false, a: 0, b: 1, c: 1, d: n };
}

/** Visit up to `maxFractions` more fractions; returns true when the pass is complete. */
export function stepFareyScan(scan: FareyScan, maxFractions = Infinity): boolean {
  if (scan.done) return true;
  const { n, total, trig } = scan;
  let { a, b, c, d, count, absSum, squareSum, maxAbs, cosSum, sinSum } = scan;
  let budget = maxFractions;
  while (c <= n && budget > 0) {
    count++;
    budget--;
    const f = c / d;
    const delta = f - count / total;
    const size = delta < 0 ? -delta : delta;
    absSum += size;
    squareSum += delta * delta;
    if (size > maxAbs) maxAbs = size;
    if (trig) {
      cosSum += Math.cos(2 * Math.PI * f);
      sinSum += Math.sin(2 * Math.PI * f);
    }
    const k = Math.floor((n + b) / d);
    const nextC = k * c - a;
    const nextD = k * d - b;
    a = c;
    b = d;
    c = nextC;
    d = nextD;
  }
  Object.assign(scan, { a, b, c, d, count, absSum, squareSum, maxAbs, cosSum, sinSum, done: c > n });
  return scan.done;
}

/**
 * Σ |x_k − k/N| for points x₁ ≤ … ≤ x_N in (0, 1]: how far they are, in total,
 * from N evenly spaced points. For the Farey fractions of order n this is
 * D(n); for N independent random points it is typically about 0.31 √N.
 */
export function spacingDiscrepancy(sorted: ArrayLike<number>): number {
  const total = sorted.length;
  let sum = 0;
  for (let k = 0; k < total; k++) sum += Math.abs(sorted[k] - (k + 1) / total);
  return sum;
}

// ---------------------------------------------------------------------------
// Divisors, and the inequalities of Robin and Lagarias
// ---------------------------------------------------------------------------

/** e^γ, the constant in Grönwall's theorem and Robin's inequality. */
export const EXP_GAMMA = Math.exp(EULER_GAMMA);

/** The prime factorisation of n ≥ 1 as [prime, exponent] pairs, by trial division. */
export function factorise(n: number): [number, number][] {
  const out: [number, number][] = [];
  let rest = n;
  for (let p = 2; p * p <= rest; p += p === 2 ? 1 : 2) {
    if (rest % p !== 0) continue;
    let e = 0;
    while (rest % p === 0) {
      rest /= p;
      e++;
    }
    out.push([p, e]);
  }
  if (rest > 1) out.push([rest, 1]);
  return out;
}

/** σ(n), the sum of the divisors of n, from its factorisation. */
export function sigmaOf(n: number): number {
  let sigma = 1;
  for (const [p, e] of factorise(n)) {
    let term = 1;
    let power = 1;
    for (let k = 0; k < e; k++) {
      power *= p;
      term += power;
    }
    sigma *= term;
  }
  return sigma;
}

/** The divisors of n in increasing order. */
export function divisorsOf(n: number): number[] {
  let out = [1];
  for (const [p, e] of factorise(n)) {
    const next: number[] = [];
    let power = 1;
    for (let k = 0; k <= e; k++) {
      for (const d of out) next.push(d * power);
      power *= p;
    }
    out = next;
  }
  return out.sort((x, y) => x - y);
}

/**
 * The harmonic number H_n = 1 + ½ + … + 1/n: added up directly for small n,
 * and from ln n + γ + 1/2n − 1/12n² + 1/120n⁴ − … beyond, where the series is
 * accurate to rounding error.
 */
export function harmonic(n: number): number {
  if (n < 64) {
    let sum = 0;
    for (let k = n; k >= 1; k--) sum += 1 / k;
    return sum;
  }
  const n2 = n * n;
  return Math.log(n) + EULER_GAMMA + 1 / (2 * n) - 1 / (12 * n2) + 1 / (120 * n2 * n2) - 1 / (252 * n2 * n2 * n2);
}

/**
 * Robin's bound e^γ n ln ln n. It is defined for n ≥ 2 (ln ln 1 does not
 * exist) and is negative at n = 2, where ln ln 2 < 0, so that 2 counts as an
 * exception to Robin's inequality: the convention under which there are 27.
 */
export function robinBound(n: number): number {
  return EXP_GAMMA * n * Math.log(Math.log(n));
}

/** Lagarias's bound H_n + e^{H_n} ln H_n, given H_n. */
export function lagariasBound(h: number): number {
  return h + Math.exp(h) * Math.log(h);
}

/** The largest n at which Robin's inequality is known to fail. */
export const ROBIN_THRESHOLD = 5040;

interface DivisorRecord {
  n: number;
  sigma: number;
  /** σ(n) / (e^γ n ln ln n). */
  ratio: number;
}

/**
 * A scan of σ(n) over 1 ≤ n ≤ limit that can be run a segment at a time. It
 * tests both inequalities at every n and keeps
 *  - every n ≥ 2 with σ(n) ≥ e^γ n ln ln n (the exceptions to Robin's inequality);
 *  - every n with σ(n) > H_n + e^{H_n} ln H_n (none is known);
 *  - the record-holders for σ(n)/n, the superabundant numbers, which are the
 *    only places where Robin's inequality can first fail;
 *  - the closest approach to Robin's bound beyond 5040, and the narrowest
 *    relative margin in Lagarias's inequality beyond n = 1.
 */
export interface DivisorScan {
  limit: number;
  /** Every n ≤ done has been tested. */
  done: number;
  harmonic: number;
  robinExceptions: number[];
  lagariasExceptions: number[];
  records: DivisorRecord[];
  bestAbundancy: number;
  closest: DivisorRecord | null;
  /** Smallest (bound − σ(n))/bound for 1 < n ≤ done, and where. */
  lagariasMargin: number;
  lagariasMarginAt: number;
  primes: number[];
}

export function makeDivisorScan(limit: number): DivisorScan {
  return {
    limit,
    done: 0,
    harmonic: 0,
    robinExceptions: [],
    lagariasExceptions: [],
    records: [],
    bestAbundancy: 0,
    closest: null,
    lagariasMargin: Infinity,
    lagariasMarginAt: 0,
    primes: primesUpTo(Math.floor(Math.sqrt(limit)) + 1),
  };
}

/** σ(n) for lo ≤ n ≤ hi by a segmented sieve over the primes up to √hi; out[n − lo] = σ(n). */
export function sigmaSegment(lo: number, hi: number, primes: number[]): Float64Array {
  const length = hi - lo + 1;
  const sigma = new Float64Array(length).fill(1);
  const rest = new Int32Array(length);
  for (let i = 0; i < length; i++) rest[i] = lo + i;
  for (const p of primes) {
    if (p * p > hi) break;
    for (let m = Math.max(p, Math.ceil(lo / p) * p); m <= hi; m += p) {
      let r = rest[m - lo];
      let term = 1;
      let power = 1;
      do {
        r = (r / p) | 0;
        power *= p;
        term += power;
      } while (r % p === 0);
      rest[m - lo] = r;
      sigma[m - lo] *= term;
    }
  }
  for (let i = 0; i < length; i++) if (rest[i] > 1) sigma[i] *= 1 + rest[i];
  return sigma;
}

/** Test every n up to `upTo` (at most the scan's limit) that has not been tested yet. */
export function stepDivisorScan(scan: DivisorScan, upTo: number): DivisorScan {
  const hi = Math.min(scan.limit, Math.floor(upTo));
  const lo = scan.done + 1;
  if (hi < lo) return scan;
  const sigma = sigmaSegment(lo, hi, scan.primes);
  let h = scan.harmonic;
  for (let n = lo; n <= hi; n++) {
    const s = sigma[n - lo];
    h += 1 / n;
    const lagarias = lagariasBound(h);
    if (s > lagarias) scan.lagariasExceptions.push(n);
    if (n > 1) {
      const margin = (lagarias - s) / lagarias;
      if (margin < scan.lagariasMargin) {
        scan.lagariasMargin = margin;
        scan.lagariasMarginAt = n;
      }
    }
    if (n < 2) continue;
    const abundancy = s / n;
    const record = abundancy > scan.bestAbundancy;
    // Beyond 5040 the bound exceeds 3.8n, so most numbers need no logarithm.
    if (!record && n > ROBIN_THRESHOLD && abundancy < 3.5) continue;
    const bound = robinBound(n);
    const ratio = s / bound;
    if (s >= bound) scan.robinExceptions.push(n);
    if (record) {
      scan.bestAbundancy = abundancy;
      scan.records.push({ n, sigma: s, ratio });
    }
    if (n > ROBIN_THRESHOLD && (scan.closest === null || ratio > scan.closest.ratio)) scan.closest = { n, sigma: s, ratio };
  }
  scan.harmonic = h;
  scan.done = hi;
  return scan;
}

// ---------------------------------------------------------------------------
// Superabundant and colossally abundant numbers
// ---------------------------------------------------------------------------

/**
 * The superabundant numbers up to `limit` (below 2⁵³): those n with σ(n)/n
 * larger than at every smaller number. Alaoglu and Erdős (1944) showed that
 * their prime exponents never increase from one prime to the next, so it is
 * enough to list the numbers of that shape, in order, and keep the records.
 */
export function superabundantUpTo(limit: number): number[] {
  const primes = primesUpTo(100);
  const candidates: [number, number][] = [];
  const extend = (n: number, abundancy: number, index: number, maxExponent: number) => {
    candidates.push([n, abundancy]);
    const p = primes[index];
    let value = n;
    let sum = 1;
    let power = 1;
    for (let e = 1; e <= maxExponent; e++) {
      value *= p;
      if (value > limit) break;
      power *= p;
      sum += power;
      extend(value, (abundancy * sum) / power, index + 1, e);
    }
  };
  extend(1, 1, 0, 60);
  candidates.sort((x, y) => x[0] - y[0]);
  const out: number[] = [];
  let best = 0;
  for (const [n, abundancy] of candidates) {
    if (abundancy > best * (1 + 1e-13)) {
      best = abundancy;
      out.push(n);
    }
  }
  return out;
}

export interface ColossallyAbundant {
  /** The primes dividing the number and their exponents. */
  primes: number[];
  exponents: number[];
  /** The prime whose exponent went up by one to make this number from the one before. */
  step: number;
  /** The parameter ε at which that happens. */
  epsilon: number;
  /** ln n, exactly Σ e_p ln p (to rounding). */
  logN: number;
  /** The number itself when it is below 2⁵³, otherwise NaN. */
  value: number;
  /** σ(n)/n. */
  abundancy: number;
  /** σ(n) / (e^γ n ln ln n). */
  ratio: number;
}

/**
 * The first `count` colossally abundant numbers. For ε > 0 the number that
 * maximises σ(n)/n^{1+ε} has, at the prime p, the exponent
 *   #{ k ≥ 1 : ε ≤ log_p(1 + 1/(p + p² + … + p^k)) },
 * so the sequence is produced by taking those thresholds in decreasing order
 * and multiplying by the corresponding prime each time. (That no two
 * thresholds coincide is an open question; none do in the range reachable here.)
 */
export function colossallyAbundant(count: number): ColossallyAbundant[] {
  const out: ColossallyAbundant[] = [];
  const primes: number[] = [];
  const exponents: number[] = [];
  let candidatePrime = 2;
  const nextPrime = (after: number) => {
    for (let q = after + 1; ; q++) {
      let isPrime = q > 1;
      for (let r = 2; r * r <= q; r++) {
        if (q % r === 0) {
          isPrime = false;
          break;
        }
      }
      if (isPrime) return q;
    }
  };
  const threshold = (p: number, k: number) => {
    let sum = 0;
    let power = 1;
    for (let i = 1; i <= k; i++) {
      power *= p;
      sum += power;
    }
    return Math.log1p(1 / sum) / Math.log(p);
  };
  let logN = 0;
  let value = 1;
  while (out.length < count) {
    // The next threshold: a prime already present, or the first prime that is not.
    let best = primes.length;
    let bestEpsilon = threshold(candidatePrime, 1);
    for (let i = 0; i < primes.length; i++) {
      // Exponents never increase along the primes, so a prime cannot overtake the one before it.
      if (i > 0 && exponents[i] === exponents[i - 1]) continue;
      const epsilon = threshold(primes[i], exponents[i] + 1);
      if (epsilon > bestEpsilon) {
        best = i;
        bestEpsilon = epsilon;
      }
    }
    if (best === primes.length) {
      primes.push(candidatePrime);
      exponents.push(1);
      candidatePrime = nextPrime(candidatePrime);
    } else {
      exponents[best]++;
    }
    const step = primes[best];
    logN += Math.log(step);
    value = value * step < SAFE ? value * step : NaN;
    let abundancy = 1;
    for (let i = 0; i < primes.length; i++) abundancy *= (primes[i] - primes[i] ** -exponents[i]) / (primes[i] - 1);
    out.push({
      primes: primes.slice(),
      exponents: exponents.slice(),
      step,
      epsilon: bestEpsilon,
      logN,
      value,
      abundancy,
      ratio: abundancy / (EXP_GAMMA * Math.log(logN)),
    });
  }
  return out;
}

/**
 * Ramanujan's constant 2(√2 − 1): by the Riemann hypothesis (a theorem since November 2026), the largest
 * values of σ(n)/n are e^γ (ln ln n − 2(√2 − 1)/√(ln n) + smaller, oscillating terms).
 */
export const RAMANUJAN_GAP = 2 * (Math.SQRT2 - 1);

// ---------------------------------------------------------------------------
// Li's criterion
// ---------------------------------------------------------------------------

/** λ₁ = Σ_ρ 1/ρ exactly: 1 + γ/2 − ½ ln 4π. */
export const LI_LAMBDA_1 = 1 + EULER_GAMMA / 2 - 0.5 * Math.log(4 * Math.PI);

export interface LiCoefficient {
  n: number;
  /** The sum over the zeros supplied (each with its mirror image below the real axis). */
  partial: number;
  /** An estimate of what every higher zero would add, from the smooth density of zeros. */
  tail: number;
  /** partial + tail. */
  value: number;
  /** A rough size for the error left in `value`. */
  uncertainty: number;
  /** The height above which zeros were replaced by their density. */
  cutoff: number;
}

/**
 * The Li coefficient λ_n = Σ_ρ [1 − (1 − 1/ρ)ⁿ] from the first `count` zeros
 * ½ + iγ on the critical line. For such a zero 1 − 1/ρ has modulus 1 and angle
 * φ = 2 arctan(1/2γ), so a zero and its mirror image together contribute
 * 2(1 − cos nφ) = 4 sin²(nφ/2), which is never negative: zeros on the line
 * cannot make λ_n negative, which is one half of Li's theorem.
 *
 * The zeros above the cutoff T are not known here. For n much smaller than T
 * each contributes about n²/γ², and with (1/2π) ln(t/2π) zeros per unit height
 * the missing sum is close to n² (ln(T/2π) + 1)/(2πT). T is taken where the
 * smooth count of zeros equals `count`. What is left over comes from the
 * fluctuation of the true count about the smooth one, which is below 1 at
 * these heights: about 2n²/T².
 */
export function liCoefficient(n: number, zeros: ArrayLike<number>, count = zeros.length): LiCoefficient {
  const used = Math.min(count, zeros.length);
  let partial = 0;
  for (let k = 0; k < used; k++) {
    const s = Math.sin(n * Math.atan(1 / (2 * zeros[k])));
    partial += 4 * s * s;
  }
  if (used === 0) return { n, partial: 0, tail: NaN, value: NaN, uncertainty: NaN, cutoff: 0 };
  let cutoff = Math.max(zeros[used - 1], 15);
  for (let i = 0; i < 6; i++) {
    cutoff -= (zeroCountSmooth(cutoff) - used) / (Math.log(cutoff / (2 * Math.PI)) / (2 * Math.PI));
    if (!(cutoff > 10)) cutoff = 10 + 1e-6;
  }
  const tail = (n * n * (Math.log(cutoff / (2 * Math.PI)) + 1)) / (2 * Math.PI * cutoff);
  return { n, partial, tail, value: partial + tail, uncertainty: (2 * n * n) / (cutoff * cutoff), cutoff };
}

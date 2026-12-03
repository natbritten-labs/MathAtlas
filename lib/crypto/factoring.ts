/**
 * Factoring: the methods that would break RSA if the modulus were small enough.
 *
 * Every method is step-wise: `step(budget)` does about `budget` operations and returns, so a page
 * can race several methods over animation frames and the tests can run them to the end. What one
 * "operation" means differs by method, and each factorer says so in `unit`:
 *  - trial division: one division n mod d;
 *  - Fermat: one candidate a (is a² − n a perfect square?);
 *  - Pollard's rho: one iteration x ↦ x² + c (Brent's cycle finding, a gcd every 64 iterations);
 *  - Pollard's p − 1: one exponentiation a ↦ a^(qᵏ) mod n for the next prime q ≤ B;
 *  - the quadratic sieve: one sieve update (adding log p to one cell).
 * The methods are written as generators that yield how many operations they just did; the
 * `Factorer` wrapper counts them. A factorer ends `found` with a non-trivial factor, or `failed`
 * with a reason (n is prime, p − 1 is not smooth, every dependency was trivial, …). Nothing throws
 * on bad input: n < 4, even n, primes and perfect squares are handled up front.
 *
 * The quadratic sieve here is the basic single-polynomial version: it sieves g(x) = (x + m)² − n,
 * m = ⌈√n⌉, over blocks of x moving outwards from 0, keeps the values that factor over the factor
 * base (plus, optionally, one larger prime: the large prime variation), finds a set of relations
 * whose exponent vectors add up to even numbers by Gaussian elimination over GF(2), and takes
 * gcd(x − y, n). It factors 30-digit numbers in a few seconds in a browser.
 *
 * The repo targets ES2017: no BigInt literals.
 */

import { bitLength, gcd, iroot, isProbablePrime, isSquare, isqrt, legendre, mod, modInv, modPow, randomPrime, sqrtMod } from './bigint';
import { randomBelow, type Rng } from './random';

const ZERO = BigInt(0);
const ONE = BigInt(1);
const TWO = BigInt(2);

export type MethodId = 'trial' | 'fermat' | 'rho' | 'pminus1' | 'qs';

export type FactorStatus = 'running' | 'found' | 'failed';

interface Outcome {
  factor: bigint | null;
  note: string;
}

/** A generator doing the work: yields operations done since the last yield, returns the outcome. */
type Work = Generator<number, Outcome, void>;

/** A factoring method in progress. */
export class Factorer {
  readonly method: MethodId;
  readonly n: bigint;
  /** What the operations are, in the plural: "divisions", "iterations". */
  readonly unit: string;
  /** Operations a typical balanced semiprime of this size needs (for progress bars and estimates). */
  readonly expected: number;
  ops = 0;
  status: FactorStatus = 'running';
  factor: bigint | null = null;
  note = '';
  private readonly work: Work;
  private readonly progressFn: (() => number) | null;

  constructor(method: MethodId, n: bigint, unit: string, expected: number, work: Work, progress: (() => number) | null = null) {
    this.method = method;
    this.n = n;
    this.unit = unit;
    this.expected = expected;
    this.work = work;
    this.progressFn = progress;
  }

  /** Do about `budget` operations (at least one step of the generator). */
  step(budget: number): void {
    if (this.status !== 'running') return;
    const target = this.ops + Math.max(1, budget);
    while (this.ops < target) {
      const r = this.work.next();
      if (r.done) {
        this.factor = r.value.factor;
        this.note = r.value.note;
        this.status = r.value.factor !== null ? 'found' : 'failed';
        return;
      }
      this.ops += r.value;
    }
  }

  /** Fraction of the expected work done, in [0, 1] (1 once finished). */
  progress(): number {
    if (this.status !== 'running') return 1;
    const p = this.progressFn ? this.progressFn() : this.ops / Math.max(1, this.expected);
    return Math.min(0.99, Math.max(0, p));
  }
}

/** Run a factorer until it finishes or has done `maxOps` operations; returns the factor or null. */
export function runFactorer(f: Factorer, maxOps = Infinity, chunk = 4096): bigint | null {
  while (f.status === 'running' && f.ops < maxOps) f.step(Math.min(chunk, maxOps - f.ops));
  return f.factor;
}

/** Checks every method makes before starting: tiny, even, prime and square n. Null when n needs real work. */
function precheck(n: bigint): Outcome | null {
  if (n < BigInt(4)) return { factor: null, note: 'n must be at least 4.' };
  if ((n & ONE) === ZERO) return { factor: TWO, note: 'n is even.' };
  if (isProbablePrime(n)) return { factor: null, note: 'n is prime: it has no factors to find.' };
  return null;
}

function finished(outcome: Outcome): Work {
  return (function* (): Work {
    return outcome;
  })();
}

/** A number as a JavaScript float (approximate for big n). */
function toFloat(n: bigint): number {
  return Number(n);
}

// ---------------------------------------------------------------------------------------------
// Trial division

/**
 * Divide by 2, 3, 5, 7, 9, … up to √n. The remainder is computed on 24-bit limbs in ordinary
 * floating-point arithmetic while d < 2²⁹ (exact, because r·2²⁴ + limb < 2⁵³), and in BigInt above.
 */
export function trialDivision(n: bigint, fastLimit = 2 ** 29): Factorer {
  const pre = precheck(n);
  const root = n > ZERO ? isqrt(n) : ZERO;
  const expected = Math.max(1, toFloat(root) / 2);
  if (pre) return new Factorer('trial', n, 'divisions', expected, finished(pre));
  const limbs: number[] = [];
  let m = n;
  const MASK = BigInt(0xffffff);
  while (m > ZERO) {
    limbs.unshift(Number(m & MASK));
    m >>= BigInt(24);
  }
  const LIMIT = Math.min(2 ** 29, fastLimit);
  function* work(): Work {
    // n is odd here, so start at 3.
    let d = 3;
    let batch = 0;
    const rootF = toFloat(root);
    while (d < LIMIT && d <= rootF) {
      let r = 0;
      for (let i = 0; i < limbs.length; i++) r = (r * 16777216 + limbs[i]) % d;
      if (r === 0) {
        yield batch + 1;
        return { factor: BigInt(d), note: `${d} divides n.` };
      }
      d += 2;
      if (++batch === 64) {
        yield batch;
        batch = 0;
      }
    }
    if (batch) yield batch;
    for (let D = BigInt(d); D <= root; D += TWO) {
      if (n % D === ZERO) {
        yield 1;
        return { factor: D, note: `${D} divides n.` };
      }
      yield 1;
    }
    return { factor: null, note: 'No divisor up to √n: n is prime.' };
  }
  return new Factorer('trial', n, 'divisions', expected, work());
}

// ---------------------------------------------------------------------------------------------
// Fermat

/**
 * The typical Fermat work for two random primes of the same bit length, as a multiple of √n:
 * for p and q uniform on [1, 2] (scaled), the number of steps (p + q)/2 − √(pq) = (√q − √p)²/2,
 * divided by √(pq), averages about 0.0098 (numerical integration; see the tests).
 */
export const FERMAT_TYPICAL = 0.0098;

/** Residue filters for squares: a number that is not a square modulo M is not a square. */
const FILTER_MODULI = [64, 63, 65, 11];
const FILTERS = FILTER_MODULI.map((M) => {
  const ok = new Uint8Array(M);
  for (let i = 0; i < M; i++) ok[(i * i) % M] = 1;
  return ok;
});
const FILTER_PRODUCT = 64 * 63 * 65 * 11;

/**
 * Fermat's method: n = a² − b² = (a − b)(a + b). Try a = ⌈√n⌉, ⌈√n⌉ + 1, … until a² − n is a
 * square. When p and q are close, a = (p + q)/2 is reached almost at once.
 */
export function fermat(n: bigint): Factorer {
  const pre = precheck(n);
  const expected = Math.max(1, FERMAT_TYPICAL * toFloat(n > ZERO ? isqrt(n) : ZERO));
  if (pre) return new Factorer('fermat', n, 'candidates', expected, finished(pre));
  function* work(): Work {
    let a = isqrt(n);
    if (a * a < n) a += ONE;
    let b2 = a * a - n;
    // b2 modulo the filter product, kept as an ordinary number and updated as a grows.
    const P = BigInt(FILTER_PRODUCT);
    let r = Number(b2 % P);
    let aMod = Number(a % P);
    let batch = 0;
    for (;;) {
      let maybe = true;
      for (let i = 0; i < FILTERS.length; i++) {
        if (!FILTERS[i][r % FILTER_MODULI[i]]) {
          maybe = false;
          break;
        }
      }
      if (maybe && isSquare(b2)) {
        const b = isqrt(b2);
        yield batch + 1;
        const f = a - b;
        if (f > ONE && f < n) return { factor: f, note: `a = ${a}, b = ${b}: n = (a − b)(a + b).` };
        return { factor: null, note: 'Only the trivial factorisation n = 1 · n.' };
      }
      // (a + 1)² − n = a² − n + 2a + 1.
      b2 += TWO * a + ONE;
      r = (r + 2 * aMod + 1) % FILTER_PRODUCT;
      a += ONE;
      aMod = (aMod + 1) % FILTER_PRODUCT;
      if (++batch === 64) {
        yield batch;
        batch = 0;
      }
    }
  }
  return new Factorer('fermat', n, 'candidates', expected, work());
}

// ---------------------------------------------------------------------------------------------
// Pollard's rho

/** Expected rho iterations to find a prime factor p: about √(πp/2) by the birthday paradox. */
export function rhoExpected(p: number): number {
  return Math.sqrt((Math.PI * p) / 2);
}

/**
 * Pollard's rho with Brent's cycle finding: iterate x ↦ x² + c mod n, multiply the differences
 * |x − y| together and take one gcd per 64 iterations. Modulo the hidden prime p the sequence
 * must repeat after about √p steps, and when it does, p divides a difference.
 */
export function pollardRho(n: bigint, seed = 1): Factorer {
  const pre = precheck(n);
  const quarter = toFloat(n) ** 0.25;
  const expected = Math.max(1, rhoExpected(quarter * quarter));
  if (pre) return new Factorer('rho', n, 'iterations', expected, finished(pre));
  function* work(): Work {
    const BATCH = 64;
    let c = BigInt(1 + (Math.abs(seed) % 1000));
    let x0 = BigInt(2 + (Math.abs(seed * 7) % 1000));
    for (let attempt = 0; attempt < 20; attempt++) {
      const f = (v: bigint) => (v * v + c) % n;
      let y = x0 % n;
      let x = y;
      let ys = y;
      let q = ONE;
      let g = ONE;
      let r = 1;
      while (g === ONE) {
        x = y;
        for (let done = 0; done < r; ) {
          const steps = Math.min(BATCH, r - done);
          for (let i = 0; i < steps; i++) y = f(y);
          done += steps;
          yield steps;
        }
        let k = 0;
        while (k < r && g === ONE) {
          ys = y;
          const steps = Math.min(BATCH, r - k);
          for (let i = 0; i < steps; i++) {
            y = f(y);
            q = (q * (x > y ? x - y : y - x)) % n;
          }
          yield steps;
          g = gcd(q, n);
          k += steps;
        }
        r *= 2;
      }
      if (g === n) {
        // The batch overshot: go back and take a gcd after every step.
        do {
          ys = f(ys);
          g = gcd(x > ys ? x - ys : ys - x, n);
          yield 1;
        } while (g === ONE);
      }
      if (g !== n) return { factor: g, note: `The sequence repeated modulo ${g}.` };
      // Both prime cycles closed at once: start again with another constant.
      c += ONE;
      x0 += ONE;
    }
    return { factor: null, note: 'Every starting point cycled modulo all of n at once.' };
  }
  return new Factorer('rho', n, 'iterations', expected, work());
}

/** The walk xᵢ₊₁ = xᵢ² + c mod p from x₀: its values until the first repeat, the tail length μ and cycle length λ. */
export interface RhoWalk {
  xs: number[];
  /** Index where the cycle starts (the tail has μ points). */
  mu: number;
  /** Length of the cycle. */
  lambda: number;
  /** Floyd's meeting index: the first i ≥ 1 with xᵢ = x₂ᵢ (a multiple of λ, at least μ). */
  floyd: number;
}

/** The rho shape modulo a small p (p ≤ 2²⁶, so x² stays exact in ordinary arithmetic); null for p < 2 or larger p. */
export function rhoWalk(p: number, c: number, x0: number): RhoWalk | null {
  if (!Number.isInteger(p) || p < 2 || p > 2 ** 26) return null;
  const seen = new Map<number, number>();
  const xs: number[] = [];
  let x = ((x0 % p) + p) % p;
  while (!seen.has(x)) {
    seen.set(x, xs.length);
    xs.push(x);
    x = (x * x + c) % p;
  }
  const mu = seen.get(x) as number;
  const lambda = xs.length - mu;
  const floyd = Math.max(1, Math.ceil(mu / lambda)) * lambda;
  return { xs, mu, lambda, floyd };
}

/** One step of Floyd's cycle finding modulo n: xᵢ, x₂ᵢ and gcd(xᵢ − x₂ᵢ, n). */
export interface FloydRow {
  i: number;
  x: bigint;
  y: bigint;
  g: bigint;
}

/**
 * What Eve computes in Pollard's rho with Floyd's tortoise and hare: the walk x ↦ x² + c modulo n
 * (she cannot reduce mod the unknown p), stopping at the first i with gcd(xᵢ − x₂ᵢ, n) > 1 or
 * after `maxSteps` steps. Returns [] for n < 4.
 */
export function floydGcdTrace(n: bigint, c: number, x0: number, maxSteps = 10000): FloydRow[] {
  if (n < BigInt(4)) return [];
  const C = BigInt(c);
  const f = (v: bigint) => (v * v + C) % n;
  let x = mod(BigInt(x0), n);
  let y = x;
  const rows: FloydRow[] = [];
  for (let i = 1; i <= maxSteps; i++) {
    x = f(x);
    y = f(f(y));
    const g = gcd(x - y, n);
    rows.push({ i, x, y, g });
    if (g !== ONE) break;
  }
  return rows;
}

// ---------------------------------------------------------------------------------------------
// Pollard's p − 1

/** Primes up to `limit` (sieve of Eratosthenes). */
export function primesUpTo(limit: number): number[] {
  if (limit < 2) return [];
  const composite = new Uint8Array(limit + 1);
  const out: number[] = [];
  for (let i = 2; i <= limit; i++) {
    if (composite[i]) continue;
    out.push(i);
    for (let j = i * i; j <= limit; j += i) composite[j] = 1;
  }
  return out;
}

/**
 * Pollard's p − 1: compute a = 2^M mod n, where M is the product of every prime power up to B.
 * If p − 1 divides M (p − 1 is B-smooth), Fermat's little theorem gives a ≡ 1 (mod p), so p divides
 * gcd(a − 1, n). Fails, honestly, when no prime factor has a B-smooth p − 1.
 */
export function pollardPMinus1(n: bigint, B = 50000): Factorer {
  const pre = precheck(n);
  const bound = Math.max(2, Math.min(2_000_000, Math.floor(B)));
  const primes = primesUpTo(bound);
  if (pre) return new Factorer('pminus1', n, 'exponentiations', primes.length, finished(pre));
  function* work(): Work {
    const power = (q: number) => {
      let qe = q;
      while (qe * q <= bound) qe *= q;
      return BigInt(qe);
    };
    const CHECK = 32;
    let a = TWO;
    for (let start = 0; start < primes.length; start += CHECK) {
      const saved = a;
      const end = Math.min(primes.length, start + CHECK);
      for (let i = start; i < end; i++) a = modPow(a, power(primes[i]), n);
      yield end - start;
      let g = gcd(a - ONE, n);
      if (g === ONE) continue;
      if (g === n) {
        // Both p − 1 and q − 1 divided in this batch: replay it one prime at a time.
        a = saved;
        let at = start;
        for (; at < end; at++) {
          a = modPow(a, power(primes[at]), n);
          g = gcd(a - ONE, n);
          if (g !== ONE) break;
        }
        if (g === n) {
          return {
            factor: null,
            note: `Every prime factor’s p − 1 was completed at the same prime, ${primes[Math.min(at, end - 1)]}, so gcd(a − 1, n) = n.`,
          };
        }
      }
      if (g !== ONE) return { factor: g, note: `${g} − 1 is ${bound.toLocaleString('en-GB')}-smooth.` };
    }
    return { factor: null, note: `No prime factor p has p − 1 built from primes up to ${bound.toLocaleString('en-GB')}.` };
  }
  return new Factorer('pminus1', n, 'exponentiations', primes.length, work());
}

/**
 * A prime p with exactly `bits` bits whose p − 1 is 2 times distinct odd primes below `smooth`, so
 * every prime power in p − 1 is below `smooth` too (a planted weakness for the p − 1 demo).
 * Needs bits ≥ 12 and smooth ≥ 100.
 */
export function smoothPrime(rng: Rng, bits: number, smooth = 1000): bigint {
  const odd = primesUpTo(Math.max(100, smooth)).slice(1);
  for (;;) {
    let k = TWO;
    const used = new Set<number>();
    while (bitLength(k) < bits - 1 && used.size < odd.length) {
      const q = odd[Math.floor(rng() * odd.length)];
      if (used.has(q)) continue;
      used.add(q);
      k *= BigInt(q);
    }
    const p = k + ONE;
    if (bitLength(p) === bits && isProbablePrime(p, rng)) return p;
  }
}

// ---------------------------------------------------------------------------------------------
// The quadratic sieve

/** One prime of the factor base: p, rounded log₂ p, and the two roots of (x + m)² ≡ n (mod p). */
export interface BasePrime {
  p: number;
  logp: number;
  r1: number;
  r2: number;
}

/** A relation X² ≡ value (mod n) with value factoring completely over the factor base. */
export interface Relation {
  /** X, the number whose square is taken (reduced mod n). */
  X: bigint;
  /** The offset x of g(x) = (x + m)² − n, or for a combined pair, the first of the two offsets. */
  x: number;
  /** The value ∏ pᵉ (with sign), equal to X² mod n. */
  value: bigint;
  /** Exponents: index 0 is −1, index i + 1 is the i-th factor base prime. */
  exponents: Uint8Array;
  /** The large prime cancelled out, for a combined pair of partial relations; 0 otherwise. */
  largePrime: number;
}

export interface QSOptions {
  /** Number of primes in the factor base (default chosen from the size of n). */
  baseSize?: number;
  /** Largest prime allowed in the factor base, instead of `baseSize`. */
  factorBaseBound?: number;
  /** Cells per sieve block (default 32768, fewer for small n). */
  blockSize?: number;
  /** Keep relations with one prime above the base (default true for n above 15 digits). */
  largePrimes?: boolean;
  /** Relations beyond the factor base size to collect before solving (default 10). */
  extra?: number;
}

export interface QSState {
  n: bigint;
  /** m = ⌈√n⌉. */
  m: bigint;
  phase: 'sieving' | 'solving' | 'done';
  base: BasePrime[];
  /** Relations needed: base size + 1 (for the sign) + extra. */
  needed: number;
  relations: Relation[];
  /** Relations kept with one large prime, waiting for a partner. */
  partials: number;
  /** Full relations found directly (the rest came from pairs of partials). */
  full: number;
  /** x values sieved so far. */
  sieved: number;
  /** Values whose sieve total passed the threshold and were checked by trial division. */
  candidates: number;
  /** Dependencies found by the last elimination, and how many were tried. */
  dependencies: number[][];
  tried: number;
  /** For each dependency tried: the x and y with x² ≡ y² (mod n), and gcd(x − y, n). */
  attempts: { rows: number[]; x: bigint; y: bigint; g: bigint }[];
}

/** Default factor base size for an n of `digits` digits (tuned by timing in a browser). */
export function qsBaseSize(digits: number): number {
  const table: [number, number][] = [
    [4, 8],
    [6, 14],
    [8, 18],
    [10, 22],
    [12, 26],
    [14, 30],
    [16, 40],
    [18, 55],
    [20, 75],
    [22, 95],
    [24, 120],
    [26, 150],
    [28, 190],
    [30, 240],
    [32, 300],
    [34, 370],
    [36, 450],
  ];
  if (digits <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    const [d1, s1] = table[i];
    const [d0, s0] = table[i - 1];
    if (digits <= d1) return Math.round(s0 + ((s1 - s0) * (digits - d0)) / (d1 - d0));
  }
  return table[table.length - 1][1];
}

/** Square root of n mod a small prime p in ordinary arithmetic (via the BigInt Tonelli–Shanks). */
function sqrtModSmall(nModP: number, p: number): number {
  if (p === 2) return nModP & 1;
  const r = sqrtMod(BigInt(nModP), BigInt(p));
  return r === null ? -1 : Number(r);
}

/**
 * Build the factor base: 2, then odd primes p with (n/p) = 1, with the roots of (x + m)² ≡ n mod p.
 * Returns a factor directly if some small prime divides n.
 */
export function factorBase(n: bigint, m: bigint, size: number, bound = Infinity): { base: BasePrime[]; factor: bigint | null } {
  const base: BasePrime[] = [];
  let limit = 1024;
  for (;;) {
    base.length = 0;
    for (const p of primesUpTo(limit)) {
      if (p > bound) break;
      const P = BigInt(p);
      const nModP = Number(n % P);
      if (nModP === 0) {
        if (P !== n) return { base: [], factor: P };
        continue;
      }
      if (p > 2 && legendre(BigInt(nModP), P) !== 1) continue;
      const t = sqrtModSmall(nModP, p);
      const mModP = Number(m % P);
      const r1 = (((t - mModP) % p) + p) % p;
      const r2 = (((-t - mModP) % p) + p) % p;
      base.push({ p, logp: Math.round(Math.log2(p)), r1, r2 });
      if (base.length >= size) return { base, factor: null };
    }
    if (limit > bound || limit >= 4_000_000) return { base, factor: null };
    limit *= 4;
  }
}

/** The value g(x) = (x + m)² − n and its X = x + m. */
function qsValue(n: bigint, m: bigint, x: number): { X: bigint; g: bigint } {
  const X = m + BigInt(x);
  return { X, g: X * X - n };
}

/**
 * Factor g over the base, using the roots to divide only by primes that divide it. Returns the
 * exponent vector and the cofactor left over (1 when g is smooth), or null for g = 0.
 */
export function factorOverBase(g: bigint, x: number, base: BasePrime[]): { exponents: Uint8Array; cofactor: bigint } | null {
  if (g === ZERO) return null;
  const exponents = new Uint8Array(base.length + 1);
  let rest = g;
  if (rest < ZERO) {
    exponents[0] = 1;
    rest = -rest;
  }
  for (let i = 0; i < base.length; i++) {
    const { p, r1, r2 } = base[i];
    const xm = ((x % p) + p) % p;
    if (p !== 2 && xm !== r1 && xm !== r2) continue;
    const P = BigInt(p);
    while (rest % P === ZERO) {
      rest /= P;
      exponents[i + 1]++;
    }
  }
  return { exponents, cofactor: rest };
}

/**
 * Dixon's idea by hand: given some x values, multiply the numbers x² − n together. If the product
 * is a perfect square y², then (∏x)² ≡ y² (mod n), and gcd(∏x − y, n) may be a factor.
 * Returns the product, whether it is a square, x = ∏x mod n, y = √product mod n (when a square),
 * and the gcd (when a square). Null for an empty list or n < 4.
 */
export function combineSquares(n: bigint, xs: readonly bigint[]): { product: bigint; square: boolean; x: bigint; y: bigint | null; g: bigint | null } | null {
  if (!xs.length || n < BigInt(4)) return null;
  let product = ONE;
  let x = ONE;
  for (const v of xs) {
    product *= v * v - n;
    x = (x * v) % n;
  }
  const square = isSquare(product);
  if (!square) return { product, square, x, y: null, g: null };
  const y = isqrt(product) % n;
  return { product, square, x, y, g: gcd(mod(x - y, n), n) };
}

/** A bit matrix over GF(2): `rows` rows of `cols` bits, packed in 32-bit words. */
export interface BitMatrix {
  rows: number;
  cols: number;
  words: number;
  data: Uint32Array[];
}

export function bitMatrix(vectors: readonly ArrayLike<number>[], cols: number): BitMatrix {
  const words = Math.max(1, Math.ceil(cols / 32));
  const data = vectors.map((v) => {
    const row = new Uint32Array(words);
    for (let c = 0; c < cols; c++) if (v[c] & 1) row[c >>> 5] |= 1 << (c & 31);
    return row;
  });
  return { rows: vectors.length, cols, words, data };
}

export function getBitAt(m: BitMatrix, row: number, col: number): number {
  return (m.data[row][col >>> 5] >>> (col & 31)) & 1;
}

/** One column of Gaussian elimination: the pivot row chosen (or null) and the rows it was added to. */
export interface EliminationStep {
  col: number;
  pivot: number | null;
  xored: number[];
  /** The matrix after this step (only when snapshots were asked for). */
  snapshot?: Uint32Array[];
}

/**
 * Gaussian elimination over GF(2), keeping track of which original rows were added together.
 * Returns the dependencies: sets of original rows whose vectors sum to zero mod 2.
 */
export function eliminateGF2(input: BitMatrix, snapshots = false): { dependencies: number[][]; steps: EliminationStep[] } {
  const { rows, cols, words } = input;
  const data = input.data.map((r) => r.slice());
  const hWords = Math.max(1, Math.ceil(rows / 32));
  const history = Array.from({ length: rows }, (_, i) => {
    const h = new Uint32Array(hWords);
    h[i >>> 5] |= 1 << (i & 31);
    return h;
  });
  const isPivot = new Uint8Array(rows);
  const steps: EliminationStep[] = [];
  for (let col = 0; col < cols; col++) {
    const w = col >>> 5;
    const bit = 1 << (col & 31);
    let pivot = -1;
    for (let r = 0; r < rows; r++) {
      if (!isPivot[r] && data[r][w] & bit) {
        pivot = r;
        break;
      }
    }
    const xored: number[] = [];
    if (pivot >= 0) {
      isPivot[pivot] = 1;
      const pr = data[pivot];
      const ph = history[pivot];
      for (let r = 0; r < rows; r++) {
        if (r === pivot || !(data[r][w] & bit)) continue;
        const row = data[r];
        for (let k = w; k < words; k++) row[k] ^= pr[k];
        const h = history[r];
        for (let k = 0; k < hWords; k++) h[k] ^= ph[k];
        xored.push(r);
      }
    }
    const step: EliminationStep = { col, pivot: pivot >= 0 ? pivot : null, xored };
    if (snapshots) step.snapshot = data.map((r) => r.slice());
    steps.push(step);
  }
  const dependencies: number[][] = [];
  for (let r = 0; r < rows; r++) {
    if (isPivot[r]) continue;
    const set: number[] = [];
    for (let i = 0; i < rows; i++) if ((history[r][i >>> 5] >>> (i & 31)) & 1) set.push(i);
    dependencies.push(set);
  }
  return { dependencies, steps };
}

/**
 * Turn a dependency into a congruence of squares: x = ∏ X, y = √(∏ value) computed from the
 * halved exponents, so x² ≡ y² (mod n). Returns x, y and gcd(x − y, n).
 */
export function squareRootStep(n: bigint, base: BasePrime[], relations: Relation[], rows: number[]): { x: bigint; y: bigint; g: bigint } {
  let x = ONE;
  const total = new Uint32Array(base.length + 1);
  for (const r of rows) {
    const rel = relations[r];
    x = (x * rel.X) % n;
    for (let i = 0; i < total.length; i++) total[i] += rel.exponents[i];
  }
  let y = ONE;
  // Index 0 is the sign: an even count of negative values gives +1 under the square root.
  for (let i = 1; i < total.length; i++) {
    const half = total[i] >>> 1;
    if (half) y = (y * modPow(BigInt(base[i - 1].p), BigInt(half), n)) % n;
  }
  const g = gcd(mod(x - y, n), n);
  return { x, y, g };
}

/**
 * The quadratic sieve. `state` is live: the page reads the relations, the factor base and the
 * dependencies as they appear.
 */
export class QuadraticSieve extends Factorer {
  readonly state: QSState;
  constructor(n: bigint, state: QSState, expected: number, work: Work, progress: () => number) {
    super('qs', n, 'sieve updates', expected, work, progress);
    this.state = state;
  }
}

/** Is n a perfect power bᵏ with k ≥ 2? Returns the base b, or null. */
export function perfectPowerBase(n: bigint): bigint | null {
  if (n < BigInt(4)) return null;
  const maxK = bitLength(n);
  for (let k = 2; k <= maxK; k++) {
    const b = iroot(n, k);
    if (b < TWO) break;
    if (b ** BigInt(k) === n) return b;
  }
  return null;
}

export function quadraticSieve(n: bigint, options: QSOptions = {}): QuadraticSieve {
  const digits = n > ZERO ? n.toString().length : 1;
  const m = n > ZERO ? (isSquare(n) ? isqrt(n) : isqrt(n) + ONE) : ZERO;
  const state: QSState = {
    n,
    m,
    phase: 'sieving',
    base: [],
    needed: 0,
    relations: [],
    partials: 0,
    full: 0,
    sieved: 0,
    candidates: 0,
    dependencies: [],
    tried: 0,
    attempts: [],
  };
  const progress = () => (state.phase === 'sieving' ? (state.needed ? state.relations.length / state.needed : 0) : 0.99);
  const expectedUpdates = 1;
  const pre = precheck(n);
  if (pre) {
    state.phase = 'done';
    return new QuadraticSieve(n, state, expectedUpdates, finished(pre), progress);
  }
  const root = perfectPowerBase(n);
  if (root !== null) {
    state.phase = 'done';
    return new QuadraticSieve(n, state, expectedUpdates, finished({ factor: root, note: `n is a perfect power of ${root}.` }), progress);
  }

  /**
   * One round with a factor base of `size` primes (and at most `bound`). Returns the outcome, or
   * null when the round failed and the caller should try again with a bigger base: when the sieve
   * ran far longer than usual without enough relations, or when every dependency was trivial even
   * after collecting more relations. (That happens for some n with a small base: all dependencies
   * can give x ≡ ±y, and more relations over the same base do not help.)
   */
  function* round(size: number, bound: number): Generator<number, Outcome | null, void> {
    state.relations = [];
    state.partials = 0;
    state.full = 0;
    state.dependencies = [];
    state.attempts = [];
    state.phase = 'sieving';
    const fb = factorBase(n, m, size, bound);
    if (fb.factor !== null) {
      state.phase = 'done';
      return { factor: fb.factor, note: `${fb.factor} divides n (found while building the factor base).` };
    }
    const base = fb.base;
    state.base = base;
    const extra = options.extra ?? Math.min(10, Math.ceil(base.length / 4) + 2);
    // Cells to sieve in this round before giving up on this base (about 20 times the usual need).
    const cellBudget = Math.max(1e6, 2e6 * 10 ** ((digits - 10) / 7));
    const roundStart = state.sieved;
    state.needed = base.length + 1 + extra;
    const pmax = base[base.length - 1].p;
    const useLarge = options.largePrimes ?? digits > 15;
    const largeBound = useLarge ? Math.min(pmax * pmax - 1, pmax * 64) : 0;
    const L = Math.max(64, Math.floor(options.blockSize ?? (digits <= 10 ? 1024 : digits <= 16 ? 8192 : 32768)));
    const sieve = new Uint8Array(L);
    const slack = Math.log2(useLarge ? largeBound : pmax) + 2;
    const mF = toFloat(m);
    /** The smallest offset with X = m + x ≥ 1. */
    const minX = 1 - mF;
    const c0 = toFloat(m * m - n);
    const partialByPrime = new Map<number, { X: bigint; x: number; value: bigint; exponents: Uint8Array }>();
    // For bigger n the prime 2 is not sieved (its log is covered by the slack) and cells below 8 are skipped at once.
    const SMALL = digits > 12 ? 3 : 0;
    const floor = digits > 12 ? 8 : 1;
    let blockIndex = 0;
    let attemptsLeft = 2;
    let triedRows = 0;

    for (;;) {
      // Sieve blocks alternately to the right [kL, (k + 1)L) and the left [−(k + 1)L, −kL) of x = 0.
      while (state.relations.length < state.needed) {
        const k = blockIndex >> 1;
        const x0 = blockIndex & 1 ? -(k + 1) * L : k * L;
        blockIndex++;
        // Only X = m + x > 0: x and −2m − x give X and −X, the same relation twice, and a
        // duplicated relation makes a useless dependency (x ≡ ±y).
        if (x0 + L <= minX) continue;
        sieve.fill(0);
        let updates = 0;
        for (let i = 0; i < base.length; i++) {
          const { p, logp, r1, r2 } = base[i];
          if (p < SMALL) continue;
          let s = (((r1 - x0) % p) + p) % p;
          for (; s < L; s += p) sieve[s] += logp;
          updates += Math.ceil((L - ((((r1 - x0) % p) + p) % p)) / p);
          if (r2 !== r1) {
            s = (((r2 - x0) % p) + p) % p;
            for (; s < L; s += p) sieve[s] += logp;
            updates += Math.ceil((L - ((((r2 - x0) % p) + p) % p)) / p);
          }
        }
        state.sieved += L;
        // Scan: compare each total with log₂|g(x)| minus the slack.
        for (let i = 0; i < L; i++) {
          if (sieve[i] < floor) continue;
          const x = x0 + i;
          if (x < minX) continue;
          const gF = x * x + 2 * mF * x + c0;
          const target = Math.log2(Math.abs(gF) + 1) - slack;
          if (sieve[i] < target) continue;
          state.candidates++;
          const { X, g } = qsValue(n, m, x);
          const fo = factorOverBase(g, x, base);
          if (!fo) continue;
          if (fo.cofactor === ONE) {
            state.relations.push({ X, x, value: g, exponents: fo.exponents, largePrime: 0 });
            state.full++;
          } else if (useLarge && fo.cofactor <= BigInt(largeBound)) {
            const big = Number(fo.cofactor);
            const partner = partialByPrime.get(big);
            if (!partner) {
              partialByPrime.set(big, { X, x, value: g, exponents: fo.exponents });
              state.partials++;
            } else {
              const B = fo.cofactor;
              const inv = modInv(B, n);
              if (inv === null) {
                const f = gcd(B, n);
                state.phase = 'done';
                return { factor: f, note: `The large prime ${B} shares a factor with n.` };
              }
              const exps = new Uint8Array(base.length + 1);
              for (let j = 0; j < exps.length; j++) exps[j] = partner.exponents[j] + fo.exponents[j];
              state.relations.push({
                X: (((partner.X * X) % n) * inv) % n,
                x: partner.x,
                value: (partner.value / B) * (g / B),
                exponents: exps,
                largePrime: big,
              });
            }
          }
          if (state.relations.length >= state.needed) break;
        }
        yield Math.max(1, updates);
        // Too few smooth values: values grow with x, so sieving further helps less and less.
        if (state.sieved - roundStart > cellBudget) return null;
      }

      // Linear algebra: dependencies among the exponent vectors mod 2.
      state.phase = 'solving';
      yield 1;
      const matrix = bitMatrix(
        state.relations.map((r) => r.exponents),
        base.length + 1,
      );
      const { dependencies } = eliminateGF2(matrix);
      state.dependencies = dependencies;
      for (; triedRows < dependencies.length; triedRows++) {
        const rows = dependencies[triedRows];
        const { x, y, g } = squareRootStep(n, base, state.relations, rows);
        state.tried++;
        state.attempts.push({ rows, x, y, g });
        if (g > ONE && g < n) {
          state.phase = 'done';
          return {
            factor: g,
            note: `Dependency ${state.tried} of ${dependencies.length} gave x² ≡ y² with x ≢ ±y, so gcd(x − y, n) = ${g}.`,
          };
        }
      }
      // Every dependency was trivial (x ≡ ±y): collect a few more relations and try again.
      if (--attemptsLeft <= 0) return null;
      state.needed += 5;
      triedRows = 0;
      state.attempts = [];
      state.phase = 'sieving';
    }
  }
  function* work(): Work {
    let size = options.baseSize ?? qsBaseSize(digits);
    let bound = options.factorBaseBound ?? Infinity;
    for (let r = 0; r < 4; r++) {
      const outcome = yield* round(size, bound);
      if (outcome) return outcome;
      size = Math.ceil(size * 1.3) + 2;
      bound = bound * 1.5;
    }
    state.phase = 'done';
    return { factor: null, note: 'Four factor bases, each too small to give enough relations or a useful dependency.' };
  }
  return new QuadraticSieve(n, state, expectedUpdates, work(), progress);
}

/**
 * The cells of one window of the sieve, for drawing: which base primes hit each x in
 * [x0, x0 + length), the sieve total (sum of rounded log₂ p over the primes that hit, ignoring
 * prime powers), log₂|g(x)| and whether g(x) is smooth over the base.
 */
export interface SieveCell {
  x: number;
  g: bigint;
  log2g: number;
  /** Indices into the base of the primes whose roots hit this x (2 included). */
  hits: number[];
  total: number;
  smooth: boolean;
}

export function sieveWindow(n: bigint, m: bigint, base: BasePrime[], x0: number, length: number): SieveCell[] {
  const cells: SieveCell[] = [];
  for (let i = 0; i < length; i++) {
    const x = x0 + i;
    const { g } = qsValue(n, m, x);
    const hits: number[] = [];
    let total = 0;
    base.forEach((b, j) => {
      const xm = ((x % b.p) + b.p) % b.p;
      if (xm === b.r1 || xm === b.r2) {
        hits.push(j);
        total += b.logp;
      }
    });
    const fo = factorOverBase(g, x, base);
    const absG = g < ZERO ? -g : g;
    cells.push({ x, g, log2g: absG === ZERO ? 0 : log2Big(absG), hits, total, smooth: !!fo && fo.cofactor === ONE });
  }
  return cells;
}

/** log₂ of a positive BigInt, accurate for any size. */
export function log2Big(n: bigint): number {
  if (n <= ZERO) return -Infinity;
  const bits = bitLength(n);
  if (bits <= 1000) return Math.log2(Number(n));
  const shift = BigInt(bits - 64);
  return Math.log2(Number(n >> shift)) + (bits - 64);
}

// ---------------------------------------------------------------------------------------------
// Making test numbers

/** Digits of a positive BigInt. */
export function digitCount(n: bigint): number {
  return n <= ZERO ? 1 : n.toString().length;
}

export type SemiprimeKind = 'balanced' | 'close' | 'smooth';

/**
 * A semiprime n = pq with exactly `digits` digits (6 ≤ digits ≤ 60): two random primes of half the
 * size ('balanced'), two primes very close together ('close', which Fermat's method breaks at once),
 * or a balanced pair where p − 1 has only prime factors below 1000 ('smooth', for p − 1).
 */
export function makeSemiprime(rng: Rng, digits: number, kind: SemiprimeKind = 'balanced'): { n: bigint; p: bigint; q: bigint } {
  const d = Math.max(6, Math.min(60, Math.round(digits)));
  const bits = Math.ceil(d * Math.log2(10));
  for (let attempt = 0; ; attempt++) {
    const half = Math.floor(bits / 2);
    let p: bigint;
    let q: bigint;
    if (kind === 'close') {
      // p just above a random point between √(10^(d − 1)) and √(10^d), q a little above p.
      const lo = isqrt(BigInt(10) ** BigInt(d - 1)) + ONE;
      const hi = isqrt(BigInt(10) ** BigInt(d));
      p = lo + randomBelow(rng, (hi - lo) * BigInt(9) / BigInt(10));
      while (!isProbablePrime(p)) p += ONE;
      const gapMax = p / BigInt(50) + ONE;
      q = p + ONE + randomBelow(rng, gapMax < BigInt(1000) ? gapMax : BigInt(1000));
      while (!isProbablePrime(q)) q += ONE;
    } else if (kind === 'smooth') {
      p = smoothPrime(rng, half, 1000);
      q = randomPrime(rng, bits - half);
    } else {
      p = randomPrime(rng, half);
      q = randomPrime(rng, bits - half);
    }
    if (p === q) continue;
    const n = p * q;
    if (digitCount(n) === d || attempt > 200) return p < q ? { n, p, q } : { n, p: q, q: p };
  }
}

/** Parse a typed number: digits only (spaces and commas ignored); null if empty or not a whole number. */
export function parseNumber(text: string): bigint | null {
  const cleaned = text.replace(/[\s,_]/g, '');
  if (!/^\d+$/.test(cleaned) || cleaned.length > 200) return null;
  return BigInt(cleaned);
}

// ---------------------------------------------------------------------------------------------
// Costs and records

export type CostMethod = 'trial' | 'rho' | 'qs' | 'gnfs';

/**
 * The heuristic cost of factoring a number of `digits` digits, as log₁₀ of the work, with constant
 * factors and the o(1) terms in the exponents dropped:
 *  - trial division: √n;
 *  - Pollard's rho: n^(1/4) (√p for the smaller prime p ≈ √n);
 *  - quadratic sieve: exp(√(ln n · ln ln n));
 *  - general number field sieve: exp((64/9)^(1/3) (ln n)^(1/3) (ln ln n)^(2/3)).
 * Returned as a logarithm so 617-digit numbers do not overflow. Differences between two values are
 * meaningful ("10^d times the work"); the absolute values only roughly. Null for digits < 1.
 */
export function heuristicCost(method: CostMethod, digits: number): number | null {
  if (!Number.isFinite(digits) || digits < 1) return null;
  const lnN = digits * Math.LN10;
  const lnLnN = Math.log(lnN);
  switch (method) {
    case 'trial':
      return digits / 2;
    case 'rho':
      return digits / 4;
    case 'qs':
      return Math.sqrt(lnN * lnLnN) / Math.LN10;
    case 'gnfs':
      return ((64 / 9) ** (1 / 3) * lnN ** (1 / 3) * lnLnN ** (2 / 3)) / Math.LN10;
  }
}

export interface FactoringRecord {
  name: string;
  digits: number;
  bits: number;
  year: number;
  /** Month as written, when it is well documented. */
  month?: string;
  method: string;
  who: string;
  /** The computing effort, when it was published as a figure. */
  effort?: string;
  /** Where it was reported. */
  source: string;
}

/** RSA Factoring Challenge numbers whose factorisations set landmarks (records only). */
export const FACTORING_RECORDS: FactoringRecord[] = [
  {
    name: 'RSA-129',
    digits: 129,
    bits: 426,
    year: 1994,
    month: 'April',
    method: 'quadratic sieve (multiple polynomials)',
    who: 'Atkins, Graff, Lenstra and Leyland, with about 600 volunteers',
    source: 'Atkins, Graff, Lenstra and Leyland, “The magic words are squeamish ossifrage”, ASIACRYPT 1994',
  },
  {
    name: 'RSA-155',
    digits: 155,
    bits: 512,
    year: 1999,
    method: 'general number field sieve',
    who: 'Cavallar, te Riele and others',
    source: 'Cavallar et al., “Factorization of a 512-bit RSA modulus”, EUROCRYPT 2000',
  },
  {
    name: 'RSA-768',
    digits: 232,
    bits: 768,
    year: 2009,
    month: 'December',
    method: 'general number field sieve',
    who: 'Kleinjung and others',
    effort: 'about 2,000 core-years on a 2.2 GHz processor',
    source: 'Kleinjung et al., “Factorization of a 768-bit RSA modulus”, CRYPTO 2010',
  },
  {
    name: 'RSA-240',
    digits: 240,
    bits: 795,
    year: 2019,
    month: 'November',
    method: 'general number field sieve (CADO-NFS)',
    who: 'Boudot, Gaudry, Guillevic, Heninger, Thomé and Zimmermann',
    source: 'Boudot et al., “Comparing the difficulty of factorization and discrete logarithm: a 240-digit experiment”, CRYPTO 2020',
  },
  {
    name: 'RSA-250',
    digits: 250,
    bits: 829,
    year: 2020,
    month: 'February',
    method: 'general number field sieve (CADO-NFS)',
    who: 'Boudot, Gaudry, Guillevic, Heninger, Thomé and Zimmermann',
    effort: 'about 2,700 core-years',
    source: 'Announced by the same team in February 2020; reported with RSA-240 in their CRYPTO 2020 work',
  },
];

/** RSA-2048, the size most keys use today: 617 digits, never factored. */
export const RSA_2048_DIGITS = 617;

/** Core-years for RSA-250, the reference point for extrapolation. */
export const RSA_250_CORE_YEARS = 2700;

/** The age of the universe in seconds (13.8 billion years). */
export const AGE_OF_UNIVERSE_S = 13.8e9 * 365.25 * 24 * 3600;

/**
 * Fit time = c · L(n) to measured (digits, seconds) points, where L is the quadratic sieve's
 * heuristic cost, by least squares on log₁₀(time): log c is the mean of log t − log L.
 * Returns log₁₀ c, or null with no usable points.
 */
export function fitHeuristic(points: readonly { digits: number; seconds: number }[], method: CostMethod = 'qs'): number | null {
  const usable = points.filter((p) => p.seconds > 0 && Number.isFinite(p.seconds) && heuristicCost(method, p.digits) !== null);
  if (!usable.length) return null;
  let sum = 0;
  for (const p of usable) sum += Math.log10(p.seconds) - (heuristicCost(method, p.digits) as number);
  return sum / usable.length;
}

/** log₁₀ seconds predicted for `digits` digits from a fitted log₁₀ c, or null. */
export function predictLog10Seconds(log10c: number, digits: number, method: CostMethod = 'qs'): number | null {
  const h = heuristicCost(method, digits);
  return h === null ? null : log10c + h;
}

/**
 * Rescale a time measured (or predicted) at `fromDigits` to `toDigits` by a method's heuristic
 * growth: log₁₀ t + cost(to) − cost(from). Null when either size is invalid.
 */
export function rescaleLog10Seconds(log10s: number, fromDigits: number, toDigits: number, method: CostMethod): number | null {
  const a = heuristicCost(method, fromDigits);
  const b = heuristicCost(method, toDigits);
  return a === null || b === null || !Number.isFinite(log10s) ? null : log10s + b - a;
}

/** A duration given as log₁₀ seconds, in words: "3.2 seconds", "41 minutes", "2.1 × 10¹² years". */
export function formatDuration(log10s: number | null): string {
  if (log10s === null || !Number.isFinite(log10s)) return '—';
  const s = 10 ** log10s;
  if (log10s < -2) return 'under 0.01 seconds';
  if (s < 60) return `${s < 10 ? s.toFixed(2) : s.toFixed(0)} seconds`;
  if (s < 3600) return `${(s / 60).toFixed(s < 600 ? 1 : 0)} minutes`;
  if (s < 86400) return `${(s / 3600).toFixed(1)} hours`;
  const year = 365.25 * 86400;
  if (s < year) return `${(s / 86400).toFixed(0)} days`;
  const log10y = log10s - Math.log10(year);
  if (log10y < 6) return `${Math.round(10 ** log10y).toLocaleString('en-GB')} years`;
  return `${scientific(log10y)} years`;
}

const SUPER = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** 10^x written as "m.m × 10ᵉ" with a real superscript exponent. */
export function scientific(log10: number): string {
  if (!Number.isFinite(log10)) return '—';
  let e = Math.floor(log10);
  let mant = 10 ** (log10 - e);
  if (mant >= 9.95) {
    mant = 1;
    e += 1;
  }
  const exp = String(e)
    .split('')
    .map((ch) => (ch === '-' ? '⁻' : SUPER[Number(ch)]))
    .join('');
  return `${mant.toFixed(1)} × 10${exp}`;
}

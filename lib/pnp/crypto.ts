/**
 * One-way functions and the cryptography that rests on them.
 *
 *  - BigInt arithmetic: modular exponentiation (with its chain of squarings
 *    kept for display), gcd, the extended Euclidean algorithm step by step,
 *    modular inverses, and a Miller–Rabin prime generator.
 *  - The easy direction and the hard one, with operation counts: grade-school
 *    multiplication against factoring by trial division and by Pollard's rho;
 *    modular exponentiation against discrete logarithms by baby-step
 *    giant-step. The slow searches are resumable so a page can run them in
 *    slices.
 *  - Textbook RSA: key generation, encryption, decryption, and the encoding
 *    of a short message as numbers below the modulus.
 *  - Factoring with a counted oracle for "does N have a factor below k?".
 *  - Impagliazzo's five worlds as data, and a small measurement of how hard
 *    random 3-SAT is near and far from its threshold.
 *
 * The repo targets ES2017, so BigInt values are written BigInt(2), never 2n.
 */
import { mulberry32, randomKCnf } from '@/lib/complexity/cnf';
import { dpll } from '@/lib/complexity/dpll';

const ZERO = BigInt(0);
const ONE = BigInt(1);
const TWO = BigInt(2);
const THREE = BigInt(3);
const TEN = BigInt(10);
const SAFE = BigInt(Number.MAX_SAFE_INTEGER);

// ---------------------------------------------------------------------------
// Arithmetic
// ---------------------------------------------------------------------------

const abs = (a: bigint): bigint => (a < ZERO ? -a : a);
const mod = (a: bigint, m: bigint): bigint => ((a % m) + m) % m;

/** base^exp mod m by repeated squaring, for exp ≥ 0. */
export function modPow(base: bigint, exp: bigint, m: bigint): bigint {
  let result = ONE % m;
  let b = mod(base, m);
  let e = exp;
  while (e > ZERO) {
    if (e & ONE) result = (result * b) % m;
    b = (b * b) % m;
    e >>= ONE;
  }
  return result;
}

export function gcd(a: bigint, b: bigint): bigint {
  let x = abs(a);
  let y = abs(b);
  while (y > ZERO) [x, y] = [y, x % y];
  return x;
}

/** The largest whole number whose square is at most n. */
export function isqrt(n: bigint): bigint {
  if (n < TWO) return n;
  let x = BigInt(Math.floor(Math.sqrt(Number(n))));
  while (x * x > n) x -= ONE;
  while ((x + ONE) * (x + ONE) <= n) x += ONE;
  return x;
}

/** One division of Euclid's algorithm: a = quotient · b + remainder, with remainder = s · a₀ + t · b₀. */
export interface EuclidStep {
  a: bigint;
  b: bigint;
  quotient: bigint;
  remainder: bigint;
  /** Coefficient of the first starting number in the remainder. */
  s: bigint;
  /** Coefficient of the second starting number in the remainder. */
  t: bigint;
}

/**
 * The extended Euclidean algorithm on (a, b), both positive: every division,
 * and the gcd written as s · a + t · b.
 */
export function extendedEuclid(a: bigint, b: bigint): { g: bigint; s: bigint; t: bigint; steps: EuclidStep[] } {
  const steps: EuclidStep[] = [];
  let [r0, r1] = [a, b];
  let [s0, s1] = [ONE, ZERO];
  let [t0, t1] = [ZERO, ONE];
  while (r1 > ZERO) {
    const quotient = r0 / r1;
    const remainder = r0 - quotient * r1;
    const s = s0 - quotient * s1;
    const t = t0 - quotient * t1;
    steps.push({ a: r0, b: r1, quotient, remainder, s, t });
    [r0, r1] = [r1, remainder];
    [s0, s1] = [s1, s];
    [t0, t1] = [t1, t];
  }
  return { g: r0, s: s0, t: t0, steps };
}

/** The inverse of a modulo m, or null when gcd(a, m) ≠ 1. */
export function modInverse(a: bigint, m: bigint): bigint | null {
  const { g, t } = extendedEuclid(m, mod(a, m));
  return g === ONE ? mod(t, m) : null;
}

/** One binary digit of the exponent in a repeated-squaring computation. */
export interface ChainStep {
  bit: 0 | 1;
  /** The running value after squaring (for the leading digit, the base itself). */
  squared: bigint;
  /** The running value after the extra multiplication by the base, when the digit is 1. */
  multiplied: bigint | null;
  /** The exponent reached so far: the binary digits read up to here. */
  exponent: bigint;
}

/**
 * base^exp mod m, reading the exponent's binary digits from the top: square,
 * then multiply by the base when the digit is 1. `multiplications` counts the
 * modular multiplications used: one per digit after the first, plus one per 1
 * digit after the first.
 */
export function squaringChain(base: bigint, exp: bigint, m: bigint): { steps: ChainStep[]; result: bigint; multiplications: number } {
  const b = mod(base, m);
  if (exp === ZERO) return { steps: [], result: ONE % m, multiplications: 0 };
  const bits = exp.toString(2);
  const steps: ChainStep[] = [{ bit: 1, squared: b, multiplied: null, exponent: ONE }];
  let value = b;
  let exponent = ONE;
  let multiplications = 0;
  for (let i = 1; i < bits.length; i++) {
    value = (value * value) % m;
    exponent *= TWO;
    multiplications++;
    const squared = value;
    let multiplied: bigint | null = null;
    if (bits[i] === '1') {
      value = (value * b) % m;
      exponent += ONE;
      multiplications++;
      multiplied = value;
    }
    steps.push({ bit: bits[i] === '1' ? 1 : 0, squared, multiplied, exponent });
  }
  return { steps, result: value, multiplications };
}

// ---------------------------------------------------------------------------
// Primes
// ---------------------------------------------------------------------------

const WITNESS_BASES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37].map((b) => BigInt(b));

/**
 * Miller–Rabin with the first twelve primes as bases. For n below
 * 3.3 × 10²⁴ this is a proof, not a probability: no composite that small
 * passes all twelve. Every prime this file generates has at most 20 digits.
 */
export function isPrime(n: bigint): boolean {
  if (n < TWO) return false;
  for (const p of WITNESS_BASES) {
    if (n === p) return true;
    if (n % p === ZERO) return false;
  }
  let d = n - ONE;
  let s = 0;
  while ((d & ONE) === ZERO) {
    d >>= ONE;
    s++;
  }
  for (const a of WITNESS_BASES) {
    let x = modPow(a, d, n);
    if (x === ONE || x === n - ONE) continue;
    let composite = true;
    for (let i = 1; i < s; i++) {
      x = (x * x) % n;
      if (x === n - ONE) {
        composite = false;
        break;
      }
    }
    if (composite) return false;
  }
  return true;
}

/** A uniformly random whole number in [0, bound), by rejection sampling on 24-bit chunks. */
export function randomBelow(bound: bigint, rng: () => number): bigint {
  const bits = bound.toString(2).length;
  for (;;) {
    let value = ZERO;
    for (let got = 0; got < bits; got += 24) value = (value << BigInt(24)) | BigInt(Math.floor(rng() * (1 << 24)));
    value >>= BigInt((24 - (bits % 24)) % 24);
    if (value < bound) return value;
  }
}

/** The smallest and largest prime sizes, in decimal digits, that the generator accepts. */
export const MIN_PRIME_DIGITS = 3;
export const MAX_PRIME_DIGITS = 20;

/** A random prime with exactly `digits` decimal digits: draw odd numbers of that length until one is prime. */
export function randomPrime(digits: number, rng: () => number): bigint {
  if (digits < 1 || digits > MAX_PRIME_DIGITS) throw new Error(`Primes have 1 to ${MAX_PRIME_DIGITS} digits here.`);
  const low = digits === 1 ? TWO : TEN ** BigInt(digits - 1);
  const span = TEN ** BigInt(digits) - low;
  for (;;) {
    const candidate = low + randomBelow(span, rng);
    if (isPrime(candidate)) return candidate;
  }
}

/** Two different random primes of the same length, smaller first, and their product. */
export function randomSemiprime(digits: number, rng: () => number): { p: bigint; q: bigint; n: bigint } {
  const a = randomPrime(digits, rng);
  let b = randomPrime(digits, rng);
  while (b === a) b = randomPrime(digits, rng);
  const [p, q] = a < b ? [a, b] : [b, a];
  return { p, q, n: p * q };
}

/** A random safe prime p = 2q + 1 (q also prime) with the given number of digits, 3 to 12. */
export function randomSafePrime(digits: number, rng: () => number): bigint {
  if (digits < 3 || digits > 12) throw new Error('Safe primes have 3 to 12 digits here.');
  const low = TEN ** BigInt(digits - 1);
  const span = TEN ** BigInt(digits) - low;
  for (;;) {
    const p = (low + randomBelow(span, rng)) | THREE; // p ≡ 3 (mod 4), so (p − 1)/2 is odd
    if (p % THREE !== TWO) continue; // otherwise 3 divides p or (p − 1)/2
    if (isPrime((p - ONE) / TWO) && isPrime(p)) return p;
  }
}

/** The smallest primitive root of a safe prime p = 2q + 1: the least g with g² ≠ 1 and g^q ≠ 1. */
export function primitiveRootOfSafePrime(p: bigint): bigint {
  const q = (p - ONE) / TWO;
  for (let g = TWO; g < p; g += ONE) {
    if ((g * g) % p !== ONE && modPow(g, q, p) !== ONE) return g;
  }
  throw new Error('No primitive root found: is p a safe prime?');
}

// ---------------------------------------------------------------------------
// The easy direction: multiplying
// ---------------------------------------------------------------------------

export interface LongMultiplication {
  /** One partial product per digit of b, least significant digit first; row i is to be shifted i places left. */
  rows: Array<{ digit: number; partial: bigint; shift: number }>;
  product: bigint;
  /** Single-digit multiplications performed: (digits of a) × (digits of b). */
  digitProducts: number;
}

/** Multiply as taught at school, keeping each row of the working. */
export function longMultiplication(a: bigint, b: bigint): LongMultiplication {
  const digits = b.toString().split('').reverse().map(Number);
  const rows = digits.map((digit, shift) => ({ digit, partial: a * BigInt(digit), shift }));
  const product = rows.reduce((total, row) => total + row.partial * TEN ** BigInt(row.shift), ZERO);
  return { rows, product, digitProducts: a.toString().length * digits.length };
}

// ---------------------------------------------------------------------------
// The hard direction: factoring
// ---------------------------------------------------------------------------

/** A search for a factor that can be advanced a slice at a time. */
interface FactorSearch {
  n: bigint;
  /** Operations so far: trial divisions, or modular multiplications and gcds. */
  ops: number;
  /** A proper factor once found; null while searching, and null at the end when n is prime. */
  factor: bigint | null;
  done: boolean;
}

export interface TrialDivision extends FactorSearch {
  /** The next divisor to try. */
  next: bigint;
}

/** Trial division: try 2, then every odd number up to √n. One operation is one division. */
export function createTrialDivision(n: bigint): TrialDivision {
  return { n, ops: 0, factor: null, done: n < BigInt(4), next: TWO };
}

/** Try up to `maxOps` more divisors. Returns true while there is more to do. */
export function advanceTrialDivision(state: TrialDivision, maxOps: number): boolean {
  if (state.done) return false;
  let used = 0;
  if (state.n <= SAFE) {
    // Doubles are exact here and several times faster than BigInt.
    const n = Number(state.n);
    let d = Number(state.next);
    while (used < maxOps) {
      if (d * d > n) {
        state.done = true;
        break;
      }
      used++;
      if (n % d === 0) {
        state.factor = BigInt(d);
        state.done = true;
        break;
      }
      d += d === 2 ? 1 : 2;
    }
    state.next = BigInt(d);
  } else {
    const n = state.n;
    let d = state.next;
    while (used < maxOps) {
      if (d * d > n) {
        state.done = true;
        break;
      }
      used++;
      if (n % d === ZERO) {
        state.factor = d;
        state.done = true;
        break;
      }
      d += d === TWO ? ONE : TWO;
    }
    state.next = d;
  }
  state.ops += used;
  return !state.done;
}

export interface PollardRho extends FactorSearch {
  /** The walk is x → x² + c (mod n). */
  c: bigint;
  /** The tortoise (one step at a time) and the hare (two). */
  x: bigint;
  y: bigint;
  /** How many values of c have been used. */
  attempts: number;
}

/** Below this, the gcd is taken at every step; above it, once per batch of steps. */
const RHO_BATCH = 128;

/**
 * Pollard's rho with Floyd's cycle detection. Walk x → x² + c modulo n with a
 * tortoise and a hare; modulo the unknown prime factor p the walk repeats
 * after about √p steps, and then gcd(x − y, n) reveals p. One step costs four
 * operations: three modular multiplications for the walk and one for the gcd
 * (taken every step for n below 2⁵³, and on a running product of 128
 * differences above it).
 */
export function createPollardRho(n: bigint): PollardRho {
  const state: PollardRho = { n, ops: 0, factor: null, done: false, c: ONE, x: TWO, y: TWO, attempts: 1 };
  const root = isqrt(n);
  if (n < BigInt(4) || isPrime(n)) state.done = true;
  else if (n % TWO === ZERO) [state.factor, state.done] = [TWO, true];
  else if (root * root === n) [state.factor, state.done] = [root, true];
  return state;
}

/** Spend up to about `maxOps` more operations. Returns true while there is more to do. */
export function advancePollardRho(state: PollardRho, maxOps: number): boolean {
  if (state.done) return false;
  const { n } = state;
  const batch = n <= SAFE ? 1 : RHO_BATCH;
  let used = 0;
  const restart = () => {
    state.c += ONE;
    state.x = TWO;
    state.y = TWO;
    state.attempts++;
  };
  while (used < maxOps && !state.done) {
    const { c } = state;
    const [x0, y0] = [state.x, state.y];
    let [x, y] = [x0, y0];
    let product = ONE;
    for (let i = 0; i < batch; i++) {
      x = (x * x + c) % n;
      y = (y * y + c) % n;
      y = (y * y + c) % n;
      product = (product * abs(x - y)) % n;
    }
    used += 4 * batch;
    let g = gcd(product, n);
    if (g === ONE) {
      [state.x, state.y] = [x, y];
      continue;
    }
    if (g === n && batch > 1) {
      // Both factors fell inside this batch: go back and take the gcd at every step.
      [x, y] = [x0, y0];
      g = ONE;
      for (let i = 0; i < batch && g === ONE; i++) {
        x = (x * x + c) % n;
        y = (y * y + c) % n;
        y = (y * y + c) % n;
        g = gcd(abs(x - y), n);
        used += 4;
      }
    }
    if (g === n || g === ONE) restart();
    else {
      state.factor = g;
      state.done = true;
    }
  }
  state.ops += used;
  return !state.done;
}

/** Run a search to the end. Only for numbers small enough to finish at once. */
export function factorByTrialDivision(n: bigint): { factor: bigint | null; ops: number } {
  const state = createTrialDivision(n);
  while (advanceTrialDivision(state, 1 << 20));
  return { factor: state.factor, ops: state.ops };
}

export function factorByPollardRho(n: bigint): { factor: bigint | null; ops: number } {
  const state = createPollardRho(n);
  while (advancePollardRho(state, 1 << 16));
  return { factor: state.factor, ops: state.ops };
}

/** The prime factors of n ≥ 2 in increasing order, with repeats. For numbers Pollard's rho splits at once (up to about 20 digits). */
export function primeFactors(n: bigint): bigint[] {
  if (n < TWO) return [];
  if (isPrime(n)) return [n];
  const { factor } = factorByPollardRho(n);
  if (factor === null) return [n];
  return [...primeFactors(factor), ...primeFactors(n / factor)].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

// ---- How the work grows ----------------------------------------------------

/** log₁₀ of the single-digit multiplications in the school method for two primes whose product has `digits` digits. */
export function multiplyLog10Ops(digits: number): number {
  return 2 * Math.log10(Math.max(1, digits / 2));
}

/** log₁₀ of the divisions trial division needs when the smaller prime is near √N: √N / 2. */
export function trialDivisionLog10Ops(digits: number): number {
  return digits / 2 - Math.log10(2);
}

/**
 * Operations Pollard's rho (as implemented above) uses on a product of two
 * primes of equal length, divided by N^(1/4). Measured: the test suite checks
 * that the median over random semiprimes is within a factor of two of this.
 */
export const RHO_CONSTANT = 2.5;

/** log₁₀ of the typical operation count of Pollard's rho on a `digits`-digit product of two equal-length primes. */
export function pollardRhoLog10Ops(digits: number): number {
  return digits / 4 + Math.log10(RHO_CONSTANT);
}

/**
 * log₁₀ of the heuristic running time of the general number field sieve,
 * exp((64/9)^(1/3) (ln N)^(1/3) (ln ln N)^(2/3)), with its lower-order term
 * dropped. A guide to the shape of the curve, not an operation count.
 */
export function numberFieldSieveLog10Ops(digits: number): number {
  const lnN = digits * Math.LN10;
  if (lnN <= Math.E) return 0;
  return (Math.cbrt(64 / 9) * Math.cbrt(lnN) * Math.log(lnN) ** (2 / 3)) / Math.LN10;
}

/** Decimal digits of a number with the given number of bits. */
export function digitsForBits(bits: number): number {
  return Math.floor(bits * Math.log10(2)) + 1;
}

// ---------------------------------------------------------------------------
// Discrete logarithms
// ---------------------------------------------------------------------------

/** The largest modulus baby-step giant-step accepts here: its table has √p entries. */
const MAX_DLOG_MODULUS = TEN ** BigInt(12);

export interface DiscreteLog {
  g: bigint;
  h: bigint;
  p: bigint;
  /** ⌈√(p − 1)⌉: the number of baby steps, and the most giant steps. */
  m: number;
  phase: 'baby' | 'giant';
  /** Steps taken in the current phase. */
  index: number;
  /** The value the current phase has reached. */
  current: bigint;
  /** g^j ↦ j for the baby steps so far. */
  table: Map<number, number>;
  /** g^(−m), the size of a giant step. */
  stride: bigint;
  /** Group multiplications so far. */
  ops: number;
  /** The exponent, once found. Stays null at the end when h is not a power of g. */
  x: bigint | null;
  done: boolean;
}

/**
 * Baby-step giant-step (Shanks): to solve g^x = h (mod p), write x = i·m + j
 * with m ≈ √p. Tabulate g^j for j < m, then walk h, h·g^(−m), h·g^(−2m), …
 * until a tabulated value appears. About 2√p multiplications and √p memory.
 */
export function createDiscreteLog(g: bigint, h: bigint, p: bigint): DiscreteLog {
  if (p > MAX_DLOG_MODULUS) throw new Error('The modulus is too large for the table.');
  const root = isqrt(p - ONE);
  const m = Number(root * root === p - ONE ? root : root + ONE);
  const inverse = modInverse(modPow(g, BigInt(m), p), p);
  if (inverse === null) throw new Error('g must be invertible modulo p.');
  return { g: mod(g, p), h: mod(h, p), p, m, phase: 'baby', index: 0, current: ONE % p, table: new Map(), stride: inverse, ops: 0, x: null, done: false };
}

/** Take up to `maxOps` more steps. Returns true while there is more to do. */
export function advanceDiscreteLog(state: DiscreteLog, maxOps: number): boolean {
  if (state.done) return false;
  const { p, m, g, table, stride } = state;
  let used = 0;
  while (used < maxOps && !state.done) {
    if (state.phase === 'baby') {
      const key = Number(state.current);
      if (!table.has(key)) table.set(key, state.index);
      state.index++;
      if (state.index === m) {
        state.phase = 'giant';
        state.index = 0;
        state.current = state.h;
      } else {
        state.current = (state.current * g) % p;
        used++;
      }
    } else {
      const j = table.get(Number(state.current));
      if (j !== undefined) {
        state.x = BigInt(state.index) * BigInt(m) + BigInt(j);
        state.done = true;
      } else if (state.index === m) {
        state.done = true;
      } else {
        state.current = (state.current * stride) % p;
        state.index++;
        used++;
      }
    }
  }
  state.ops += used;
  return !state.done;
}

export function discreteLog(g: bigint, h: bigint, p: bigint): { x: bigint | null; ops: number } {
  const state = createDiscreteLog(g, h, p);
  while (advanceDiscreteLog(state, 1 << 16));
  return { x: state.x, ops: state.ops };
}

// ---------------------------------------------------------------------------
// Textbook RSA
// ---------------------------------------------------------------------------

export interface RsaKey {
  p: bigint;
  q: bigint;
  /** The public modulus pq. */
  n: bigint;
  /** (p − 1)(q − 1). */
  phi: bigint;
  /** The public exponent. */
  e: bigint;
  /** The private exponent: e·d ≡ 1 (mod phi). */
  d: bigint;
}

/** The private exponent from the two primes, with Euclid's working; null when e shares a factor with (p − 1)(q − 1). */
export function privateExponent(e: bigint, p: bigint, q: bigint): { d: bigint; phi: bigint; steps: EuclidStep[] } | null {
  const phi = (p - ONE) * (q - ONE);
  const { g, t, steps } = extendedEuclid(phi, e);
  return g === ONE ? { d: mod(t, phi), phi, steps } : null;
}

/**
 * A textbook RSA key from two random primes of `digits` digits each. Primes
 * are redrawn until e is coprime to (p − 1)(q − 1), as real key generators do.
 */
export function generateRsaKey(digits: number, rng: () => number, e: bigint = BigInt(17)): RsaKey {
  for (;;) {
    const { p, q, n } = randomSemiprime(digits, rng);
    const secret = privateExponent(e, p, q);
    if (secret && e < secret.phi) return { p, q, n, phi: secret.phi, e, d: secret.d };
  }
}

export const rsaEncrypt = (m: bigint, key: Pick<RsaKey, 'e' | 'n'>): bigint => modPow(m, key.e, key.n);
export const rsaDecrypt = (c: bigint, key: Pick<RsaKey, 'd' | 'n'>): bigint => modPow(c, key.d, key.n);

/** How many bytes fit in one block: the most whose every value is below n. */
export function blockBytes(n: bigint): number {
  let bytes = 0;
  for (let limit = BigInt(256); limit <= n; limit *= BigInt(256)) bytes++;
  return bytes;
}

/**
 * A message as numbers below n: its characters as bytes (anything outside
 * printable ASCII becomes "?"), packed base 256 into blocks of blockBytes(n).
 */
export function encodeMessage(text: string, n: bigint): bigint[] {
  const size = blockBytes(n);
  if (size < 1) throw new Error('The modulus must exceed 256 to hold a character.');
  const bytes = text.split('').map((ch) => {
    const code = ch.charCodeAt(0);
    return code >= 32 && code < 127 ? code : 63;
  });
  const blocks: bigint[] = [];
  for (let i = 0; i < bytes.length; i += size) {
    let value = ZERO;
    for (const byte of bytes.slice(i, i + size)) value = value * BigInt(256) + BigInt(byte);
    blocks.push(value);
  }
  return blocks;
}

/** The inverse of encodeMessage. */
export function decodeMessage(blocks: readonly bigint[]): string {
  let text = '';
  for (const block of blocks) {
    let part = '';
    for (let value = block; value > ZERO; value /= BigInt(256)) part = String.fromCharCode(Number(value % BigInt(256))) + part;
    text += part;
  }
  return text;
}

// ---------------------------------------------------------------------------
// Factoring with an oracle
// ---------------------------------------------------------------------------

/** A black box for the NP question "does n have a factor f with 1 < f < k?", which counts its calls. */
export interface FactorOracle {
  ask: (k: bigint) => boolean;
  calls: () => number;
}

/**
 * The oracle. Nothing fast is known that answers this question, so the box
 * here works it out the slow way, by factoring n once; the caller sees only
 * yes or no.
 */
export function makeFactorOracle(n: bigint): FactorOracle {
  let smallest: bigint | null | undefined;
  let calls = 0;
  return {
    ask: (k) => {
      calls++;
      if (smallest === undefined) smallest = isPrime(n) || n < BigInt(4) ? null : primeFactors(n)[0];
      return smallest !== null && smallest < k;
    },
    calls: () => calls,
  };
}

export interface OracleQuestion {
  /** The question asked: is there a factor below k? */
  k: bigint;
  answer: boolean;
  /** After the answer, the smallest factor is known to lie in [low, high]. */
  low: bigint;
  high: bigint;
}

/**
 * The smallest prime factor of n by binary search on the oracle: one question
 * to learn that n is composite, then halve the range each time. At most
 * ⌈log₂ n⌉ + 1 questions. Returns null for a prime.
 */
export function smallestFactorByOracle(n: bigint, oracle: FactorOracle): { factor: bigint | null; questions: OracleQuestion[] } {
  const questions: OracleQuestion[] = [];
  let low = TWO;
  let high = n - ONE;
  const composite = oracle.ask(n);
  questions.push({ k: n, answer: composite, low, high });
  if (!composite) return { factor: null, questions };
  while (low < high) {
    const middle = (low + high) / TWO;
    const answer = oracle.ask(middle + ONE);
    if (answer) high = middle;
    else low = middle + ONE;
    questions.push({ k: middle + ONE, answer, low, high });
  }
  return { factor: low, questions };
}

// ---------------------------------------------------------------------------
// Impagliazzo's five worlds
// ---------------------------------------------------------------------------

export type WorldId = 'algorithmica' | 'heuristica' | 'pessiland' | 'minicrypt' | 'cryptomania';

export type CapabilityId =
  | 'fast-every'
  | 'fast-typical'
  | 'hard-puzzles'
  | 'puzzles-with-answers'
  | 'private-key'
  | 'signatures'
  | 'key-exchange'
  | 'commerce';

export interface Capability {
  id: CapabilityId;
  name: string;
  kind: 'algorithmic' | 'cryptographic';
}

export const CAPABILITIES: readonly Capability[] = [
  { id: 'fast-every', name: 'Fast SAT on every instance', kind: 'algorithmic' },
  { id: 'fast-typical', name: 'Fast SAT on typical instances', kind: 'algorithmic' },
  { id: 'hard-puzzles', name: 'Hard puzzles you can generate', kind: 'cryptographic' },
  { id: 'puzzles-with-answers', name: 'Hard puzzles generated with the answer', kind: 'cryptographic' },
  { id: 'private-key', name: 'Private-key encryption', kind: 'cryptographic' },
  { id: 'signatures', name: 'Digital signatures', kind: 'cryptographic' },
  { id: 'key-exchange', name: 'Key exchange between strangers', kind: 'cryptographic' },
  { id: 'commerce', name: 'Secure online commerce', kind: 'cryptographic' },
];

/** The four questions that separate the worlds, in order; world i answers "yes" to the first i of them. */
export const WORLD_QUESTIONS: readonly string[] = [
  'Are some NP problems hard in the worst case?',
  'Are some NP problems hard on average, on instances that can be generated?',
  'Do one-way functions exist?',
  'Does public-key cryptography exist?',
];

export interface World {
  id: WorldId;
  name: string;
  /** What is true there, in a line. */
  premise: string;
  description: string;
  has: Record<CapabilityId, boolean>;
  reasons: Record<CapabilityId, string>;
  /** A result that would show this is our world. */
  ruledInBy: string;
  /** A result that would show it is not. */
  ruledOutBy: string;
}

const board = (...lit: CapabilityId[]): Record<CapabilityId, boolean> => {
  const has = {} as Record<CapabilityId, boolean>;
  for (const capability of CAPABILITIES) has[capability.id] = lit.includes(capability.id);
  return has;
};

/** The worlds in Impagliazzo's order: each answers "yes" to one more of WORLD_QUESTIONS than the one before. */
export const WORLDS: readonly World[] = [
  {
    id: 'algorithmica',
    name: 'Algorithmica',
    premise: 'P = NP, or NP problems can otherwise be solved efficiently.',
    description:
      'Finding is as easy as checking. Optimisation, theorem proving and learning are transformed, and cryptography as we know it is impossible.',
    has: board('fast-every', 'fast-typical'),
    reasons: {
      'fast-every': 'This is the definition of the world: an efficient algorithm for an NP-complete problem.',
      'fast-typical': 'An algorithm that is fast on every instance is fast on typical ones.',
      'hard-puzzles': 'No puzzle with a checkable answer is hard: finding the answer is a problem in NP.',
      'puzzles-with-answers': 'Inverting any efficiently computable function is an NP search problem, so no function is one-way.',
      'private-key': 'Guess the key, check it against some known plaintext: an NP problem. Only the one-time pad, with a key as long as the message, survives.',
      signatures: 'Finding a signature that the public checker accepts is an NP search problem.',
      'key-exchange': 'An eavesdropper can compute the shared secret from the public conversation.',
      commerce: 'Without key exchange or signatures, strangers have nothing to build a secure channel from.',
    },
    ruledInBy: 'An efficient algorithm for an NP-complete problem such as SAT.',
    ruledOutBy: 'A proof that P ≠ NP, strengthened to show that coin-flipping algorithms do not help either.',
  },
  {
    id: 'heuristica',
    name: 'Heuristica',
    premise: 'NP problems are hard in the worst case, but easy on average for every distribution that can be sampled efficiently.',
    description:
      'Hard instances exist, but finding one takes as long as solving it, so nobody could ever produce one to stump anyone.',
    has: board('fast-typical'),
    reasons: {
      'fast-every': 'Some instances defeat every efficient algorithm, though nobody can find them efficiently.',
      'fast-typical': 'This is the definition of the world: every instance anyone can generate is solved quickly.',
      'hard-puzzles': 'Any efficient way of making puzzles is a samplable distribution, and those are all easy on average.',
      'puzzles-with-answers': 'There are not even hard puzzles to generate, let alone ones that come with their answers.',
      'private-key': 'Keys are generated by an efficient procedure, so recovering them is an average-case NP problem, and easy.',
      signatures: 'Forging a signature under a typical key is an average-case NP problem, and easy.',
      'key-exchange': 'The eavesdropper faces a typical instance, and typical instances are easy.',
      commerce: 'Nothing cryptographic can be built on problems that are easy whenever they arise.',
    },
    ruledInBy: 'A proof that P ≠ NP together with an algorithm that solves NP problems quickly on every samplable distribution.',
    ruledOutBy: 'An efficient algorithm for SAT, or an NP problem proved hard on average.',
  },
  {
    id: 'pessiland',
    name: 'Pessiland',
    premise: 'NP problems are hard on average, yet one-way functions do not exist.',
    description:
      'The worst of both: no general fast algorithms, and no cryptography. Hard puzzles are easy to make, but never together with their solutions.',
    has: board('hard-puzzles'),
    reasons: {
      'fast-every': 'Hard instances exist.',
      'fast-typical': 'Hard instances are common: a simple random procedure produces them.',
      'hard-puzzles': 'This is the definition of the world: some samplable distribution of NP instances is hard on average.',
      'puzzles-with-answers': 'A way to generate hard puzzles with their answers is a one-way function, and here there are none.',
      'private-key': 'Private-key encryption with short keys needs a one-way function.',
      signatures: 'A signature scheme yields a one-way function: key generation, read from the secret key to the public one.',
      'key-exchange': 'Key exchange needs at least a one-way function.',
      commerce: 'There is hardness everywhere and no way to put it to use.',
    },
    ruledInBy: 'A proof that some NP problem is hard on average together with a way to invert every efficiently computable function.',
    ruledOutBy: 'A proof that a one-way function exists, or fast average-case algorithms for all of NP.',
  },
  {
    id: 'minicrypt',
    name: 'Minicrypt',
    premise: 'One-way functions exist, but public-key cryptography does not.',
    description:
      'Private-key encryption, signatures and pseudorandomness all work. Two strangers still cannot agree on a secret over a public channel.',
    has: board('hard-puzzles', 'puzzles-with-answers', 'private-key', 'signatures'),
    reasons: {
      'fast-every': 'One-way functions exist, so P ≠ NP.',
      'fast-typical': 'Inverting a one-way function on a random output is a hard typical instance.',
      'hard-puzzles': 'Apply the one-way function to a random input and publish the result.',
      'puzzles-with-answers': 'This is the definition of the world: the input you started from is the answer.',
      'private-key': 'One-way functions give pseudorandom generators, and those give encryption with short shared keys.',
      signatures: 'Signatures can be built from any one-way function.',
      'key-exchange': 'This is the definition of the world: every protocol between strangers can be broken by an eavesdropper.',
      commerce: 'Buying from a shop you have never met needs a shared secret to start from, and there is no way to make one in public.',
    },
    ruledInBy: 'A proof that a one-way function exists together with an attack on every possible key-exchange protocol.',
    ruledOutBy: 'A proof that some key-exchange protocol is secure, or a way to invert every efficiently computable function.',
  },
  {
    id: 'cryptomania',
    name: 'Cryptomania',
    premise: 'Public-key cryptography exists.',
    description:
      'Strangers can agree on a secret in public. This is the world most people assume we live in, and the one the internet is built for.',
    has: board('hard-puzzles', 'puzzles-with-answers', 'private-key', 'signatures', 'key-exchange', 'commerce'),
    reasons: {
      'fast-every': 'Public-key cryptography gives one-way functions, so P ≠ NP.',
      'fast-typical': 'Breaking a randomly generated key is a hard typical instance.',
      'hard-puzzles': 'A public key is a hard puzzle.',
      'puzzles-with-answers': 'Key generation produces the puzzle and its answer together.',
      'private-key': 'Everything available in Minicrypt is available here.',
      signatures: 'Everything available in Minicrypt is available here.',
      'key-exchange': 'This is the definition of the world.',
      commerce: 'Exchange a key with the shop, check its signature, encrypt the rest: the padlock in the browser.',
    },
    ruledInBy: 'A proof that some key-exchange protocol or public-key encryption scheme is secure.',
    ruledOutBy: 'An efficient attack on every public-key scheme, for instance an efficient algorithm for SAT.',
  },
];

/** The world most researchers would bet we live in. A belief, not a theorem. */
export const CONSENSUS_WORLD: WorldId = 'cryptomania';

// ---- Worst case against average case, measured ----------------------------

/** Clauses per variable at which random 3-SAT flips from almost always satisfiable to almost never (an empirical value). */
export const THREE_SAT_THRESHOLD = 4.26;

export interface SatEffort {
  ratio: number;
  seed: number;
  satisfiable: boolean;
  /** Branching decisions DPLL made. */
  nodes: number;
  /** True when the search was cut off at the node budget. */
  aborted: boolean;
}

/** Solve one random 3-SAT instance with n variables and round(ratio · n) clauses by DPLL, and report the effort. */
export function satEffort(n: number, ratio: number, seed: number, maxNodes = 20000): SatEffort {
  const formula = randomKCnf(n, Math.round(ratio * n), 3, mulberry32(seed));
  const result = dpll(formula, { maxNodes });
  return { ratio, seed, satisfiable: result.satisfiable, nodes: result.nodes, aborted: result.aborted };
}

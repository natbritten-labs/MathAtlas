
const ZERO = BigInt(0);
const ONE = BigInt(1);
const TWO = BigInt(2);
/**
 * Patterns that hold for many cases and then fail. Each pattern is a claim about every n in some
 * range, tested case by case. Everything is computed, with BigInt wherever the numbers outgrow
 * 2⁵³:
 *
 *  - Euler (1772): n² + n + 41 is prime for n = 0, 1, …, 39, and 40² + 40 + 41 = 41².
 *  - Fermat (letter to Frenicle, 1640): 2^(2ⁿ) + 1 is always prime. Euler (1732) found
 *    641 × 6700417 = 2³² + 1. Compositeness here is shown by Pépin’s test (1877), which proves a
 *    Fermat number composite without finding a factor.
 *  - “2ᵖ − 1 is prime whenever p is prime” fails at p = 11: 2047 = 23 × 89. Tested by the
 *    Lucas–Lehmer test.
 *  - gcd(n¹⁷ + 9, (n + 1)¹⁷ + 9) = 1: true for every n below
 *    8424432925592889329288197322308900672459420460792433, where the gcd is a 52-digit prime.
 *    Source: OEIS A010034 (Ilan Vardi and Stan Wagon); P. E. Frenkel and J. Pelikán, “On the
 *    greatest common divisor of the value of two polynomials”, Amer. Math. Monthly 124 (2017)
 *    446–450, arXiv:1608.07936. The value at that n is recomputed here.
 */

export type PatternId = 'euler' | 'fermat' | 'mersenne' | 'gcd';

export interface PatternCase {
  /** The case: n, or the prime p for the Mersenne pattern. */
  n: number;
  holds: boolean;
  /** What was computed, e.g. "1681 = 41 × 41" or "prime". */
  detail: string;
}

export interface PatternInfo {
  id: PatternId;
  label: string;
  /** The claim, in words. */
  claim: string;
  /** The largest number of cases the demo checks at once. */
  maxCases: number;
}

export const PATTERNS: PatternInfo[] = [
  { id: 'euler', label: 'n² + n + 41 is prime', claim: 'n² + n + 41 is prime for every n ≥ 0', maxCases: 2000 },
  { id: 'fermat', label: '2^(2ⁿ) + 1 is prime', claim: '2^(2ⁿ) + 1 is prime for every n ≥ 0', maxCases: 12 },
  { id: 'mersenne', label: '2ᵖ − 1 is prime for prime p', claim: '2ᵖ − 1 is prime for every prime p', maxCases: 60 },
  { id: 'gcd', label: 'gcd(n¹⁷ + 9, (n+1)¹⁷ + 9) = 1', claim: 'n¹⁷ + 9 and (n + 1)¹⁷ + 9 have no common factor, for every n ≥ 1', maxCases: 3000 },
];

/** The first n at which gcd(n¹⁷ + 9, (n + 1)¹⁷ + 9) > 1 (OEIS A010034). */
export const GCD_FIRST_FAILURE = BigInt('8424432925592889329288197322308900672459420460792433');

/** The smallest prime factor of n ≥ 2 by trial division (n below 2⁵³). */
function smallestFactor(n: number): number {
  if (n % 2 === 0) return 2;
  if (n % 3 === 0) return 3;
  for (let d = 5; d * d <= n; d += 6) {
    if (n % d === 0) return d;
    if (n % (d + 2) === 0) return d + 2;
  }
  return n;
}

function isPrime(n: number): boolean {
  return Number.isInteger(n) && n >= 2 && smallestFactor(n) === n;
}

/** Prime factors with repetition, smallest first (n below 2⁵³). */
export function factorise(n: number): number[] {
  const out: number[] = [];
  let m = n;
  while (m > 1) {
    const p = smallestFactor(m);
    out.push(p);
    m /= p;
  }
  return out;
}

function modPow(base: bigint, exp: bigint, mod: bigint): bigint {
  let result = ONE;
  let b = ((base % mod) + mod) % mod;
  let e = exp;
  while (e > ZERO) {
    if (e & ONE) result = (result * b) % mod;
    b = (b * b) % mod;
    e >>= ONE;
  }
  return result;
}

function gcdBig(a: bigint, b: bigint): bigint {
  let x = a < ZERO ? -a : a;
  let y = b < ZERO ? -b : b;
  while (y) [x, y] = [y, x % y];
  return x;
}

const MR_BASES = [TWO, BigInt(3), BigInt(5), BigInt(7), BigInt(11), BigInt(13), BigInt(17), BigInt(19), BigInt(23), BigInt(29), BigInt(31), BigInt(37), BigInt(41), BigInt(43), BigInt(47), BigInt(53), BigInt(59), BigInt(61), BigInt(67), BigInt(71)];

/**
 * Miller–Rabin with the first 20 primes as bases. Deterministic below 3.3 × 10²⁴; above that a
 * “true” means a probable prime, which callers must say.
 */
export function isProbablePrime(n: bigint): boolean {
  if (n < TWO) return false;
  for (const p of MR_BASES) {
    if (n === p) return true;
    if (n % p === ZERO) return false;
  }
  let d = n - ONE;
  let s = 0;
  while ((d & ONE) === ZERO) {
    d >>= ONE;
    s++;
  }
  outer: for (const a of MR_BASES) {
    let x = modPow(a, d, n);
    if (x === ONE || x === n - ONE) continue;
    for (let r = 1; r < s; r++) {
      x = (x * x) % n;
      if (x === n - ONE) continue outer;
    }
    return false;
  }
  return true;
}

/** The number of decimal digits of a positive BigInt. */
const digitCount = (n: bigint) => n.toString().length;

/** A factorisation written out, e.g. "41 × 41". */
const product = (factors: (number | bigint)[]) => factors.map(String).join(' × ');

/** Euler’s polynomial n² + n + 41. */
const eulerValue = (n: number) => n * n + n + 41;

/** 2^(2ⁿ) + 1. */
export const fermatNumber = (n: number) => (ONE << (ONE << BigInt(n))) + ONE;

/** Pépin’s test: for n ≥ 1, Fₙ is prime exactly when 3^((Fₙ − 1)/2) ≡ −1 (mod Fₙ). */
export function pepin(n: number): boolean {
  if (n === 0) return true; // F₀ = 3
  const f = fermatNumber(n);
  return modPow(BigInt(3), (f - ONE) / TWO, f) === f - ONE;
}

/** The Lucas–Lehmer test: for an odd prime p, 2ᵖ − 1 is prime exactly when s_(p−2) ≡ 0. */
export function lucasLehmer(p: number): boolean {
  if (p === 2) return true;
  const m = (ONE << BigInt(p)) - ONE;
  let s = BigInt(4);
  for (let k = 0; k < p - 2; k++) s = (s * s - TWO) % m;
  return s === ZERO;
}

/**
 * The smallest factor of n of the form k·step + 1 (k ≥ 1) up to `limit`, by trial division, or
 * null. Every prime factor of 2ᵖ − 1 has the form 2kp + 1, and every prime factor of a Fermat
 * number Fₙ (n ≥ 2) the form k·2ⁿ⁺² + 1, so only those candidates need trying.
 */
function smallFactorBig(n: bigint, step: number, limit: number): bigint | null {
  for (let d = step + 1; d <= limit; d += step) {
    const b = BigInt(d);
    if (b * b > n) return null;
    if (n % b === ZERO) return b;
  }
  return null;
}

/** The first `count` primes. */
function firstPrimes(count: number): number[] {
  const out: number[] = [];
  for (let n = 2; out.length < count; n++) if (isPrime(n)) out.push(n);
  return out;
}

/** f(n) = n¹⁷ + 9. */
const gcdPoly = (n: bigint) => n ** BigInt(17) + BigInt(9);

/** gcd(n¹⁷ + 9, (n + 1)¹⁷ + 9). */
export const gcdPattern = (n: bigint) => gcdBig(gcdPoly(n), gcdPoly(n + ONE));

function eulerCase(n: number): PatternCase {
  const v = eulerValue(n);
  const factors = factorise(v);
  return factors.length === 1 ? { n, holds: true, detail: `${v} is prime` } : { n, holds: false, detail: `${v} = ${product(factors)}` };
}

function fermatCase(n: number): PatternCase {
  const f = fermatNumber(n);
  const prime = pepin(n);
  if (prime) return { n, holds: true, detail: n <= 4 ? `${f} is prime` : `prime (Pépin’s test)` };
  const factor = smallFactorBig(f, 2 ** (n + 2), 300_000);
  const size = `${digitCount(f)} digits`;
  return {
    n,
    holds: false,
    detail: factor
      ? `${n <= 6 ? f : size} = ${factor} × ${n <= 6 ? f / factor : '…'}`
      : `${size}, composite by Pépin’s test, with no factor below 300,000`,
  };
}

function mersenneCase(p: number): PatternCase {
  const m = (ONE << BigInt(p)) - ONE;
  const prime = lucasLehmer(p);
  const shown = p <= 61 ? String(m) : `${digitCount(m)}-digit number`;
  if (prime) return { n: p, holds: true, detail: `${shown} is prime (Lucas–Lehmer)` };
  const factor = smallFactorBig(m, 2 * p, 10_000_000);
  return {
    n: p,
    holds: false,
    detail: factor ? `${shown} = ${factor} × ${p <= 61 ? m / factor : '…'}` : `${shown} is composite (Lucas–Lehmer)`,
  };
}

function gcdCase(n: bigint): PatternCase {
  const g = gcdPattern(n);
  return { n: Number(n), holds: g === ONE, detail: g === ONE ? 'gcd = 1' : `gcd = ${g}` };
}

/**
 * The first `count` cases of a pattern, capped at the pattern’s maxCases. Euler’s and the gcd
 * pattern start at n = 0 and n = 1; Fermat’s at n = 0; Mersenne’s runs over the primes.
 */
export function checkPattern(id: PatternId, count: number): PatternCase[] {
  const info = PATTERNS.find((p) => p.id === id)!;
  const k = Math.max(1, Math.min(info.maxCases, Math.floor(Number.isFinite(count) ? count : 1)));
  switch (id) {
    case 'euler':
      return Array.from({ length: k }, (_, n) => eulerCase(n));
    case 'fermat':
      return Array.from({ length: k }, (_, n) => fermatCase(n));
    case 'mersenne':
      return firstPrimes(k).map(mersenneCase);
    case 'gcd':
      return Array.from({ length: k }, (_, i) => gcdCase(BigInt(i + 1)));
  }
}

/** The case of the gcd pattern at its first failure, computed live. */
export function gcdAtFirstFailure(): { gcd: bigint; probablePrime: boolean; atPrevious: bigint } {
  const gcd = gcdPattern(GCD_FIRST_FAILURE);
  return { gcd, probablePrime: isProbablePrime(gcd), atPrevious: gcdPattern(GCD_FIRST_FAILURE - ONE) };
}

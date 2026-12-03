/**
 * Number theory on BigInt: the arithmetic under Diffie–Hellman, RSA, elliptic curves and factoring.
 *
 * Everything is exact. The repo targets ES2017, so there are no BigInt literals: constants are
 * written BigInt(2). Functions that can fail (an inverse that does not exist, a square root of a
 * non-residue) return null rather than throwing.
 */

import { randomBelow, randomBits, type Rng } from './random';

const ZERO = BigInt(0);
const ONE = BigInt(1);
const TWO = BigInt(2);

/** The least non-negative residue of a mod m (m > 0). */
export function mod(a: bigint, m: bigint): bigint {
  const r = a % m;
  return r < ZERO ? r + m : r;
}

function abs(a: bigint): bigint {
  return a < ZERO ? -a : a;
}

export function gcd(a: bigint, b: bigint): bigint {
  a = abs(a);
  b = abs(b);
  while (b !== ZERO) [a, b] = [b, a % b];
  return a;
}

/** Extended Euclid: [g, x, y] with ax + by = g = gcd(a, b). */
export function egcd(a: bigint, b: bigint): [bigint, bigint, bigint] {
  let [oldR, r] = [a, b];
  let [oldS, s] = [ONE, ZERO];
  let [oldT, t] = [ZERO, ONE];
  while (r !== ZERO) {
    const q = oldR / r;
    [oldR, r] = [r, oldR - q * r];
    [oldS, s] = [s, oldS - q * s];
    [oldT, t] = [t, oldT - q * t];
  }
  if (oldR < ZERO) return [-oldR, -oldS, -oldT];
  return [oldR, oldS, oldT];
}

/** a⁻¹ mod m, or null when gcd(a, m) ≠ 1. */
export function modInv(a: bigint, m: bigint): bigint | null {
  const [g, x] = egcd(mod(a, m), m);
  if (g !== ONE) return null;
  return mod(x, m);
}

/** bᵉ mod m by square-and-multiply (e ≥ 0, m ≥ 1). */
export function modPow(b: bigint, e: bigint, m: bigint): bigint {
  if (m === ONE) return ZERO;
  let result = ONE;
  b = mod(b, m);
  while (e > ZERO) {
    if (e & ONE) result = (result * b) % m;
    e >>= ONE;
    b = (b * b) % m;
  }
  return result;
}

/** Number of bits in |n| (0 for 0). */
export function bitLength(n: bigint): number {
  return n === ZERO ? 0 : abs(n).toString(2).length;
}

/** ⌊√n⌋ for n ≥ 0 (Newton's method). */
export function isqrt(n: bigint): bigint {
  if (n < ZERO) throw new RangeError('isqrt of a negative number');
  if (n < TWO) return n;
  let x = ONE << BigInt(Math.ceil(bitLength(n) / 2));
  for (;;) {
    const y = (x + n / x) >> ONE;
    if (y >= x) return x;
    x = y;
  }
}

/** True when n is a perfect square. */
export function isSquare(n: bigint): boolean {
  if (n < ZERO) return false;
  const r = isqrt(n);
  return r * r === n;
}

/** ⌊n^(1/k)⌋ for n ≥ 0, k ≥ 1 (binary search). */
export function iroot(n: bigint, k: number): bigint {
  if (n < ZERO) throw new RangeError('iroot of a negative number');
  if (k === 1 || n < TWO) return n;
  const K = BigInt(k);
  let lo = ZERO;
  let hi = ONE << BigInt(Math.ceil(bitLength(n) / k) + 1);
  while (lo < hi) {
    const mid = (lo + hi + ONE) >> ONE;
    if (mid ** K <= n) lo = mid;
    else hi = mid - ONE;
  }
  return lo;
}

const SMALL_PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];

/**
 * Miller–Rabin with the first twelve primes as bases, which is a proof of primality for
 * n < 3.3 × 10²⁴ (Sorenson and Webster 2015), plus `extraRounds` random bases above that, where the
 * answer is "probably prime" with error below 4^(−rounds).
 */
export function isProbablePrime(n: bigint, rng?: Rng, extraRounds = 16): boolean {
  if (n < TWO) return false;
  for (const p of SMALL_PRIMES) {
    const P = BigInt(p);
    if (n === P) return true;
    if (n % P === ZERO) return false;
  }
  let d = n - ONE;
  let s = 0;
  while ((d & ONE) === ZERO) {
    d >>= ONE;
    s++;
  }
  const witness = (a: bigint): boolean => {
    let x = modPow(a, d, n);
    if (x === ONE || x === n - ONE) return false;
    for (let i = 1; i < s; i++) {
      x = (x * x) % n;
      if (x === n - ONE) return false;
    }
    return true;
  };
  for (const p of SMALL_PRIMES.slice(0, 12)) if (witness(BigInt(p))) return false;
  if (n < BigInt('3317044064679887385961981')) return true;
  if (rng) for (let i = 0; i < extraRounds; i++) if (witness(TWO + randomBelow(rng, n - BigInt(3)))) return false;
  return true;
}

/** The least prime ≥ n. */
export function nextPrime(n: bigint): bigint {
  let c = n < TWO ? TWO : n;
  if (c > TWO && (c & ONE) === ZERO) c += ONE;
  while (!isProbablePrime(c)) c += c === TWO ? ONE : TWO;
  return c;
}

/** A random prime with exactly `bits` bits (bits ≥ 2). */
export function randomPrime(rng: Rng, bits: number): bigint {
  if (bits < 2) throw new RangeError('a prime needs at least 2 bits');
  if (bits === 2) return rng() < 0.5 ? TWO : BigInt(3);
  for (;;) {
    const c = randomBits(rng, bits) | ONE;
    if (isProbablePrime(c, rng)) return c;
  }
}

/** The prime factorisation of a small n (trial division; n < 2⁵³ in practice), as [prime, exponent] pairs. */
export function factorSmall(n: bigint): [bigint, number][] {
  const out: [bigint, number][] = [];
  let m = abs(n);
  for (let p = TWO; p * p <= m; p += p === TWO ? ONE : TWO) {
    if (m % p === ZERO) {
      let e = 0;
      while (m % p === ZERO) {
        m /= p;
        e++;
      }
      out.push([p, e]);
    }
  }
  if (m > ONE) out.push([m, 1]);
  return out;
}

/** Chinese remainder theorem: x with x ≡ rᵢ (mod mᵢ) for pairwise coprime moduli, in [0, ∏mᵢ); null if not coprime. */
export function crt(residues: readonly bigint[], moduli: readonly bigint[]): bigint | null {
  let x = ZERO;
  let M = ONE;
  for (let i = 0; i < residues.length; i++) {
    const m = moduli[i];
    const inv = modInv(M, m);
    if (inv === null) return null;
    const t = mod((residues[i] - x) * inv, m);
    x += M * t;
    M *= m;
  }
  return mod(x, M);
}

/** The Legendre symbol (a/p) for an odd prime p: 1, −1 or 0. */
export function legendre(a: bigint, p: bigint): number {
  const r = modPow(mod(a, p), (p - ONE) / TWO, p);
  if (r === ZERO) return 0;
  return r === ONE ? 1 : -1;
}

/** A square root of a mod an odd prime p (Tonelli–Shanks), or null when a is not a square. */
export function sqrtMod(a: bigint, p: bigint): bigint | null {
  a = mod(a, p);
  if (a === ZERO) return ZERO;
  if (p === TWO) return a;
  if (legendre(a, p) !== 1) return null;
  if (p % BigInt(4) === BigInt(3)) return modPow(a, (p + ONE) / BigInt(4), p);
  let q = p - ONE;
  let s = 0;
  while ((q & ONE) === ZERO) {
    q >>= ONE;
    s++;
  }
  let z = TWO;
  while (legendre(z, p) !== -1) z += ONE;
  let m = s;
  let c = modPow(z, q, p);
  let t = modPow(a, q, p);
  let r = modPow(a, (q + ONE) / TWO, p);
  while (t !== ONE) {
    let i = 0;
    let t2 = t;
    while (t2 !== ONE) {
      t2 = (t2 * t2) % p;
      i++;
    }
    const b = modPow(c, ONE << BigInt(m - i - 1), p);
    m = i;
    c = (b * b) % p;
    t = (t * c) % p;
    r = (r * b) % p;
  }
  return r;
}

/**
 * A big number for display: in full when it has at most `maxDigits` digits, otherwise the first
 * and last digits with the count, as "123456…654321 (617 digits)". Minus signs are written −.
 */
export function formatBig(n: bigint, maxDigits = 40): string {
  const neg = n < ZERO;
  const s = abs(n).toString();
  const body = s.length <= maxDigits ? s : `${s.slice(0, Math.ceil(maxDigits / 2) - 2)}…${s.slice(-(Math.floor(maxDigits / 2) - 2))} (${s.length} digits)`;
  return neg ? `−${body}` : body;
}

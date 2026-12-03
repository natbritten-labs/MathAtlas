/**
 * Elementary arithmetic for the Langlands module: primes, modular powers,
 * Legendre symbols and factorisations.
 *
 * Everything here uses plain doubles, so moduli must stay below 2^26
 * (about 67 million) for products to remain exact. The demos work with
 * primes far smaller than that.
 */

/** Primes up to and including n, by the sieve of Eratosthenes. */
export function primesUpTo(n: number): number[] {
  if (n < 2) return [];
  const composite = new Uint8Array(n + 1);
  const primes: number[] = [];
  for (let i = 2; i <= n; i++) {
    if (composite[i]) continue;
    primes.push(i);
    for (let j = i * i; j <= n; j += i) composite[j] = 1;
  }
  return primes;
}

/** Smallest prime factor of every integer up to n (spf[0] = spf[1] = 0). */
export function smallestPrimeFactors(n: number): Int32Array {
  const spf = new Int32Array(n + 1);
  for (let i = 2; i <= n; i++) {
    if (spf[i] !== 0) continue;
    for (let j = i; j <= n; j += i) if (spf[j] === 0) spf[j] = i;
  }
  return spf;
}

export function isPrime(n: number): boolean {
  if (n < 2 || !Number.isInteger(n)) return false;
  if (n < 4) return true;
  if (n % 2 === 0 || n % 3 === 0) return false;
  for (let d = 5; d * d <= n; d += 6) {
    if (n % d === 0 || n % (d + 2) === 0) return false;
  }
  return true;
}

/** The representative of a modulo m in 0 … m − 1. */
export function mod(a: number, m: number): number {
  const r = a % m;
  // The second branch turns −0 into 0.
  return r < 0 ? r + m : r + 0 === 0 ? 0 : r;
}

export function powmod(base: number, exp: number, m: number): number {
  let result = 1 % m;
  let b = mod(base, m);
  let e = exp;
  while (e > 0) {
    if (e & 1) result = (result * b) % m;
    b = (b * b) % m;
    e = Math.floor(e / 2);
  }
  return result;
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) [x, y] = [y, x % y];
  return x;
}

/** Inverse of a modulo m, or null when gcd(a, m) ≠ 1. */
export function invmod(a: number, m: number): number | null {
  let [r0, r1] = [mod(a, m), m];
  let [s0, s1] = [1, 0];
  while (r1 !== 0) {
    const q = Math.floor(r0 / r1);
    [r0, r1] = [r1, r0 - q * r1];
    [s0, s1] = [s1, s0 - q * s1];
  }
  return r0 === 1 ? mod(s0, m) : null;
}

/** Legendre symbol (a / p) for an odd prime p: 1, −1, or 0 when p divides a. */
export function legendre(a: number, p: number): number {
  const r = mod(a, p);
  if (r === 0) return 0;
  return powmod(r, (p - 1) / 2, p) === 1 ? 1 : -1;
}

/**
 * Table of the quadratic character modulo an odd prime p:
 * chi[a] = 1 for non-zero squares, −1 for non-squares, 0 for a = 0.
 * Building it costs O(p), far cheaper than p separate Legendre symbols.
 */
export function quadraticCharacterTable(p: number): Int8Array {
  const chi = new Int8Array(p).fill(-1);
  chi[0] = 0;
  for (let x = 1; x <= (p - 1) / 2; x++) chi[(x * x) % p] = 1;
  return chi;
}

/** A square root of a modulo the prime p (Tonelli–Shanks), or null if none exists. */
export function sqrtmod(a: number, p: number): number | null {
  const n = mod(a, p);
  if (n === 0) return 0;
  if (p === 2) return n;
  if (legendre(n, p) !== 1) return null;
  if (p % 4 === 3) return powmod(n, (p + 1) / 4, p);
  let q = p - 1;
  let s = 0;
  while (q % 2 === 0) {
    q /= 2;
    s++;
  }
  let z = 2;
  while (legendre(z, p) !== -1) z++;
  let m = s;
  let c = powmod(z, q, p);
  let t = powmod(n, q, p);
  let r = powmod(n, (q + 1) / 2, p);
  while (t !== 1) {
    let i = 0;
    let t2 = t;
    while (t2 !== 1) {
      t2 = (t2 * t2) % p;
      i++;
    }
    const b = powmod(c, 2 ** (m - i - 1), p);
    m = i;
    c = (b * b) % p;
    t = (t * c) % p;
    r = (r * b) % p;
  }
  return r;
}

/** Prime factorisation as [prime, exponent] pairs, smallest prime first. */
export function factorize(n: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  let m = Math.abs(n);
  for (let p = 2; p * p <= m; p += p === 2 ? 1 : 2) {
    if (m % p !== 0) continue;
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

/** Product of the distinct primes dividing n. */
export function radical(n: number): number {
  return factorize(n).reduce((acc, [p]) => acc * p, 1);
}

/** Multiplicative order of a modulo m (a must be a unit). */
export function multiplicativeOrder(a: number, m: number): number {
  if (gcd(a, m) !== 1) throw new Error(`${a} is not a unit modulo ${m}`);
  let x = mod(a, m);
  let k = 1;
  while (x !== 1 % m) {
    x = (x * a) % m;
    k++;
  }
  return k;
}

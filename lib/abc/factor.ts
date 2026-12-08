/**
 * Factoring whole numbers, exactly, in the browser.
 *
 * Small numbers use a smallest-prime-factor table or trial division. Big ones (up to 10^30 or so)
 * use trial division by the primes below 10,000, the Miller–Rabin test, and Brent's version of
 * Pollard's rho method. Rho is given a work budget: if a number has two large prime factors it
 * may run out, and the result then says the factorisation is incomplete instead of guessing.
 */
import { gcd, modPow } from './bigint';

export interface PrimePower {
  p: bigint;
  e: number;
}

export interface Factorisation {
  factors: PrimePower[];
  /** False when a composite cofactor could not be split within the work budget. */
  complete: boolean;
  /** The unsplit composite part (1 when complete). */
  cofactor: bigint;
}

const SMALL_PRIME_LIMIT = 10_000;

/** The primes up to n, by the sieve of Eratosthenes. */
export function primesUpTo(n: number): number[] {
  if (n < 2) return [];
  const composite = new Uint8Array(n + 1);
  const out: number[] = [];
  for (let i = 2; i <= n; i++) {
    if (composite[i]) continue;
    out.push(i);
    for (let j = i * i; j <= n; j += i) composite[j] = 1;
  }
  return out;
}

const SMALL_PRIMES = primesUpTo(SMALL_PRIME_LIMIT);
const SMALL_PRIMES_BIG = SMALL_PRIMES.map(BigInt);
// Deterministic for n < 3.3 × 10^24 (Sorenson and Webster, 2015); beyond that a probable-prime test.
const MR_BASES = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n, 41n, 43n, 47n, 53n, 59n, 61n, 67n, 71n];

export function isProbablePrime(n: bigint): boolean {
  if (n < 2n) return false;
  for (const p of SMALL_PRIMES_BIG.slice(0, 25)) {
    if (n === p) return true;
    if (n % p === 0n) return false;
  }
  let d = n - 1n;
  let s = 0;
  while ((d & 1n) === 0n) {
    d >>= 1n;
    s++;
  }
  outer: for (const a of MR_BASES) {
    if (a % n === 0n) continue;
    let x = modPow(a, d, n);
    if (x === 1n || x === n - 1n) continue;
    for (let r = 1; r < s; r++) {
      x = (x * x) % n;
      if (x === n - 1n) continue outer;
    }
    return false;
  }
  return true;
}

export function isPrimeNumber(n: number): boolean {
  if (n < 2 || !Number.isInteger(n)) return false;
  if (n < 4) return true;
  if (n % 2 === 0 || n % 3 === 0) return false;
  for (let i = 5; i * i <= n; i += 6) if (n % i === 0 || n % (i + 2) === 0) return false;
  return true;
}

/** One non-trivial factor of the odd composite n by Brent's rho, or null if the budget runs out. */
function rho(n: bigint, budget: number): bigint | null {
  if (n % 2n === 0n) return 2n;
  for (let c = 1n; c < 20n && budget > 0; c++) {
    let y = 2n;
    let x = 2n;
    let g = 1n;
    let q = 1n;
    let ys = 2n;
    let r = 1;
    const m = 64;
    const f = (v: bigint) => (v * v + c) % n;
    while (g === 1n && budget > 0) {
      x = y;
      for (let i = 0; i < r; i++) y = f(y);
      let k = 0;
      while (k < r && g === 1n) {
        ys = y;
        const steps = Math.min(m, r - k);
        for (let i = 0; i < steps; i++) {
          y = f(y);
          q = (q * (x > y ? x - y : y - x)) % n;
        }
        budget -= steps;
        g = gcd(q, n);
        k += m;
      }
      r *= 2;
    }
    if (g === n) {
      // Backtrack one step at a time.
      do {
        ys = f(ys);
        g = gcd(x > ys ? x - ys : ys - x, n);
      } while (g === 1n);
    }
    if (g !== n && g !== 1n) return g;
  }
  return null;
}

function addFactor(map: Map<bigint, number>, p: bigint, e = 1) {
  map.set(p, (map.get(p) ?? 0) + e);
}

/**
 * Factor |n| (n ≠ 0). `budget` caps the rho iterations spent on each composite cofactor;
 * the default splits any number below about 10^24 in well under a second.
 */
export function factor(n: bigint, budget = 2_000_000): Factorisation {
  if (n < 0n) n = -n;
  if (n === 0n) throw new RangeError('cannot factor 0');
  const map = new Map<bigint, number>();
  let m = n;
  for (const p of SMALL_PRIMES_BIG) {
    if (p * p > m) break;
    if (m % p === 0n) {
      let e = 0;
      while (m % p === 0n) {
        m /= p;
        e++;
      }
      addFactor(map, p, e);
    }
  }
  let unsplit = 1n;
  const stack: bigint[] = m > 1n ? [m] : [];
  while (stack.length) {
    const x = stack.pop()!;
    if (x === 1n) continue;
    if (x < BigInt(SMALL_PRIME_LIMIT) ** 2n || isProbablePrime(x)) {
      addFactor(map, x);
      continue;
    }
    // A perfect square is common among these numbers and stalls rho, so take square roots first.
    const s = sqrtExact(x);
    if (s !== null) {
      stack.push(s, s);
      continue;
    }
    const d = rho(x, budget);
    if (d === null) {
      unsplit *= x;
      continue;
    }
    stack.push(d, x / d);
  }
  const factors = [...map.entries()].map(([p, e]) => ({ p, e })).sort((u, v) => (u.p < v.p ? -1 : 1));
  return { factors, complete: unsplit === 1n, cofactor: unsplit };
}

function sqrtExact(x: bigint): bigint | null {
  let r = BigInt(Math.floor(Math.sqrt(Number(x))));
  // Newton from the floating guess.
  for (let i = 0; i < 200; i++) {
    const next = (r + x / r) >> 1n;
    if (next === r || next === r + 1n) break;
    r = next;
  }
  while (r * r > x) r -= 1n;
  while ((r + 1n) * (r + 1n) <= x) r += 1n;
  return r * r === x ? r : null;
}

/** Factor a safe integer by trial division, as [prime, exponent] pairs. */
export function factorNumber(n: number): [number, number][] {
  n = Math.abs(Math.round(n));
  const out: [number, number][] = [];
  if (n < 2) return out;
  for (const p of [2, 3]) {
    if (n % p === 0) {
      let e = 0;
      while (n % p === 0) {
        n /= p;
        e++;
      }
      out.push([p, e]);
    }
  }
  for (let p = 5; p * p <= n; p += 6) {
    for (const q of [p, p + 2]) {
      if (n % q === 0) {
        let e = 0;
        while (n % q === 0) {
          n /= q;
          e++;
        }
        out.push([q, e]);
      }
    }
  }
  if (n > 1) out.push([n, 1]);
  return out;
}

/** Multiply out a list of prime powers. */
export function product(factors: readonly PrimePower[]): bigint {
  return factors.reduce((acc, { p, e }) => acc * p ** BigInt(e), 1n);
}

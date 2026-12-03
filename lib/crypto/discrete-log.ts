/**
 * Diffie–Hellman key agreement and the attacks on the discrete logarithm behind it.
 *
 * Everything works in the multiplicative group of integers modulo a prime p. Alice and Bob share
 * A = gᵃ mod p and B = gᵇ mod p in public and both arrive at gᵃᵇ mod p. Eve sees p, g, A and B and
 * has to find a from A (the discrete logarithm). The attacks here are the generic ones:
 *  - brute force: try x = 0, 1, 2, … (about n operations in a group of order n);
 *  - Shanks's baby-step giant-step: about √n operations and √n memory;
 *  - Pohlig–Hellman: when the order n splits into small primes, solve modulo each prime power and
 *    glue the answers with the Chinese remainder theorem, about Σ eᵢ√qᵢ operations.
 *
 * Work is counted in group operations (one multiplication modulo p, plus a table look-up for BSGS).
 * Exponentiations used to move into subgroups cost O(log n) each and are not counted, which is the
 * usual convention: they are negligible beside the square roots.
 *
 * Every function that can fail returns null rather than throwing. The repo targets ES2017, so there
 * are no BigInt literals.
 */

import { bitLength, crt, factorSmall, isProbablePrime, isqrt, modInv, modPow } from './bigint';
import { randomBelow, randomBits, randomInt, type Rng } from './random';

const ZERO = BigInt(0);
const ONE = BigInt(1);
const TWO = BigInt(2);

// ---------------------------------------------------------------------------------------------
// Diffie–Hellman
// ---------------------------------------------------------------------------------------------

export interface DiffieHellman {
  /** Alice's public value gᵃ mod p. */
  A: bigint;
  /** Bob's public value gᵇ mod p. */
  B: bigint;
  /** What Alice computes: Bᵃ mod p. */
  sharedAlice: bigint;
  /** What Bob computes: Aᵇ mod p. */
  sharedBob: bigint;
}

/** One run of the protocol with secrets a and b. */
export function diffieHellman(p: bigint, g: bigint, a: bigint, b: bigint): DiffieHellman {
  const A = modPow(g, a, p);
  const B = modPow(g, b, p);
  return { A, B, sharedAlice: modPow(B, a, p), sharedBob: modPow(A, b, p) };
}

/** Odd primes below 1000, for quick sieving and for building smooth numbers. */
const SIEVE: number[] = (() => {
  const out: number[] = [];
  for (let n = 3; n < 1000; n += 2) {
    let prime = true;
    for (let d = 3; d * d <= n; d += 2) {
      if (n % d === 0) {
        prime = false;
        break;
      }
    }
    if (prime) out.push(n);
  }
  return out;
})();

/** True when n has a factor in the sieve other than itself. */
function hasSmallFactor(n: bigint): boolean {
  for (const s of SIEVE) {
    const S = BigInt(s);
    if (S * S > n) return false;
    if (n % S === ZERO) return true;
  }
  return false;
}

/**
 * A safe prime of exactly `bits` bits: p = 2q + 1 with q prime too (bits ≥ 3). Candidates q are
 * sieved together with 2q + 1 before Miller–Rabin. About 2 ms at 32 bits and 20 ms at 64 bits.
 */
export function safePrime(rng: Rng, bits: number): { p: bigint; q: bigint } {
  if (bits < 3) throw new RangeError('a safe prime needs at least 3 bits');
  for (;;) {
    const q = randomBits(rng, bits - 1) | ONE;
    const p = TWO * q + ONE;
    if (hasSmallFactor(q) || hasSmallFactor(p)) continue;
    if (isProbablePrime(q, rng) && isProbablePrime(p, rng)) return { p, q };
  }
}

/**
 * A generator of the subgroup of prime order q inside (ℤ/pℤ)× for a safe prime p = 2q + 1: the
 * smallest g ≥ 2 that is a square modulo p. The squares are exactly the subgroup of order q, and as
 * q is prime every element of it other than 1 generates all of it. (A primitive root would generate
 * all p − 1 elements, but then gᵃ leaks whether a is even, through its Legendre symbol.)
 */
export function generatorOfSafePrimeGroup(p: bigint): bigint {
  const q = (p - ONE) / TWO;
  for (let g = TWO; g < p; g += ONE) {
    if (modPow(g, q, p) === ONE) return g;
  }
  return ONE;
}

/**
 * The order of g modulo p, given the factorisation of p − 1 as [prime, exponent] pairs: start from
 * p − 1 and divide out each prime while the power stays 1. Null when g ≡ 0 (mod p).
 */
export function elementOrder(g: bigint, p: bigint, factorisationOfPMinus1: readonly [bigint, number][]): bigint | null {
  if (((g % p) + p) % p === ZERO) return null;
  let order = p - ONE;
  for (const [q] of factorisationOfPMinus1) {
    while (order % q === ZERO && modPow(g, order / q, p) === ONE) order /= q;
  }
  return order;
}

/**
 * The smallest primitive root modulo a prime p (an element of order p − 1). Pass the factorisation
 * of p − 1 when it is known; otherwise it is found by trial division, so p should be small.
 */
export function primitiveRoot(p: bigint, factorisationOfPMinus1?: readonly [bigint, number][]): bigint | null {
  if (p === TWO) return ONE;
  if (p < TWO || !isProbablePrime(p)) return null;
  const factors = factorisationOfPMinus1 ?? factorSmall(p - ONE);
  for (let g = TWO; g < p; g += ONE) {
    if (factors.every(([q]) => modPow(g, (p - ONE) / q, p) !== ONE)) return g;
  }
  return null;
}

// ---------------------------------------------------------------------------------------------
// Brute force
// ---------------------------------------------------------------------------------------------

export interface BruteForceSearch {
  /** The exponent being tried next. */
  readonly x: bigint;
  /** gˣ mod p for that exponent. */
  readonly value: bigint;
  /** Exponents tried so far. */
  readonly tries: number;
  /** The logarithm once found. */
  readonly found: bigint | null;
  /** True once found or once `limit` tries have been spent. */
  readonly done: boolean;
  /** Try up to n more exponents; returns true while the search goes on. */
  step(n: number): boolean;
}

/** Eve's simplest attack, one exponent at a time: x = 0, 1, 2, … until gˣ = h, or `limit` tries. */
export function bruteForceLog(g: bigint, h: bigint, p: bigint, limit: number): BruteForceSearch {
  const G = ((g % p) + p) % p;
  const H = ((h % p) + p) % p;
  let x = ZERO;
  let value = p === ONE ? ZERO : ONE;
  let tries = 0;
  let found: bigint | null = null;
  return {
    get x() {
      return x;
    },
    get value() {
      return value;
    },
    get tries() {
      return tries;
    },
    get found() {
      return found;
    },
    get done() {
      return found !== null || tries >= limit;
    },
    step(n: number) {
      for (let k = 0; k < n; k++) {
        if (found !== null || tries >= limit) return false;
        tries++;
        if (value === H) {
          found = x;
          return false;
        }
        value = (value * G) % p;
        x += ONE;
      }
      return found === null && tries < limit;
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Baby-step giant-step
// ---------------------------------------------------------------------------------------------

/** ⌈√n⌉ for n ≥ 0. */
function ceilSqrt(n: bigint): bigint {
  const r = isqrt(n);
  return r * r === n ? r : r + ONE;
}

type BsgsPhase = 'baby' | 'giant' | 'found' | 'failed';

export interface BsgsSearch {
  /** m = ⌈√order⌉: the table size and the stride of a giant step. */
  readonly m: number;
  readonly phase: BsgsPhase;
  /** Baby steps taken: entries gʲ (j < m) stored so far. */
  readonly babySteps: number;
  /** Giant steps taken: values h·g^(−im) looked up so far. */
  readonly giantSteps: number;
  /** babySteps + giantSteps. */
  readonly operations: number;
  /** The value about to be looked up, h·g^(−im) with i = giantSteps. */
  readonly giantValue: bigint;
  /** The logarithm, once found. */
  readonly found: bigint | null;
  /** The table index j and giant step i of the hit, x = im + j. */
  readonly hit: { i: number; j: number } | null;
  /** The first entries of the table, gʲ for j = 0, 1, …, kept for display (at most `keep`). */
  readonly firstEntries: readonly bigint[];
  /** True once found or failed. */
  readonly done: boolean;
  /** Take up to n more steps (baby or giant); returns true while the search goes on. */
  step(n: number): boolean;
}

/**
 * Shanks's baby-step giant-step, one step at a time: store gʲ for j = 0 … m − 1, then look up
 * h, h·g⁻ᵐ, h·g⁻²ᵐ, …; a hit at giant step i and entry j gives x = im + j. `order` is the order of g
 * (or any multiple of it). If no giant step hits, h is not a power of g and the search fails.
 * `keep` limits how many table entries are kept for display. Null when g has no inverse mod p, the
 * order is not positive, or the table would need more than 50 million entries.
 */
export function bsgsSearch(g: bigint, h: bigint, p: bigint, order: bigint, keep = 64): BsgsSearch | null {
  const G = ((g % p) + p) % p;
  const H = ((h % p) + p) % p;
  const gInv = modInv(G, p);
  if (gInv === null || order < ONE) return null;
  const mBig = ceilSqrt(order);
  if (mBig > BigInt(50_000_000)) return null;
  const m = Number(mBig);
  // Below 2⁵³ the residues are exact as numbers, which halves the table's memory.
  const small = p < BigInt(9007199254740992);
  const key = (v: bigint): number | string => (small ? Number(v) : v.toString());
  const table = new Map<number | string, number>();
  const first: bigint[] = [];
  const stride = modPow(gInv, mBig, p);
  let baby = ONE % p;
  let babySteps = 0;
  let giantSteps = 0;
  let giant = H;
  let phase: BsgsPhase = 'baby';
  let found: bigint | null = null;
  let hit: { i: number; j: number } | null = null;
  return {
    m,
    get phase() {
      return phase;
    },
    get babySteps() {
      return babySteps;
    },
    get giantSteps() {
      return giantSteps;
    },
    get operations() {
      return babySteps + giantSteps;
    },
    get giantValue() {
      return giant;
    },
    get found() {
      return found;
    },
    get hit() {
      return hit;
    },
    firstEntries: first,
    get done() {
      return phase === 'found' || phase === 'failed';
    },
    step(n: number) {
      for (let k = 0; k < n; k++) {
        if (phase === 'baby') {
          const kk = key(baby);
          if (!table.has(kk)) table.set(kk, babySteps);
          if (first.length < keep) first.push(baby);
          babySteps++;
          baby = (baby * G) % p;
          if (babySteps >= m) phase = 'giant';
        } else if (phase === 'giant') {
          const j = table.get(key(giant));
          giantSteps++;
          if (j !== undefined) {
            const i = giantSteps - 1;
            hit = { i, j };
            found = (BigInt(i) * mBig + BigInt(j)) % order;
            phase = 'found';
            table.clear();
            return false;
          }
          giant = (giant * stride) % p;
          if (giantSteps >= m) {
            phase = 'failed';
            table.clear();
            return false;
          }
        } else return false;
      }
      return true;
    },
  };
}

export interface BsgsResult {
  /** The logarithm in [0, order), or null when h is not a power of g. */
  x: bigint | null;
  m: number;
  tableSize: number;
  giantSteps: number;
  operations: number;
}

/** Baby-step giant-step run to the end: x with gˣ ≡ h (mod p), or null, with the work done. */
export function babyStepGiantStep(g: bigint, h: bigint, p: bigint, order: bigint): BsgsResult | null {
  const search = bsgsSearch(g, h, p, order, 0);
  if (!search) return null;
  while (search.step(1 << 16));
  return {
    x: search.found,
    m: search.m,
    tableSize: search.babySteps,
    giantSteps: search.giantSteps,
    operations: search.operations,
  };
}

// ---------------------------------------------------------------------------------------------
// Pohlig–Hellman
// ---------------------------------------------------------------------------------------------

export interface PrimePowerPart {
  /** The prime qᵢ. */
  q: bigint;
  /** Its exponent eᵢ in the order of g. */
  e: number;
  /** qᵢ^eᵢ. */
  modulus: bigint;
  /** g^(n/qᵢ^eᵢ) and h^(n/qᵢ^eᵢ): the problem moved into the subgroup of order qᵢ^eᵢ. */
  g: bigint;
  h: bigint;
}

/**
 * Split a discrete logarithm into prime-power pieces. `orderFactorisation` is the factorisation of
 * n, the order of g; each piece is the problem moved into the subgroup of order qᵉ by raising g and
 * h to the power n/qᵉ.
 */
export function pohligHellmanParts(g: bigint, h: bigint, p: bigint, orderFactorisation: readonly [bigint, number][]): PrimePowerPart[] {
  const n = orderFactorisation.reduce((acc, [q, e]) => acc * q ** BigInt(e), ONE);
  return orderFactorisation.map(([q, e]) => {
    const modulus = q ** BigInt(e);
    const cofactor = n / modulus;
    return { q, e, modulus, g: modPow(g, cofactor, p), h: modPow(h, cofactor, p) };
  });
}

/**
 * Solve one prime-power piece digit by digit: x = d₀ + d₁q + … + d_(e−1)q^(e−1), each digit by
 * baby-step giant-step in the subgroup of order q. Returns the residue x mod qᵉ and the work, or a
 * null residue when h is not in the subgroup generated by g.
 */
export function solvePrimePower(part: PrimePowerPart, p: bigint): { residue: bigint | null; work: number } {
  const { q, e } = part;
  const gq = modPow(part.g, q ** BigInt(e - 1), p);
  const gInv = modInv(part.g, p);
  if (gInv === null) return { residue: null, work: 0 };
  let x = ZERO;
  let work = 0;
  for (let k = 0; k < e; k++) {
    const shifted = (modPow(gInv, x, p) * part.h) % p;
    const target = modPow(shifted, q ** BigInt(e - 1 - k), p);
    const result = babyStepGiantStep(gq, target, p, q);
    if (!result) return { residue: null, work };
    work += result.operations;
    if (result.x === null) return { residue: null, work };
    x += result.x * q ** BigInt(k);
  }
  return { residue: x, work };
}

export interface PohligHellmanResult {
  /** The logarithm in [0, n), or null when h is not a power of g. */
  x: bigint | null;
  /** n, the order of g. */
  order: bigint;
  parts: (PrimePowerPart & { residue: bigint | null; work: number })[];
  /** Total group operations over all the baby-step giant-step runs. */
  work: number;
}

/**
 * Pohlig–Hellman for a prime p with p − 1 smooth enough to factor by trial division (or pass the
 * factorisation of p − 1). Finds the order n of g, solves modulo each prime power of n and combines
 * the residues by the Chinese remainder theorem. Null when g is 0 mod p; x is null when h is not a
 * power of g.
 */
export function pohligHellman(g: bigint, h: bigint, p: bigint, factorisationOfPMinus1?: readonly [bigint, number][]): PohligHellmanResult | null {
  const factors = factorisationOfPMinus1 ?? factorSmall(p - ONE);
  const order = elementOrder(g, p, factors);
  if (order === null) return null;
  const orderFactors = factors
    .map(([q]): [bigint, number] => {
      let e = 0;
      let r = order;
      while (r % q === ZERO) {
        r /= q;
        e++;
      }
      return [q, e];
    })
    .filter(([, e]) => e > 0);
  const parts = pohligHellmanParts(g, h, p, orderFactors).map((part) => ({ ...part, ...solvePrimePower(part, p) }));
  const work = parts.reduce((acc, part) => acc + part.work, 0);
  if (parts.some((part) => part.residue === null)) return { x: null, order, parts, work };
  const x = order === ONE ? ZERO : crt(parts.map((part) => part.residue as bigint), parts.map((part) => part.modulus));
  const ok = x !== null && modPow(g, x, p) === ((h % p) + p) % p;
  return { x: ok ? x : null, order, parts, work };
}

/**
 * A prime p of exactly `bits` bits with p − 1 = 2 × (primes ≤ maxFactor): multiply random small
 * primes until the product is the right size, add 1 and test. bits ≥ 12, 3 ≤ maxFactor < 1000.
 */
export function smoothPrime(rng: Rng, bits: number, maxFactor: number): { p: bigint; factorisation: [bigint, number][] } {
  if (bits < 12) throw new RangeError('a smooth prime here needs at least 12 bits');
  const pool = SIEVE.filter((s) => s <= maxFactor);
  if (pool.length === 0) throw new RangeError('maxFactor must be at least 3');
  const room = bitLength(BigInt(pool[pool.length - 1]));
  for (;;) {
    const chosen: number[] = [];
    let product = TWO;
    while (bitLength(product) < bits - room) {
      const s = pool[randomInt(rng, pool.length)];
      chosen.push(s);
      product *= BigInt(s);
    }
    const last = pool.filter((s) => bitLength(product * BigInt(s)) === bits);
    if (last.length === 0) continue;
    const s = last[randomInt(rng, last.length)];
    chosen.push(s);
    product *= BigInt(s);
    const p = product + ONE;
    if (!isProbablePrime(p, rng)) continue;
    const counts = new Map<number, number>([[2, 1]]);
    for (const c of chosen) counts.set(c, (counts.get(c) ?? 0) + 1);
    const factorisation = [...counts.entries()].sort((x, y) => x[0] - y[0]).map(([q, e]): [bigint, number] => [BigInt(q), e]);
    return { p, factorisation };
  }
}

// ---------------------------------------------------------------------------------------------
// Cost model
// ---------------------------------------------------------------------------------------------

/**
 * The cost of baby-step giant-step in a group of order n, taken as ⌈√n⌉: the table size, and the
 * expected number of giant steps up to a factor of 2 (the worst case is 2⌈√n⌉ operations).
 */
export function bsgsCost(order: bigint): bigint {
  return order < ONE ? ZERO : ceilSqrt(order);
}

/** The cost of Pohlig–Hellman for an order with factorisation ∏ qᵢ^eᵢ, taken as Σ eᵢ⌈√qᵢ⌉. */
export function pohligHellmanCost(factorisation: readonly [bigint, number][]): bigint {
  return factorisation.reduce((acc, [q, e]) => acc + BigInt(e) * bsgsCost(q), ZERO);
}

/** log₂ n for a positive BigInt of any size, to about 15 significant digits; −∞ for n ≤ 0. */
export function log2Big(n: bigint): number {
  if (n <= ZERO) return -Infinity;
  const bits = bitLength(n);
  if (bits <= 52) return Math.log2(Number(n));
  const shift = bits - 52;
  return Math.log2(Number(n >> BigInt(shift))) + shift;
}

/** A uniformly random exponent in [1, n − 1] (n ≥ 2). */
export function randomExponent(rng: Rng, n: bigint): bigint {
  return n <= TWO ? ONE : ONE + randomBelow(rng, n - ONE);
}

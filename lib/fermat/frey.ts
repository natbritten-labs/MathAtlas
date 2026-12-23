/**
 * The Frey curve y² = x(x − A)(x + B) of a sum A + B = C, with signs allowed so that it can be put in
 * the normal form the proof needs: A ≡ −1 (mod 4) and B divisible by 32. For real sums the conductor
 * comes from Tate's algorithm. For a solution aᵖ + bᵖ = cᵖ, which does not exist, only the pattern of
 * exponents can be followed, and that is all the argument uses.
 */
import { ONE, TWO, ZERO, abs, gcd } from '@/lib/abc/bigint';
import { factor } from '@/lib/abc/factor';
import { freyModel } from '@/lib/abc/frey';
import { globalData, invariants, type LocalData, type Weierstrass } from '@/lib/abc/tate';

export interface FreyReport {
  A: bigint;
  B: bigint;
  C: bigint;
  model: Weierstrass;
  /** 16(ABC)². */
  disc: bigint;
  minimalDiscriminant: bigint;
  conductor: bigint;
  local: LocalData[];
  /** No additive primes: every bad prime divides the conductor exactly once. */
  semistable: boolean;
  normalised: boolean;
}

export const isNormalised = (A: bigint, B: bigint): boolean => ((A % BigInt(4)) + BigInt(4)) % BigInt(4) === BigInt(3) && B % BigInt(32) === ZERO;

/** Null when a term is zero, the pair has a common factor, or a term cannot be factored quickly. */
export function freyReport(A: bigint, B: bigint): FreyReport | null {
  const C = A + B;
  if (A === ZERO || B === ZERO || C === ZERO || gcd(abs(A), abs(B)) !== ONE) return null;
  const primes = [TWO];
  for (const n of [A, B, C]) {
    const f = factor(abs(n), 200_000);
    if (!f.complete) return null;
    primes.push(...f.factors.map((x) => x.p));
  }
  const model = freyModel(A, B);
  const g = globalData(model, primes);
  const local = g.local.filter((L) => L.f > 0);
  return {
    A,
    B,
    C,
    model,
    disc: invariants(model).disc,
    minimalDiscriminant: g.minimalDiscriminant,
    conductor: g.conductor,
    local,
    semistable: local.every((L) => L.f === 1),
    normalised: isNormalised(A, B),
  };
}

/**
 * Rewrite A + B = C as another sum of the same three numbers, up to sign, with the even one second and
 * the first ≡ −1 (mod 4). The curve then has good or multiplicative reduction at 2 as soon as the even
 * number is divisible by 16.
 */
export function normalise(A: bigint, B: bigint): { A: bigint; B: bigint } {
  // a + b + c = 0 with the even one called b.
  const terms = [A, B, -(A + B)];
  const i = terms.findIndex((t) => t % TWO === ZERO);
  const b = terms[i];
  const a = terms[(i + 1) % 3];
  const flip = ((a % BigInt(4)) + BigInt(4)) % BigInt(4) === BigInt(3) ? ONE : -ONE;
  return { A: flip * a, B: flip * b };
}

export interface LevelPrime {
  prime: bigint;
  /** Exponent of the prime in the minimal discriminant. */
  exponent: number;
  /** Whether Ribet's theorem removes the prime from the level. */
  stripped: boolean;
}

export interface StrippedLevel {
  p: number;
  primes: LevelPrime[];
  /** Product of the primes that stay. */
  level: bigint;
}

/**
 * The level left for the p-torsion of a semistable curve: a prime goes when p divides its exponent in
 * the minimal discriminant. (Ribet's theorem also needs the mod p representation to be irreducible.)
 */
export function stripLevel(local: readonly LocalData[], p: number): StrippedLevel {
  const primes = local.map((L) => ({ prime: L.p, exponent: L.vMinDisc, stripped: L.f === 1 && L.vMinDisc % p === 0 }));
  return { p, primes, level: primes.reduce((n, q) => (q.stripped ? n : n * q.prime), ONE) };
}

/**
 * The same bookkeeping for a supposed solution aᵖ + bᵖ = cᵖ, given only which primes divide abc and how
 * often (`exponents` maps a prime to its exponent in abc; 2 must be present). The minimal discriminant
 * is 2⁻⁸(abc)^(2p).
 */
export function hypotheticalLevel(exponents: ReadonlyMap<number, number>, p: number): StrippedLevel {
  if (!exponents.has(2)) throw new RangeError('one of a, b, c is even');
  const primes = [...exponents.entries()]
    .sort((s, t) => s[0] - t[0])
    .map(([q, e]) => {
      const exponent = 2 * p * e - (q === 2 ? 8 : 0);
      return { prime: BigInt(q), exponent, stripped: exponent % p === 0 };
    });
  return { p, primes, level: primes.reduce((n, q) => (q.stripped ? n : n * q.prime), ONE) };
}

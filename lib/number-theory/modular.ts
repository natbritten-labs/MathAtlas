import { gcd, extendedEuclidean } from './divisibility';
import { eulerTotient } from './arithmetic-functions';
import type { Congruence } from './types';

/** Proper modulus: always returns a value in [0, m). */
export function mod(a: number, m: number): number {
  return ((a % m) + m) % m;
}

/** Modular addition: (a + b) mod m */
export function modAdd(a: number, b: number, m: number): number {
  return mod(a + b, m);
}

/** Modular multiplication: (a * b) mod m */
export function modMul(a: number, b: number, m: number): number {
  return mod(a * b, m);
}

/** Modular exponentiation: (base^exp) mod m using repeated squaring. */
export function modPow(base: number, exp: number, m: number): number {
  if (m === 1) return 0;
  let result = 1;
  base = mod(base, m);
  while (exp > 0) {
    if (exp % 2 === 1) {
      result = mod(result * base, m);
    }
    exp = Math.floor(exp / 2);
    base = mod(base * base, m);
  }
  return result;
}

/** Step-by-step modular exponentiation for animation. */
interface ModPowStep {
  bitIndex: number;
  bitValue: number;
  squaredBase: number;
  afterSquare: number;
  multiplied: boolean;
  result: number;
}

export function modPowSteps(
  base: number,
  exp: number,
  m: number
): { bits: number[]; steps: ModPowStep[] } {
  const bits: number[] = [];
  let e = exp;
  while (e > 0) {
    bits.push(e % 2);
    e = Math.floor(e / 2);
  }
  if (bits.length === 0) bits.push(0);

  const steps: ModPowStep[] = [];
  let result = 1;
  let currentBase = mod(base, m);

  for (let i = 0; i < bits.length; i++) {
    const bit = bits[i];
    const squaredBase = currentBase;
    const multiplied = bit === 1;
    if (multiplied) {
      result = mod(result * currentBase, m);
    }
    const afterSquare = mod(currentBase * currentBase, m);
    steps.push({
      bitIndex: i,
      bitValue: bit,
      squaredBase,
      afterSquare,
      multiplied,
      result,
    });
    currentBase = afterSquare;
  }

  return { bits, steps };
}

/** Returns true if a has a multiplicative inverse mod m (i.e. gcd(a,m)=1). */
export function isUnit(a: number, m: number): boolean {
  return gcd(mod(a, m), m) === 1;
}

/** Modular inverse of a mod m, or null if it doesn't exist. */
export function modInverse(a: number, m: number): number | null {
  const { gcd: g, x } = extendedEuclidean(a, m);
  if (g !== 1) return null;
  return mod(x, m);
}

/**
 * Find all primitive roots mod n.
 * A primitive root g has order phi(n) mod n.
 * Only exists when n = 1, 2, 4, p^k, or 2*p^k for odd prime p.
 */
export function primitiveRoots(n: number): number[] {
  if (n <= 1) return [];
  if (n === 2) return [1];

  const phi = eulerTotient(n);
  const phiFactors = primeFactorsOf(phi);

  const roots: number[] = [];
  for (let g = 1; g < n; g++) {
    if (gcd(g, n) !== 1) continue;
    let isPrimitive = true;
    for (const p of phiFactors) {
      if (modPow(g, phi / p, n) === 1) {
        isPrimitive = false;
        break;
      }
    }
    if (isPrimitive) roots.push(g);
  }
  return roots;
}

/** Helper: distinct prime factors of n. */
function primeFactorsOf(n: number): number[] {
  const factors: number[] = [];
  for (let p = 2; p * p <= n; p++) {
    if (n % p === 0) {
      factors.push(p);
      while (n % p === 0) n /= p;
    }
  }
  if (n > 1) factors.push(n);
  return factors;
}

/**
 * Chinese Remainder Theorem solver.
 * Given congruences x ≡ a_i (mod m_i), returns the unique solution
 * x mod (product of m_i), or null if moduli are not pairwise coprime
 * or no solution exists.
 */
export function chineseRemainder(
  congruences: Congruence[]
): { solution: number; modulus: number } | null {
  if (congruences.length === 0) return null;

  // Check pairwise coprimality
  for (let i = 0; i < congruences.length; i++) {
    for (let j = i + 1; j < congruences.length; j++) {
      if (gcd(congruences[i].modulus, congruences[j].modulus) !== 1) {
        return null;
      }
    }
  }

  const M = congruences.reduce((acc, c) => acc * c.modulus, 1);
  let x = 0;

  for (const { residue, modulus: mi } of congruences) {
    const Mi = M / mi;
    const inv = modInverse(Mi, mi);
    if (inv === null) return null;
    x = mod(x + residue * Mi * inv, M);
  }

  return { solution: mod(x, M), modulus: M };
}

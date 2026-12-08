/**
 * Admissible tuples.
 *
 * A set H = {h₁, …, h_k} of integers is admissible if, for every prime p, the residues h mod p
 * miss at least one class. Only primes p ≤ k can be fully covered, so only those need checking.
 * If H is not admissible, some prime p divides one of n + h₁, …, n + h_k for every n, and the
 * tuple can hold primes simultaneously only finitely often. The Hardy–Littlewood k-tuple
 * conjecture says every admissible tuple is hit by primes infinitely often.
 */
import { primesUpTo } from '@/lib/abc/factor';

export interface PrimeCoverage {
  p: number;
  /** Which residue classes mod p the tuple occupies. */
  occupied: boolean[];
  /** The residue classes left free (empty when the tuple covers every class). */
  free: number[];
}

export interface AdmissibilityReport {
  admissible: boolean;
  /** The first prime whose classes are all covered, if any. */
  blocker?: number;
  coverage: PrimeCoverage[];
  width: number;
}

const mod = (a: number, p: number) => ((a % p) + p) % p;

/** The residues mod p used by the tuple. */
export function coverage(tuple: readonly number[], p: number): PrimeCoverage {
  const occupied = new Array<boolean>(p).fill(false);
  for (const h of tuple) occupied[mod(h, p)] = true;
  const free: number[] = [];
  occupied.forEach((o, r) => !o && free.push(r));
  return { p, occupied, free };
}

/** Check every prime up to k (and at least 2, 3, 5, 7 for display). */
export function checkAdmissible(tuple: readonly number[], extraPrimes = 7): AdmissibilityReport {
  const distinct = [...new Set(tuple)].sort((a, b) => a - b);
  const k = distinct.length;
  const primes = primesUpTo(Math.max(k, extraPrimes));
  const cov = primes.map((p) => coverage(distinct, p));
  const blocked = cov.find((c) => c.free.length === 0);
  return {
    admissible: !blocked,
    blocker: blocked?.p,
    coverage: cov,
    width: k ? distinct[k - 1] - distinct[0] : 0,
  };
}

export function isAdmissible(tuple: readonly number[]): boolean {
  return checkAdmissible(tuple, 2).admissible;
}

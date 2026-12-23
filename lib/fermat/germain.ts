/**
 * Sophie Germain's theorem. Let p be an odd prime and q = 2kp + 1 an auxiliary prime such that
 *   (1) no two non-zero p-th powers modulo q differ by 1, and
 *   (2) p itself is not a p-th power modulo q.
 * Then in any solution of xᵖ + yᵖ = zᵖ one of x, y, z is divisible by p² — so case I, where p divides
 * none of them, has no solutions. Condition (1) alone already forces q to divide one of x, y, z.
 */
import { isPrime, powmod, primesUpTo } from '@/lib/langlands/arith';

export interface Auxiliary {
  p: number;
  k: number;
  q: number;
  /** The 2k non-zero p-th powers modulo q, sorted. */
  powers: number[];
  /** Pairs r, r + 1 that are both p-th powers. Empty when condition (1) holds. */
  consecutive: number[];
  /** Whether p is a p-th power modulo q. False when condition (2) holds. */
  pIsPower: boolean;
  works: boolean;
}

/** The non-zero p-th powers modulo a prime q, sorted. */
export function powerResidues(p: number, q: number): number[] {
  const set = new Set<number>();
  for (let x = 1; x < q; x++) set.add(powmod(x, p, q));
  return [...set].sort((a, b) => a - b);
}

/** Test q = 2kp + 1. Null when q is not prime. */
export function testAuxiliary(p: number, k: number): Auxiliary | null {
  const q = 2 * k * p + 1;
  if (!isPrime(q)) return null;
  // There are exactly 2k non-zero p-th powers, so stop once that many have turned up.
  const set = new Set<number>();
  for (let x = 1; set.size < 2 * k; x++) set.add(powmod(x, p, q));
  const powers = [...set].sort((a, b) => a - b);
  const consecutive = powers.filter((r) => r + 1 < q && set.has(r + 1));
  const pIsPower = set.has(p % q);
  return { p, k, q, powers, consecutive, pIsPower, works: consecutive.length === 0 && !pIsPower };
}

/** The first k ≤ maxK whose auxiliary prime meets both conditions. */
export function firstAuxiliary(p: number, maxK = 60): Auxiliary | null {
  for (let k = 1; k <= maxK; k++) {
    const t = testAuxiliary(p, k);
    if (t?.works) return t;
  }
  return null;
}

/** For every odd prime up to `limit`, the first auxiliary prime that works. */
export function germainTable(limit: number, maxK = 60): { p: number; aux: Auxiliary | null }[] {
  return primesUpTo(limit)
    .filter((p) => p > 2)
    .map((p) => ({ p, aux: firstAuxiliary(p, maxK) }));
}

/**
 * Germain's larger plan: every auxiliary prime q ≤ limit satisfying condition (1). Each must divide
 * xyz, so if there were infinitely many the theorem would follow. There are only finitely many.
 */
export function planPrimes(p: number, limit: number): { q: number; works: boolean }[] {
  const out: { q: number; works: boolean }[] = [];
  for (let k = 1; 2 * k * p + 1 <= limit; k++) {
    const t = testAuxiliary(p, k);
    if (t) out.push({ q: t.q, works: t.consecutive.length === 0 });
  }
  return out;
}

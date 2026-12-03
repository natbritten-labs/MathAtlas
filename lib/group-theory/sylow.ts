/**
 * Sylow theorem utilities
 */

import {
  compose,
  inverse,
  findSubgroups,
  type Permutation,
} from '@/lib/galois/groups';

/**
 * Find the prime factorization of n
 */
function primeFactorization(n: number): Map<number, number> {
  const factors = new Map<number, number>();
  let d = 2;
  while (d * d <= n) {
    while (n % d === 0) {
      factors.set(d, (factors.get(d) || 0) + 1);
      n = Math.floor(n / d);
    }
    d++;
  }
  if (n > 1) factors.set(n, (factors.get(n) || 0) + 1);
  return factors;
}

/**
 * Find all Sylow p-subgroups of G
 * A Sylow p-subgroup has order p^k where p^k is the largest power of p dividing |G|
 */
export function findSylowSubgroups(G: Permutation[], p: number): Permutation[][] {
  const order = G.length;
  const factors = primeFactorization(order);
  const k = factors.get(p) || 0;
  if (k === 0) return [];

  const sylowOrder = Math.pow(p, k);
  const allSubgroups = findSubgroups(G);
  return allSubgroups.filter(sg => sg.length === sylowOrder);
}

/**
 * Check if two subgroups are conjugate: exists g in G such that gHg^{-1} = K
 */
function areConjugate(
  G: Permutation[],
  H: Permutation[],
  K: Permutation[],
): boolean {
  const kSet = new Set(K.map(k => k.join(',')));

  for (const g of G) {
    const gInv = inverse(g);
    let allMatch = true;
    for (const h of H) {
      const conjugate = compose(compose(g, h), gInv);
      if (!kSet.has(conjugate.join(','))) {
        allMatch = false;
        break;
      }
    }
    if (allMatch) return true;
  }
  return false;
}

/**
 * Verify all three Sylow theorems for a given group and prime
 */
export function verifySylowTheorems(G: Permutation[], p: number): {
  prime: number;
  groupOrder: number;
  k: number; // p^k divides |G|
  sylowOrder: number;
  sylowCount: number;
  dividesGroupOrder: boolean;
  congruentOneMod: boolean;
  allConjugate: boolean;
  sylowSubgroups: Permutation[][];
} {
  const order = G.length;
  const factors = primeFactorization(order);
  const k = factors.get(p) || 0;
  const sylowOrder = Math.pow(p, k);
  const sylowSubgroups = findSylowSubgroups(G, p);
  const n_p = sylowSubgroups.length;

  // Sylow 2: n_p divides |G|/p^k and n_p ≡ 1 (mod p)
  const index = order / sylowOrder;
  const dividesGroupOrder = index % n_p === 0;
  const congruentOneMod = n_p % p === 1;

  // Sylow 3: all Sylow p-subgroups are conjugate
  let allConjugate = true;
  if (sylowSubgroups.length > 1) {
    for (let i = 1; i < sylowSubgroups.length; i++) {
      if (!areConjugate(G, sylowSubgroups[0], sylowSubgroups[i])) {
        allConjugate = false;
        break;
      }
    }
  }

  return {
    prime: p,
    groupOrder: order,
    k,
    sylowOrder,
    sylowCount: n_p,
    dividesGroupOrder,
    congruentOneMod,
    allConjugate,
    sylowSubgroups,
  };
}

/**
 * Get relevant primes for a group order
 */
export function relevantPrimes(n: number): number[] {
  return Array.from(primeFactorization(n).keys()).sort((a, b) => a - b);
}

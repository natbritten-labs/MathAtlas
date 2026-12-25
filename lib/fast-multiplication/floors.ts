/** Lower bounds on the products (tensor rank) or gates needed for n × n matrices. */

/** Bläser, 1999: 5n²/2 − 3n products, over every field. */
export const blaser = (n: number): number => 2.5 * n * n - 3 * n;

/** The central binomial coefficient C(2p, p). */
function central(p: number): number {
  let c = 1;
  for (let i = 1; i <= p; i++) c = (c * (p + i)) / i;
  return c;
}

/**
 * Landsberg, 2014 (doi:10.1137/120880276), as stated in arXiv:1211.6320: over the complex numbers, for every
 * p ≤ n/2, at least (3 − 1/(p+1))n² − (1 + 2p·C(2p, p))n products. The best p grows slowly with n, so the bound
 * creeps towards 3n² without reaching it.
 */
export function landsberg(n: number): number {
  let best = -Infinity;
  for (let p = 1; p <= Math.min(30, n / 2); p++) best = Math.max(best, (3 - 1 / (p + 1)) * n * n - (1 + 2 * p * central(p)) * n);
  return best;
}

/** The stronger of the two refereed bounds. */
export const refereedFloor = (n: number): number => Math.max(blaser(n), landsberg(n));

/** The bound claimed in November 2026: n^(9/4)/2 multiplications or divisions in any formal circuit. */
export const claimedFloor = (n: number): number => n ** 2.25 / 2;

/** The smallest n ≥ 2 where a condition holds. */
export function firstSize(holds: (n: number) => boolean): number {
  let n = 2;
  while (!holds(n)) n++;
  return n;
}

/** Fewest products any s × s scheme can have, over every field: 7 for 2 × 2, then Bläser's 2s² + s − 2 of 2003. */
export const squareLowerBound = (s: number): number => (s === 2 ? 7 : 2 * s * s + s - 2);

/**
 * Where a method costing C·n^power steps overtakes the ordinary method's 2n³: at a given size n, the largest C that
 * still wins, and for a given C, the size where it starts to win. Both as powers of ten.
 */
export const constantFor = (log10n: number, power: number): number => Math.log10(2) + (3 - power) * log10n;
export const crossing = (log10C: number, power: number): number => (log10C - Math.log10(2)) / (3 - power);

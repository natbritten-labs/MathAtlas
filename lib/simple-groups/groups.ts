/**
 * Core group theory utilities for the simple groups module.
 * Primality and composition series of cyclic groups.
 */

/**
 * Check if n is prime (used for Z/nZ simplicity).
 */
export function isPrime(n: number): boolean {
  if (n < 2) return false;
  if (n < 4) return true;
  if (n % 2 === 0 || n % 3 === 0) return false;
  for (let i = 5; i * i <= n; i += 6) {
    if (n % i === 0 || n % (i + 2) === 0) return false;
  }
  return true;
}

/**
 * Generate the composition series display for Z/nZ.
 */
export function compositionSeries(n: number): { group: string; factor: string }[] {
  const series: { group: string; factor: string }[] = [];
  let remaining = n;

  for (let p = 2; p <= remaining; p++) {
    while (remaining % p === 0) {
      remaining /= p;
      series.push({
        group: remaining === 1 ? '{e}' : `Z/${remaining}Z`,
        factor: `Z/${p}Z`,
      });
    }
  }

  return series.reverse();
}

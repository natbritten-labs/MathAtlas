/**
 * Field extension utilities for Galois Theory demos
 * Supports arithmetic in Q(sqrt(a)), Q(sqrt(a), sqrt(b)), etc.
 */

/**
 * Euler's totient function phi(n)
 */
export function eulerTotient(n: number): number {
  let result = n;
  let p = 2;
  let temp = n;
  while (p * p <= temp) {
    if (temp % p === 0) {
      while (temp % p === 0) temp /= p;
      result -= result / p;
    }
    p++;
  }
  if (temp > 1) result -= result / temp;
  return Math.round(result);
}

/**
 * Check if n is a power of 2
 */
export function isPowerOf2(n: number): boolean {
  return n > 0 && (n & (n - 1)) === 0;
}

/**
 * Factorize n into prime factors
 */
export function primeFactors(n: number): Map<number, number> {
  const factors = new Map<number, number>();
  let d = 2;
  while (d * d <= n) {
    while (n % d === 0) {
      factors.set(d, (factors.get(d) || 0) + 1);
      n /= d;
    }
    d++;
  }
  if (n > 1) factors.set(n, (factors.get(n) || 0) + 1);
  return factors;
}

/**
 * Check if a regular n-gon is constructible by ruler and compass.
 * Constructible iff n = 2^k * p1 * p2 * ... * pm where pi are distinct Fermat primes.
 */
export function isConstructible(n: number): boolean {
  if (n < 3) return false;
  // Remove all factors of 2
  let m = n;
  while (m % 2 === 0) m /= 2;
  if (m === 1) return true; // pure power of 2

  // Remaining odd part must be a product of distinct Fermat primes
  const fermatPrimes = [3, 5, 17, 257, 65537];
  for (const p of fermatPrimes) {
    if (m % p === 0) {
      m /= p;
      if (m % p === 0) return false; // repeated Fermat prime
    }
  }
  return m === 1;
}

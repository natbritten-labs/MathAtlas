import type { PrimeFactorization } from './types';

/**
 * Deterministic primality test using trial division up to sqrt(n).
 * Sufficient for interactive demos with numbers up to ~10^6.
 */
export function isPrime(n: number): boolean {
  if (n < 2) return false;
  if (n < 4) return true;
  if (n % 2 === 0 || n % 3 === 0) return false;

  // Check divisors of the form 6k ± 1 up to sqrt(n)
  for (let i = 5, w = 2; i * i <= n; i += w, w = 6 - w) {
    if (n % i === 0) return false;
  }

  return true;
}

/**
 * Returns all primes up to `limit` using the Sieve of Eratosthenes.
 * Uses a Uint8Array for memory efficiency.
 */
export function sieveOfEratosthenes(limit: number): number[] {
  if (limit < 2) return [];

  // 0 = prime candidate, 1 = composite
  const sieve = new Uint8Array(limit + 1);
  sieve[0] = 1;
  sieve[1] = 1;

  for (let i = 2; i * i <= limit; i++) {
    if (sieve[i] === 0) {
      for (let j = i * i; j <= limit; j += i) {
        sieve[j] = 1;
      }
    }
  }

  const primes: number[] = [];
  for (let i = 2; i <= limit; i++) {
    if (sieve[i] === 0) {
      primes.push(i);
    }
  }

  return primes;
}

/**
 * Complete prime factorization of n.
 * Returns the list of { prime, exponent } pairs and the original n.
 */
export function primeFactorization(n: number): PrimeFactorization {
  if (n < 2) {
    return { factors: [], n };
  }

  const factors: Array<{ prime: number; exponent: number }> = [];
  let remaining = n;

  // Factor out 2
  if (remaining % 2 === 0) {
    let exp = 0;
    while (remaining % 2 === 0) {
      exp++;
      remaining /= 2;
    }
    factors.push({ prime: 2, exponent: exp });
  }

  // Factor out odd primes starting from 3
  for (let d = 3; d * d <= remaining; d += 2) {
    if (remaining % d === 0) {
      let exp = 0;
      while (remaining % d === 0) {
        exp++;
        remaining /= d;
      }
      factors.push({ prime: d, exponent: exp });
    }
  }

  // If anything remains, it is a prime factor > sqrt(n)
  if (remaining > 1) {
    factors.push({ prime: remaining, exponent: 1 });
  }

  return { factors, n };
}

/**
 * Returns the smallest prime strictly greater than n.
 */
export function nextPrime(n: number): number {
  if (n < 2) return 2;

  let candidate = n + 1;
  if (candidate % 2 === 0) candidate++;

  // Special-case: if n < 2, we already returned 2; if n is 2, candidate is 3
  if (n === 2) return 3;

  while (!isPrime(candidate)) {
    candidate += 2;
  }

  return candidate;
}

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
 * Returns the nth prime number (1-indexed).
 * nthPrime(1) = 2, nthPrime(2) = 3, nthPrime(3) = 5, etc.
 */
export function nthPrime(n: number): number {
  if (n < 1) throw new RangeError('n must be >= 1');
  if (n === 1) return 2;

  let count = 1; // we already have 2
  let candidate = 3;

  while (count < n) {
    if (isPrime(candidate)) {
      count++;
      if (count === n) return candidate;
    }
    candidate += 2;
  }

  return candidate;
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
 * Step-by-step factorization for animation purposes.
 * Each step records the divisor found and the resulting quotient.
 */
export function factorizationSteps(
  n: number
): Array<{ divisor: number; quotient: number }> {
  if (n < 2) return [];

  const steps: Array<{ divisor: number; quotient: number }> = [];
  let remaining = n;

  // Divide by 2
  while (remaining % 2 === 0) {
    remaining /= 2;
    steps.push({ divisor: 2, quotient: remaining });
  }

  // Divide by odd numbers starting from 3
  for (let d = 3; d * d <= remaining; d += 2) {
    while (remaining % d === 0) {
      remaining /= d;
      steps.push({ divisor: d, quotient: remaining });
    }
  }

  // Remaining prime factor > sqrt(original)
  if (remaining > 1) {
    steps.push({ divisor: remaining, quotient: 1 });
  }

  return steps;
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

/**
 * Returns the largest prime strictly less than n.
 * Returns 0 if n <= 2 (no prime exists below 2).
 */
export function prevPrime(n: number): number {
  if (n <= 2) return 0;
  if (n === 3) return 2;

  let candidate = n - 1;
  if (candidate % 2 === 0) candidate--;

  while (candidate >= 2 && !isPrime(candidate)) {
    candidate -= 2;
  }

  // If we went below 2 without finding an odd prime, check 2
  if (candidate < 2) return 2;

  return candidate;
}

/**
 * Prime counting function: pi(x) = number of primes <= x.
 * Uses a sieve for efficiency.
 */
export function primePi(x: number): number {
  if (x < 2) return 0;
  const primes = sieveOfEratosthenes(Math.floor(x));
  return primes.length;
}

/**
 * Computes gaps between consecutive primes up to `upTo`.
 * Returns an array where each entry has the prime and the gap to the next prime.
 */
export function primeGaps(
  upTo: number
): Array<{ prime: number; gap: number }> {
  const primes = sieveOfEratosthenes(upTo);
  const gaps: Array<{ prime: number; gap: number }> = [];

  for (let i = 0; i < primes.length - 1; i++) {
    gaps.push({
      prime: primes[i],
      gap: primes[i + 1] - primes[i],
    });
  }

  return gaps;
}

/**
 * Returns true if p is a twin prime: p is prime and p-2 or p+2 is also prime.
 */
export function isTwinPrime(p: number): boolean {
  return isPrime(p) && (isPrime(p - 2) || isPrime(p + 2));
}

/**
 * Returns true if p is a Sophie Germain prime:
 * p is prime and 2p + 1 is also prime.
 */
export function isSophieGermainPrime(p: number): boolean {
  return isPrime(p) && isPrime(2 * p + 1);
}

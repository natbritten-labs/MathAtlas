import { describe, it, expect } from 'vitest';
import {
  isPrime,
  sieveOfEratosthenes,
  primeFactorization,
  nextPrime,
} from '@/lib/number-theory/primes';

describe('isPrime', () => {
  it('returns false for numbers less than 2', () => {
    expect(isPrime(-1)).toBe(false);
    expect(isPrime(0)).toBe(false);
    expect(isPrime(1)).toBe(false);
  });

  it('identifies small primes', () => {
    expect(isPrime(2)).toBe(true);
    expect(isPrime(3)).toBe(true);
    expect(isPrime(5)).toBe(true);
    expect(isPrime(7)).toBe(true);
    expect(isPrime(11)).toBe(true);
    expect(isPrime(13)).toBe(true);
  });

  it('identifies small composites', () => {
    expect(isPrime(4)).toBe(false);
    expect(isPrime(6)).toBe(false);
    expect(isPrime(8)).toBe(false);
    expect(isPrime(9)).toBe(false);
    expect(isPrime(15)).toBe(false);
  });

  it('handles larger primes', () => {
    expect(isPrime(97)).toBe(true);
    expect(isPrime(101)).toBe(true);
    expect(isPrime(997)).toBe(true);
  });

  it('handles larger composites', () => {
    expect(isPrime(100)).toBe(false);
    expect(isPrime(1000)).toBe(false);
    expect(isPrime(49)).toBe(false); // 7^2
  });
});

describe('sieveOfEratosthenes', () => {
  it('returns empty for limit < 2', () => {
    expect(sieveOfEratosthenes(0)).toEqual([]);
    expect(sieveOfEratosthenes(1)).toEqual([]);
  });

  it('returns [2] for limit = 2', () => {
    expect(sieveOfEratosthenes(2)).toEqual([2]);
  });

  it('returns correct primes up to 30', () => {
    expect(sieveOfEratosthenes(30)).toEqual([2, 3, 5, 7, 11, 13, 17, 19, 23, 29]);
  });

  it('returns 25 primes up to 100', () => {
    expect(sieveOfEratosthenes(100)).toHaveLength(25);
  });
});

describe('primeFactorization', () => {
  it('returns empty factors for n < 2', () => {
    expect(primeFactorization(0).factors).toEqual([]);
    expect(primeFactorization(1).factors).toEqual([]);
  });

  it('factors primes correctly', () => {
    const result = primeFactorization(97);
    expect(result.factors).toEqual([{ prime: 97, exponent: 1 }]);
  });

  it('factors 12 = 2^2 * 3', () => {
    const result = primeFactorization(12);
    expect(result.factors).toEqual([
      { prime: 2, exponent: 2 },
      { prime: 3, exponent: 1 },
    ]);
  });

  it('factors 360 = 2^3 * 3^2 * 5', () => {
    const result = primeFactorization(360);
    expect(result.factors).toEqual([
      { prime: 2, exponent: 3 },
      { prime: 3, exponent: 2 },
      { prime: 5, exponent: 1 },
    ]);
  });

  it('preserves original n', () => {
    expect(primeFactorization(42).n).toBe(42);
  });
});

describe('nextPrime', () => {
  it('returns 2 for inputs < 2', () => {
    expect(nextPrime(0)).toBe(2);
    expect(nextPrime(1)).toBe(2);
  });

  it('returns 3 for input 2', () => {
    expect(nextPrime(2)).toBe(3);
  });

  it('returns correct values', () => {
    expect(nextPrime(10)).toBe(11);
    expect(nextPrime(13)).toBe(17);
    expect(nextPrime(96)).toBe(97);
  });
});

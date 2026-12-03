import { describe, it, expect } from 'vitest';
import {
  isPrime,
  sieveOfEratosthenes,
  nthPrime,
  primeFactorization,
  factorizationSteps,
  nextPrime,
  prevPrime,
  primePi,
  primeGaps,
  isTwinPrime,
  isSophieGermainPrime,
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

describe('nthPrime', () => {
  it('returns 2 for n=1', () => {
    expect(nthPrime(1)).toBe(2);
  });

  it('returns correct values for small n', () => {
    expect(nthPrime(2)).toBe(3);
    expect(nthPrime(3)).toBe(5);
    expect(nthPrime(4)).toBe(7);
    expect(nthPrime(5)).toBe(11);
  });

  it('returns 97 for n=25', () => {
    expect(nthPrime(25)).toBe(97);
  });

  it('throws for n < 1', () => {
    expect(() => nthPrime(0)).toThrow(RangeError);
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

describe('factorizationSteps', () => {
  it('returns empty for n < 2', () => {
    expect(factorizationSteps(1)).toEqual([]);
  });

  it('produces correct steps for 12', () => {
    const steps = factorizationSteps(12);
    expect(steps).toEqual([
      { divisor: 2, quotient: 6 },
      { divisor: 2, quotient: 3 },
      { divisor: 3, quotient: 1 },
    ]);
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

describe('prevPrime', () => {
  it('returns 0 for n <= 2', () => {
    expect(prevPrime(0)).toBe(0);
    expect(prevPrime(1)).toBe(0);
    expect(prevPrime(2)).toBe(0);
  });

  it('returns 2 for n = 3', () => {
    expect(prevPrime(3)).toBe(2);
  });

  it('returns correct values', () => {
    expect(prevPrime(12)).toBe(11);
    expect(prevPrime(14)).toBe(13);
    expect(prevPrime(100)).toBe(97);
  });
});

describe('primePi', () => {
  it('returns 0 for x < 2', () => {
    expect(primePi(0)).toBe(0);
    expect(primePi(1)).toBe(0);
  });

  it('counts primes correctly', () => {
    expect(primePi(10)).toBe(4);
    expect(primePi(100)).toBe(25);
    expect(primePi(2)).toBe(1);
  });
});

describe('primeGaps', () => {
  it('computes gaps between small primes', () => {
    const gaps = primeGaps(20);
    expect(gaps[0]).toEqual({ prime: 2, gap: 1 });
    expect(gaps[1]).toEqual({ prime: 3, gap: 2 });
    expect(gaps[2]).toEqual({ prime: 5, gap: 2 });
  });
});

describe('isTwinPrime', () => {
  it('identifies twin primes', () => {
    expect(isTwinPrime(3)).toBe(true);  // (3, 5)
    expect(isTwinPrime(5)).toBe(true);  // (5, 7)
    expect(isTwinPrime(7)).toBe(true);  // (5, 7)
    expect(isTwinPrime(11)).toBe(true); // (11, 13)
    expect(isTwinPrime(13)).toBe(true); // (11, 13)
    expect(isTwinPrime(29)).toBe(true); // (29, 31)
  });

  it('rejects non-twin primes', () => {
    expect(isTwinPrime(23)).toBe(false); // neither 21 nor 25 is prime
    expect(isTwinPrime(37)).toBe(false); // neither 35 nor 39 is prime
  });

  it('rejects non-primes', () => {
    expect(isTwinPrime(4)).toBe(false);
  });
});

describe('isSophieGermainPrime', () => {
  it('identifies Sophie Germain primes', () => {
    expect(isSophieGermainPrime(2)).toBe(true);  // 2*2+1=5 prime
    expect(isSophieGermainPrime(3)).toBe(true);  // 2*3+1=7 prime
    expect(isSophieGermainPrime(5)).toBe(true);  // 2*5+1=11 prime
    expect(isSophieGermainPrime(11)).toBe(true); // 2*11+1=23 prime
  });

  it('rejects non-Sophie-Germain primes', () => {
    expect(isSophieGermainPrime(7)).toBe(false);  // 2*7+1=15 not prime
    expect(isSophieGermainPrime(13)).toBe(false); // 2*13+1=27 not prime
  });
});

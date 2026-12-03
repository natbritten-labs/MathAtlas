import { describe, it, expect } from 'vitest';
import {
  eulerTotient,
  divisorSigma,
  divisorCount,
  mobiusFunction,
  liouvilleFunction,
  vonMangoldt,
  mobiusInversion,
} from '@/lib/number-theory/arithmetic-functions';

describe('eulerTotient', () => {
  it('returns 1 for n = 1', () => {
    expect(eulerTotient(1)).toBe(1);
  });

  it('returns p - 1 for prime p', () => {
    expect(eulerTotient(7)).toBe(6);
    expect(eulerTotient(13)).toBe(12);
    expect(eulerTotient(97)).toBe(96);
  });

  it('computes φ(12) = 4', () => {
    expect(eulerTotient(12)).toBe(4);
  });

  it('computes φ(30) = 8', () => {
    expect(eulerTotient(30)).toBe(8);
  });

  it('returns 0 for n <= 0', () => {
    expect(eulerTotient(0)).toBe(0);
    expect(eulerTotient(-1)).toBe(0);
  });

  it('φ(p^k) = p^k - p^(k-1)', () => {
    expect(eulerTotient(8)).toBe(4);   // 2^3: 8 - 4 = 4
    expect(eulerTotient(27)).toBe(18); // 3^3: 27 - 9 = 18
  });
});

describe('divisorSigma', () => {
  it('computes sum of divisors σ(12) = 28', () => {
    expect(divisorSigma(12)).toBe(28);
  });

  it('computes σ(1) = 1', () => {
    expect(divisorSigma(1)).toBe(1);
  });

  it('computes σ_0 (divisor count) via k=0', () => {
    expect(divisorSigma(12, 0)).toBe(6);
  });

  it('returns 0 for n <= 0', () => {
    expect(divisorSigma(0)).toBe(0);
  });

  it('σ(p) = p + 1 for prime p', () => {
    expect(divisorSigma(7)).toBe(8);
    expect(divisorSigma(13)).toBe(14);
  });
});

describe('divisorCount', () => {
  it('counts divisors correctly', () => {
    expect(divisorCount(1)).toBe(1);
    expect(divisorCount(12)).toBe(6);
    expect(divisorCount(7)).toBe(2); // prime
  });

  it('returns 0 for n <= 0', () => {
    expect(divisorCount(0)).toBe(0);
  });
});

describe('mobiusFunction', () => {
  it('returns 1 for n = 1', () => {
    expect(mobiusFunction(1)).toBe(1);
  });

  it('returns -1 for primes', () => {
    expect(mobiusFunction(2)).toBe(-1);
    expect(mobiusFunction(3)).toBe(-1);
    expect(mobiusFunction(7)).toBe(-1);
  });

  it('returns 0 for numbers with squared prime factors', () => {
    expect(mobiusFunction(4)).toBe(0);   // 2^2
    expect(mobiusFunction(12)).toBe(0);  // 2^2 * 3
    expect(mobiusFunction(18)).toBe(0);  // 2 * 3^2
  });

  it('returns 1 for squarefree with even number of prime factors', () => {
    expect(mobiusFunction(6)).toBe(1);   // 2 * 3 (2 factors)
    expect(mobiusFunction(10)).toBe(1);  // 2 * 5
    expect(mobiusFunction(15)).toBe(1);  // 3 * 5
  });

  it('returns -1 for squarefree with odd number of prime factors', () => {
    expect(mobiusFunction(30)).toBe(-1); // 2 * 3 * 5 (3 factors)
  });

  it('returns 0 for n <= 0', () => {
    expect(mobiusFunction(0)).toBe(0);
    expect(mobiusFunction(-1)).toBe(0);
  });
});

describe('liouvilleFunction', () => {
  it('returns 1 for n = 1', () => {
    expect(liouvilleFunction(1)).toBe(1);
  });

  it('returns -1 for primes', () => {
    expect(liouvilleFunction(2)).toBe(-1);
    expect(liouvilleFunction(3)).toBe(-1);
  });

  it('returns 1 for even total prime factor count', () => {
    expect(liouvilleFunction(4)).toBe(1);   // 2^2: Ω=2
    expect(liouvilleFunction(6)).toBe(1);   // 2*3: Ω=2
    expect(liouvilleFunction(9)).toBe(1);   // 3^2: Ω=2
  });

  it('returns -1 for odd total prime factor count', () => {
    expect(liouvilleFunction(8)).toBe(-1);  // 2^3: Ω=3
    expect(liouvilleFunction(12)).toBe(-1); // 2^2*3: Ω=3
  });
});

describe('vonMangoldt', () => {
  it('returns 0 for n <= 1', () => {
    expect(vonMangoldt(0)).toBe(0);
    expect(vonMangoldt(1)).toBe(0);
  });

  it('returns log(p) for prime p', () => {
    expect(vonMangoldt(2)).toBeCloseTo(Math.log(2));
    expect(vonMangoldt(7)).toBeCloseTo(Math.log(7));
  });

  it('returns log(p) for prime powers p^k', () => {
    expect(vonMangoldt(4)).toBeCloseTo(Math.log(2));   // 2^2
    expect(vonMangoldt(8)).toBeCloseTo(Math.log(2));   // 2^3
    expect(vonMangoldt(27)).toBeCloseTo(Math.log(3));  // 3^3
  });

  it('returns 0 for non-prime-powers', () => {
    expect(vonMangoldt(6)).toBe(0);   // 2 * 3
    expect(vonMangoldt(10)).toBe(0);  // 2 * 5
    expect(vonMangoldt(12)).toBe(0);  // 2^2 * 3
  });
});

describe('mobiusInversion', () => {
  it('recovers f from g where g(n) = sum_{d|n} f(d)', () => {
    // If g(n) = n (identity), then f = μ * id = φ (Euler totient)
    // Actually: sum_{d|n} φ(d) = n, so g(n) = n means f = φ
    // Möbius inversion: f(n) = sum_{d|n} μ(n/d) * g(d)
    const g = (n: number) => n;
    expect(mobiusInversion(g, 6)).toBe(2); // φ(6) = 2
    expect(mobiusInversion(g, 12)).toBe(4); // φ(12) = 4
  });
});

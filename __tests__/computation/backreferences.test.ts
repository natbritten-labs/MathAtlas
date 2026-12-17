import { describe, expect, it } from 'vitest';
import { isPrime, primeRegexMatch } from '@/lib/computation/backreferences';

describe('back-references', () => {
  it('the prime pattern fails to match exactly the primes, up to 500', () => {
    for (let n = 0; n <= 500; n++) {
      const { matched, factor } = primeRegexMatch(n);
      expect(matched).toBe(!isPrime(n));
      if (factor !== null) {
        expect(n % factor).toBe(0);
        expect(factor).toBeGreaterThanOrEqual(2);
        expect(factor).toBeLessThan(n);
      }
    }
    // The lazy group finds the smallest factor.
    expect(primeRegexMatch(91).factor).toBe(7);
    expect(primeRegexMatch(1).factor).toBeNull();
    expect(() => primeRegexMatch(-1)).toThrow();
  });

  it('isPrime', () => {
    expect([2, 3, 5, 7, 11, 97].every(isPrime)).toBe(true);
    expect([0, 1, 4, 9, 91, 1.5].some(isPrime)).toBe(false);
  });
});

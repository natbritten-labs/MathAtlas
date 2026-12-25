import { describe, expect, it } from 'vitest';
import { isPrimeB } from '@/lib/number-theory/big';
import { RECORD_GAPS, factorialB, lnB, middleBinomial, primeAfter, primesFrom } from '@/lib/number-theory/gaps';
import { isPrime, sieveOfEratosthenes } from '@/lib/number-theory/primes';

describe('primes and gaps', () => {
  it('finds the primes in a window, small or large', () => {
    primesFrom(BigInt(1), 3000).forEach((p, i) => expect(p).toBe(isPrime(i + 1)));
    const far = BigInt(10) ** BigInt(30);
    primesFrom(far, 200).forEach((p, i) => expect(p).toBe(isPrimeB(far + BigInt(i))));
    expect(lnB(far)).toBeCloseTo(30 * Math.LN10, 9);
  });
  it('every listed record is a gap between two primes', () => {
    for (const { from, gap } of RECORD_GAPS) {
      expect(isPrimeB(from)).toBe(true);
      expect(primeAfter(from) - from).toBe(BigInt(gap));
    }
  });
  it('the first records really are records', () => {
    const primes = sieveOfEratosthenes(2_100_000);
    for (const { from, gap } of RECORD_GAPS.filter((r) => r.from < BigInt(2_100_000))) {
      let best = 0;
      for (let i = 1; primes[i] <= Number(from); i++) best = Math.max(best, primes[i] - primes[i - 1]);
      expect(best).toBeLessThan(gap);
    }
  });
  it('the primes multiply back to the middle binomial coefficient, and weigh what the proof says', () => {
    const primes = sieveOfEratosthenes(2000);
    for (const n of [2, 5, 30, 127, 468, 1000]) {
      const product = middleBinomial(n, primes).reduce((v, { p, e }) => v * BigInt(p) ** BigInt(e), BigInt(1));
      expect(product).toBe(factorialB(2 * n) / factorialB(n) ** BigInt(2));
    }
    const forced = (n: number) => Math.sqrt(2 * n) * Math.log(2 * n) + ((2 * n) / 3) * Math.log(4) < n * Math.log(4) - Math.log(2 * n);
    for (let n = 2; n <= 5000; n++) expect(forced(n), String(n)).toBe(n >= 468);
  });
});

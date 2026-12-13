import { describe, expect, it } from 'vitest';
import {
  GCD_FIRST_FAILURE,
  PATTERNS,
  checkPattern,
  factorise,
  fermatNumber,
  gcdAtFirstFailure,
  gcdPattern,
  isProbablePrime,
  lucasLehmer,
  pepin,
} from '@/lib/proofs/patterns';

const ONE = BigInt(1);
const TWO = BigInt(2);

describe('Patterns that fail', () => {
  it('n² + n + 41 is prime for n = 0, …, 39 and fails at 40 with 41²', () => {
    const cases = checkPattern('euler', 100);
    expect(cases.slice(0, 40).every((c) => c.holds)).toBe(true);
    expect(cases[40]).toMatchObject({ n: 40, holds: false, detail: '1681 = 41 × 41' });
    // n² + n + 41 ≡ 0 (mod 41) exactly when n ≡ 0 or −1 (mod 41).
    for (const n of [40, 41, 81, 82]) expect((n * n + n + 41) % 41).toBe(0);
    expect(cases[41].detail).toBe('1763 = 41 × 43');
  });

  it('Fermat numbers: F₀…F₄ prime, F₅ = 641 × 6700417 (Euler 1732), F₆ has the factor 274177', () => {
    expect([0, 1, 2, 3, 4].map(pepin)).toEqual([true, true, true, true, true]);
    expect(fermatNumber(5)).toBe(BigInt(641) * BigInt(6700417));
    const cases = checkPattern('fermat', 12);
    expect(cases).toHaveLength(12);
    expect(cases[5].detail).toBe('4294967297 = 641 × 6700417');
    expect(cases[6].detail).toContain('274177 ×');
    expect(cases.slice(5).every((c) => !c.holds)).toBe(true);
  });

  it('2ᵖ − 1 for prime p: the Lucas–Lehmer test finds the Mersenne primes (OEIS A000043)', () => {
    const cases = checkPattern('mersenne', 40);
    const prime = cases.filter((c) => c.holds).map((c) => c.n);
    expect(prime).toEqual([2, 3, 5, 7, 13, 17, 19, 31, 61, 89, 107, 127]);
    expect(cases[4]).toMatchObject({ n: 11, holds: false, detail: '2047 = 23 × 89' });
    expect(lucasLehmer(521)).toBe(true);
  });

  it('gcd(n¹⁷ + 9, (n + 1)¹⁷ + 9) is 1 for small n and a 52-digit prime at the first failure (OEIS A010034)', () => {
    const cases = checkPattern('gcd', 300);
    expect(cases.every((c) => c.holds)).toBe(true);
    const { gcd, probablePrime, atPrevious } = gcdAtFirstFailure();
    expect(gcd).toBe(BigInt('8936582237915716659950962253358945635793453256935559'));
    expect(gcd.toString()).toHaveLength(52);
    expect(probablePrime).toBe(true);
    expect(atPrevious).toBe(ONE);
    // The next failure is one period of the prime later, as OEIS records.
    expect(gcdPattern(GCD_FIRST_FAILURE + gcd)).toBe(gcd);
  });

  it('the first gcd failure follows from the resultant, so it is the first, not just a failure', () => {
    // Every common divisor of f(n) = n¹⁷ + 9 and g(n) = (n + 1)¹⁷ + 9 divides their resultant,
    // the determinant of the 34 × 34 Sylvester matrix (computed exactly by Bareiss elimination).
    const binom = (n: number, k: number) => {
      let r = ONE;
      for (let i = 0; i < k; i++) r = (r * BigInt(n - i)) / BigInt(i + 1);
      return r;
    };
    const f = [ONE, ...Array<bigint>(16).fill(BigInt(0)), BigInt(9)];
    const g = Array.from({ length: 18 }, (_, i) => binom(17, 17 - i) + (i === 17 ? BigInt(9) : BigInt(0)));
    const N = 34;
    const A: bigint[][] = [];
    for (let i = 0; i < 17; i++) A.push(Array.from({ length: N }, (_, j) => (j >= i && j - i < 18 ? f[j - i] : BigInt(0))));
    for (let i = 0; i < 17; i++) A.push(Array.from({ length: N }, (_, j) => (j >= i && j - i < 18 ? g[j - i] : BigInt(0))));
    let sign = ONE;
    let prev = ONE;
    for (let k = 0; k < N - 1; k++) {
      if (A[k][k] === BigInt(0)) {
        const s = A.findIndex((row, i) => i > k && row[k] !== BigInt(0));
        [A[k], A[s]] = [A[s], A[k]];
        sign = -sign;
      }
      for (let i = k + 1; i < N; i++) for (let j = k + 1; j < N; j++) A[i][j] = (A[i][j] * A[k][k] - A[i][k] * A[k][j]) / prev;
      prev = A[k][k];
    }
    const resultant = sign * A[N - 1][N - 1];
    const p = BigInt('8936582237915716659950962253358945635793453256935559');
    // The resultant is ±p, a prime, so the gcd exceeds 1 only when n is in a single residue class
    // mod p; the stated n is below p, so it is the smallest positive n in that class.
    expect(resultant === p || resultant === -p).toBe(true);
    expect(GCD_FIRST_FAILURE < p).toBe(true);
    expect(gcdPattern(GCD_FIRST_FAILURE)).toBe(p);
  });

  it('caps every pattern and survives silly counts', () => {
    for (const p of PATTERNS) {
      expect(checkPattern(p.id, 1e9).length).toBe(p.maxCases);
      expect(checkPattern(p.id, Number.NaN).length).toBe(1);
      expect(checkPattern(p.id, -5).length).toBe(1);
    }
  });

  it('factorises and tests primality', () => {
    expect(factorise(360)).toEqual([2, 2, 2, 3, 3, 5]);
    expect(isProbablePrime(TWO ** BigInt(127) - ONE)).toBe(true);
    expect(isProbablePrime(BigInt(561))).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import {
  EUCLID_MULLIN_KNOWN,
  EUCLID_MULLIN_TERMS_KNOWN,
  MR_PROVEN_BELOW,
  continueFactoring,
  euclidNumber,
  factorFully,
  groupFactors,
  isProbablePrime,
  primesBelow,
  startFactoring,
} from '@/lib/proofs/euclidPrimes';

const B = (x: number | string) => BigInt(x);
const product = (xs: readonly bigint[]) => xs.reduce((a, b) => a * b, B(1));

describe('primality', () => {
  it('matches the sieve below 100,000', () => {
    const primes = new Set(primesBelow(100_000));
    expect(primes.size).toBe(9592);
    for (let n = 0; n < 100_000; n++) expect(isProbablePrime(B(n))).toBe(primes.has(n));
  });

  it('catches Carmichael numbers and strong pseudoprimes, and knows Mersenne primes', () => {
    for (const c of ['561', '41041', '3215031751', '3825123056546413051']) expect(isProbablePrime(B(c))).toBe(false);
    expect(isProbablePrime(B(2) ** B(61) - B(1))).toBe(true);
    expect(isProbablePrime(B(2) ** B(89) - B(1))).toBe(true);
    expect(isProbablePrime(B(2) ** B(67) - B(1))).toBe(false);
    expect(MR_PROVEN_BELOW > B(10) ** B(24)).toBe(true);
  });
});

describe('Euclid numbers', () => {
  it('factors 2·3·5·7·11·13 + 1 = 30031 = 59 × 509', () => {
    const n = euclidNumber([2, 3, 5, 7, 11, 13]);
    expect(n).toBe(B(30031));
    const s = factorFully(n);
    expect(s.status).toBe('done');
    expect(groupFactors(s.primes)).toEqual([
      { p: B(59), e: 1 },
      { p: B(509), e: 1 },
    ]);
    expect(s.smallest).toBe(B(59));
  });

  it('factors every primorial plus one up to 97 completely, into primes not on the list', () => {
    const ps = primesBelow(100);
    expect(ps).toHaveLength(25);
    for (let k = 1; k <= ps.length; k++) {
      const list = ps.slice(0, k);
      const n = euclidNumber(list);
      const s = factorFully(n);
      expect(s.status).toBe('done');
      expect(product(s.primes)).toBe(n);
      for (const p of s.primes) {
        expect(isProbablePrime(p)).toBe(true);
        expect(list.includes(Number(p))).toBe(false);
      }
    }
  });

  it('works in small chunks exactly as in one go', () => {
    const n = euclidNumber(primesBelow(60));
    let s = startFactoring(n);
    let rounds = 0;
    while (s.status === 'running') {
      s = continueFactoring(s, 500);
      rounds++;
    }
    expect(rounds).toBeGreaterThan(5);
    expect(groupFactors(s.primes)).toEqual(groupFactors(factorFully(n).primes));
  });

  it('stops at the cap on a product of two large primes', () => {
    const n = (B(2) ** B(61) - B(1)) * (B(2) ** B(89) - B(1));
    const s = factorFully(n, { cap: 200_000 });
    expect(s.status).toBe('capped');
    expect(s.smallest).toBeNull();
    expect(s.work).toBeLessThanOrEqual(200_000);
    expect(() => startFactoring(B(1))).toThrow();
  });

  it('certifies a smallest factor found by trial division without factoring the rest', () => {
    const n = B(1_000_003) * (B(2) ** B(61) - B(1)) * (B(2) ** B(89) - B(1));
    const s = factorFully(n, { trialLimit: 2_000_000, smallestOnly: true, cap: 10_000_000 });
    expect(s.status).toBe('done');
    expect(s.smallest).toBe(B(1_000_003));
  });
});

describe('the Euclid–Mullin sequence (OEIS A000945)', () => {
  it('recomputes the first 19 terms live and matches the published ones', () => {
    const terms: bigint[] = [];
    for (let i = 0; i < 19; i++) {
      const s = factorFully(product(terms) + B(1), { cap: 20_000_000, trialLimit: 2_000_000, smallestOnly: true });
      expect(s.status).toBe('done');
      terms.push(s.smallest!);
    }
    expect(terms).toEqual(EUCLID_MULLIN_KNOWN.slice(0, 19));
  }, 120_000);

  it('cites distinct primes, fewer than are known', () => {
    expect(new Set(EUCLID_MULLIN_KNOWN.map(String)).size).toBe(EUCLID_MULLIN_KNOWN.length);
    expect(EUCLID_MULLIN_KNOWN.length).toBe(43);
    expect(EUCLID_MULLIN_TERMS_KNOWN).toBeGreaterThan(EUCLID_MULLIN_KNOWN.length);
    for (const t of EUCLID_MULLIN_KNOWN) if (t < B(10) ** B(20)) expect(isProbablePrime(t)).toBe(true);
    expect(isProbablePrime(EUCLID_MULLIN_KNOWN[27])).toBe(true);
  });
});

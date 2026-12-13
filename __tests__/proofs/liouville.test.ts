import { describe, expect, it } from 'vitest';
import { createSummatorySieve, primesUpTo, summatoryTable } from '@/lib/proofs/liouville';

describe('Liouville and Mertens summatory functions', () => {
  it('matches OEIS A002819 for L(0), …, L(39)', () => {
    const a002819 = [0, 1, 0, -1, 0, -1, 0, -1, -2, -1, 0, -1, -2, -3, -2, -1, 0, -1, -2, -3, -4, -3, -2, -3, -2, -1, 0, -1, -2, -3, -4, -5, -6, -5, -4, -3, -2, -3, -2, -1];
    expect(summatoryTable(39).L).toEqual(a002819);
  });

  it('matches L(10ᵏ) (OEIS A090410) and M(10ᵏ) (OEIS A084237) up to 10⁷, with small segments too', () => {
    const L = [0, -2, -14, -94, -288, -530, -842];
    const M = [-1, 1, 2, -23, -48, 212, 1037];
    for (let k = 1; k <= 7; k++) {
      const sieve = createSummatorySieve(10 ** k, k % 2 ? 1000 : 1 << 15);
      while (sieve.step()) {
        /* run */
      }
      expect(sieve.state.L).toBe(L[k - 1]);
      expect(sieve.state.M).toBe(M[k - 1]);
    }
  });

  it('agrees with direct factorisation term by term', () => {
    const { L, M } = summatoryTable(2000);
    let l = 0;
    let m = 0;
    for (let n = 1; n <= 2000; n++) {
      let k = n;
      let omega = 0;
      let squarefree = true;
      for (let p = 2; p * p <= k; p++) {
        let e = 0;
        while (k % p === 0) {
          k /= p;
          e++;
        }
        omega += e;
        if (e > 1) squarefree = false;
      }
      if (k > 1) omega++;
      l += omega % 2 ? -1 : 1;
      m += squarefree ? (omega % 2 ? -1 : 1) : 0;
      expect(L[n]).toBe(l);
      expect(M[n]).toBe(m);
    }
  });

  it('keeps L(n) ≤ 0 and |M(n)| < √n for 2 ≤ n ≤ 10⁶', () => {
    const sieve = createSummatorySieve(1e6);
    while (sieve.step()) {
      /* run */
    }
    expect(sieve.state.firstPositive).toBeNull();
    expect(sieve.state.maxL).toBe(0);
    expect(sieve.state.maxMertensRatio).toBeLessThan(1);
  });

  it('clamps silly limits', () => {
    expect(createSummatorySieve(Number.NaN).target).toBe(1);
    expect(createSummatorySieve(1e12).target).toBe(1e9);
    expect(primesUpTo(30)).toEqual([2, 3, 5, 7, 11, 13, 17, 19, 23, 29]);
  });
});

import { describe, expect, it } from 'vitest';
import { TWIN_SEARCH_DEFAULT, createTwinSearch, formValue, jacobi, lucasV, runTest, runTwinSearchFor, smallFactorOfPair, startTest, stepTest, testApplies } from '@/lib/twin-primes/proth';
import { isProbablePrime } from '@/lib/abc/factor';
import { TWIN_RECORDS } from '@/lib/twin-primes/records';

const B = BigInt;

describe('Proth and Lucas–Lehmer–Riesel', () => {
  it('computes Jacobi symbols', () => {
    expect(jacobi(B(2), B(7))).toBe(1);
    expect(jacobi(B(3), B(7))).toBe(-1);
    expect(jacobi(B(6), B(9))).toBe(0);
    expect(jacobi(B(1001), B(9907))).toBe(-1);
  });

  it('computes Lucas V sequences', () => {
    // V_n(4, 1): 2, 4, 14, 52, 194
    expect([0, 1, 2, 3, 4].map((k) => lucasV(B(k), B(4), B(1000)))).toEqual([B(2), B(4), B(14), B(52), B(194)]);
  });

  it('agrees with Miller–Rabin on every k·2ⁿ ± 1 with odd k < min(2ⁿ, 300), n ≤ 60', () => {
    for (let n = 2; n <= 60; n++) {
      for (let k = 1; k < 300; k += 2) {
        for (const sign of [1, -1] as const) {
          const f = { k: B(k), n, sign };
          if (!testApplies(f)) continue;
          expect(runTest(f).prime, `${k}·2^${n}${sign > 0 ? '+' : '−'}1`).toBe(isProbablePrime(formValue(f)));
        }
      }
    }
  });

  it('proves known primes and rejects known composites', () => {
    expect(runTest({ k: B(1), n: 127, sign: -1 }).prime).toBe(true); // 2^127 − 1
    expect(runTest({ k: B(1), n: 67, sign: -1 }).prime).toBe(false); // Cole, 1903
    expect(runTest({ k: B(3), n: 189, sign: 1 }).prime).toBe(true); // 3·2^189 + 1 divides F_187
    expect(runTest({ k: B(1), n: 16, sign: 1 }).prime).toBe(true); // F_4 = 65537
  });

  it('steps in slices and stays finite', () => {
    let r = startTest({ k: B(1), n: 521, sign: -1 });
    let steps = 0;
    while (!r.done) {
      r = stepTest(r, 37);
      steps++;
    }
    expect(r.prime).toBe(true);
    expect(steps).toBe(Math.ceil(519 / 37));
    expect(testApplies({ k: B(8), n: 5, sign: 1 })).toBe(false);
    expect(testApplies({ k: B(33), n: 5, sign: 1 })).toBe(false);
  });
});

describe('searching for twins k·2ⁿ ± 1', () => {
  it('finds a twin pair with the default search, so the first view is not empty', () => {
    const { n, kMax } = TWIN_SEARCH_DEFAULT;
    const s = createTwinSearch(n, kMax);
    while (runTwinSearchFor(s, 5));
    expect(s.found[0]).toBe(345);
    const N = B(345) << B(n);
    expect(isProbablePrime(N - B(1)) && isProbablePrime(N + B(1))).toBe(true);
  });

  it('sieves and tests, finding only genuine twin pairs', () => {
    const s = createTwinSearch(100, 10_000);
    while (runTwinSearchFor(s, 2));
    expect(s.tried).toBe(5000);
    expect(s.sievedOut + s.tested).toBe(5000);
    expect(s.sievedOut / s.tried).toBeGreaterThan(0.95);
    expect(s.found.length).toBeGreaterThan(0);
    for (const k of s.found) {
      const N = B(k) << B(100);
      expect(isProbablePrime(N - B(1)) && isProbablePrime(N + B(1))).toBe(true);
    }
    // A brute-force check over the same range finds the same k.
    const brute: number[] = [];
    for (let k = 1; k <= 10_000; k += 2) {
      const N = B(k) << B(100);
      if (isProbablePrime(N - B(1)) && isProbablePrime(N + B(1))) brute.push(k);
    }
    expect(s.found).toEqual(brute);
  }, 60_000);

  it('finds the twins 3·2ⁿ ± 1 for n ≤ 40, and both tests prove them', () => {
    // 3·2ⁿ ± 1: (11, 13), (191, 193), (786431, 786433).
    const ns: number[] = [];
    for (let n = 2; n <= 40; n++) {
      const N = B(3) << B(n);
      if (isProbablePrime(N - B(1)) && isProbablePrime(N + B(1))) ns.push(n);
    }
    expect(ns).toEqual([2, 6, 18]);
    for (const n of ns) expect(runTest({ k: B(3), n, sign: -1 }).prime && runTest({ k: B(3), n, sign: 1 }).prime).toBe(true);
    expect(smallFactorOfPair(B(3), 6)).toBe(0);
    expect(smallFactorOfPair(B(5), 3)).toBe(3); // 39, 41
  });

  it('keeps the record pairs in k·2ⁿ form within the test’s range', () => {
    for (const r of TWIN_RECORDS.filter((r) => r.kind === 'kbn' && r.b === 2)) {
      expect(r.k % B(2)).toBe(B(1));
      expect(r.k < B(1) << B(r.n)).toBe(true);
    }
  });
});

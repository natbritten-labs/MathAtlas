import { describe, expect, it } from 'vitest';
import { farey, arcCounts, mainTerm, majorMask, minorReport, peakHeight, primeCircle, primeWalk, ternarySeries, weightedCount } from '@/lib/goldbach/circle';
import { exceptions } from '@/lib/goldbach/exceptions';
import { exactlyK, fewestPrimes } from '@/lib/goldbach/letters';
import { chance, failureChance, failures, logExpectedFailures, randomWorld } from '@/lib/goldbach/model';
import { FIRST_FAILURE, liouvilleSum, liouvilleSums, liouvilleWindow } from '@/lib/goldbach/polya';
import { primeTable, primesIn, waysByConvolution } from '@/lib/goldbach/partitions';
import { density, firstMissing, sumset } from '@/lib/goldbach/schnirelmann';
import { boostTable, goldbachFactor, pairIntegral, pairIntegralTable, partialSeries, predictedWays, residuePairs, singularSeries, TWIN_PRIME_CONSTANT } from '@/lib/goldbach/series';
import { orderedTriples, primeLadder } from '@/lib/goldbach/three';

describe('the singular series', () => {
  it('counts residue pairs: p − 1 when p divides n, p − 2 when not', () => {
    for (const p of [2, 3, 5, 7, 11]) for (let n = 0; n < 40; n++) expect(residuePairs(n, p)).toBe(n % p === 0 ? p - 1 : p - 2);
  });

  it('the product of the local factors tends to the closed form', () => {
    for (const n of [2, 6, 30, 98, 1000, 2310]) {
      expect(partialSeries(n, 100_000)).toBeCloseTo(singularSeries(n), 5);
      const direct = [2, 3, 5, 7, 11, 13].reduce((s, p) => s * goldbachFactor(n, p), 1);
      expect(partialSeries(n, 13)).toBeCloseTo(direct, 12);
    }
    expect(singularSeries(8)).toBeCloseTo(2 * TWIN_PRIME_CONSTANT, 14);
    expect(singularSeries(9)).toBe(0);
    expect(partialSeries(9, 100)).toBe(0);
  });

  it('averages to 1 over all n, as it must for the total number of pairs to come out right', () => {
    const b = boostTable(200_000);
    let s = 0;
    for (let n = 2; n <= 200_000; n += 2) s += b[n] * 2 * TWIN_PRIME_CONSTANT;
    expect(s / 200_000).toBeCloseTo(1, 3);
    for (const n of [6, 30, 77, 1155, 49_998]) expect(b[n] * 2 * TWIN_PRIME_CONSTANT).toBeCloseTo(n % 2 ? b[n] * 2 * TWIN_PRIME_CONSTANT : singularSeries(n), 12);
  });

  it('predicts the count to within a few percent near half a million', () => {
    const w = waysByConvolution(2 ** 19);
    let actual = 0;
    let expected = 0;
    let worst = 0;
    for (let n = 500_000; n < 502_000; n += 2) {
      const e = predictedWays(n);
      actual += w[n];
      expected += e;
      worst = Math.max(worst, Math.abs(w[n] / e - 1));
    }
    expect(actual / expected).toBeGreaterThan(0.99);
    expect(actual / expected).toBeLessThan(1.01);
    expect(worst).toBeLessThan(0.1);
  });

  it('the tabulated integral matches the direct one', () => {
    const f = pairIntegralTable(1e6);
    for (const n of [10, 100, 12_345, 999_998]) expect(f(n) / pairIntegral(n)).toBeCloseTo(1, 3);
  });
});

describe('the circle method', () => {
  const c = primeCircle(1000);

  it('gives the weighted counts exactly, for two and three primes', () => {
    const two = arcCounts(c, 2);
    const three = arcCounts(c, 3);
    for (const n of [100, 512, 998, 1000]) expect(two[n]).toBeCloseTo(weightedCount(n, 2, 1000), 6);
    for (const n of [101, 501, 999]) expect(three[n] / weightedCount(n, 3, 1000)).toBeCloseTo(1, 9);
  });

  it('major and minor arcs add up to the whole', () => {
    const mask = majorMask(c, 5, 4);
    const rest = mask.map((x) => 1 - x);
    const [a, b, all] = [arcCounts(c, 2, mask), arcCounts(c, 2, rest), arcCounts(c, 2)];
    for (const n of [100, 700, 1000]) expect(a[n] + b[n]).toBeCloseTo(all[n], 6);
    const r = minorReport(c, mask);
    expect(r.energy).toBeCloseTo(primesIn(primeTable(1000)).reduce((s, p) => s + Math.log(p) ** 2, 0), 6);
    // The bound by size really is a bound.
    for (let n = 4; n <= 1000; n += 2) expect(Math.abs(b[n])).toBeLessThanOrEqual(r.minorEnergy + 1e-6);
  });

  it('peaks at a/q with height μ(q)/φ(q)', () => {
    const big = primeCircle(20_000);
    expect(peakHeight(1)).toBe(1);
    expect(peakHeight(4)).toBe(0);
    expect(peakHeight(6)).toBe(0.5);
    const at = (a: number, q: number) => big.re[Math.round((a / q) * big.M)] / big.peak;
    expect(at(1, 2)).toBeCloseTo(-1, 2);
    expect(at(1, 4)).toBeCloseTo(0, 1);
  });

  it('for three primes the main term is close and size alone nearly wins; for two it never does', () => {
    const N = 8000;
    const big = primeCircle(N);
    const mask = majorMask(big, 12, 8);
    const r = minorReport(big, mask);
    const three = arcCounts(big, 3)[7999];
    expect(three / mainTerm(7999, 3)).toBeGreaterThan(0.9);
    expect(three / mainTerm(7999, 3)).toBeLessThan(1.05);
    expect(r.minorEnergy).toBeGreaterThan(mainTerm(8000, 2));
    expect((r.sup * r.minorEnergy) / mainTerm(7999, 3)).toBeLessThan(1.5);
  });

  it('the fractions and the walk', () => {
    expect(farey(5)).toHaveLength(10);
    const primes = primesIn(primeTable(200));
    const end = primeWalk(0, primes).at(-1)!;
    expect(end[0]).toBe(primes.length);
    expect(primeWalk(0.5, primes).at(-1)![0]).toBeCloseTo(2 - primes.length, 9);
    expect(ternarySeries(10)).toBe(0);
    expect(ternarySeries(3 * 5 * 7)).toBeLessThan(ternarySeries(101));
  });
});

describe('random worlds', () => {
  it('has about as many “primes” as there are primes', () => {
    const count = randomWorld(100_000, 5).reduce((a, b) => a + b, 0);
    expect(count).toBeGreaterThan(9200);
    expect(count).toBeLessThan(10_100);
    expect(chance(4)).toBe(0);
    expect(chance(3)).toBe(1);
  });

  it('the chance of failure matches how often it happens', () => {
    const n = 40;
    const runs = 4000;
    let failed = 0;
    for (let s = 0; s < runs; s++) if (failures(randomWorld(n, s), n).includes(n)) failed++;
    const p = failureChance(n);
    expect(Math.abs(failed / runs - p)).toBeLessThan(4 * Math.sqrt((p * (1 - p)) / runs));
  });

  it('the expected number of late failures collapses', () => {
    const exact = (from: number) => {
      let s = 0;
      for (let n = from + 2; n < from + 6000; n += 2) s += failureChance(n);
      return Math.log10(s);
    };
    // The quick formula errs on the side of too many failures.
    expect(logExpectedFailures(1000)).toBeGreaterThan(exact(1000));
    expect(logExpectedFailures(4e18)).toBeLessThan(-1e14);
  });
});

describe('Pólya', () => {
  it('two ways of summing λ agree', () => {
    const s = liouvilleSums(200_000);
    for (const x of [1, 2, 10, 999, 54_321, 200_000]) expect(liouvilleSum(x)).toBe(s[x]);
    expect(liouvilleSum(5_000_000)).toBe(liouvilleSums(5_000_000)[5_000_000]);
    for (let x = 2; x <= 200_000; x++) if (s[x] > 0) throw new Error(String(x));
  });

  it('fails first at 906,150,257 and is 1 at Lehman’s 906,180,359', () => {
    const w = liouvilleWindow(906_150_000, 31_000);
    expect(w.findIndex((v) => v > 0) + 906_150_000).toBe(FIRST_FAILURE);
    expect(w[906_180_359 - 906_150_000]).toBe(1);
    // A separate full sieve gave these two values.
    expect(liouvilleSum(100_000_000)).toBe(-3884);
    expect(w[0]).toBe(-16);
  });
});

describe('the letters', () => {
  it('Goldbach’s margin note, with 1 as a prime, and the modern form', () => {
    const N = 2000;
    const table = primeTable(N);
    for (let n = 3; n <= 300; n++) expect(exactlyK(n, 3, true), `${n}`).not.toBeNull();
    expect(exactlyK(2, 3, true)).toBeNull();
    for (let n = 6; n <= N; n++) expect(exactlyK(n, 3, false, table), `${n}`).not.toBeNull();
    for (const n of [1, 2, 3, 4, 5]) expect(exactlyK(n, 3, false)).toBeNull();
    expect(exactlyK(12, 2, false)).toEqual([7, 5]);
  });

  it('nobody up to 2000 needs more than three primes', () => {
    const f = fewestPrimes(2000, false);
    expect(Math.max(...f)).toBe(3);
    expect(f[1]).toBe(0);
    expect([f[2], f[4], f[27], f[11]]).toEqual([1, 2, 3, 1]);
  });
});

describe('exceptions', () => {
  it('two primes: none. Squares: they stop. Powers of 2: they do not', () => {
    expect(exceptions('two-primes', 20_000)).toEqual([]);
    // OEIS A020495, apart from 1.
    const squares = exceptions('prime-square', 100_000);
    expect(squares.slice(0, 12)).toEqual([10, 34, 58, 85, 91, 130, 214, 226, 370, 526, 706, 730]);
    expect(squares.at(-1)).toBe(21679);
    expect(exceptions('prime-twice-square', 100_000)).toEqual([5777, 5993]);
    const powers = exceptions('prime-power-of-two', 20_000);
    expect(powers.slice(0, 6)).toEqual([127, 149, 251, 331, 337, 373]);
    expect(powers.length).toBeGreaterThan(500);
  });
});

describe('Schnirelmann density', () => {
  it('squares, evens and the primes', () => {
    const N = 2000;
    const odds = Uint8Array.from({ length: N + 1 }, (_, i) => (i === 0 || i % 2 ? 1 : 0));
    expect(density(odds).value).toBe(0.5);
    expect(firstMissing(sumset(odds, odds))).toBe(0);
    const P = primeTable(N);
    P[0] = 1;
    P[1] = 1;
    const two = sumset(P, P);
    const a = density(P).value;
    expect(density(two).value).toBeGreaterThanOrEqual(2 * a - a * a);
    expect(firstMissing(sumset(two, P))).toBe(0);
  });
});

describe('three primes', () => {
  it('counts triples', () => {
    const t = orderedTriples(400);
    const primes = primesIn(primeTable(400)).filter((p) => p > 2);
    const slow = (n: number) => primes.reduce((s, p) => s + primes.reduce((u, q) => u + (primes.includes(n - p - q) ? 1 : 0), 0), 0);
    for (const n of [9, 11, 101, 301]) expect(t[n]).toBe(slow(n));
    for (let n = 9; n <= 400; n += 2) expect(t[n]).toBeGreaterThan(0);
  });

  it('a ladder covers every odd number it claims, and says when it sticks', () => {
    const { rungs, stuck } = primeLadder(100, 50_000);
    expect(stuck).toBe(0);
    const table = primeTable(60_000);
    for (let n = 7; n <= 50_000; n += 2) expect(rungs.some((r) => table[r.prime] && n - r.prime >= 4 && n <= r.reach), `${n}`).toBe(true);
    expect(primeLadder(10, 1000).stuck).toBe(113);
  });
});

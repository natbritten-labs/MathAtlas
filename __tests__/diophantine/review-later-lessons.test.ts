import { describe, expect, it } from 'vitest';
import { FORMS, formRoots, searchThue, smallValues, thueConstant } from '@/lib/diophantine/thue';
import { bakerDavenport, classNumbers, fibonacciPowerSieve, searchThreeTwo } from '@/lib/diophantine/linear-forms';
import { approximationLattice, lll, lllApproximations, smoothNumbers, sUnitSolutions } from '@/lib/diophantine/subspace';
import { expectedReducedCount, expectedCount, gaussKuzmin, KHINCHIN, LEVY, runningGeometricMean, sampleOne } from '@/lib/diophantine/metric';
import { LITTLEWOOD_PAIRS, splitById, startLittlewood, stepLittlewood } from '@/lib/diophantine/littlewood';
import { numberValue } from '@/lib/diophantine/numbers';

/**
 * Checks behind the Thue, linear-forms, subspace, metric and Littlewood lessons: the published
 * constants and counts the pages quote, and the outcomes their callouts and narrations describe.
 */

describe('metric constants', () => {
  it('matches the quoted values of Khinchin’s and Lévy’s constants', () => {
    expect(KHINCHIN).toBeCloseTo(2.685452001065306, 14);
    expect(LEVY).toBeCloseTo(1.1865691104156254, 14);
    expect(Math.exp(LEVY)).toBeCloseTo(3.2758229187218113, 13);
  });

  it('writes Gauss–Kuzmin as −log₂(1 − 1/(k + 1)²), with the quoted percentages', () => {
    for (let k = 1; k <= 50; k++) expect(gaussKuzmin(k)).toBeCloseTo(-Math.log2(1 - 1 / (k + 1) ** 2), 14);
    expect(gaussKuzmin(1)).toBeCloseTo(0.415, 3);
    expect(gaussKuzmin(2)).toBeCloseTo(0.17, 3);
    expect(gaussKuzmin(3)).toBeCloseTo(0.093, 3);
  });

  it('keeps e on the Khinchin–Lévy chart (y up to 7 and 2.4) and √2 at its exact values', () => {
    const e = sampleOne(numberValue('e', 2000));
    const gm = runningGeometricMean(e.terms);
    expect(Math.max(...gm)).toBeLessThan(7);
    expect(Math.max(...e.logQ.map((l, i) => l / (i + 1)))).toBeLessThan(2.4);
    const r2 = sampleOne(numberValue('sqrt2', 2000));
    expect(runningGeometricMean(r2.terms).at(-1)).toBeCloseTo(2, 10);
    expect(r2.logQ.at(-1)! / r2.logQ.length).toBeCloseTo(Math.log(1 + Math.SQRT2), 2);
  });

  it('gives reduced fractions about 6/π² of the plain expected count', () => {
    const psi = (q: number) => 1 / (2 * q);
    const ratio = expectedReducedCount(psi, 100_000) / expectedCount(psi, 100_000);
    expect(ratio).toBeGreaterThan(0.6);
    expect(ratio).toBeLessThan(0.64);
  });
});

describe('S-unit equations', () => {
  it('finds de Weger’s 63 solutions of a + b = c over 2, 3, 5, 7, the largest 1 + 4374 = 4375', () => {
    const sols = sUnitSolutions([2, 3, 5, 7], 1e7);
    expect(sols).toHaveLength(63);
    expect(sols.reduce((m, s) => (s[2] > m[2] ? s : m))).toEqual([1, 4374, 4375]);
    // Nothing further out, up to the largest limit the demo reaches without trimming.
    const smooth = smoothNumbers([2, 3, 5, 7], 1e12);
    expect(sUnitSolutions([2, 3, 5, 7], smooth[2499])).toHaveLength(63);
  });

  it('finds 17 over 2, 3, 5 and 4 over 2, 3', () => {
    expect(sUnitSolutions([2, 3, 5], 1e9)).toHaveLength(17);
    expect(sUnitSolutions([2, 3], 1e12)).toHaveLength(4);
  });
});

describe('LLL', () => {
  it('returns a size-reduced basis that satisfies the Lovász condition', () => {
    const alphas = [numberValue('sqrt2', 80), numberValue('sqrt3', 80)];
    const { basis } = lll(approximationLattice(alphas, 12));
    // Gram–Schmidt in doubles is enough to check the inequalities with a margin.
    const v = basis.map((r) => r.map(Number));
    const bstar: number[][] = [];
    const mu: number[][] = [];
    for (let i = 0; i < v.length; i++) {
      let w = v[i].slice();
      mu[i] = [];
      for (let j = 0; j < i; j++) {
        const nj = bstar[j].reduce((s, x) => s + x * x, 0);
        mu[i][j] = v[i].reduce((s, x, t) => s + x * bstar[j][t], 0) / nj;
        w = w.map((x, t) => x - mu[i][j] * bstar[j][t]);
      }
      bstar.push(w);
    }
    const n2 = bstar.map((w) => w.reduce((s, x) => s + x * x, 0));
    for (let i = 1; i < v.length; i++) {
      for (let j = 0; j < i; j++) expect(Math.abs(mu[i][j])).toBeLessThanOrEqual(0.5 + 1e-6);
      expect(n2[i]).toBeGreaterThanOrEqual((0.75 - mu[i][i - 1] ** 2) * n2[i - 1] * (1 - 1e-9));
    }
  });

  it('finds the search’s record q = 20586 for √2, √3 at the default weight 10⁸', () => {
    const { results } = lllApproximations([numberValue('sqrt2', 80), numberValue('sqrt3', 80)], 8);
    expect(results[0].q).toBe(BigInt(20586));
    expect(results[0].dirichletRatio).toBeLessThan(1);
  });
});

describe('Baker–Davenport reduction', () => {
  it('cuts 10^L to about 3.3·L in one step, so the first bound is not always a few hundred', () => {
    for (const L of [10, 60, 400]) {
      const first = bakerDavenport(1, L)[0].after;
      expect(first).toBeGreaterThan(3.2 * L);
      expect(first).toBeLessThan(3.5 * L + 20);
    }
  });

  it('ends at a bound the exact search covers, and finds Catalan’s 3² − 2³ = 1', () => {
    for (const c of [1, -1, 5, -5, 7, -7, 13, 23, -13, 65]) {
      const steps = bakerDavenport(c, 60);
      const final = steps[steps.length - 1].after;
      // The reduction needs 2^a ≥ 2|c|; the final bound must cover everything below that.
      expect(final).toBeGreaterThanOrEqual(Math.log2(2 * Math.abs(c)));
      expect(final).toBeLessThan(20);
    }
    expect(searchThreeTwo(1, 20)).toEqual([
      [1, 1],
      [3, 2],
    ]);
  });
});

describe('class numbers and Fibonacci powers', () => {
  it('extends a class-number list with `from` exactly as a full computation would', () => {
    const whole = classNumbers(3000);
    expect([...classNumbers(1200), ...classNumbers(3000, 1201)]).toEqual(whole);
    expect(whole.filter(([, h]) => h === 1).map(([D]) => D)).toEqual([-3, -4, -7, -8, -11, -19, -43, -67, -163]);
  });

  it('only reaches 144 once N ≥ 12, so the callout must not name it for smaller N', () => {
    const at10 = fibonacciPowerSieve(10).powers.filter(([, , k]) => k > 0);
    expect(at10.map(([n]) => n)).toEqual([6]);
    const at300 = fibonacciPowerSieve(300).powers.filter(([, , k]) => k > 0);
    expect(at300.map(([n, b, k]) => [n, Number(b), k])).toEqual([
      [6, 2, 3],
      [12, 12, 2],
    ]);
  });
});

describe('Thue equations', () => {
  it('recovers every published list of solutions of F = 1 at the default search range', () => {
    for (const f of FORMS) {
      const found = searchThue(f.coeffs, 1, 316).map(([x, y]) => `${x},${y}`).sort();
      expect(found).toEqual(f.knownOne!.map(([x, y]) => `${x},${y}`).sort());
    }
  });

  it('has small values above the C·M/y^d line only at small y, as the callout says', () => {
    for (const f of FORMS) {
      const d = f.coeffs.length - 1;
      const C = Math.max(...formRoots(f.coeffs).map((t) => Math.min(1e6, thueConstant(f.coeffs, t))));
      for (const M of [1, 10, 100, 1000]) {
        const top = Math.log10(C * M);
        const above = smallValues(f.coeffs, 400, M).filter((v) => v.log10Dist > top - d * v.log10y);
        for (const v of above) expect(v.y).toBeLessThanOrEqual(12);
      }
    }
  });
});

describe('Littlewood sweeps', () => {
  const lastRecord = (a: string, b: string | null, p: number | null, Q: number) => {
    const s = startLittlewood();
    const sa = splitById(a);
    const sb = b ? splitById(b) : null;
    while (stepLittlewood(s, sa, sb, p, 200_000, Q));
    return s.records[s.records.length - 1];
  };

  it('can go a long way without a new record, so callouts must not promise a steady rate', () => {
    const pi = LITTLEWOOD_PAIRS.find((p) => p.id === 'sqrt2-pi')!;
    expect(lastRecord(pi.a, pi.b, null, 1_000_000).q).toBe(113);
    expect(lastRecord('phi', null, 7, 1_000_000).q).toBe(343);
  });

  it('gives finite, positive record values for every pair', () => {
    for (const pair of LITTLEWOOD_PAIRS) {
      const r = lastRecord(pair.a, pair.b, null, 200_000);
      expect(Number.isFinite(r.value)).toBe(true);
      expect(r.value).toBeGreaterThan(0);
      expect(r.value).toBeLessThan(0.1);
    }
  });
});

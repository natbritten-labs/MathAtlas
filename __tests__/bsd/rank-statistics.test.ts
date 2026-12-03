import { describe, expect, it, vi } from 'vitest';
import { getEntry } from '@/lib/bsd/catalogue';
import { invariants } from '@/lib/bsd/curve';
import { countPoints, traceOfFrobenius } from '@/lib/langlands/elliptic';
import { primesUpTo } from '@/lib/langlands/arith';
import { analyticRank, lValue } from '@/lib/langlands/lfunction';
import { coefficientsNeeded, lCoefficients } from '@/lib/bsd/formula';
import { kroneckerAtPrime, kroneckerTable } from '@/lib/bsd/experiment';
import {
  alternatingCorankDistribution,
  bhargavaShankarBounds,
  createTwistFamily,
  fitLine,
  fundamentalDiscriminants,
  goodTwistPrimes,
  HEURISTIC_RANK_CEILING,
  kernelDimension,
  kronecker,
  moments,
  randomAlternatingMatrix,
  RANK_RECORDS,
  rankBoundFromAverage,
  sampleSelmerDimension,
  seededRandom,
  selmerDistribution,
  tallyTwists,
  twistAt,
  twistEquation,
  twistFamily,
} from '@/lib/bsd/rank-statistics';

vi.setConfig({ testTimeout: 30_000 });

const E11 = getEntry('11a1');
const E37 = getEntry('37a1');
const families = {
  '11a1': twistFamily(E11.curve, 11, 1, 200),
  '37a1': twistFamily(E37.curve, 37, -1, 200),
};

describe('twist equations', () => {
  it('a_p(E_d) = (d/p)·a_p(E) for every prime 3 < p < 200 not dividing dN', () => {
    const primes = primesUpTo(200);
    for (const entry of [E11, E37]) {
      for (const d of [-200, -163, -84, -8, -7, -4, -3, 5, 8, 12, 13, 33, 37, 44, 105, 188, 197]) {
        if (!fundamentalDiscriminants(200).includes(d)) continue;
        const Ed = twistEquation(entry.curve, d);
        expect(Ed).not.toBeNull();
        for (const p of goodTwistPrimes(entry.curve, d, primes)) {
          expect(traceOfFrobenius(Ed!, p) + 0).toBe(kroneckerAtPrime(d, p) * traceOfFrobenius(entry.curve, p) + 0);
        }
      }
    }
  });

  it('the twist by 1 is the short model of E itself, with the same counts', () => {
    const E1 = twistEquation(E37.curve, 1)!;
    const { c4, c6 } = invariants(E37.curve);
    expect(E1).toEqual({ a1: 0, a2: 0, a3: 0, a4: -27 * c4, a6: -54 * c6 });
    for (const p of [5, 7, 11, 101, 199]) expect(countPoints(E1, p)).toBe(countPoints(E37.curve, p));
  });

  it('refuses coefficients beyond 2^53', () => {
    expect(twistEquation(E11.curve, 10_000_001)).toBeNull();
  });

  it('lists fundamental discriminants', () => {
    expect(fundamentalDiscriminants(12)).toEqual([-11, -8, -7, -4, -3, 5, 8, 12]);
    expect(fundamentalDiscriminants(0)).toEqual([]);
  });

  it('kronecker agrees with the table and is odd for negative d', () => {
    for (const d of [-7, -4, 5, 8, 13, -15]) {
      const t = kroneckerTable(d, 60);
      for (let m = 1; m <= 60; m++) expect(kronecker(d, m)).toBe(t[m]);
      expect(kronecker(d, -1)).toBe(d < 0 ? -1 : 1);
    }
    expect(kronecker(5, 0)).toBe(0);
  });
});

describe('root numbers and ranks of twists', () => {
  it('finds the conductor and root number with a clear margin', () => {
    for (const twists of Object.values(families)) {
      expect(twists.length).toBe(122);
      for (const t of twists) {
        expect(t.residual).toBeLessThan(1e-9);
        expect(t.nextResidual).toBeGreaterThan(1e-4);
      }
    }
  });

  it('agrees with w(E_d) = w(E)·χ_d(−N) whenever gcd(d, N) = 1', () => {
    let checked = 0;
    for (const twists of Object.values(families)) {
      for (const t of twists) {
        if (t.predictedRootNumber === null) continue;
        expect(t.rootNumber).toBe(t.predictedRootNumber);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(220);
  });

  it('conductors: N·d² when gcd(d, N) = 1, N·d²/gcd otherwise (semistable odd N)', () => {
    for (const [N, twists] of [[11, families['11a1']], [37, families['37a1']]] as const) {
      for (const t of twists) {
        const g = t.d % N === 0 ? N : 1;
        expect(t.conductor).toBe((N * t.d * t.d) / g);
      }
    }
  });

  it('w = (−1)^rank for every twist, and about half have w = −1', () => {
    for (const twists of Object.values(families)) {
      const tally = tallyTwists(twists);
      expect(tally.parityFailures).toBe(0);
      expect(tally.proportionMinusOne!).toBeGreaterThan(0.35);
      expect(tally.proportionMinusOne!).toBeLessThan(0.65);
      expect(tally.byRank[0] + tally.byRank[1] + tally.byRank[2]).toBe(tally.total);
      expect(tally.byRank[2]).toBeGreaterThan(0);
      expect(tally.byRank[2]).toBeLessThan(tally.total / 5);
    }
  });

  it('the fast series matches the integral for L(E_d, 1), and vanishing twists have analytic rank ≥ 2', () => {
    const family = createTwistFamily(E11.curve, 11, 1, 60);
    for (const d of [-7, 5, 8, -47, 12]) {
      const t = twistAt(family, d);
      if (t.rootNumber !== 1) continue;
      const maxN = coefficientsNeeded(t.conductor);
      const chi = kroneckerTable(d, maxN);
      const base = lCoefficients(E11.curve, maxN);
      const a = new Float64Array(maxN + 1);
      for (let n = 1; n <= maxN; n++) a[n] = base[n] * chi[n];
      const data = { conductor: t.conductor, rootNumber: 1 as const, coefficients: a };
      expect(Math.abs(t.value - lValue(data, 1))).toBeLessThan(1e-8);
      if (t.rank >= 2) expect(analyticRank(data)).toBeGreaterThanOrEqual(2);
    }
    const r47 = twistAt(family, -47);
    expect(r47.rank).toBe(2);
    expect(Math.abs(r47.value)).toBeLessThan(1e-12);
  });

  it('the tally of an empty list is all null, never NaN', () => {
    const t = tallyTwists([]);
    expect(t.proportionMinusOne).toBeNull();
    expect(t.meanRank).toBeNull();
  });
});

describe('the Poonen–Rains model', () => {
  it('probabilities sum to 1 and the mean size of Sel_p is p + 1', () => {
    for (const p of [2, 3, 5, 7]) {
      const m = moments(p, selmerDistribution(p, 40));
      expect(Math.abs(m.total - 1)).toBeLessThan(1e-12);
      expect(Math.abs(m.meanSize - (p + 1))).toBeLessThan(1e-9);
    }
  });

  it('matches the stated formula for p = 2', () => {
    let c = 1;
    for (let j = 0; j < 80; j++) c /= 1 + 2 ** -j;
    const d = selmerDistribution(2, 4);
    expect(d[0]).toBeCloseTo(c, 14);
    expect(d[1]).toBeCloseTo(c * 2, 14);
    expect(d[2]).toBeCloseTo(c * 2 * (2 / 3), 14);
    expect(d[3]).toBeCloseTo(c * 2 * (2 / 3) * (2 / 7), 14);
    expect(selmerDistribution(1, 3)).toEqual([]);
  });

  it('the alternating-matrix chain is exact: it matches every matrix over 𝔽₂ for n ≤ 6 and 𝔽₃ for n ≤ 4', () => {
    for (const [p, nMax] of [[2, 6], [3, 4]] as const) {
      for (let n = 1; n <= nMax; n++) {
        const pairs: [number, number][] = [];
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pairs.push([i, j]);
        const counts = new Array<number>(n + 1).fill(0);
        const total = p ** pairs.length;
        for (let code = 0; code < total; code++) {
          const M = Array.from({ length: n }, () => new Array<number>(n).fill(0));
          let c = code;
          for (const [i, j] of pairs) {
            const v = c % p;
            c = Math.floor(c / p);
            M[i][j] = v;
            M[j][i] = (p - v) % p;
          }
          counts[kernelDimension(M, p)]++;
        }
        const exact = alternatingCorankDistribution(n, p);
        counts.forEach((k, i) => expect(exact[i] ?? 0).toBeCloseTo(k / total, 12));
      }
    }
  });

  it('the chain, averaged over two consecutive sizes, converges to Poonen–Rains', () => {
    for (const p of [2, 3, 5]) {
      const a = alternatingCorankDistribution(40, p);
      const b = alternatingCorankDistribution(41, p);
      const pr = selmerDistribution(p, 12);
      pr.forEach((q, n) => expect(Math.abs(((a[n] ?? 0) + (b[n] ?? 0)) / 2 - q)).toBeLessThan(1e-10));
    }
  });

  it('random alternating matrices are alternating, and the sampled law is close to the prediction', () => {
    const rng = seededRandom(12345);
    const M = randomAlternatingMatrix(7, 5, rng);
    for (let i = 0; i < 7; i++) {
      expect(M[i][i]).toBe(0);
      for (let j = 0; j < 7; j++) expect((M[i][j] + M[j][i]) % 5).toBe(0);
    }
    const counts = new Array<number>(8).fill(0);
    const samples = 4000;
    for (let s = 0; s < samples; s++) counts[Math.min(7, sampleSelmerDimension(2, rng))]++;
    const pr = selmerDistribution(2, 7);
    for (let n = 0; n < 4; n++) expect(Math.abs(counts[n] / samples - pr[n])).toBeLessThan(0.03);
  });

  it('kernel dimension: identity 0, zero matrix n, a 2 × 2 alternating block rank 2', () => {
    expect(kernelDimension([[1, 0], [0, 1]], 3)).toBe(0);
    expect(kernelDimension([[0, 0, 0], [0, 0, 0], [0, 0, 0]], 2)).toBe(3);
    expect(kernelDimension([[0, 1], [-1, 0]], 5)).toBe(0);
    expect(kernelDimension([], 2)).toBe(0);
  });
});

describe('averages and bounds', () => {
  it('the published averages follow σ(n)', () => {
    const data = bhargavaShankarBounds();
    expect(data.selmer.map((s) => s.average)).toEqual([3, 4, 7, 6]);
    for (const s of data.selmer) expect(s.average).toBe(s.sigma);
    expect(data.averageRankBound).toBe(0.885);
    expect(data.rankPartProportion).toBe(0.6648);
  });

  it('the convexity bound: 3/2 from Sel_2, 7/6 from Sel_3, 5/4 from Sel_4, 21/20 from Sel_5', () => {
    expect(rankBoundFromAverage(2, 3)!.bound).toBeCloseTo(1.5, 12);
    expect(rankBoundFromAverage(3, 4)!.bound).toBeCloseTo(7 / 6, 12);
    expect(rankBoundFromAverage(4, 7)!.bound).toBeCloseTo(1.25, 12);
    expect(rankBoundFromAverage(5, 6)!.bound).toBeCloseTo(1.05, 12);
    expect(rankBoundFromAverage(5, 1)!.bound).toBeCloseTo(0, 12);
    expect(rankBoundFromAverage(1, 3)).toBeNull();
    expect(rankBoundFromAverage(2, 0.5)).toBeNull();
  });

  it('the bound holds for every curve-by-curve distribution: r ≤ a·n^r + b at every rank', () => {
    for (const n of [2, 3, 4, 5]) {
      for (const avg of [1.5, 3, 6, 40]) {
        const { k } = rankBoundFromAverage(n, avg)!;
        const a = 1 / (n ** (k + 1) - n ** k);
        const b = k - a * n ** k;
        for (let r = 0; r < 12; r++) expect(r).toBeLessThanOrEqual(a * n ** r + b + 1e-12);
      }
    }
  });

  it('records grow and sit above the heuristic ceiling', () => {
    expect(RANK_RECORDS.map((r) => r.rank)).toEqual([28, 29]);
    for (const r of RANK_RECORDS) expect(r.rank).toBeGreaterThan(HEURISTIC_RANK_CEILING);
  });

  it('fits a line, and refuses one point', () => {
    const fit = fitLine([0, 1, 2, 3].map((x) => ({ x, y: 2 * x + 1 })))!;
    expect(fit.slope).toBeCloseTo(2, 12);
    expect(fit.intercept).toBeCloseTo(1, 12);
    expect(fitLine([{ x: 1, y: 1 }])).toBeNull();
    expect(fitLine([{ x: 1, y: 1 }, { x: 1, y: 2 }])).toBeNull();
  });
});

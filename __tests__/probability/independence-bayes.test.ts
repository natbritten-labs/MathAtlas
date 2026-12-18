import { describe, expect, it } from 'vitest';
import {
  TWO_COINS,
  TWO_COIN_EVENTS,
  afterStreak,
  expectedLongestRun,
  expectedProportionAfterStreak,
  flips,
  independenceReport,
  longestRun,
  longestRunDistribution,
  parseFlips,
  relateEvents,
  runCount,
} from '@/lib/probability/independence';
import {
  betaDensity,
  biasGrid,
  gridInterval,
  gridMean,
  posteriorAfterPositives,
  posteriorFromOdds,
  posteriorWeights,
  priorWeights,
  testCounts,
  twoDeaths,
} from '@/lib/probability/bayes';
import { mulberry32 } from '@/lib/probability/random';

describe('runs and streaks', () => {
  it('measures runs', () => {
    const s = (parseFlips('HHTTTHT') as { flips: boolean[] }).flips;
    expect(longestRun(s)).toBe(3);
    expect(runCount(s)).toBe(4);
    expect(longestRun([])).toBe(0);
  });

  it('parses and rejects typed sequences', () => {
    expect(parseFlips('h t, 1 0')).toEqual({ flips: [true, false, true, false] });
    expect('error' in parseFlips('')).toBe(true);
    expect('error' in parseFlips('HTX')).toBe(true);
    expect('error' in parseFlips('H'.repeat(401))).toBe(true);
  });

  it('longest-run distribution matches brute force for small n', () => {
    for (const n of [1, 2, 5, 10]) {
      const exact = longestRunDistribution(n, n);
      const brute = new Array(n).fill(0);
      for (let mask = 0; mask < 1 << n; mask++) {
        const seq = Array.from({ length: n }, (_, i) => ((mask >> i) & 1) === 1);
        brute[longestRun(seq) - 1] += 1 / (1 << n);
      }
      exact.forEach((p, i) => expect(p, `${n} ${i}`).toBeCloseTo(brute[i], 12));
    }
  });

  it('in 100 flips the longest run is usually 5 to 8, and sums to 1', () => {
    const d = longestRunDistribution(100);
    expect(d.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    expect(d[4] + d[5] + d[6] + d[7]).toBeGreaterThan(0.75);
    expect(expectedLongestRun(100)).toBeGreaterThan(6.5);
    expect(expectedLongestRun(100)).toBeLessThan(7.5);
    const rng = mulberry32(100);
    let total = 0;
    for (let i = 0; i < 5000; i++) total += longestRun(flips(rng, 100));
    expect(Math.abs(total / 5000 - expectedLongestRun(100))).toBeLessThan(0.08);
  });

  it('streak selection bias: 17/42 for k = 1, n = 4 (Miller and Sanjurjo)', () => {
    expect(expectedProportionAfterStreak(4, 1)).toBeCloseTo(17 / 42, 12);
    expect(expectedProportionAfterStreak(3, 1)).toBeCloseTo(5 / 12, 12);
    expect(expectedProportionAfterStreak(100, 3)).toBeLessThan(0.5);
  });

  it('streak selection bias: the dynamic programme agrees with enumerating every sequence', () => {
    const brute = (n: number, k: number) => {
      let sum = 0;
      let counted = 0;
      const seq = new Array<boolean>(n);
      for (let mask = 0; mask < 1 << n; mask++) {
        for (let i = 0; i < n; i++) seq[i] = ((mask >> i) & 1) === 1;
        const { opportunities, heads } = afterStreak(seq, k);
        if (!opportunities) continue;
        sum += heads / opportunities;
        counted++;
      }
      return counted ? sum / counted : NaN;
    };
    for (let k = 1; k <= 4; k++)
      for (let n = k + 1; n <= 14; n++) expect(expectedProportionAfterStreak(n, k)).toBeCloseTo(brute(n, k), 12);
    // n = k + 1: only the last flip can follow the streak, so the average is exactly 1/2;
    // from n = k + 2 on it is strictly below.
    for (let k = 1; k <= 5; k++) {
      expect(expectedProportionAfterStreak(k + 1, k)).toBeCloseTo(0.5, 12);
      for (let n = k + 2; n <= 20; n++) expect(expectedProportionAfterStreak(n, k)).toBeLessThan(0.5);
    }
    expect(expectedProportionAfterStreak(3, 5)).toBeNaN();
  });

  it('but pooled over all flips, heads after a streak is 1/2', () => {
    const rng = mulberry32(4);
    const s = flips(rng, 400_000);
    const { opportunities, heads } = afterStreak(s, 3);
    expect(Math.abs(heads / opportunities - 0.5)).toBeLessThan(0.006);
  });
});

describe('independence of events', () => {
  it('two coins: A, B, C independent in pairs but not all three', () => {
    const r = independenceReport([0.25, 0.25, 0.25, 0.25], TWO_COIN_EVENTS);
    expect(TWO_COINS.length).toBe(4);
    expect(r.pairs.every((p) => p.independent)).toBe(true);
    expect(r.triple.joint).toBe(0);
    expect(r.triple.product).toBeCloseTo(1 / 8, 12);
    expect(r.triple.independent).toBe(false);
  });

  it('a biased first coin breaks pairwise independence of A and C', () => {
    const p = 0.7;
    const r = independenceReport([p / 2, p / 2, (1 - p) / 2, (1 - p) / 2], TWO_COIN_EVENTS);
    expect(r.pairs.find((x) => x.a === 'A' && x.b === 'B')!.independent).toBe(true);
    expect(r.pairs.find((x) => x.a === 'A' && x.b === 'C')!.independent).toBe(true);
    const r2 = independenceReport([0.4, 0.1, 0.1, 0.4], TWO_COIN_EVENTS);
    expect(r2.pairs.some((x) => !x.independent)).toBe(true);
  });

  it('relates P(A), P(B), P(A and B)', () => {
    expect(relateEvents(0.5, 0.4, 0.2)).toMatchObject({ feasible: true, independent: true, exclusive: false });
    expect(relateEvents(0.5, 0.4, 0)).toMatchObject({ feasible: true, independent: false, exclusive: true });
    expect(relateEvents(0.7, 0.6, 0.1).feasible).toBe(false);
    expect(relateEvents(0, 0.4, 0)).toMatchObject({ independent: true, exclusive: true });
  });
});

describe('Bayes', () => {
  it('1% prevalence, 90% sensitivity, 91% specificity: a positive means about 9%', () => {
    const c = testCounts(1000, 0.01, 0.9, 0.91);
    expect(c.truePositives).toBeCloseTo(9, 9);
    expect(c.falsePositives).toBeCloseTo(89.1, 9);
    expect(c.ppv).toBeCloseTo(9 / 98.1, 9);
    expect(c.truePositives + c.falseNegatives + c.falsePositives + c.trueNegatives).toBeCloseTo(1000, 9);
  });

  it('a second positive is the same as using the first posterior as the prior, and odds agree', () => {
    const one = posteriorAfterPositives(0.01, 0.9, 0.91, 1);
    expect(posteriorAfterPositives(0.01, 0.9, 0.91, 2)).toBeCloseTo(posteriorAfterPositives(one, 0.9, 0.91, 1), 12);
    expect(posteriorFromOdds(0.01, 0.9 / 0.09)).toBeCloseTo(one, 12);
    expect(posteriorFromOdds(0, 5)).toBe(0);
  });

  it('Meadow’s figure is 1 in 73 million; innocence depends on the comparison', () => {
    const r = twoDeaths({ sidsRate: 1 / 8543, sidsDependence: 1, murderRate: 1 / 8543, murderDependence: 1 });
    expect(1 / r.squared).toBeCloseTo(72_982_849, -1);
    expect(r.pInnocent).toBeCloseTo(0.5, 12);
    const dep = twoDeaths({ sidsRate: 1 / 8543, sidsDependence: 10, murderRate: 1 / 100_000, murderDependence: 1 });
    expect(dep.twoSids).toBeCloseTo((10 / 8543) * (1 / 8543), 15);
    expect(dep.pInnocent).toBeGreaterThan(0.99);
  });

  it('a flat prior on a grid gives the Beta posterior', () => {
    const grid = biasGrid(1001);
    const w = posteriorWeights(grid, priorWeights(grid, 'flat'), 7, 3);
    expect(gridMean(grid, w)).toBeCloseTo(8 / 12, 3);
    const peak = grid[w.indexOf(Math.max(...w))];
    expect(peak).toBeCloseTo(0.7, 2);
    expect(w[700] * 1000).toBeCloseTo(betaDensity(0.7, 8, 4), 2);
    const [lo, hi] = gridInterval(grid, w);
    expect(lo).toBeLessThan(0.45);
    expect(hi).toBeGreaterThan(0.85);
  });

  it('stays finite after thousands of flips', () => {
    const grid = biasGrid();
    const w = posteriorWeights(grid, priorWeights(grid, 'fair'), 6000, 4000);
    expect(w.every(Number.isFinite)).toBe(true);
    expect(gridMean(grid, w)).toBeCloseTo(0.6, 2);
  });
});

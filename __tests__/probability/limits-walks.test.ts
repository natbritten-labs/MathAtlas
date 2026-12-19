import { describe, expect, it } from 'vitest';
import { SOURCES, checkpoints, coinMeanPaths, distanceFromNormal, galtonDrop, getSource, runningMeanPath, runningMeanWithExit, sampleMeansOf, scaledSums, tailShare } from '@/lib/probability/limits';
import { binomialDeviation, sumDistribution } from '@/lib/probability/variance';
import {
  POLYA_3D,
  aheadDistribution,
  arcsineCdf,
  originProbabilities,
  returnByStep,
  ruinExpectedDuration,
  ruinPath,
  ruinWinProbability,
  simulateReturns,
  stepsAhead,
  walkPath,
} from '@/lib/probability/random-walk';
import {
  arrivals,
  countTable,
  gaps,
  headways,
  inspection,
  memoryCheck,
  simulatePassengers,
  waitAt,
  windowCounts,
} from '@/lib/probability/poisson-process';
import { BORTKIEWICZ_ALL, BORTKIEWICZ_TEN, EXCLUDED_CORPS, HORSE_KICKS } from '@/lib/probability/horse-kicks';
import { mulberry32 } from '@/lib/probability/random';
import { binomialPmf } from '@/lib/statistics/distributions';

describe('laws of large numbers', () => {
  it('running means settle for sources with a mean', () => {
    for (const id of ['coin', 'die', 'exponential', 'pareto3'] as const) {
      const s = getSource(id);
      const path = runningMeanPath(mulberry32(1), s, 200_000);
      expect(path.at(-1)!.n).toBe(200_000);
      expect(Math.abs(path.at(-1)!.mean - s.mean), id).toBeLessThan(0.03 * Math.max(1, s.mean));
    }
  });

  it('Cauchy running means keep jumping', () => {
    let wild = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const path = runningMeanPath(mulberry32(seed), getSource('cauchy'), 20_000);
      if (Math.abs(path.at(-1)!.mean) > 1) wild++;
    }
    // The mean of n Cauchy draws is Cauchy again: |mean| > 1 half the time.
    expect(wild).toBeGreaterThan(10);
    expect(wild).toBeLessThan(30);
  });

  it('checkpoints are increasing and end at n', () => {
    const c = checkpoints(1000, 50);
    expect(c[0]).toBe(1);
    expect(c.at(-1)).toBe(1000);
    for (let i = 1; i < c.length; i++) expect(c[i]).toBeGreaterThan(c[i - 1]);
    expect(checkpoints(1, 10)).toEqual([1]);
  });
});

describe('central limit theorem', () => {
  it('the Galton board gives binomial bins', () => {
    const rng = mulberry32(12);
    const rows = 10;
    const bins = new Array(rows + 1).fill(0);
    for (let i = 0; i < 100_000; i++) bins[galtonDrop(rng, rows, 0.5).bin]++;
    bins.forEach((c, k) => expect(Math.abs(c / 100_000 - binomialPmf(k, rows, 0.5))).toBeLessThan(0.005));
  });

  it('sums of dice approach the normal, even a lopsided die', () => {
    const fair = (n: number) => distanceFromNormal(sumDistribution([1, 2, 3, 4, 5, 6], Array(6).fill(1 / 6), n));
    expect(fair(10)).toBeLessThan(fair(2));
    const lop = (n: number) => distanceFromNormal(sumDistribution([0, 1], [0.9, 0.1], n));
    expect(lop(400)).toBeLessThan(lop(10) / 4);
  });

  it('standardised sums are normal with a variance, and Cauchy sums are not', () => {
    const z = scaledSums(mulberry32(3), getSource('exponential'), 50, 8000);
    const t = tailShare(z, 2);
    expect(Math.abs(t.observed - t.normal)).toBeLessThan(0.015);
    const c = scaledSums(mulberry32(3), getSource('cauchy'), 50, 8000);
    expect(tailShare(c, 2).observed).toBeGreaterThan(0.25);
    expect(SOURCES.length).toBe(7);
  });
});

describe('gambler’s ruin', () => {
  it('fair game: k/N and k(N − k)', () => {
    expect(ruinWinProbability(3, 10, 0.5)).toBeCloseTo(0.3, 12);
    expect(ruinExpectedDuration(3, 10, 0.5)).toBe(21);
  });

  it('solves the difference equations for an unfair game', () => {
    for (const p of [0.3, 0.47, 0.6]) {
      const N = 12;
      for (let k = 1; k < N; k++) {
        const w = (j: number) => ruinWinProbability(j, N, p);
        expect(w(k)).toBeCloseTo(p * w(k + 1) + (1 - p) * w(k - 1), 10);
        const d = (j: number) => ruinExpectedDuration(j, N, p);
        expect(d(k)).toBeCloseTo(1 + p * d(k + 1) + (1 - p) * d(k - 1), 8);
      }
    }
    // Stays finite and sensible far from fair.
    expect(ruinWinProbability(50, 100, 0.1)).toBeGreaterThanOrEqual(0);
    expect(ruinWinProbability(50, 100, 0.9)).toBeCloseTo(1, 12);
  });

  it('agrees with simulation', () => {
    const rng = mulberry32(6);
    let wins = 0;
    let steps = 0;
    for (let i = 0; i < 20_000; i++) {
      const path = ruinPath(rng, 5, 15, 0.48);
      if (path.at(-1) === 15) wins++;
      steps += path.length - 1;
    }
    expect(Math.abs(wins / 20_000 - ruinWinProbability(5, 15, 0.48))).toBeLessThan(0.012);
    expect(Math.abs(steps / 20_000 / ruinExpectedDuration(5, 15, 0.48) - 1)).toBeLessThan(0.03);
  });
});

describe('Pólya’s return problem', () => {
  it('1D origin probabilities and the first return by step 2', () => {
    const u = originProbabilities(1, 3);
    [1, 0.5, 0.375, 0.3125].forEach((v, i) => expect(u[i]).toBeCloseTo(v, 12));
    expect(returnByStep(1, 1)[1]).toBeCloseTo(0.5, 12);
    expect(returnByStep(2, 1)[1]).toBeCloseTo(0.25, 12);
    expect(returnByStep(3, 1)[1]).toBeCloseTo(1 / 6, 12);
  });

  it('2D matches brute-force counting', () => {
    // At the origin after 4 steps of the 2D walk: 36 of 256 paths.
    expect(originProbabilities(2, 2)[2]).toBeCloseTo(36 / 256, 12);
    // 3D after 4 steps: 90 of 1296.
    expect(originProbabilities(3, 2)[2]).toBeCloseTo(90 / 1296, 12);
  });

  it('returning is likely in 1D and 2D, and creeps up to Pólya’s 0.3405 in 3D', () => {
    expect(returnByStep(1, 500)[500]).toBeGreaterThan(0.97);
    const r3 = returnByStep(3, 300);
    expect(r3[300]).toBeGreaterThan(0.32);
    expect(r3[300]).toBeLessThan(POLYA_3D);
    // The missing mass falls like n^(−1/2): extrapolate.
    const tail = (r3[300] - r3[75]) / (1 - Math.sqrt(75 / 300));
    expect(r3[75] + tail).toBeCloseTo(POLYA_3D, 2);
  }, 20_000);

  it('simulation agrees with the renewal computation', () => {
    for (const d of [1, 2, 3] as const) {
      const sim = simulateReturns(mulberry32(d), d, 4000, 50);
      expect(Math.abs(sim[50] - returnByStep(d, 50)[50]), String(d)).toBeLessThan(0.025);
    }
  });
});

describe('arcsine law', () => {
  it('Chung–Feller probabilities sum to 1 and match brute force', () => {
    const n = 5;
    const d = aheadDistribution(n);
    expect(d.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    const brute = new Array(n + 1).fill(0);
    for (let mask = 0; mask < 1 << (2 * n); mask++) {
      const path = [0];
      for (let i = 0; i < 2 * n; i++) path.push(path[i] + ((mask >> i) & 1 ? 1 : -1));
      brute[stepsAhead(path) / 2] += 1 / (1 << (2 * n));
    }
    d.forEach((p, k) => expect(p).toBeCloseTo(brute[k], 12));
  });

  it('the extremes are the most likely, as the arcsine curve says', () => {
    const d = aheadDistribution(100);
    expect(d[0]).toBeGreaterThan(d[50] * 5);
    const cdf = d.slice(0, 11).reduce((a, b) => a + b, 0);
    expect(cdf).toBeCloseTo(arcsineCdf(0.1), 1);
    const p = walkPath(mulberry32(1), 200);
    expect(stepsAhead(p) % 2).toBe(0);
  });
});

describe('Poisson processes', () => {
  it('counts per window are Poisson with mean λ·width', () => {
    const times = arrivals(mulberry32(1), 2, 20_000);
    const counts = windowCounts(times, 1, 20_000);
    const t = countTable(counts, 10);
    expect(t.mean).toBeCloseTo(2, 1);
    expect(t.variance).toBeCloseTo(2, 1);
    expect(Math.abs(t.observed[0] / t.n - Math.exp(-2))).toBeLessThan(0.01);
    expect(t.expected.reduce((a, b) => a + b, 0)).toBeCloseTo(t.n, 6);
  });

  it('gaps are memoryless', () => {
    const g = gaps(arrivals(mulberry32(2), 1, 200_000));
    const m = memoryCheck(g, 1.5, 1);
    expect(Math.abs(m.conditional - m.unconditional)).toBeLessThan(0.02);
    expect(m.unconditional).toBeCloseTo(Math.exp(-1), 1);
  });

  it('the inspection paradox: random buses double the wait', () => {
    expect(inspection(headways(mulberry32(1), 'regular', 10, 100))).toMatchObject({ naiveWait: 5, expectedWait: 5, gapYouLandIn: 10 });
    const random = inspection(headways(mulberry32(1), 'random', 10, 200_000));
    expect(random.expectedWait).toBeCloseTo(10, 0);
    expect(random.gapYouLandIn).toBeCloseTo(20, 0);
    const bunched = inspection(headways(mulberry32(1), 'bunched', 10, 1000));
    expect(bunched.expectedWait).toBeCloseTo((0.04 + 3.24) * 100 / 40, 9);
  });

  it('simulated passengers match E[H²]/2E[H]', () => {
    const hs = headways(mulberry32(3), 'random', 10, 3000);
    const sim = simulatePassengers(mulberry32(4), hs, 50_000);
    expect(Math.abs(sim.meanWait / inspection(hs).expectedWait - 1)).toBeLessThan(0.03);
    expect(waitAt([2, 3], 2.5)).toEqual({ wait: 2.5, gap: 3, index: 1 });
  });

  it('recomputes both of Bortkiewicz’s horse-kick tables', () => {
    const all = HORSE_KICKS.flatMap((r) => r.deaths);
    const ten = HORSE_KICKS.filter((r) => !EXCLUDED_CORPS.includes(r.corps)).flatMap((r) => r.deaths);
    expect(all.length).toBe(280);
    expect(ten.length).toBe(200);
    expect(countTable(all, 4).observed).toEqual([...BORTKIEWICZ_ALL]);
    expect(countTable(ten, 4).observed).toEqual([...BORTKIEWICZ_TEN]);
    const t = countTable(ten, 4);
    expect(t.mean).toBeCloseTo(0.61, 12);
    expect(t.expected[0]).toBeCloseTo(108.7, 1);
    expect(t.expected[1]).toBeCloseTo(66.3, 1);
    expect(countTable(all, 4).mean).toBeCloseTo(0.7, 12);
  });
});

describe('running means with a last exit, sample means and coin paths', () => {
  it('finds the last step outside the band, matching a direct scan', () => {
    const src = getSource('die');
    const { path, lastExit } = runningMeanWithExit(mulberry32(5), src, 5000, 3.5, 0.1);
    const rng = mulberry32(5);
    let sum = 0;
    let last = 0;
    for (let i = 1; i <= 5000; i++) {
      sum += src.sample(rng);
      if (Math.abs(sum / i - 3.5) > 0.1) last = i;
    }
    expect(lastExit).toBe(last);
    expect(path[path.length - 1].n).toBe(5000);
    expect(path[path.length - 1].mean).toBeCloseTo(sum / 5000, 12);
  });

  it('keeps Cauchy averages as spread as single draws: about half beyond 1 for every n', () => {
    const src = getSource('cauchy');
    for (const n of [1, 100]) {
      const means = sampleMeansOf(mulberry32(n), src, n, 4000);
      const share = means.filter((m) => Math.abs(m) > 1).length / means.length;
      expect(Math.abs(share - 0.5)).toBeLessThan(0.03);
    }
  });

  it('shrinks normal averages like 1/√n', () => {
    const means = sampleMeansOf(mulberry32(3), getSource('normal'), 100, 4000);
    const sd = Math.sqrt(means.reduce((s, m) => s + m * m, 0) / means.length);
    expect(sd).toBeGreaterThan(0.09);
    expect(sd).toBeLessThan(0.11);
  });

  it('records coin paths at the checkpoints, with the deviation share near the exact binomial tail', () => {
    const marks = checkpoints(400, 40);
    const rows = coinMeanPaths(mulberry32(8), 0.5, marks, 3000);
    expect(rows).toHaveLength(3000);
    expect(rows[0]).toHaveLength(marks.length);
    const last = marks.length - 1;
    const outside = rows.filter((r) => Math.abs(r[last] - 0.5) >= 0.05 - 1e-12).length / rows.length;
    expect(Math.abs(outside - binomialDeviation(400, 0.5, 0.05))).toBeLessThan(0.03);
  });
});

import { describe, expect, it } from 'vitest';
import { mean, sd, variance } from '@/lib/statistics/describe';
import { mulberry32, sampleWithoutReplacement } from '@/lib/statistics/random';
import {
  DENSITY_BINS,
  MEDIAN_SE_FACTOR,
  Z95,
  addToMoments,
  binomialDraw,
  buildDensity,
  densityCdf,
  densityPdf,
  densityQuantile,
  drawSample,
  finitePopulationCorrection,
  funnelSummary,
  hypergeometricDraw,
  listWealthyShare,
  mailInExpected,
  mailInPoll,
  makeElectorate,
  marginOfError,
  maximumPdf,
  momentsSd,
  newMoments,
  paintWeights,
  pollEstimate,
  presetWeights,
  randomPoll,
  sampleDensity,
  simulateFunnel,
  simulateStatistic,
  standardError,
  statisticOf,
  trueValue,
  type PresetName,
} from '@/lib/statistics/sampling';

const PRESETS: PresetName[] = ['normal', 'skewed', 'bimodal', 'uniform', 'wild'];

describe('a population as a drawn density', () => {
  it('is a probability density with the moments of its cells', () => {
    for (const name of PRESETS) {
      const d = buildDensity(presetWeights(name));
      expect(d.bins).toBe(DENSITY_BINS);
      expect(d.probs.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
      expect(d.cdf[d.bins - 1]).toBe(1);
      // integrate x f(x) and x² f(x) numerically
      let m1 = 0;
      let m2 = 0;
      const steps = 20000;
      const h = (d.hi - d.lo) / steps;
      for (let i = 0; i < steps; i++) {
        const x = d.lo + (i + 0.5) * h;
        m1 += x * densityPdf(d, x) * h;
        m2 += x * x * densityPdf(d, x) * h;
      }
      expect(d.mean).toBeCloseTo(m1, 6);
      expect(d.variance).toBeCloseTo(m2 - m1 * m1, 5);
    }
  });

  it('knows the uniform exactly', () => {
    const d = buildDensity(presetWeights('uniform'));
    expect(d.mean).toBeCloseTo(5, 12);
    expect(d.variance).toBeCloseTo(36 / 12, 12);
    expect(d.supportMin).toBeCloseTo(2, 12);
    expect(d.supportMax).toBeCloseTo(8, 12);
    expect(densityCdf(d, 3.5)).toBeCloseTo(0.25, 12);
    expect(densityQuantile(d, 0.75)).toBeCloseTo(6.5, 12);
    expect(trueValue(d, 'median')).toBeCloseTo(5, 12);
    expect(trueValue(d, 'max')).toBeCloseTo(8, 12);
    expect(trueValue(d, 'sd')).toBeCloseTo(Math.sqrt(3), 12);
  });

  it('falls back to a uniform density when nothing is drawn', () => {
    const d = buildDensity(new Array(DENSITY_BINS).fill(0));
    expect(d.mean).toBeCloseTo(5, 12);
    expect(d.variance).toBeCloseTo(100 / 12, 12);
    expect(buildDensity([NaN, -3, 1, 1]).probs).toEqual([0, 0, 0.5, 0.5]);
  });

  it('has a quantile function that inverts its cdf', () => {
    for (const name of PRESETS) {
      const d = buildDensity(presetWeights(name));
      for (const u of [0.001, 0.1, 0.5, 0.9, 0.999]) expect(densityCdf(d, densityQuantile(d, u))).toBeCloseTo(u, 10);
    }
  });

  it('gives samples with the mean and variance of the density', () => {
    // With N = 200,000 draws the standard error of the mean is σ/√N ≈ 0.0022σ, and the
    // sample variance is good to a few parts in a thousand; allow five standard errors.
    const rng = mulberry32(11);
    const N = 200000;
    for (const name of PRESETS) {
      const d = buildDensity(presetWeights(name));
      const xs = drawSample(rng, d, N);
      expect(Math.abs(mean(xs) - d.mean)).toBeLessThan((5 * d.sd) / Math.sqrt(N));
      expect(Math.abs(variance(xs) / d.variance - 1)).toBeLessThan(0.02);
      let below = 0;
      let outside = 0;
      for (let i = 0; i < N; i++) {
        if (xs[i] < d.supportMin || xs[i] > d.supportMax) outside++;
        if (xs[i] <= 4) below++;
      }
      expect(outside).toBe(0);
      // a proportion out of N has standard error at most 0.5/√N ≈ 0.0011
      expect(Math.abs(below / N - densityCdf(d, 4))).toBeLessThan(0.006);
    }
    expect(sampleDensity(mulberry32(1), buildDensity([0, 0, 1, 0]))).toBeGreaterThanOrEqual(5);
  });

  it('paints a stroke between two pointer positions', () => {
    const flat = new Array(10).fill(0.5);
    expect(paintWeights(flat, 3, 0.2, 3, 0.9)[3]).toBe(0.9);
    const stroke = paintWeights(flat, 2, 0, 6, 1);
    expect(stroke.slice(2, 7)).toEqual([0, 0.25, 0.5, 0.75, 1]);
    expect(stroke[1]).toBe(0.5);
    expect(stroke[7]).toBe(0.5);
    const back = paintWeights(flat, 6, 1, 2, 0);
    expect(back.slice(2, 7)).toEqual([0, 0.25, 0.5, 0.75, 1]);
    // out-of-range positions are clamped to the grid and to heights in 0…1
    const clamped = paintWeights(flat, -4, 2, 1, -1);
    expect(clamped[0]).toBe(1);
    expect(clamped[1]).toBe(0);
    expect(flat[0]).toBe(0.5);
  });
});

describe('the sampling distribution', () => {
  it('computes the four statistics', () => {
    const xs = [2, 9, 4, 4, 6];
    expect(statisticOf('mean', xs)).toBe(5);
    expect(statisticOf('median', xs)).toBe(4);
    expect(statisticOf('max', xs)).toBe(9);
    expect(statisticOf('sd', xs)).toBeCloseTo(Math.sqrt(28 / 4), 12);
    expect(statisticOf('sd', [3])).toBe(0);
  });

  it('keeps running moments that agree with the batch formulas', () => {
    const rng = mulberry32(5);
    const xs = Array.from({ length: 500 }, () => 3 + 2 * rng());
    const m = newMoments();
    expect(momentsSd(m)).toBe(0);
    for (const x of xs) addToMoments(m, x);
    expect(m.count).toBe(500);
    expect(m.mean).toBeCloseTo(mean(xs), 12);
    expect(momentsSd(m)).toBeCloseTo(sd(xs), 12);
  });

  it('has sample means centred on μ with spread σ/√n, whatever the population', () => {
    // The sd of R = 20,000 values is itself uncertain by about 1/√(2R) = 0.5% when they are
    // near normal (a little more for skewed populations at small n), so 3% is several
    // standard errors.
    const rng = mulberry32(2026);
    const R = 20000;
    const cases: [PresetName, number][] = [
      ['normal', 4],
      ['normal', 50],
      ['skewed', 10],
      ['bimodal', 25],
      ['uniform', 2],
      ['wild', 40],
    ];
    for (const [name, n] of cases) {
      const d = buildDensity(presetWeights(name));
      const means = simulateStatistic(rng, d, n, 'mean', R);
      const se = standardError(d.sd, n);
      expect(Math.abs(sd(means) / se - 1)).toBeLessThan(0.03);
      // the mean of R sample means has standard error se/√R; allow five of them
      expect(Math.abs(mean(means) - d.mean)).toBeLessThan((5 * se) / Math.sqrt(R));
    }
  });

  it('has a sample median about 1.2533 times as variable as the mean for normal data', () => {
    expect(MEDIAN_SE_FACTOR).toBeCloseTo(1.2533, 4);
    // The factor is a large-n limit; at n = 201 the exact ratio is within about 1% of it,
    // and the simulated sd of 8,000 medians adds about 0.8%.
    const d = buildDensity(presetWeights('normal'));
    const medians = simulateStatistic(mulberry32(8), d, 201, 'median', 8000);
    expect(Math.abs(sd(medians) / (MEDIAN_SE_FACTOR * standardError(d.sd, 201)) - 1)).toBeLessThan(0.04);
  });

  it('has an exact density for the maximum, which is not a bell', () => {
    const d = buildDensity(presetWeights('uniform'));
    const n = 20;
    // it integrates to 1 …
    let total = 0;
    let m1 = 0;
    const steps = 6000;
    const h = (d.hi - d.lo) / steps;
    for (let i = 0; i < steps; i++) {
      const x = d.lo + (i + 0.5) * h;
      total += maximumPdf(d, n, x) * h;
      m1 += x * maximumPdf(d, n, x) * h;
    }
    expect(total).toBeCloseTo(1, 5);
    // … has the mean of the largest of n uniforms on [2, 8], 2 + 6 n/(n + 1) …
    expect(m1).toBeCloseTo(2 + (6 * n) / (n + 1), 4);
    // … and simulation agrees: the maximum never passes 8 and falls short of it on average.
    const maxima = simulateStatistic(mulberry32(3), d, n, 'max', 20000);
    expect(Math.max(...maxima)).toBeLessThanOrEqual(8);
    // sd of the maximum is about 6/(n + 1) ≈ 0.27, so its mean over 20,000 is good to 0.002
    expect(mean(maxima)).toBeCloseTo(m1, 2);
    // strongly skewed to the left: the mean sits below the median
    expect(mean(maxima)).toBeLessThan(statisticOf('median', maxima));
    expect(maximumPdf(d, n, 9)).toBe(0);
  });
});

describe('counting draws', () => {
  it('draws binomials with the right mean and variance in every regime', () => {
    const rng = mulberry32(99);
    const R = 20000;
    const cases: [number, number][] = [
      [40, 0.3],
      [1000, 0.61],
      [5000, 0.97],
      [2_000_000, 0.24],
      [10_000_000, 0.0000004],
      [100_000, 0.9999],
    ];
    for (const [n, p] of cases) {
      const m = newMoments();
      let invalid = 0;
      for (let r = 0; r < R; r++) {
        const k = binomialDraw(rng, n, p);
        if (!(Number.isInteger(k) && k >= 0 && k <= n)) invalid++;
        addToMoments(m, k);
      }
      expect(invalid).toBe(0);
      const sigma = Math.sqrt(n * p * (1 - p));
      // mean within five standard errors; sd within 4% (its own standard error is ≈ 0.5–1%)
      expect(Math.abs(m.mean - n * p)).toBeLessThan((5 * sigma) / Math.sqrt(R));
      expect(Math.abs(momentsSd(m) / sigma - 1)).toBeLessThan(0.04);
    }
    expect(binomialDraw(rng, 50, 0)).toBe(0);
    expect(binomialDraw(rng, 50, 1)).toBe(50);
    expect(binomialDraw(rng, 0, 0.5)).toBe(0);
  });

  it('draws without replacement like a real shuffle', () => {
    const N = 400;
    const K = 150;
    const n = 120;
    const population: number[] = Array.from({ length: N }, (_, i) => (i < K ? 1 : 0));
    const rng = mulberry32(17);
    const fast = newMoments();
    const real = newMoments();
    for (let r = 0; r < 12000; r++) {
      addToMoments(fast, hypergeometricDraw(rng, N, K, n));
      addToMoments(real, sampleWithoutReplacement(rng, population, n).reduce((a, b) => a + b, 0));
    }
    const sigma = Math.sqrt(n * (K / N) * (1 - K / N)) * finitePopulationCorrection(N, n);
    expect(Math.abs(fast.mean - (n * K) / N)).toBeLessThan((5 * sigma) / Math.sqrt(12000));
    expect(Math.abs(real.mean - (n * K) / N)).toBeLessThan((5 * sigma) / Math.sqrt(12000));
    expect(Math.abs(momentsSd(fast) / sigma - 1)).toBeLessThan(0.04);
    expect(Math.abs(momentsSd(real) / sigma - 1)).toBeLessThan(0.04);
    // a census has no sampling error at all
    expect(hypergeometricDraw(rng, N, K, N)).toBe(K);
    expect(hypergeometricDraw(rng, N, K, N + 5)).toBe(K);
  });
});

describe('margin of error', () => {
  it('follows the square-root law', () => {
    expect(Z95).toBeCloseTo(1.96, 3);
    expect(marginOfError(0.5, 100)).toBeCloseTo(0.098, 3);
    expect(marginOfError(0.5, 1000)).toBeCloseTo(0.031, 3);
    expect(marginOfError(0.5, 10000)).toBeCloseTo(0.0098, 4);
    // four times the sample, half the error
    expect(marginOfError(0.3, 4 * 700) / marginOfError(0.3, 700)).toBeCloseTo(0.5, 12);
    expect(marginOfError(0.5, 100 * 250) / marginOfError(0.5, 250)).toBeCloseTo(0.1, 12);
  });

  it('covers the truth about 95% of the time for n = 1000, p = 0.61', () => {
    // Coverage over R = 10,000 polls has binomial standard error √(0.95 × 0.05/R) ≈ 0.22%,
    // so ±1.5% is nearly seven standard errors and leaves room for the interval's own
    // small departure from 95%.
    const rng = mulberry32(1936);
    const e = makeElectorate(0.61);
    const R = 10000;
    let covered = 0;
    for (let r = 0; r < R; r++) {
      const poll = randomPoll(rng, e, 1000);
      expect(poll.n).toBe(1000);
      expect(poll.margin).toBeCloseTo(Z95 * Math.sqrt((poll.estimate * (1 - poll.estimate)) / 1000), 12);
      if (Math.abs(poll.estimate - 0.61) <= poll.margin) covered++;
    }
    expect(Math.abs(covered / R - 0.95)).toBeLessThan(0.015);
  });

  it('barely notices the size of the population', () => {
    expect(finitePopulationCorrection(300_000_000, 1000)).toBeGreaterThan(0.999998);
    expect(finitePopulationCorrection(10_000, 1000)).toBeCloseTo(Math.sqrt(9000 / 9999), 12);
    expect(finitePopulationCorrection(1000, 1000)).toBe(0);
    expect(marginOfError(0.5, 1000, 10_000) / marginOfError(0.5, 1000)).toBeCloseTo(0.9487, 4);
    expect(marginOfError(0.5, 1000, 300_000_000)).toBeCloseTo(marginOfError(0.5, 1000), 6);
  });

  it('has a finite population correction that matches sampling without replacement', () => {
    // sd of 8,000 simulated estimates is good to about 1/√(2 × 8000) = 0.8%; allow 4%.
    const rng = mulberry32(31);
    const R = 8000;
    for (const [N, n] of [[2000, 500], [10_000, 1000], [3000, 2400], [1_000_000, 1000]] as const) {
      const m = newMoments();
      for (let r = 0; r < R; r++) addToMoments(m, pollEstimate(rng, 0.5, n, N));
      const theory = marginOfError(0.5, n, N);
      expect(Math.abs((Z95 * momentsSd(m)) / theory - 1)).toBeLessThan(0.04);
      expect(Math.abs(m.mean - 0.5)).toBeLessThan((5 * theory) / Z95 / Math.sqrt(R));
    }
    // and with an endless population the plain formula holds
    const m = newMoments();
    for (let r = 0; r < R; r++) addToMoments(m, pollEstimate(rng, 0.3, 400));
    expect(Math.abs((Z95 * momentsSd(m)) / marginOfError(0.3, 400) - 1)).toBeLessThan(0.04);
  });
});

describe('a simulated electorate', () => {
  it('splits support between wealthier households and the rest consistently', () => {
    for (const p of [0.02, 0.3, 0.5, 0.61, 0.7, 0.98]) {
      const e = makeElectorate(p);
      expect(e.wealthyShare * e.supportWealthy + (1 - e.wealthyShare) * e.supportOthers).toBeCloseTo(p, 12);
      expect(e.supportWealthy).toBeGreaterThanOrEqual(-1e-12);
      expect(e.supportOthers).toBeLessThanOrEqual(1 + 1e-12);
      expect(e.supportWealthy).toBeLessThanOrEqual(e.supportOthers);
    }
    const e = makeElectorate(0.61);
    expect(e.supportWealthy).toBeCloseTo(0.33, 12);
    expect(e.supportOthers).toBeCloseTo(0.73, 12);
  });

  it('has no bias when the list is fair and both sides reply alike', () => {
    const e = makeElectorate(0.61);
    expect(listWealthyShare(e, 1)).toBeCloseTo(0.3, 12);
    const fair = mailInExpected(e, { listTilt: 1, replyRateA: 0.2, replyRateB: 0.2 });
    expect(fair.estimate).toBeCloseTo(0.61, 12);
    expect(fair.bias).toBeCloseTo(0, 12);
    expect(fair.replyRate).toBeCloseTo(0.2, 12);
  });

  it('matches the closed form for a tilted list and unequal reply rates', () => {
    const e = makeElectorate(0.61);
    const design = { listTilt: 4, replyRateA: 0.22, replyRateB: 0.26 };
    const expected = mailInExpected(e, design);
    // by hand: the list is 1.2/1.9 wealthy, so support on it is (1.2 × 0.33 + 0.7 × 0.73)/1.9
    const listSupport = (1.2 * 0.33 + 0.7 * 0.73) / 1.9;
    expect(expected.listSupport).toBeCloseTo(listSupport, 12);
    expect(expected.estimate).toBeCloseTo((listSupport * 0.22) / (listSupport * 0.22 + (1 - listSupport) * 0.26), 12);
    expect(expected.estimate).toBeLessThan(0.45);
    expect(expected.bias).toBeLessThan(-0.16);

    // The average of R polls of about 2,400 replies each has standard error
    // √(0.25/2400)/√R ≈ 0.0002 at R = 3,000; allow 0.002.
    const rng = mulberry32(57);
    const R = 3000;
    const m = newMoments();
    const replies = newMoments();
    for (let r = 0; r < R; r++) {
      const poll = mailInPoll(rng, e, { ...design, mailed: 10000 });
      addToMoments(m, poll.estimate);
      addToMoments(replies, poll.n);
      expect(poll.wealthy.polled + poll.others.polled).toBe(poll.n);
      expect(poll.wealthy.forA + poll.others.forA).toBe(poll.forA);
    }
    expect(Math.abs(m.mean - expected.estimate)).toBeLessThan(0.002);
    expect(Math.abs(replies.mean / 10000 - expected.replyRate)).toBeLessThan(0.002);
  });

  it('has an error that does not shrink as the mailing grows, while its margin does', () => {
    const e = makeElectorate(0.61);
    const design = { listTilt: 4, replyRateA: 0.22, replyRateB: 0.26 };
    const bias = mailInExpected(e, design).bias;
    const rng = mulberry32(4);
    let previousMargin = Infinity;
    for (const mailed of [10_000, 1_000_000, 10_000_000]) {
      for (let r = 0; r < 40; r++) {
        const poll = mailInPoll(rng, e, { ...design, mailed });
        const error = poll.estimate - e.support;
        // the error stays at the bias, to within five of the poll's own standard errors …
        expect(Math.abs(error - bias)).toBeLessThan((5 * poll.margin) / Z95);
        // … so the stated margin of error never reaches the truth
        expect(Math.abs(error)).toBeGreaterThan(5 * poll.margin);
        expect(poll.margin).toBeLessThan(previousMargin * 1.2);
        if (r === 39) previousMargin = poll.margin;
      }
    }
    // ten million ballots: a margin of error under a tenth of a point, and an error of 17 points
    expect(previousMargin).toBeLessThan(0.001);

    // a random sample of 1,000 is centred on the truth; the average of 4,000 of them has
    // standard error √(0.61 × 0.39/1000)/√4000 ≈ 0.00024
    const m = newMoments();
    for (let r = 0; r < 4000; r++) addToMoments(m, randomPoll(rng, e, 1000).estimate);
    expect(Math.abs(m.mean - 0.61)).toBeLessThan(0.0015);
  });
});

describe('the funnel', () => {
  it('fills both ends of the league table with the smallest groups', () => {
    const rng = mulberry32(12);
    const groups = simulateFunnel(rng, 1000, 10, 2000, 100, 15);
    expect(groups).toHaveLength(1000);
    for (const g of groups) {
      expect(g.size).toBeGreaterThanOrEqual(10);
      expect(g.size).toBeLessThanOrEqual(2000);
    }
    const s = funnelSummary(groups, 0.05);
    expect(s.count).toBe(50);
    // If size made no difference, a quarter of each end would come from the smallest
    // quarter of groups (binomial standard error √(0.25 × 0.75/50) ≈ 6%). It is far more.
    expect(s.smallShareTop).toBeGreaterThan(0.6);
    expect(s.smallShareBottom).toBeGreaterThan(0.6);
    expect(s.medianSizeTop).toBeLessThan(s.medianSize / 3);
    expect(s.medianSizeBottom).toBeLessThan(s.medianSize / 3);
    expect(s.topCutoff).toBeGreaterThan(100);
    expect(s.bottomCutoff).toBeLessThan(100);
    // every group's average is within the funnel μ ± 5σ/√n
    for (const g of groups) expect(Math.abs(g.average - 100)).toBeLessThan(5 * standardError(15, g.size));
    // and about 95% are within ±1.96σ/√n (standard error 0.7% over 1,000 groups)
    const inside = groups.filter((g) => Math.abs(g.average - 100) <= Z95 * standardError(15, g.size)).length;
    expect(Math.abs(inside / 1000 - 0.95)).toBeLessThan(0.03);
  });
});

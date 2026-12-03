import { describe, expect, it } from 'vitest';
import { ANSCOMBE } from '@/lib/statistics/datasets';
import { correlation, fitLine, mad, mean, median, sd, trimmedMean, variance } from '@/lib/statistics/describe';
import { normalPdf } from '@/lib/statistics/distributions';
import { mulberry32, normal } from '@/lib/statistics/random';
import {
  CLOUD_STAT_KEYS,
  SHAPES,
  START_STATS,
  SUMMARIES,
  ShapeAnnealer,
  TRIM,
  WORLDS,
  anchoredHistogram,
  binsSpanning,
  boxPlot,
  cloudStats,
  countPeaks,
  drawWorldSample,
  fitShape,
  freedmanDiaconisWidth,
  gaussianKde,
  getWorld,
  histogramHeightAt,
  hundredths,
  influenceCurve,
  integratedSquaredError,
  kdeOnGrid,
  resampleStroke,
  scottWidth,
  silvermanBandwidth,
  startingCloud,
  sturgesBins,
  withPointAt,
  type Point,
  type ShapeId,
} from '@/lib/statistics/exploring';

const ONE_TO_HUNDRED = Array.from({ length: 100 }, (_, i) => i + 1);

function normalSample(n: number, seed: number, mu = 170, sigma = 8): number[] {
  const rng = mulberry32(seed);
  return Array.from({ length: n }, () => normal(rng, mu, sigma));
}

function trapezoid(pts: [number, number][]): number {
  let area = 0;
  for (let i = 1; i < pts.length; i++) area += ((pts[i][1] + pts[i - 1][1]) / 2) * (pts[i][0] - pts[i - 1][0]);
  return area;
}

describe('bin-width rules', () => {
  it('Sturges: ⌈log₂ n⌉ + 1 bins', () => {
    expect(sturgesBins(30)).toBe(6);
    expect(sturgesBins(64)).toBe(7);
    expect(sturgesBins(100)).toBe(8);
    expect(sturgesBins(5000)).toBe(14);
  });

  it('Scott and Freedman–Diaconis on the numbers 1 to 100', () => {
    // s² = n(n + 1)/12 = 841.67 for 1..n with n = 100; the quartiles are 25.75 and 75.25
    const s = Math.sqrt((100 * 101) / 12);
    expect(scottWidth(ONE_TO_HUNDRED)).toBeCloseTo((3.49 * s) / Math.cbrt(100), 10);
    expect(scottWidth(ONE_TO_HUNDRED)).toBeCloseTo(21.81, 2);
    expect(freedmanDiaconisWidth(ONE_TO_HUNDRED)).toBeCloseTo((2 * 49.5) / Math.cbrt(100), 10);
    expect(freedmanDiaconisWidth(ONE_TO_HUNDRED)).toBeCloseTo(21.33, 2);
    expect(binsSpanning(1, 100, 21.33)).toBe(5);
    expect(binsSpanning(0, 100, 10)).toBe(10);
  });

  it('both width rules shrink like the cube root of n', () => {
    const big = normalSample(4000, 1);
    const small = big.slice(0, 500);
    // eight times the data: half the width, up to the sampling error of s and the IQR
    expect(scottWidth(small) / scottWidth(big)).toBeGreaterThan(1.85);
    expect(scottWidth(small) / scottWidth(big)).toBeLessThan(2.15);
    expect(freedmanDiaconisWidth(small) / freedmanDiaconisWidth(big)).toBeGreaterThan(1.8);
    expect(freedmanDiaconisWidth(small) / freedmanDiaconisWidth(big)).toBeLessThan(2.2);
  });
});

describe('anchored histograms', () => {
  it('count every value once and have area 1, wherever the origin is', () => {
    const xs = drawWorldSample('two-humps', 700, 3);
    for (const [width, shift] of [[4, 0], [4, 0.37], [13, 0.9], [0.5, 0.5]] as const) {
      const h = anchoredHistogram(xs, width, 35 + shift * width, 35, 105);
      expect(h.counts.reduce((a, b) => a + b, 0)).toBe(700);
      expect(h.density.reduce((a, d) => a + d * width, 0)).toBeCloseTo(1, 12);
      expect(h.edges.length).toBe(h.counts.length + 1);
      expect(h.edges[0]).toBeLessThanOrEqual(35);
      expect(h.edges[h.edges.length - 1]).toBeGreaterThanOrEqual(105);
      // each count is the number of values in [edge, next edge)
      const k = Math.floor(h.counts.length / 2);
      expect(xs.filter((x) => x >= h.edges[k] && x < h.edges[k + 1]).length).toBe(h.counts[k]);
      expect(histogramHeightAt(h, (h.edges[k] + h.edges[k + 1]) / 2)).toBe(h.density[k]);
    }
    expect(histogramHeightAt(anchoredHistogram(xs, 4, 35, 35, 105), 1000)).toBe(0);
  });

  it('counts peaks, treating a flat top as one', () => {
    expect(countPeaks([])).toBe(0);
    expect(countPeaks([0, 0, 0])).toBe(0);
    expect(countPeaks([1, 2, 3])).toBe(1);
    expect(countPeaks([3, 2, 1])).toBe(1);
    expect(countPeaks([1, 3, 3, 1])).toBe(1);
    expect(countPeaks([1, 3, 1, 4, 1])).toBe(2);
    expect(countPeaks([2, 0, 2, 0, 2])).toBe(3);
  });

  it('the same data show one hump or two depending on the bins', () => {
    const xs = drawWorldSample('two-humps', 5000, 11);
    const peaks = (width: number, shift: number) =>
      countPeaks(anchoredHistogram(xs, width, 35 + shift * width, 35, 105).density);
    expect(peaks(5, 0)).toBe(2);
    expect(peaks(28, 0)).toBe(1);
    // at one width, the origin alone decides: a bin centred on the valley shows it, a bin edge there hides it
    const seen = new Set(Array.from({ length: 20 }, (_, i) => peaks(17, i / 20)));
    expect(seen.has(1)).toBe(true);
    expect(seen.has(2)).toBe(true);
  });

  it('the error against the truth is smallest at a middling bin width', () => {
    const world = getWorld('normal');
    const xs = drawWorldSample('normal', 2000, 5);
    const error = (width: number) => {
      const h = anchoredHistogram(xs, width, world.lo, world.lo, world.hi);
      return integratedSquaredError((x) => histogramHeightAt(h, x), world.density, world.lo, world.hi);
    };
    const scott = scottWidth(xs);
    expect(error(scott)).toBeLessThan(error(scott / 8) / 2);
    expect(error(scott)).toBeLessThan(error(scott * 8) / 2);
  });
});

describe('kernel density estimates', () => {
  it('integrate to 1', () => {
    const xs = normalSample(400, 2);
    const f = gaussianKde(xs, 2.5);
    const pts: [number, number][] = Array.from({ length: 1201 }, (_, i) => [110 + i * 0.1, f(110 + i * 0.1)]);
    expect(trapezoid(pts)).toBeCloseTo(1, 6);
    expect(trapezoid(kdeOnGrid(xs, 2.5, 110, 230, 512))).toBeCloseTo(1, 4);
  });

  it('the fast gridded estimate agrees with the exact one', () => {
    const xs = drawWorldSample('two-humps', 1500, 4);
    for (const h of [0.6, 2, 9]) {
      const exact = gaussianKde(xs, h);
      const grid = kdeOnGrid(xs, h, 35, 105, 280);
      const worst = Math.max(...grid.map(([x, d]) => Math.abs(d - exact(x))));
      // linear binning on a 0.25-unit grid; the peak density is about 0.045
      expect(worst).toBeLessThan(0.002);
    }
  });

  it('approach the true density for a large normal sample', () => {
    const xs = normalSample(5000, 9);
    const h = silvermanBandwidth(xs);
    // 0.9 · 8 · 5000^(−1/5) = 1.31
    expect(h).toBeGreaterThan(1.2);
    expect(h).toBeLessThan(1.42);
    const f = gaussianKde(xs, h);
    // At the peak the bias is h² f″/2 ≈ −0.0007 and the standard error √(f · 0.282 / (n h)) ≈ 0.0015,
    // so 0.006 is about four standard errors.
    for (let x = 146; x <= 194; x += 4) expect(Math.abs(f(x) - normalPdf(x, 170, 8))).toBeLessThan(0.006);
    // and it is much closer than a badly oversmoothed or undersmoothed estimate
    const error = (bw: number) => integratedSquaredError(gaussianKde(xs.slice(0, 1000), bw), (x) => normalPdf(x, 170, 8), 140, 200, 240);
    const good = silvermanBandwidth(xs.slice(0, 1000));
    expect(error(good)).toBeLessThan(error(good / 12) / 3);
    expect(error(good)).toBeLessThan(error(good * 6) / 3);
  });
});

describe('simulated worlds', () => {
  it('every density integrates to 1 and is zero outside its range', () => {
    for (const w of WORLDS) {
      expect(integratedSquaredError(() => 0, (x) => Math.sqrt(w.density(x)), w.lo, w.hi, 40000)).toBeCloseTo(1, 3);
      expect(w.density(w.lo - 1)).toBe(0);
      expect(w.density(w.hi + 1)).toBe(0);
    }
  });

  it('samples follow their density', () => {
    for (const w of WORLDS) {
      const n = 5000;
      const xs = drawWorldSample(w.id, n, 21);
      expect(Math.min(...xs)).toBeGreaterThanOrEqual(w.lo);
      expect(Math.max(...xs)).toBeLessThanOrEqual(w.hi);
      // the share of the sample in each fifth of the range against the area under the density there;
      // a share p has standard error √(p(1 − p)/n) ≤ 0.0071, so 0.025 is more than three of them
      for (let k = 0; k < 5; k++) {
        const a = w.lo + ((w.hi - w.lo) * k) / 5;
        const b = w.lo + ((w.hi - w.lo) * (k + 1)) / 5;
        const area = integratedSquaredError(() => 0, (x) => Math.sqrt(w.density(x)), a, b, 4000);
        const share = xs.filter((x) => x >= a && x < b).length / n;
        expect(Math.abs(share - area)).toBeLessThan(0.025);
      }
    }
  });

  it('are nested: a smaller sample is the start of a larger one', () => {
    expect(drawWorldSample('skewed', 50, 8)).toEqual(drawWorldSample('skewed', 400, 8).slice(0, 50));
  });

  it('the gap world has nothing between 56 and 60, and two peaks', () => {
    const xs = drawWorldSample('gap', 5000, 2);
    expect(xs.some((x) => x >= 56 && x < 60)).toBe(false);
    const w = getWorld('gap');
    expect(w.density(58)).toBe(0);
    const curve = Array.from({ length: 401 }, (_, i) => w.density(w.lo + ((w.hi - w.lo) * i) / 400));
    expect(countPeaks(curve)).toBe(2);
    const humps = getWorld('two-humps');
    expect(countPeaks(Array.from({ length: 401 }, (_, i) => humps.density(35 + (70 * i) / 400)))).toBe(2);
  });
});

describe('the influence of one point', () => {
  const xs = [8, 10, 12, 13, 15, 17, 19, 22, 25, 29, 34, 41, 50, 63, 82];
  const n = xs.length;

  it('moving one of n points by d moves the mean by exactly d/n', () => {
    for (const d of [1, 18, 1e6]) {
      expect(mean(withPointAt(xs, 14, xs[14] + d)) - mean(xs)).toBeCloseTo(d / n, 8);
    }
    const curve = influenceCurve(xs, 14, [0, 50, 100], 'mean');
    expect(curve[1][1] - curve[0][1]).toBeCloseTo(50 / n, 10);
    expect(curve[2][1] - curve[1][1]).toBeCloseTo(50 / n, 10);
  });

  it('the median does not move while the point stays on its side', () => {
    const m = median(xs);
    expect(m).toBe(22);
    for (const v of [23, 60, 100, 1e9]) expect(median(withPointAt(xs, 14, v))).toBe(m);
    // but it does when the point crosses the middle
    expect(median(withPointAt(xs, 14, 5))).toBe(19);
    const curve = influenceCurve(xs, 14, [30, 40, 70, 100], 'median');
    expect(new Set(curve.map((p) => p[1])).size).toBe(1);
  });

  it('the trimmed mean, IQR and MAD stay bounded as one point goes to infinity; the mean and sd do not', () => {
    const far = withPointAt(xs, 14, 1e12);
    const further = withPointAt(xs, 14, 1e15);
    expect(TRIM).toBe(0.2);
    for (const id of ['median', 'trimmed', 'iqr', 'mad'] as const) {
      expect(SUMMARIES[id](far)).toBe(SUMMARIES[id](further));
      expect(SUMMARIES[id](far)).toBeLessThan(100);
    }
    expect(SUMMARIES.trimmed(far)).toBe(trimmedMean(far, 0.2));
    expect(SUMMARIES.mad(far)).toBe(mad(far));
    expect(SUMMARIES.mean(far)).toBeGreaterThan(1e10);
    expect(SUMMARIES.sd(far)).toBeGreaterThan(1e10);
    expect(SUMMARIES.sd(xs)).toBe(sd(xs));
  });

  it('the billionaire: a mean that describes nobody', () => {
    const bar = [24, 27, 29, 31, 33, 35, 37, 38, 40, 42, 45, 48, 52, 57, 1000000];
    expect(mean(bar)).toBeCloseTo(66702.53, 2);
    expect(median(bar)).toBe(38);
    expect(bar.filter((x) => x > mean(bar)).length).toBe(1);
  });

  it('box plot: quartiles, fences, whiskers and flagged points', () => {
    const b = boxPlot([1, 2, 3, 4, 5, 6, 7, 8, 9, 50]);
    expect(b.q1).toBeCloseTo(3.25, 12);
    expect(b.median).toBeCloseTo(5.5, 12);
    expect(b.q3).toBeCloseTo(7.75, 12);
    expect(b.iqr).toBeCloseTo(4.5, 12);
    expect(b.upperFence).toBeCloseTo(14.5, 12);
    expect(b.lowerFence).toBeCloseTo(-3.5, 12);
    expect(b.whiskerLow).toBe(1);
    expect(b.whiskerHigh).toBe(9);
    expect(b.outliers).toEqual([9]);
    expect(boxPlot([1, 2, 3, 4, 5]).outliers).toEqual([]);
  });
});

describe('Anscombe’s quartet', () => {
  it('four datasets, one set of summaries', () => {
    for (const set of ANSCOMBE) {
      expect(mean(set.x)).toBeCloseTo(9, 10);
      expect(variance(set.x)).toBeCloseTo(11, 10);
      expect(mean(set.y).toFixed(2)).toBe('7.50');
      expect(variance(set.y)).toBeGreaterThan(4.12);
      expect(variance(set.y)).toBeLessThan(4.13);
      expect(correlation(set.x, set.y)).toBeCloseTo(0.816, 2);
      const fit = fitLine(set.x, set.y);
      expect(fit.intercept.toFixed(2)).toBe('3.00');
      expect(fit.slope.toFixed(3)).toBe('0.500');
    }
  });
});

describe('same statistics, any shape', () => {
  it('cuts off after two decimal places without rounding', () => {
    expect(hundredths(52.509)).toBe(5250);
    expect(hundredths(52.5)).toBe(5250);
    expect(hundredths(-0.069)).toBe(-6);
    expect(hundredths(17.999)).toBe(1799);
  });

  it('the starting cloud has exactly the stated statistics and fits in the frame', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const c = startingCloud(120, seed);
      const s = cloudStats(c.x, c.y);
      for (const k of CLOUD_STAT_KEYS) expect(s[k]).toBeCloseTo(START_STATS[k], 10);
      expect(Math.min(...c.x, ...c.y)).toBeGreaterThan(0);
      expect(Math.max(...c.x, ...c.y)).toBeLessThan(100);
      expect(correlation(c.x, c.y)).toBeCloseTo(-0.065, 10);
    }
  });

  it('fits a shape to a centre and spread without stretching it', () => {
    const circle = fitShape(SHAPES.circle, 50, 40, 18);
    // ink spread round a circle of radius R has standard deviation R/√2 on each axis
    for (const [x, y] of circle) expect(Math.hypot(x - 50, y - 40)).toBeCloseTo(18 * Math.SQRT2, 1);
    const lines = fitShape(SHAPES.lines, 50, 40, 18);
    expect(lines.length).toBe(2);
    for (const [x0, y0, x1, y1] of lines) {
      expect(Math.abs(y0 - 40)).toBeCloseTo(18, 8);
      expect(y1).toBe(y0);
      expect(Math.abs(x1 - x0)).toBeCloseTo(2 * 18 * Math.sqrt(3), 8);
    }
    // a small off-centre scribble is moved to the centre and enlarged, keeping its proportions
    const scribble: Point[] = [[2, 2], [4, 2], [4, 3], [2, 3], [2, 2]];
    const fitted = fitShape([scribble], 50, 50, 18);
    const width = fitted[0][2] - fitted[0][0];
    const height = fitted[1][3] - fitted[1][1];
    expect(width / height).toBeCloseTo(2, 8);
    expect((fitted[0][0] + fitted[0][2]) / 2).toBeCloseTo(50, 8);
    expect(fitShape([], 50, 50, 18)).toEqual([]);
  });

  it('thins a drawn stroke to evenly spaced points with the same ends', () => {
    const stroke: Point[] = Array.from({ length: 500 }, (_, i) => [i * i * 0.0004, 3]);
    const out = resampleStroke(stroke, 21);
    expect(out.length).toBe(21);
    expect(out[0]).toEqual(stroke[0]);
    expect(out[20][0]).toBeCloseTo(stroke[499][0], 8);
    for (let i = 1; i < out.length; i++) expect(out[i][0] - out[i - 1][0]).toBeCloseTo(stroke[499][0] / 20, 6);
  });

  it('20,000 nudges never change a statistic in its first two decimals, and bring the points to the shape', () => {
    for (const id of Object.keys(SHAPES) as ShapeId[]) {
      const cloud = startingCloud(120, 3);
      const target = fitShape(SHAPES[id], START_STATS.meanX, START_STATS.meanY, START_STATS.sdX);
      const a = new ShapeAnnealer(cloud.x, cloud.y, target, 1003);
      expect(a.locked).toEqual([5250, 4750, 1800, 1800, -6]);
      const start = a.meanDistance();
      for (let block = 0; block < 40; block++) {
        a.step(500);
        // recomputed from the points themselves, not from the annealer's running sums
        expect(a.holds()).toBe(true);
        const running = a.stats();
        const direct = cloudStats(a.x, a.y);
        for (const k of CLOUD_STAT_KEYS) expect(running[k]).toBeCloseTo(direct[k], 9);
      }
      expect(a.iterations).toBe(20000);
      expect(a.meanDistance()).toBeLessThan(0.65 * start);
      a.step(130000);
      expect(a.holds()).toBe(true);
      expect(a.meanDistance()).toBeLessThan(id === 'smiley' ? 0.3 * start : 0.1 * start);
      expect(Math.min(...a.x, ...a.y)).toBeGreaterThanOrEqual(0);
      expect(Math.max(...a.x, ...a.y)).toBeLessThanOrEqual(100);
    }
  });

  it('can be re-aimed: the same points walk from one shape to another', () => {
    const cloud = startingCloud(120, 7);
    const at = (id: ShapeId) => fitShape(SHAPES[id], START_STATS.meanX, START_STATS.meanY, START_STATS.sdX);
    const a = new ShapeAnnealer(cloud.x, cloud.y, at('circle'), 5);
    a.step(80000);
    a.setTarget(at('x'));
    const before = a.meanDistance();
    expect(a.sinceTarget).toBe(0);
    expect(a.temperature()).toBeCloseTo(0.3, 10);
    a.step(80000);
    expect(a.temperature()).toBeCloseTo(0.01, 10);
    expect(a.meanDistance()).toBeLessThan(0.15 * before);
    expect(a.holds()).toBe(true);
    expect(a.accepted).toBeLessThan(a.iterations);
  });
});

import { describe, it, expect } from 'vitest';
import { mulberry32 } from '@/lib/statistics/random';
import {
  CLT_DISTRIBUTIONS,
  axisLabel,
  binValues,
  empiricalSD,
  panelHistogram,
  sampleMeanSD,
  sampleMeans,
  standardizeMeans,
} from '@/lib/probability/clt-convergence';

const exponential = CLT_DISTRIBUTIONS.find((d) => d.name.startsWith('Exponential'))!;

/** The demo's binning before the standardized view existed, kept verbatim. */
function legacyRawBins(means: number[], mean: number, variance: number) {
  const rangeMin = mean - 4 * Math.sqrt(variance);
  const rangeMax = mean + 4 * Math.sqrt(variance);
  const numBins = 40;
  const binWidth = (rangeMax - rangeMin) / numBins;
  const binCounts = new Array(numBins).fill(0);
  for (const val of means) {
    const idx = Math.min(Math.floor((val - rangeMin) / binWidth), numBins - 1);
    if (idx >= 0 && idx < numBins) binCounts[idx]++;
  }
  return { rangeMin, rangeMax, binWidth, binCounts };
}

describe('CLT convergence helpers', () => {
  it('standardizes by σ/√n', () => {
    // μ = 1, σ² = 1, n = 4 → σ/√n = 0.5
    expect(standardizeMeans([1, 1.5, 0.25], 1, 1, 4)).toEqual([0, 1, -1.5]);
    expect(sampleMeanSD(1, 4)).toBe(0.5);
  });

  it('maps a known sample to the expected z-bins', () => {
    // μ = 1, σ = 1, n = 4: z = 0, 1, −1.5, 4.5 (clamped to last bin), −5 (dropped)
    const hist = panelHistogram([1, 1.5, 0.25, 3.25, -1.5], { mean: 1, variance: 1 }, 4, 'standardized', 8);
    expect(hist.rangeMin).toBe(-4);
    expect(hist.rangeMax).toBe(4);
    expect(hist.binWidth).toBe(1);
    // bins: [-4,-3) [-3,-2) [-2,-1) [-1,0) [0,1) [1,2) [2,3) [3,4]
    expect(hist.counts).toEqual([0, 0, 1, 0, 1, 1, 0, 1]);
    expect(hist.curveMean).toBe(0);
    expect(hist.curveSD).toBe(1);
    expect(hist.ticks).toEqual([-4, -2, 0, 2, 4]);
    expect(hist.tickDigits).toBe(0);
  });

  it('keeps the standardized bins identical across n for the same z-scores', () => {
    const z = [-1.13, 0.27, 0.33, 2.47]; // away from bin edges
    const a = panelHistogram(z.map((v) => 1 + v * sampleMeanSD(1, 1)), { mean: 1, variance: 1 }, 1, 'standardized');
    const b = panelHistogram(z.map((v) => 1 + v * sampleMeanSD(1, 50)), { mean: 1, variance: 1 }, 50, 'standardized');
    expect(b.counts).toEqual(a.counts);
  });

  it('gives standardized means ≈ N(0, 1) for a skewed source at large n', () => {
    const rng = mulberry32(12345);
    const n = 50;
    const means = sampleMeans(exponential, n, 4000, rng);
    const z = standardizeMeans(means, exponential.mean, exponential.variance, n);
    const zMean = z.reduce((s, v) => s + v, 0) / z.length;
    expect(Math.abs(zMean)).toBeLessThan(0.05);
    expect(empiricalSD(z)).toBeGreaterThan(0.95);
    expect(empiricalSD(z)).toBeLessThan(1.05);
    // and the raw means really do shrink: SD ≈ σ/√n
    expect(empiricalSD(means)).toBeCloseTo(sampleMeanSD(exponential.variance, n), 2);
  });

  it('leaves the raw view exactly as before', () => {
    for (const dist of CLT_DISTRIBUTIONS) {
      for (const n of [1, 5, 30, 50]) {
        const means = sampleMeans(dist, n, 500, mulberry32(n * 7 + 1));
        const legacy = legacyRawBins(means, dist.mean, dist.variance);
        const hist = panelHistogram(means, dist, n, 'raw');
        expect(hist.rangeMin).toBe(legacy.rangeMin);
        expect(hist.rangeMax).toBe(legacy.rangeMax);
        expect(hist.binWidth).toBe(legacy.binWidth);
        expect(hist.counts).toEqual(legacy.binCounts);
        expect(hist.curveMean).toBe(dist.mean);
        expect(hist.curveSD).toBe(Math.sqrt(dist.variance / n));
        expect(hist.tickDigits).toBe(1);
      }
    }
  });

  it('labels the axis for each view', () => {
    expect(axisLabel('raw')).toBe('sample mean x̄');
    expect(axisLabel('standardized')).toBe('z = (x̄ − μ)/(σ/√n)');
  });

  it('bins values below the range out and above it into the last bin', () => {
    expect(binValues([-1, 0, 0.5, 1, 2], 0, 1, 2)).toEqual([1, 3]);
  });
});

import { describe, it, expect } from 'vitest';
import { makeSeededRandom, betaEnsembleSpectrum } from '@/lib/random-matrix/ensembles';
import { moments, tracyWidomScale } from '@/lib/random-matrix/statistics';
import {
  CONVENTION_SCALE,
  TRACY_WIDOM_MOMENTS,
  edgeSample,
  expectedMoments,
  gaussianDensity,
  largestEigenvalue,
  logLogSlope,
  normalTail,
} from '@/components/RandomMatrix/TracyWidom/edge';

/**
 * The lesson on the edge makes quantitative claims about a distribution whose
 * density it deliberately refuses to draw. Every one of those claims is a
 * comparison between a sample and a published constant, so every one of them is
 * asserted here.
 *
 * The beta = 4 case gets extra attention. The published constants for it are
 * quoted in a different normalisation from the one this repository's sampler
 * uses, and the relationship between the two is a factor that was *measured*
 * rather than derived. A measured relationship between two constants sitting in
 * the same file is exactly the kind of thing that silently rots, so it is
 * pinned down against simulation below.
 */

function edgeSamples(n: number, beta: 1 | 2 | 4, trials: number, seed: number): number[] {
  const random = makeSeededRandom(seed);
  return Array.from({ length: trials }, () => edgeSample(n, beta, random));
}

/**
 * Diagonalising a few thousand matrices is the expensive part of this file, and
 * several tests want to interrogate the same sample from different angles. They
 * share it, so a claim and its mirror image are checked against identical data
 * rather than against two independent runs that might disagree by luck.
 */
const cache = new Map<string, number[]>();
function sharedSamples(n: number, beta: 1 | 2 | 4, trials: number, seed: number): number[] {
  const key = `${n}:${beta}:${trials}:${seed}`;
  let value = cache.get(key);
  if (!value) {
    value = edgeSamples(n, beta, trials, seed);
    cache.set(key, value);
  }
  return value;
}

describe('the published constants', () => {
  it('describe a skewed distribution with positive spread', () => {
    for (const beta of [1, 2, 4] as const) {
      const m = TRACY_WIDOM_MOMENTS[beta];
      expect(m.variance).toBeGreaterThan(0);
      expect(m.mean).toBeLessThan(0);
      // All three lean right. If one of these were entered with the wrong sign
      // the lesson's central claim would be inverted.
      expect(m.skewness).toBeGreaterThan(0);
    }
  });

  it('narrow as the repulsion strengthens', () => {
    // Stronger repulsion holds the top eigenvalue more tightly. Expressed in a
    // single normalisation, so the beta = 4 convention factor cannot fake it.
    const spread = (beta: 1 | 2 | 4) => Math.sqrt(expectedMoments(beta).variance);
    expect(spread(2)).toBeLessThan(spread(1));
    expect(spread(4)).toBeLessThan(spread(2));
  });

  it('rescales beta = 4 consistently in both moments', () => {
    // expectedMoments divides the mean by c and the variance by c^2. If those
    // two ever disagreed the comparison table would be silently wrong in a way
    // no single number would reveal.
    const c = CONVENTION_SCALE[4];
    const published = TRACY_WIDOM_MOMENTS[4];
    const adjusted = expectedMoments(4);
    expect(adjusted.mean * c).toBeCloseTo(published.mean, 12);
    expect(adjusted.variance * c * c).toBeCloseTo(published.variance, 12);
    // Skewness is scale-free and must pass through untouched.
    expect(adjusted.skewness).toBe(published.skewness);
    // beta = 1 and 2 must not be adjusted at all.
    for (const beta of [1, 2] as const) {
      expect(CONVENTION_SCALE[beta]).toBe(1);
      expect(expectedMoments(beta).mean).toBe(TRACY_WIDOM_MOMENTS[beta].mean);
    }
  });
});

describe('the sampler reproduces the published moments', () => {
  it('matches Tracy–Widom at beta = 2', () => {
    // Measured at n = 400 over 10,000 samples: mean -1.7688, variance 0.8137,
    // skewness 0.2358, against -1.7711, 0.8132 and 0.2241.
    const samples = sharedSamples(400, 2, 2000, 999 + 400 * 3 + 2);
    const m = moments(samples);
    const target = expectedMoments(2);
    expect(Math.abs(m.mean - target.mean)).toBeLessThan(0.08);
    expect(Math.abs(m.variance - target.variance)).toBeLessThan(0.09);
    expect(m.skewness).toBeGreaterThan(0.05);
    expect(m.skewness).toBeLessThan(0.5);
  }, 120000);

  it('matches Tracy–Widom at beta = 1, with a visible finite-size bias in the mean', () => {
    // Measured at n = 400 over 10,000 samples: mean -1.2787, variance 1.5805,
    // skewness 0.2913, against -1.2065, 1.6078 and 0.2935. The variance and
    // skewness land; the mean is about 0.07 low and shrinks with n. The lesson
    // says exactly that, so the test asserts exactly that rather than pretending
    // the mean agrees.
    const samples = sharedSamples(400, 1, 2000, 999 + 400 * 3 + 1);
    const m = moments(samples);
    const target = expectedMoments(1);
    expect(Math.abs(m.variance - target.variance)).toBeLessThan(0.16);
    expect(Math.abs(m.skewness - target.skewness)).toBeLessThan(0.12);
    // The mean is close but measurably below the limit.
    expect(m.mean).toBeLessThan(target.mean);
    expect(m.mean).toBeGreaterThan(target.mean - 0.2);
  }, 120000);

  it('has the beta = 1 mean bias shrink as n grows', () => {
    // The bias must be a finite-size effect, not a disagreement. If it did not
    // shrink, the lesson would be wrong to call it one.
    const bias = (n: number, trials: number) =>
      Math.abs(moments(sharedSamples(n, 1, trials, 4400 + n)).mean - expectedMoments(1).mean);
    expect(bias(400, 1200)).toBeLessThan(bias(50, 1200));
  }, 120000);
});

describe('the beta = 4 convention factor', () => {
  it('is what actually relates the sampler to the published GSE constants', () => {
    // The claim in `edge.ts` and in the lesson is that the sampler's beta = 4
    // output equals the classical Tracy-Widom variable divided by 2^(1/6).
    // Measured over 12,000 samples at n = 400: mean -2.0376 and variance 0.4115,
    // where 0.4115 * 2^(1/3) = 0.5185 against the published 0.5177.
    //
    // Multiplying the sample by the convention factor must land it on the
    // published constants; that is the assertion.
    const raw = sharedSamples(400, 4, 2500, 555 + 400);
    const c = CONVENTION_SCALE[4];
    const converted = moments(raw.map((x) => x * c));
    const published = TRACY_WIDOM_MOMENTS[4];

    expect(Math.abs(converted.variance - published.variance)).toBeLessThan(0.06);
    expect(Math.abs(converted.mean - published.mean)).toBeLessThan(0.12);
  }, 180000);

  it('is genuinely needed — the unadjusted sample does not match', () => {
    // The mirror image of the test above. Without this, a convention factor of
    // 1 would pass just as well and the comment in `edge.ts` would be decoration.
    const raw = moments(sharedSamples(400, 4, 2500, 555 + 400));
    const published = TRACY_WIDOM_MOMENTS[4];
    expect(Math.abs(raw.variance - published.variance)).toBeGreaterThan(0.05);
    expect(Math.abs(raw.mean - published.mean)).toBeGreaterThan(0.15);
  }, 180000);

  it('leaves the scale-free statistics agreeing without any adjustment', () => {
    // Skewness and mean/sd do not depend on the choice of scale, so they must
    // match the published values with the factor set aside entirely. This is the
    // evidence that the discrepancy is a convention and not a broken sampler.
    const raw = moments(sharedSamples(400, 4, 2500, 555 + 400));
    const published = TRACY_WIDOM_MOMENTS[4];
    const measuredRatio = raw.mean / Math.sqrt(raw.variance);
    const publishedRatio = published.mean / Math.sqrt(published.variance);
    expect(Math.abs(measuredRatio - publishedRatio)).toBeLessThan(0.15);
    expect(raw.skewness).toBeGreaterThan(0);
    expect(raw.skewness).toBeLessThan(0.45);
  }, 180000);
});

describe('the edge exponent', () => {
  it('measures −2/3, not −1/2', () => {
    // Measured offline with 2,500 samples at each of n = 25..800: -0.6637 for
    // beta = 1 and -0.6671 for beta = 2. This runs a lighter version and checks
    // that the fit lands nearer 2/3 than 1/2, which is the claim the lesson
    // makes and the only claim the fit can support.
    for (const beta of [1, 2] as const) {
      const points = [25, 50, 100, 200, 400].map((n) => {
        const random = makeSeededRandom(9001 + n * 131 + beta);
        const values = Array.from({ length: 500 }, () => largestEigenvalue(n, beta, random));
        return { x: n, y: Math.sqrt(moments(values).variance) };
      });
      const slope = logLogSlope(points);
      expect(Math.abs(slope + 2 / 3)).toBeLessThan(0.05);
      expect(Math.abs(slope + 2 / 3)).toBeLessThan(Math.abs(slope + 0.5));
    }
  }, 180000);

  it('makes sd times n^(2/3) settle, which is the same claim without a fit', () => {
    // If the exponent is exactly 2/3 then this product stops depending on n.
    // A fit can be dragged around by a drifting constant; this cannot.
    const products = [50, 100, 200, 400].map((n) => {
      const random = makeSeededRandom(7700 + n);
      const values = Array.from({ length: 800 }, () => largestEigenvalue(n, 2, random));
      return Math.sqrt(moments(values).variance) * Math.pow(n, 2 / 3);
    });
    const spread = Math.max(...products) - Math.min(...products);
    const average = products.reduce((s, x) => s + x, 0) / products.length;
    expect(spread / average).toBeLessThan(0.15);
    // And it settles near the Tracy-Widom standard deviation for beta = 2.
    expect(Math.abs(average - Math.sqrt(TRACY_WIDOM_MOMENTS[2].variance))).toBeLessThan(0.1);
  }, 180000);

  it('recovers a known exponent exactly', () => {
    // Validating the fitter itself on data with no noise in it.
    for (const exponent of [-2 / 3, -0.5, 1.25]) {
      const points = [1, 2, 4, 8, 16].map((x) => ({ x, y: 3 * Math.pow(x, exponent) }));
      expect(logLogSlope(points)).toBeCloseTo(exponent, 10);
    }
  });
});

describe('the scaling and the overlays', () => {
  it('centres the largest eigenvalue at 2', () => {
    // tracyWidomScale is the definition everything else rests on.
    expect(tracyWidomScale(2, 1000)).toBe(0);
    expect(tracyWidomScale(2 + Math.pow(64, -2 / 3), 64)).toBeCloseTo(1, 10);
    // And the raw largest eigenvalue really is near 2 at moderate n.
    const random = makeSeededRandom(11);
    const values = Array.from({ length: 300 }, () => largestEigenvalue(400, 2, random));
    const mean = values.reduce((s, x) => s + x, 0) / values.length;
    expect(mean).toBeGreaterThan(1.9);
    expect(mean).toBeLessThan(2.0);
  }, 60000);

  it('draws a genuine Gaussian in the overlay', () => {
    // The comparison in the skewness demo is only fair if the bell curve really
    // is a normal density with the sample's mean and variance.
    const mean = -1.77;
    const variance = 0.8132;
    let integral = 0;
    let firstMoment = 0;
    let secondMoment = 0;
    const steps = 200000;
    const lo = mean - 12;
    const hi = mean + 12;
    for (let i = 0; i < steps; i++) {
      const x = lo + ((hi - lo) * (i + 0.5)) / steps;
      const d = gaussianDensity(x, mean, variance) * ((hi - lo) / steps);
      integral += d;
      firstMoment += x * d;
      secondMoment += (x - mean) ** 2 * d;
    }
    expect(integral).toBeCloseTo(1, 6);
    expect(firstMoment).toBeCloseTo(mean, 6);
    expect(secondMoment).toBeCloseTo(variance, 6);
  });

  it('computes normal tail probabilities correctly', () => {
    // Checked against the standard values, which is the point: the lesson quotes
    // 2.28% and 0.135% as what a Gaussian would give, and those numbers have to
    // come from somewhere trustworthy.
    expect(normalTail(1)).toBeCloseTo(0.158655, 5);
    expect(normalTail(2)).toBeCloseTo(0.02275, 5);
    expect(normalTail(3)).toBeCloseTo(0.0013499, 5);
    expect(normalTail(0)).toBeCloseTo(0.5, 6);
    // Symmetry: what a Gaussian puts above +k it also puts below -k.
    expect(normalTail(-2)).toBeCloseTo(1 - normalTail(2), 6);
  });

  it('finds the tails of the edge distribution asymmetric', () => {
    // The claim the lesson leans on: measured over 12,000 samples at n = 200,
    // 1.65% fell below mean - 2 sd against 2.77% above mean + 2 sd, where a
    // Gaussian puts 2.28% on each side.
    const samples = sharedSamples(200, 2, 5000, 191);
    const m = moments(samples);
    const sd = Math.sqrt(m.variance);
    const left = samples.filter((x) => x < m.mean - 2 * sd).length / samples.length;
    const right = samples.filter((x) => x > m.mean + 2 * sd).length / samples.length;
    expect(right).toBeGreaterThan(left);
    expect(left).toBeLessThan(normalTail(2));
    expect(right).toBeGreaterThan(normalTail(2));
    // Further out the asymmetry is starker still.
    const left3 = samples.filter((x) => x < m.mean - 3 * sd).length / samples.length;
    const right3 = samples.filter((x) => x > m.mean + 3 * sd).length / samples.length;
    expect(right3).toBeGreaterThan(2 * left3);
  }, 180000);
});

describe('the spectrum the edge comes from', () => {
  it('really is the largest eigenvalue of a real spectrum', () => {
    // Guarding against the sampler quietly returning something else: the value
    // fed to tracyWidomScale must be the maximum of an ascending spectrum of the
    // requested size.
    const random = makeSeededRandom(63);
    for (const n of [40, 200]) {
      const spectrum = betaEnsembleSpectrum(n, 2, random);
      expect(spectrum.length).toBe(n);
      for (let i = 1; i < n; i++) expect(spectrum[i]).toBeGreaterThanOrEqual(spectrum[i - 1]);
      expect(spectrum[n - 1]).toBe(Math.max(...spectrum));
    }
  });
});

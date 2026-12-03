import { describe, it, expect } from 'vitest';
import {
  wignerSurmise,
  poissonSpacing,
  guePairCorrelation,
  unfoldSemicircle,
  unfoldZetaZeros,
  densityHistogram,
  distanceToDensity,
  moments,
} from '@/lib/random-matrix/statistics';
import {
  makeSeededRandom,
  betaEnsembleSpectrum,
  goeSpectrum,
} from '@/lib/random-matrix/ensembles';
import {
  hardyZ,
  findZetaZeros,
  expectedZeroCount,
  meanZeroSpacing,
  PUBLISHED_FIRST_ZEROS,
} from '@/lib/random-matrix/zeta-zeros';

/** Numerically integrate f over [0, max]. */
function integrate(f: (s: number) => number, max = 40, steps = 400000): number {
  let total = 0;
  for (let i = 0; i < steps; i++) {
    total += f((max * (i + 0.5)) / steps) * (max / steps);
  }
  return total;
}

describe('the reference spacing distributions', () => {
  it('are probability densities', () => {
    for (const beta of [1, 2, 4] as const) {
      expect(integrate((s) => wignerSurmise(s, beta))).toBeCloseTo(1, 3);
    }
    expect(integrate(poissonSpacing)).toBeCloseTo(1, 3);
  });

  it('all have mean spacing exactly 1', () => {
    // This is what makes them comparable to unfolded data at all. If any
    // coefficient were wrong, this is the test that would catch it.
    for (const beta of [1, 2, 4] as const) {
      expect(integrate((s) => s * wignerSurmise(s, beta))).toBeCloseTo(1, 3);
    }
    expect(integrate((s) => s * poissonSpacing(s))).toBeCloseTo(1, 3);
  });

  it('vanish at zero like s to the beta — level repulsion', () => {
    for (const beta of [1, 2, 4] as const) {
      const small = 1e-3;
      // p(s) ~ C s^beta, so p(2s)/p(s) should approach 2^beta.
      const ratio = wignerSurmise(2 * small, beta) / wignerSurmise(small, beta);
      expect(ratio).toBeCloseTo(2 ** beta, 2);
    }
    // Poisson does not vanish at zero at all: gaps of zero are the most likely.
    expect(poissonSpacing(0)).toBe(1);
  });

  it('order themselves by how strongly they repel', () => {
    // At a very small gap, higher beta means less probability.
    const s = 0.05;
    expect(wignerSurmise(s, 4)).toBeLessThan(wignerSurmise(s, 2));
    expect(wignerSurmise(s, 2)).toBeLessThan(wignerSurmise(s, 1));
    expect(wignerSurmise(s, 1)).toBeLessThan(poissonSpacing(s));
  });
});

describe('the GUE pair correlation', () => {
  it('vanishes at the origin and tends to 1', () => {
    expect(guePairCorrelation(0)).toBe(0);
    expect(guePairCorrelation(10)).toBeGreaterThan(0.99);
    expect(guePairCorrelation(10)).toBeLessThan(1.01);
  });

  it('returns to 1 at every nonzero integer', () => {
    // sin(pi u) vanishes there, so the correlation is exactly 1.
    for (const u of [1, 2, 3, 7]) {
      expect(guePairCorrelation(u)).toBeCloseTo(1, 12);
    }
  });
});

describe('unfolding', () => {
  it('gives eigenvalue spacings mean 1', () => {
    const random = makeSeededRandom(11);
    const spacings: number[] = [];
    for (let trial = 0; trial < 8; trial++) {
      spacings.push(...unfoldSemicircle(betaEnsembleSpectrum(400, 2, random)));
    }
    const mean = spacings.reduce((s, x) => s + x, 0) / spacings.length;
    expect(spacings.length).toBeGreaterThan(1000);
    expect(mean).toBeGreaterThan(0.93);
    expect(mean).toBeLessThan(1.07);
  });

  it('gives zeta zero spacings mean 1', () => {
    const zeros = findZetaZeros(13, 1500);
    const spacings = unfoldZetaZeros(zeros);
    const mean = spacings.reduce((s, x) => s + x, 0) / spacings.length;
    expect(spacings.length).toBeGreaterThan(800);
    expect(mean).toBeCloseTo(1, 1);
  });
});

describe('eigenvalue spacings follow Wigner, not Poisson', () => {
  const random = makeSeededRandom(9090);

  const gather = (beta: 1 | 2 | 4, trials: number, n: number) => {
    const spacings: number[] = [];
    for (let i = 0; i < trials; i++) {
      spacings.push(...unfoldSemicircle(betaEnsembleSpectrum(n, beta, random)));
    }
    return densityHistogram(spacings);
  };

  it('identifies beta = 1 as GOE', () => {
    const histogram = gather(1, 30, 300);
    const toGOE = distanceToDensity(histogram, (s) => wignerSurmise(s, 1));
    const toGUE = distanceToDensity(histogram, (s) => wignerSurmise(s, 2));
    const toPoisson = distanceToDensity(histogram, poissonSpacing);
    expect(toGOE).toBeLessThan(toGUE);
    expect(toGOE).toBeLessThan(toPoisson);
    expect(toGOE).toBeLessThan(0.08);
  });

  it('identifies beta = 2 as GUE', () => {
    const histogram = gather(2, 30, 300);
    const toGOE = distanceToDensity(histogram, (s) => wignerSurmise(s, 1));
    const toGUE = distanceToDensity(histogram, (s) => wignerSurmise(s, 2));
    const toPoisson = distanceToDensity(histogram, poissonSpacing);
    expect(toGUE).toBeLessThan(toGOE);
    expect(toGUE).toBeLessThan(toPoisson);
    expect(toGUE).toBeLessThan(0.08);
  });

  it('converges to the surmise as the sample grows, and not to the wrong ones', () => {
    // Measured: the distance to the correct curve falls 0.116, 0.055, 0.030 at
    // 8, 30 and 100 samples, while the distances to GUE and Poisson plateau
    // around 0.25 and 0.54. Agreement improving with sample size is what
    // distinguishes "the right law with sampling noise" from "the wrong law".
    const local = makeSeededRandom(4242);
    const measure = (trials: number) => {
      const spacings: number[] = [];
      for (let i = 0; i < trials; i++) {
        spacings.push(...unfoldSemicircle(betaEnsembleSpectrum(300, 1, local)));
      }
      const histogram = densityHistogram(spacings);
      return {
        correct: distanceToDensity(histogram, (s) => wignerSurmise(s, 1)),
        wrong: distanceToDensity(histogram, poissonSpacing),
      };
    };
    const few = measure(8);
    const many = measure(60);
    expect(many.correct).toBeLessThan(few.correct);
    expect(many.correct).toBeLessThan(0.06);
    // The wrong curve does not improve — it is not a sampling problem.
    expect(many.wrong).toBeGreaterThan(0.4);
  });

  it('identifies beta = 4 as GSE', () => {
    const histogram = gather(4, 8, 300);
    const toGSE = distanceToDensity(histogram, (s) => wignerSurmise(s, 4));
    const toGUE = distanceToDensity(histogram, (s) => wignerSurmise(s, 2));
    expect(toGSE).toBeLessThan(toGUE);
  });

  it('holds for a dense matrix built entry by entry', () => {
    // The tridiagonal ensembles are exact but indirect; this checks the claim
    // on a matrix a reader can actually see.
    const local = makeSeededRandom(3131);
    const spacings: number[] = [];
    for (let i = 0; i < 10; i++) {
      spacings.push(...unfoldSemicircle(goeSpectrum(120, local)));
    }
    const histogram = densityHistogram(spacings);
    const toGOE = distanceToDensity(histogram, (s) => wignerSurmise(s, 1));
    const toPoisson = distanceToDensity(histogram, poissonSpacing);
    expect(toGOE).toBeLessThan(toPoisson);
  });
});

describe('the Riemann zeta zeros', () => {
  it('finds the published values', () => {
    const zeros = findZetaZeros(13, 52);
    expect(zeros.length).toBe(PUBLISHED_FIRST_ZEROS.length);
    for (let i = 0; i < PUBLISHED_FIRST_ZEROS.length; i++) {
      expect(Math.abs(zeros[i] - PUBLISHED_FIRST_ZEROS[i])).toBeLessThan(0.01);
    }
  });

  it('finds as many zeros as the counting formula predicts', () => {
    for (const height of [200, 800, 2000]) {
      const found = findZetaZeros(13, height).length;
      const predicted = expectedZeroCount(height);
      expect(Math.abs(found - predicted)).toBeLessThan(2);
    }
  });

  it('has Z change sign at each zero', () => {
    const zeros = findZetaZeros(13, 200);
    for (const t of zeros.slice(0, 20)) {
      expect(Math.sign(hardyZ(t - 0.01)) * Math.sign(hardyZ(t + 0.01))).toBe(-1);
    }
  });

  it('has gaps close to the predicted mean spacing', () => {
    const zeros = findZetaZeros(500, 1000);
    let total = 0;
    for (let i = 0; i + 1 < zeros.length; i++) total += zeros[i + 1] - zeros[i];
    const measured = total / (zeros.length - 1);
    const predicted = meanZeroSpacing(750);
    expect(measured).toBeGreaterThan(predicted * 0.9);
    expect(measured).toBeLessThan(predicted * 1.1);
  });
});

describe('the central claim of the module', () => {
  // The zeros of zeta and the eigenvalues of a random Hermitian matrix have
  // the same spacing statistics. This test asserts exactly what the lesson
  // says in prose, so the prose cannot drift away from the numbers.
  const lowZeros = findZetaZeros(13, 2000);
  const highZeros = findZetaZeros(9000, 12000);

  it('puts zeta zero spacings closer to GUE than to Poisson', () => {
    const histogram = densityHistogram(unfoldZetaZeros(lowZeros));
    const toGUE = distanceToDensity(histogram, (s) => wignerSurmise(s, 2));
    const toPoisson = distanceToDensity(histogram, poissonSpacing);
    expect(toGUE).toBeLessThan(toPoisson / 4);
  });

  it('picks out GUE specifically, not merely "not random"', () => {
    // The zeros match unitary symmetry, not orthogonal. If this failed, the
    // lesson would be overclaiming.
    const histogram = densityHistogram(unfoldZetaZeros(highZeros));
    const toGUE = distanceToDensity(histogram, (s) => wignerSurmise(s, 2));
    const toGOE = distanceToDensity(histogram, (s) => wignerSurmise(s, 1));
    expect(toGUE).toBeLessThan(toGOE);
  });

  it('agrees better higher up, because the law is asymptotic', () => {
    // This is the honesty check. The match is not exact at computable heights
    // and improves with height; the lesson must say so, and this asserts it.
    const low = distanceToDensity(
      densityHistogram(unfoldZetaZeros(lowZeros)),
      (s) => wignerSurmise(s, 2),
    );
    const high = distanceToDensity(
      densityHistogram(unfoldZetaZeros(highZeros)),
      (s) => wignerSurmise(s, 2),
    );
    expect(high).toBeLessThan(low);
    expect(low).toBeGreaterThan(0.05);
  });
});

describe('moments', () => {
  it('measures a known sample', () => {
    const { mean, variance } = moments([1, 2, 3, 4, 5]);
    expect(mean).toBe(3);
    expect(variance).toBeCloseTo(2, 10);
  });

  it('reports positive skew for a right-skewed sample', () => {
    const random = makeSeededRandom(17);
    const samples = Array.from({ length: 20000 }, () => -Math.log(random()));
    // Exponential has skewness 2.
    expect(moments(samples).skewness).toBeGreaterThan(1.6);
  });
});

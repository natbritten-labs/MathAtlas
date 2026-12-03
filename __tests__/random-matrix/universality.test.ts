import { describe, it, expect } from 'vitest';
import {
  makeSeededRandom,
  goeSpectrum,
  betaEnsembleSpectrum,
  wishartSpectrum,
  type EntryDistribution,
} from '@/lib/random-matrix/ensembles';
import {
  densityHistogram,
  distanceToDensity,
  wignerSurmise,
  poissonSpacing,
} from '@/lib/random-matrix/statistics';
import {
  localUnfold,
  semicircleCdf,
  semicircleQuantile,
  independentSemicirclePoints,
} from '@/components/RandomMatrix/Universality/local';

/**
 * Universality is an empirical claim before it is a theorem, and these tests
 * make the empirical claim precise: swapping the distribution of the matrix
 * entries must leave the local spacing statistics where they were.
 *
 * The tests also police the *limits* of the claim, because the lesson makes
 * negative statements too — independent points do not behave like eigenvalues,
 * and heavy-tailed entries destroy the global law. Each of those is asserted
 * here so the prose cannot drift away from what the code does.
 */

/** Gather locally unfolded spacings from dense matrices built entry by entry. */
function denseSpacings(
  n: number,
  trials: number,
  distribution: EntryDistribution,
  seed: number,
): number[] {
  const random = makeSeededRandom(seed);
  const spacings: number[] = [];
  for (let i = 0; i < trials; i++) {
    spacings.push(...localUnfold(goeSpectrum(n, random, distribution)));
  }
  return spacings;
}

const toWigner1 = (spacings: number[]) =>
  distanceToDensity(densityHistogram(spacings), (s) => wignerSurmise(s, 1));
const toPoisson = (spacings: number[]) =>
  distanceToDensity(densityHistogram(spacings), poissonSpacing);

describe('the semicircle quantile', () => {
  it('is a genuine cumulative distribution', () => {
    expect(semicircleCdf(-2)).toBe(0);
    expect(semicircleCdf(2)).toBe(1);
    expect(semicircleCdf(0)).toBeCloseTo(0.5, 12);
    // Monotone.
    let previous = -1;
    for (let i = 0; i <= 100; i++) {
      const value = semicircleCdf(-2 + (4 * i) / 100);
      expect(value).toBeGreaterThanOrEqual(previous);
      previous = value;
    }
  });

  it('inverts the cumulative distribution', () => {
    for (const u of [0.01, 0.1, 0.25, 0.5, 0.75, 0.9, 0.99]) {
      expect(semicircleCdf(semicircleQuantile(u))).toBeCloseTo(u, 8);
    }
  });

  it('reproduces the semicircle density it was derived from', () => {
    // Independent check: the derivative of the CDF must be sqrt(4-x^2)/(2 pi).
    // If the antiderivative were wrong by a constant factor — the classic way
    // for a formula like this to be wrong — this is the test that catches it.
    const h = 1e-5;
    for (const x of [-1.5, -0.7, 0, 0.4, 1.3]) {
      const numeric = (semicircleCdf(x + h) - semicircleCdf(x - h)) / (2 * h);
      expect(numeric).toBeCloseTo(Math.sqrt(4 - x * x) / (2 * Math.PI), 6);
    }
  });
});

describe('the local unfolding, validated against known answers', () => {
  // This routine divides each gap by the locally measured mean gap rather than
  // by an assumed density. Before it is used to judge anything, it has to
  // reproduce two spectra whose statistics are already established.

  it('returns spacings with mean 1', () => {
    const random = makeSeededRandom(77);
    const spacings: number[] = [];
    for (let i = 0; i < 20; i++) spacings.push(...localUnfold(betaEnsembleSpectrum(300, 1, random)));
    const mean = spacings.reduce((s, x) => s + x, 0) / spacings.length;
    expect(spacings.length).toBeGreaterThan(2000);
    expect(mean).toBeCloseTo(1, 1);
  });

  it('finds Wigner statistics in a Gaussian orthogonal spectrum', () => {
    // Measured: 0.047 to Wigner beta = 1, 0.541 to Poisson.
    const random = makeSeededRandom(77);
    const spacings: number[] = [];
    for (let i = 0; i < 40; i++) spacings.push(...localUnfold(betaEnsembleSpectrum(300, 1, random)));
    expect(toWigner1(spacings)).toBeLessThan(0.08);
    expect(toPoisson(spacings)).toBeGreaterThan(0.4);
  });

  it('finds Poisson statistics in independent points', () => {
    // Measured: 0.058 to Poisson, 0.546 to Wigner beta = 1. The routine is not
    // biased toward the answer the lesson wants.
    const random = makeSeededRandom(78);
    const spacings: number[] = [];
    for (let i = 0; i < 40; i++) {
      spacings.push(...localUnfold(independentSemicirclePoints(300, random)));
    }
    expect(toPoisson(spacings)).toBeLessThan(0.09);
    expect(toWigner1(spacings)).toBeGreaterThan(0.4);
  });
});

describe('universality: the entry distribution does not matter', () => {
  for (const distribution of ['gaussian', 'rademacher', 'uniform'] as const) {
    it(`gives Wigner spacings for ${distribution} entries`, () => {
      // Measured at n = 150 over 24 dense matrices: gaussian 0.072,
      // rademacher 0.098, uniform 0.100 — all far from the Poisson value 0.53.
      const spacings = denseSpacings(150, 24, distribution, 505);
      const wigner = toWigner1(spacings);
      expect(spacings.length).toBeGreaterThan(1500);
      expect(wigner).toBeLessThan(0.13);
      expect(toPoisson(spacings)).toBeGreaterThan(0.45);
      // The distance to the right curve must be far smaller than to the wrong
      // one, not merely smaller.
      expect(toPoisson(spacings)).toBeGreaterThan(4 * wigner);
    }, 30000);
  }

  it('puts the three distributions within a hair of each other', () => {
    // The claim is not "each is near Wigner" but "they are near each other",
    // which is a stronger statement and the one universality actually makes.
    const values = (['gaussian', 'rademacher', 'uniform'] as const).map((d) =>
      toWigner1(denseSpacings(150, 24, d, 505)),
    );
    const spread = Math.max(...values) - Math.min(...values);
    expect(spread).toBeLessThan(0.05);
  }, 30000);

  it('holds for a completely different global density: sample covariance', () => {
    // Wishart eigenvalues follow Marchenko-Pastur globally, which looks nothing
    // like a semicircle, yet the local spacings are the same law. This is the
    // separation of global from local, stated as a test.
    const random = makeSeededRandom(2468);
    const spacings: number[] = [];
    for (let i = 0; i < 20; i++) spacings.push(...localUnfold(wishartSpectrum(120, 240, random)));
    expect(spacings.length).toBeGreaterThan(1000);
    expect(toWigner1(spacings)).toBeLessThan(0.13);
    expect(toPoisson(spacings)).toBeGreaterThan(4 * toWigner1(spacings));
  });

  it('is not disturbed by rescaling every entry', () => {
    // Multiplying the matrix by c multiplies every eigenvalue by c, and the
    // local unfolding divides gaps by locally measured gaps, so the spacings
    // are identical to the last bit. Worth pinning down: the lesson says the
    // global scale is not information, and this is why.
    const spectrum = goeSpectrum(200, makeSeededRandom(31), 'gaussian');
    const base = localUnfold(spectrum);
    for (const c of [0.25, 7, 1000]) {
      const scaled = localUnfold(spectrum.map((x) => x * c));
      expect(scaled.length).toBe(base.length);
      for (let i = 0; i < base.length; i++) expect(scaled[i]).toBeCloseTo(base[i], 9);
    }
  });
});

describe('where universality stops', () => {
  it('breaks completely for independent eigenvalues, at identical global density', () => {
    // The cleanest failure available: the same semicircle, drawn independently.
    // Global agreement is worth nothing; the local statistics are Poisson.
    const random = makeSeededRandom(1357);
    const independent: number[] = [];
    for (let i = 0; i < 40; i++) {
      independent.push(...localUnfold(independentSemicirclePoints(300, random)));
    }
    const matrix: number[] = [];
    const other = makeSeededRandom(1358);
    for (let i = 0; i < 40; i++) matrix.push(...localUnfold(betaEnsembleSpectrum(300, 1, other)));

    // Same global law by construction, opposite local verdicts.
    expect(toPoisson(independent)).toBeLessThan(toWigner1(independent) / 4);
    expect(toWigner1(matrix)).toBeLessThan(toPoisson(matrix) / 4);
  });

  it('destroys the global law for Cauchy entries', () => {
    // Measured mean spectral width: about 3.9 for Gaussian entries at every size
    // tested, against 1,874 at n = 80, 6,965 at n = 160 and 17,209 at n = 320
    // for Cauchy. The semicircle does not survive infinite variance, and unlike
    // the local statistics it does not recover with n — it gets worse.
    const widths = (distribution: EntryDistribution, n: number, trials: number, seed: number) => {
      const random = makeSeededRandom(seed);
      let total = 0;
      for (let i = 0; i < trials; i++) {
        const s = goeSpectrum(n, random, distribution);
        total += s[s.length - 1] - s[0];
      }
      return total / trials;
    };
    const gaussian80 = widths('gaussian', 80, 30, 505 + 80);
    const gaussian160 = widths('gaussian', 160, 30, 505 + 160);
    const cauchy80 = widths('cauchy', 80, 30, 505 + 80);
    const cauchy160 = widths('cauchy', 160, 30, 505 + 160);

    // Gaussian sits on [-2, 2] and stays there.
    expect(gaussian80).toBeGreaterThan(3.5);
    expect(gaussian80).toBeLessThan(4.3);
    expect(gaussian160).toBeGreaterThan(3.5);
    expect(gaussian160).toBeLessThan(4.3);
    // Cauchy does not, by orders of magnitude, and diverges as n grows.
    expect(cauchy80).toBeGreaterThan(100 * gaussian80);
    expect(cauchy160).toBeGreaterThan(cauchy80);
  }, 60000);

  it('does NOT break the local statistics for Cauchy entries — measured, not assumed', () => {
    // This test exists because the obvious guess is wrong and the lesson says so.
    // Heavy tails wreck the semicircle, so it is natural to expect them to wreck
    // the spacings too. They do not: with the density measured locally rather
    // than assumed, the Cauchy spacing distribution moves *toward* Wigner as n
    // grows -- 0.526 at n = 80, 0.141 at n = 160, 0.091 at n = 320 -- while the
    // distance to Poisson stays above 0.45 throughout.
    const cauchy160 = denseSpacings(160, 40, 'cauchy', 505 + 160);
    const cauchy320 = denseSpacings(320, 10, 'cauchy', 505 + 320);
    expect(toWigner1(cauchy320)).toBeLessThan(toWigner1(cauchy160));
    expect(toWigner1(cauchy320)).toBeLessThan(0.14);
    expect(toPoisson(cauchy320)).toBeGreaterThan(0.45);
  }, 60000);
});

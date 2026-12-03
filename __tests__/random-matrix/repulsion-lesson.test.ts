import { describe, it, expect } from 'vitest';
import {
  betaEnsembleSpectrum,
  gaussian,
  makeSeededRandom,
} from '@/lib/random-matrix/ensembles';
import {
  embedHermitian,
  symmetricEigenvalues,
  undoubleSpectrum,
} from '@/lib/random-matrix/eigen';
import {
  densityHistogram,
  distanceToDensity,
  poissonSpacing,
  unfoldSemicircle,
  wignerSurmise,
} from '@/lib/random-matrix/statistics';
import {
  cumulativePositions,
  expectedLargestUniformGap,
  gapsOf,
  harmonic,
  matchedPair,
  summariseGaps,
  uniformPositions,
} from '@/components/RandomMatrix/Repulsion/gaps';

/**
 * Every quantitative claim made in prose on /random-matrix/repulsion.
 *
 * The two independent anchors here are the analytic CDF of the Wigner surmise,
 * which lets a spacing sample be generated without touching a matrix, and the
 * exact mean of the largest of K uniform gaps, L * H_K / K, which lets the
 * Poisson comparison be checked without trusting the sampler that produced it.
 */

const mean = (values: number[]) => values.reduce((s, x) => s + x, 0) / values.length;

/** Wigner beta = 1 by inverse transform: CDF(s) = 1 - exp(-pi s^2 / 4). */
const wignerSample = (random: () => number) =>
  Math.sqrt((-4 * Math.log(1 - random())) / Math.PI);

describe('the matched-window construction', () => {
  it('gives both sides the same span and the same number of gaps', () => {
    const random = makeSeededRandom(11);
    const spacings = unfoldSemicircle(betaEnsembleSpectrum(400, 1, random));
    for (const k of [15, 40, 90]) {
      const pair = matchedPair(spacings, k, random);
      expect(pair.gapCount).toBe(k);
      expect(pair.eigenvalues.length).toBe(k + 1);
      expect(pair.uniform.length).toBe(k + 1);
      const eigenGaps = gapsOf(pair.eigenvalues);
      const uniformGaps = gapsOf(pair.uniform);
      expect(eigenGaps.length).toBe(k);
      expect(uniformGaps.length).toBe(k);
      // Both partitions of the same interval, to the last decimal.
      expect(eigenGaps.reduce((s, x) => s + x, 0)).toBeCloseTo(pair.window, 9);
      expect(uniformGaps.reduce((s, x) => s + x, 0)).toBeCloseTo(pair.window, 9);
      // And so the same mean spacing.
      expect(mean(eigenGaps)).toBeCloseTo(mean(uniformGaps), 9);
    }
  });

  it('builds positions and gaps that round-trip', () => {
    const spacings = [0.4, 1.9, 0.7, 1.1];
    expect(cumulativePositions(spacings)).toEqual([0, 0.4, 2.3, 3, 4.1]);
    expect(gapsOf(cumulativePositions(spacings))).toEqual(
      spacings.map((s) => expect.closeTo(s, 12)),
    );
  });

  it('keeps the uniform points inside the window with the ends pinned', () => {
    const random = makeSeededRandom(3);
    const points = uniformPositions(20, 20, random);
    expect(points[0]).toBe(0);
    expect(points[points.length - 1]).toBe(20);
    for (let i = 0; i + 1 < points.length; i++) {
      expect(points[i + 1]).toBeGreaterThanOrEqual(points[i]);
    }
  });

  it('summarises gaps correctly', () => {
    const summary = summariseGaps([1.5, 0.2, 3.1, 0.9]);
    expect(summary.largest).toBe(3.1);
    expect(summary.largestIndex).toBe(2);
    expect(summary.smallest).toBe(0.2);
    expect(summary.smallestIndex).toBe(1);
    expect(summary.mean).toBeCloseTo(1.425, 12);
  });
});

describe('the exact mean largest uniform gap', () => {
  it('matches the harmonic closed form', () => {
    expect(harmonic(1)).toBe(1);
    expect(harmonic(4)).toBeCloseTo(1 + 1 / 2 + 1 / 3 + 1 / 4, 12);
    // K points i.i.d. uniform on [0, 1] cut it into K + 1 gaps whose largest
    // has mean H_{K+1} / (K+1) exactly. Written the way the module uses it:
    // gapCount gaps from gapCount - 1 interior points.
    expect(expectedLargestUniformGap(5, 1)).toBeCloseTo(harmonic(5) / 5, 12);
  });

  it('agrees with Monte Carlo, which is the point of having it', () => {
    for (const gapCount of [10, 30, 60]) {
      const random = makeSeededRandom(31337);
      const window = gapCount;
      let total = 0;
      const trials = 20000;
      for (let t = 0; t < trials; t++) {
        total += summariseGaps(gapsOf(uniformPositions(gapCount, window, random))).largest;
      }
      const measured = total / trials;
      const exact = expectedLargestUniformGap(gapCount, window);
      expect(Math.abs(measured - exact)).toBeLessThan(0.03);
    }
  });
});

describe('the reference curves, checked against their own inverse CDFs', () => {
  it('recovers the Wigner beta = 1 density from analytic samples', () => {
    // Nothing here touches a matrix. If wignerSurmise(s, 1) were mis-normalised
    // the distance would not come out near zero.
    const random = makeSeededRandom(99);
    const samples = Array.from({ length: 400000 }, () => wignerSample(random));
    const histogram = densityHistogram(samples);
    expect(distanceToDensity(histogram, (s) => wignerSurmise(s, 1))).toBeLessThan(0.01);
    expect(distanceToDensity(histogram, poissonSpacing)).toBeGreaterThan(0.5);
    expect(mean(samples)).toBeCloseTo(1, 2);
  });

  it('recovers the Poisson density from exponential samples', () => {
    const random = makeSeededRandom(98);
    const samples = Array.from({ length: 400000 }, () => -Math.log(1 - random()));
    const histogram = densityHistogram(samples);
    expect(distanceToDensity(histogram, poissonSpacing)).toBeLessThan(0.01);
    expect(distanceToDensity(histogram, (s) => wignerSurmise(s, 1))).toBeGreaterThan(0.5);
  });

  it('has the small-gap probabilities the hero demo quotes', () => {
    // Prose: "about 7% of eigenvalue gaps come in under 0.3 against about 26%
    // of the random ones." Both numbers have closed forms.
    const wignerBelow = 1 - Math.exp((-Math.PI * 0.09) / 4);
    const poissonBelow = 1 - Math.exp(-0.3);
    expect(wignerBelow).toBeCloseTo(0.06825, 5);
    expect(poissonBelow).toBeCloseTo(0.25918, 5);

    // And the samplers agree with the closed forms.
    const random = makeSeededRandom(2211);
    const eigen: number[] = [];
    for (let i = 0; i < 40; i++) {
      eigen.push(...unfoldSemicircle(betaEnsembleSpectrum(400, 1, random)));
    }
    const eigenFraction = eigen.filter((s) => s < 0.3).length / eigen.length;
    expect(eigenFraction).toBeGreaterThan(0.05);
    expect(eigenFraction).toBeLessThan(0.09);

    const uniform: number[] = [];
    for (let i = 0; i < 40; i++) {
      uniform.push(...gapsOf(uniformPositions(280, 280, random)));
    }
    const uniformFraction = uniform.filter((s) => s < 0.3).length / uniform.length;
    expect(uniformFraction).toBeGreaterThan(0.23);
    expect(uniformFraction).toBeLessThan(0.29);
  });
});

describe('the largest gap, as the counting demo claims', () => {
  // Prose: "Measured over 400 runs of 40: the widest eigenvalue gap averages
  // 2.39 and exceeds 3 in 4.3% of runs; the widest random gap averages 4.24
  // and exceeds 3 in 92.8%."
  const random = makeSeededRandom(555);
  const eigen: number[] = [];
  const uniform: number[] = [];
  for (let t = 0; t < 400; t++) {
    const spacings = unfoldSemicircle(betaEnsembleSpectrum(400, 1, random));
    const pair = matchedPair(spacings, 40, random);
    eigen.push(summariseGaps(gapsOf(pair.eigenvalues)).largest);
    uniform.push(summariseGaps(gapsOf(pair.uniform)).largest);
  }
  const over3 = (values: number[]) => values.filter((x) => x > 3).length / values.length;

  it('has the quoted means', () => {
    expect(mean(eigen)).toBeGreaterThan(2.3);
    expect(mean(eigen)).toBeLessThan(2.5);
    expect(mean(uniform)).toBeGreaterThan(4.05);
    expect(mean(uniform)).toBeLessThan(4.45);
  });

  it('has the quoted tail fractions', () => {
    expect(over3(eigen)).toBeGreaterThan(0.02);
    expect(over3(eigen)).toBeLessThan(0.08);
    expect(over3(uniform)).toBeGreaterThan(0.88);
    expect(over3(uniform)).toBeLessThan(0.97);
  });

  it('puts the uniform mean on the harmonic closed form', () => {
    // H_40 = 4.2785, and the demo draws that as a dashed line.
    expect(harmonic(40)).toBeCloseTo(4.2785, 3);
    expect(Math.abs(mean(uniform) - harmonic(40))).toBeLessThan(0.2);
  });

  it('separates the two distributions almost completely', () => {
    const eigenP95 = [...eigen].sort((a, b) => a - b)[Math.floor(0.95 * 399)];
    const uniformP05 = [...uniform].sort((a, b) => a - b)[Math.floor(0.05 * 399)];
    // The 95th percentile of eigenvalue gaps sits below the 50th of random ones.
    expect(eigenP95).toBeLessThan(mean(uniform));
    expect(uniformP05).toBeGreaterThan(mean(eigen));
  });
});

describe('the spacing histogram fit, as the demo quotes it', () => {
  // Prose: "the distance to the beta = 1 curve measures about 0.10 at 8
  // matrices, 0.05 at 30 and 0.035 at 100 — while the distance to the beta = 2
  // curve sits near 0.25 and the distance to Poisson near 0.55 no matter how
  // much data you throw at them."
  const ladder = (seed: number) => {
    const random = makeSeededRandom(seed);
    const spacings: number[] = [];
    let made = 0;
    const results: Record<number, { goe: number; gue: number; poisson: number }> = {};
    for (const target of [8, 30, 100]) {
      while (made < target) {
        spacings.push(...unfoldSemicircle(betaEnsembleSpectrum(300, 1, random)));
        made++;
      }
      const histogram = densityHistogram(spacings);
      results[target] = {
        goe: distanceToDensity(histogram, (s) => wignerSurmise(s, 1)),
        gue: distanceToDensity(histogram, (s) => wignerSurmise(s, 2)),
        poisson: distanceToDensity(histogram, poissonSpacing),
      };
    }
    return results;
  };

  it('lands on the quoted numbers for more than one seed', () => {
    for (const seed of [4242, 2468, 1111]) {
      const r = ladder(seed);
      expect(r[8].goe).toBeGreaterThan(0.07);
      expect(r[8].goe).toBeLessThan(0.13);
      expect(r[30].goe).toBeGreaterThan(0.035);
      expect(r[30].goe).toBeLessThan(0.07);
      expect(r[100].goe).toBeGreaterThan(0.02);
      expect(r[100].goe).toBeLessThan(0.05);
      // The wrong curves, near 0.25 and 0.55 throughout.
      for (const target of [8, 30, 100]) {
        expect(r[target].gue).toBeGreaterThan(0.2);
        expect(r[target].gue).toBeLessThan(0.31);
        expect(r[target].poisson).toBeGreaterThan(0.5);
        expect(r[target].poisson).toBeLessThan(0.6);
      }
    }
  });

  it('improves only for the right curve', () => {
    const r = ladder(4242);
    expect(r[100].goe).toBeLessThan(r[30].goe);
    expect(r[30].goe).toBeLessThan(r[8].goe);
    // Four times the data does not move the wrong answers toward the truth.
    expect(r[100].poisson).toBeGreaterThan(r[8].poisson * 0.9);
    expect(r[100].gue).toBeGreaterThan(r[8].gue * 0.85);
  });

  it('identifies beta = 2 samples as beta = 2', () => {
    const random = makeSeededRandom(1357);
    const spacings: number[] = [];
    for (let i = 0; i < 30; i++) {
      spacings.push(...unfoldSemicircle(betaEnsembleSpectrum(300, 2, random)));
    }
    const histogram = densityHistogram(spacings);
    const gue = distanceToDensity(histogram, (s) => wignerSurmise(s, 2));
    const goe = distanceToDensity(histogram, (s) => wignerSurmise(s, 1));
    expect(gue).toBeLessThan(0.07);
    expect(goe).toBeGreaterThan(0.15);
  });
});

describe('the 2x2 gap', () => {
  it('is exactly sqrt((a - d)^2 + 4b^2)', () => {
    const random = makeSeededRandom(99);
    for (let t = 0; t < 4000; t++) {
      const a = (random() - 0.5) * 6;
      const b = (random() - 0.5) * 6;
      const d = (random() - 0.5) * 6;
      const [low, high] = symmetricEigenvalues([
        [a, b],
        [b, d],
      ]);
      expect(high - low).toBeCloseTo(Math.sqrt((a - d) ** 2 + 4 * b * b), 10);
      // And the centre is the mean of the diagonal.
      expect((low + high) / 2).toBeCloseTo((a + d) / 2, 10);
    }
  });

  it('is exactly sqrt((a - d)^2 + 4|b|^2) when b is complex', () => {
    const random = makeSeededRandom(1234);
    for (let t = 0; t < 400; t++) {
      const a = (random() - 0.5) * 6;
      const d = (random() - 0.5) * 6;
      const br = (random() - 0.5) * 6;
      const bi = (random() - 0.5) * 6;
      const spectrum = undoubleSpectrum(
        symmetricEigenvalues(
          embedHermitian(
            [
              [a, br],
              [br, d],
            ],
            [
              [0, bi],
              [-bi, 0],
            ],
          ),
        ),
      );
      expect(spectrum[1] - spectrum[0]).toBeCloseTo(
        Math.sqrt((a - d) ** 2 + 4 * (br * br + bi * bi)),
        8,
      );
    }
  });

  it('vanishes only where the lesson says it does', () => {
    // Two conditions in the real case: a = d AND b = 0. Satisfying either one
    // alone leaves a gap, and the lesson's whole argument rests on that.
    expect(
      Math.sqrt((1.4 - 1.4) ** 2 + 4 * 0.9 * 0.9),
    ).toBeCloseTo(1.8, 12);
    expect(Math.sqrt((1.4 + 0.6) ** 2 + 0)).toBeCloseTo(2, 12);
    expect(Math.sqrt(0 + 0)).toBe(0);
    // Three in the complex case: Im(b) alone holds the gap open.
    expect(Math.sqrt(0 + 4 * (0 + 0.35 * 0.35))).toBeCloseTo(0.7, 12);
  });

  it('has the codimension exponents the demo measures', () => {
    // This replicates the component's own measurement exactly — same seeds,
    // same thresholds, same trial count — so the number printed on screen is
    // the number asserted here. Theory says P(gap < s) ~ s^2 for real symmetric
    // and ~ s^3 for complex Hermitian, because the degeneracy is a point in a
    // plane in one case and a point in three-space in the other.
    const TRIALS = 300000;
    const realRandom = makeSeededRandom(8080);
    const complexRandom = makeSeededRandom(9090);
    const realCounts = { small: 0, big: 0 };
    const complexCounts = { small: 0, big: 0 };

    for (let i = 0; i < TRIALS; i++) {
      const ra = gaussian(realRandom);
      const rd = gaussian(realRandom);
      const rb = gaussian(realRandom);
      const rg = Math.sqrt((ra - rd) ** 2 + 4 * rb * rb);
      if (rg < 0.1) realCounts.small++;
      if (rg < 0.4) realCounts.big++;

      const ca = gaussian(complexRandom);
      const cd = gaussian(complexRandom);
      const cbr = gaussian(complexRandom);
      const cbi = gaussian(complexRandom);
      const cg = Math.sqrt((ca - cd) ** 2 + 4 * (cbr * cbr + cbi * cbi));
      if (cg < 0.2) complexCounts.small++;
      if (cg < 0.8) complexCounts.big++;
    }

    const realExponent =
      Math.log(realCounts.big / realCounts.small) / Math.log(0.4 / 0.1);
    const complexExponent =
      Math.log(complexCounts.big / complexCounts.small) / Math.log(0.8 / 0.2);

    expect(realExponent).toBeGreaterThan(1.9);
    expect(realExponent).toBeLessThan(2.1);
    expect(complexExponent).toBeGreaterThan(2.85);
    expect(complexExponent).toBeLessThan(3.15);
    // The exponent in P is one more than the exponent in the density, which is
    // the beta of the Wigner surmise.
    expect(Math.round(realExponent) - 1).toBe(1);
    expect(Math.round(complexExponent) - 1).toBe(2);
  });
});

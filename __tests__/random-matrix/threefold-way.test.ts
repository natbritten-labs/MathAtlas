import { describe, it, expect } from 'vitest';
import {
  generalWignerSurmise,
  surmiseVariance,
  logLogSlope,
  lnGamma,
  SYMMETRY_CLASSES,
} from '@/components/RandomMatrix/ThreefoldWay/surmise';
import {
  wignerSurmise,
  poissonSpacing,
  unfoldSemicircle,
  densityHistogram,
  distanceToDensity,
  moments,
} from '@/lib/random-matrix/statistics';
import {
  makeSeededRandom,
  betaEnsembleSpectrum,
  gaussian,
} from '@/lib/random-matrix/ensembles';

/**
 * Every quantitative claim made on `/random-matrix/threefold-way` is checked
 * here against a computation, including the ones stated in prose. If a number in
 * the lesson drifts away from what the mathematics does, one of these fails.
 */

function integrate(f: (s: number) => number, max = 40, steps = 200000): number {
  let total = 0;
  for (let i = 0; i < steps; i++) total += f((max * (i + 0.5)) / steps) * (max / steps);
  return total;
}

/** P(s < t) for a spacing density. */
function below(f: (s: number) => number, t: number): number {
  return integrate((s) => (s < t ? f(s) : 0), t, 200000);
}

/** Gather unfolded spacings the way the demos do. */
function gather(beta: number, n: number, seed: number, target: number, bulk = 0.6) {
  const random = makeSeededRandom(seed);
  const spacings: number[] = [];
  while (spacings.length < target) {
    spacings.push(...unfoldSemicircle(betaEnsembleSpectrum(n, beta, random), bulk));
  }
  return spacings;
}

describe('the general-beta Wigner surmise', () => {
  it('reproduces the classical surmise at beta = 1, 2 and 4', () => {
    // The whole justification for deriving a continuous-beta curve is that it
    // agrees with the hard-coded one where both are defined. Measured worst
    // absolute error: about 4e-15.
    for (const beta of [1, 2, 4] as const) {
      let worst = 0;
      for (let i = 1; i <= 600; i++) {
        const s = i / 150;
        worst = Math.max(worst, Math.abs(generalWignerSurmise(s, beta) - wignerSurmise(s, beta)));
      }
      expect(worst).toBeLessThan(1e-12);
    }
  });

  it('is a probability density with mean 1 at every beta on the dial', () => {
    for (const beta of [0.5, 0.9, 1, 1.7, 2, 3, 4, 5, 6]) {
      expect(integrate((s) => generalWignerSurmise(s, beta))).toBeCloseTo(1, 4);
      expect(integrate((s) => s * generalWignerSurmise(s, beta))).toBeCloseTo(1, 4);
    }
  });

  it('vanishes at the origin like s to the beta, for non-integer beta too', () => {
    for (const beta of [0.5, 1, 1.5, 2, 3, 4, 5.5]) {
      const s = 1e-4;
      const ratio = generalWignerSurmise(2 * s, beta) / generalWignerSurmise(s, beta);
      expect(Math.log2(ratio)).toBeCloseTo(beta, 4);
    }
  });

  it('has the closed-form variance the BetaDial reports', () => {
    for (const beta of [0.5, 1, 2, 3, 4, 6]) {
      const mean = integrate((s) => s * generalWignerSurmise(s, beta));
      const second = integrate((s) => s * s * generalWignerSurmise(s, beta));
      expect(surmiseVariance(beta)).toBeCloseTo(second - mean * mean, 4);
    }
    // The classical closed forms, quoted in the lesson.
    expect(surmiseVariance(1)).toBeCloseTo(4 / Math.PI - 1, 10);
    expect(surmiseVariance(2)).toBeCloseTo((3 * Math.PI) / 8 - 1, 10);
    expect(surmiseVariance(4)).toBeCloseTo((45 * Math.PI) / 128 - 1, 10);
    expect(surmiseVariance(1)).toBeCloseTo(0.273, 3);
    expect(surmiseVariance(2)).toBeCloseTo(0.178, 3);
    expect(surmiseVariance(4)).toBeCloseTo(0.104, 3);
  });

  it('decreases in variance monotonically as beta rises', () => {
    // The BetaDial caption promises the hump narrows all the way across.
    let previous = Infinity;
    for (let beta = 0.5; beta <= 6.0001; beta += 0.1) {
      const v = surmiseVariance(beta);
      expect(v).toBeLessThan(previous);
      previous = v;
    }
    expect(surmiseVariance(0.5)).toBeCloseTo(0.371, 3);
    expect(surmiseVariance(6)).toBeCloseTo(0.074, 3);
  });

  it('has a gamma function behind it that agrees with known values', () => {
    expect(Math.exp(lnGamma(0.5))).toBeCloseTo(Math.sqrt(Math.PI), 10);
    expect(Math.exp(lnGamma(1))).toBeCloseTo(1, 10);
    expect(Math.exp(lnGamma(5))).toBeCloseTo(24, 8);
    expect(Math.exp(lnGamma(7))).toBeCloseTo(720, 6);
  });
});

describe('the peaks and tails quoted in the lesson', () => {
  it('puts the modes at sqrt(2/pi), sqrt(pi)/2 and sqrt(9pi/32)', () => {
    const mode = (beta: 1 | 2 | 4) => {
      let best = 0;
      let bestP = -1;
      for (let i = 1; i < 40000; i++) {
        const s = i / 10000;
        const p = wignerSurmise(s, beta);
        if (p > bestP) {
          bestP = p;
          best = s;
        }
      }
      return best;
    };
    expect(mode(1)).toBeCloseTo(Math.sqrt(2 / Math.PI), 3);
    expect(mode(2)).toBeCloseTo(Math.sqrt(Math.PI) / 2, 3);
    expect(mode(4)).toBeCloseTo(Math.sqrt((9 * Math.PI) / 32), 3);
    // The three numbers as printed on the page.
    expect(mode(1)).toBeCloseTo(0.798, 2);
    expect(mode(2)).toBeCloseTo(0.886, 2);
    expect(mode(4)).toBeCloseTo(0.94, 2);
  });

  it('suppresses near-collisions by the factors the lesson claims', () => {
    const b1 = below((s) => wignerSurmise(s, 1), 0.1);
    const b2 = below((s) => wignerSurmise(s, 2), 0.1);
    const b4 = below((s) => wignerSurmise(s, 4), 0.1);
    const poisson = 1 - Math.exp(-0.1);

    expect(poisson * 100).toBeCloseTo(9.52, 2);
    expect(b1 * 100).toBeCloseTo(0.782, 2);
    expect(b2 * 100).toBeCloseTo(0.107, 3);
    expect(b4 * 100).toBeCloseTo(0.0023, 4);

    // "about 340 times rarer going from beta = 1 to beta = 4"
    expect(b1 / b4).toBeGreaterThan(320);
    expect(b1 / b4).toBeLessThan(360);
    // "rarer by a factor of about 4,000 against independent points"
    expect(poisson / b4).toBeGreaterThan(3800);
    expect(poisson / b4).toBeLessThan(4500);
  });
});

describe('the repulsion exponent, fitted rather than asserted', () => {
  const fit = (f: (s: number) => number, lo: number, hi: number) =>
    logLogSlope(
      Array.from({ length: 41 }, (_, i) => {
        const s = lo * Math.pow(hi / lo, i / 40);
        return { x: s, y: f(s) };
      }),
    );

  it('recovers a known power exactly', () => {
    expect(fit((s) => 3.7 * s ** 2.5, 1e-3, 1)).toBeCloseTo(2.5, 8);
    expect(fit((s) => 0.02 / s, 1e-3, 1)).toBeCloseTo(-1, 8);
  });

  it('gives 1, 2 and 4 on the window the lesson names', () => {
    // "Put the fit window at 1e-4 <= s <= 1e-3 and they read 1.000, 2.000, 4.000"
    expect(fit((s) => wignerSurmise(s, 1), 1e-4, 1e-3)).toBeCloseTo(1, 3);
    expect(fit((s) => wignerSurmise(s, 2), 1e-4, 1e-3)).toBeCloseTo(2, 3);
    expect(fit((s) => wignerSurmise(s, 4), 1e-4, 1e-3)).toBeCloseTo(4, 3);
    expect(fit(poissonSpacing, 1e-4, 1e-3)).toBeCloseTo(0, 3);
  });

  it('sags on a wide window, by the amounts the lesson prints', () => {
    // "Slide it up to 0.1 <= s <= 1 and they sag to 0.74, 1.57 and 3.24."
    expect(fit((s) => wignerSurmise(s, 1), 0.1, 1)).toBeCloseTo(0.74, 2);
    expect(fit((s) => wignerSurmise(s, 2), 0.1, 1)).toBeCloseTo(1.57, 2);
    expect(fit((s) => wignerSurmise(s, 4), 0.1, 1)).toBeCloseTo(3.24, 2);
  });

  it('converges to the exponent as the window shrinks', () => {
    for (const beta of [1, 2, 4] as const) {
      const wide = fit((s) => wignerSurmise(s, beta), 0.1, 1);
      const narrow = fit((s) => wignerSurmise(s, beta), 0.01, 0.1);
      const narrower = fit((s) => wignerSurmise(s, beta), 1e-4, 1e-3);
      expect(Math.abs(narrower - beta)).toBeLessThan(Math.abs(narrow - beta));
      expect(Math.abs(narrow - beta)).toBeLessThan(Math.abs(wide - beta));
    }
  });
});

describe('the 2x2 derivation, checked by sampling actual matrices', () => {
  /**
   * ExactTwoByTwo claims: the gap of a 2x2 member of the class with Dyson index
   * beta is the length of a vector with beta + 1 Gaussian components, so
   * P(gap < s) scales like s^(beta+1) and p(s) like s^beta.
   */
  const sampleGaps = (beta: 1 | 2 | 4, trials: number) => {
    const random = makeSeededRandom(1030 + beta * 7);
    const gaps: number[] = [];
    for (let t = 0; t < trials; t++) {
      const a = gaussian(random);
      const d = gaussian(random);
      let vSquared = 0;
      for (let k = 0; k < beta; k++) {
        const g = gaussian(random);
        vSquared += g * g;
      }
      gaps.push(Math.sqrt((a - d) ** 2 + 4 * vSquared));
    }
    const mean = gaps.reduce((x, y) => x + y, 0) / gaps.length;
    return gaps.map((g) => g / mean);
  };

  it('has parameter counts 3, 4 and 6 and codimensions 2, 3 and 5', () => {
    for (const c of SYMMETRY_CLASSES) {
      // 2 real diagonal entries plus beta real off-diagonal components.
      expect(c.parameters).toBe(2 + c.beta);
      // The degenerate set is where all beta + 1 transverse coordinates vanish,
      // leaving the line of scalar matrices — dimension 1 in every class.
      expect(c.parameters - (c.beta + 1)).toBe(1);
    }
    expect(SYMMETRY_CLASSES.map((c) => c.beta + 1)).toEqual([2, 3, 5]);
  });

  it('produces gaps whose CDF exponent is the codimension', () => {
    for (const beta of [1, 2, 4] as const) {
      const scaled = sampleGaps(beta, 120000).sort((a, b) => a - b);
      const cdf = (s: number) => {
        let lo = 0;
        let hi = scaled.length;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (scaled[mid] < s) lo = mid + 1;
          else hi = mid;
        }
        return lo / scaled.length;
      };
      const [wLo, wHi] = beta === 1 ? [0.01, 0.1] : beta === 2 ? [0.03, 0.2] : [0.12, 0.4];
      const points = Array.from({ length: 25 }, (_, i) => {
        const s = wLo * Math.pow(wHi / wLo, i / 24);
        return { x: s, y: cdf(s) };
      }).filter((p) => p.y * scaled.length >= 25);
      expect(points.length).toBeGreaterThan(10);
      // Measured: 1.97, 3.03, 5.10.
      expect(logLogSlope(points)).toBeCloseTo(beta + 1, 0);
    }
  });

  it('produces gaps that follow the surmise, which is exact at 2x2', () => {
    for (const beta of [1, 2, 4] as const) {
      const histogram = densityHistogram(sampleGaps(beta, 120000), 3, 30);
      const own = distanceToDensity(histogram, (s) => wignerSurmise(s, beta));
      const poisson = distanceToDensity(histogram, poissonSpacing);
      expect(own).toBeLessThan(0.05);
      expect(own).toBeLessThan(poisson / 10);
    }
  });
});

describe('the beta-ensemble identifies its own symmetry class', () => {
  // ThreeEnsembles, at the configuration the component actually runs:
  // n = 250, 8,000 spacings. Measured winning distances: 0.054, 0.052, 0.026.
  it('picks the matching curve at every beta, and beats Poisson badly', () => {
    for (const beta of [1, 2, 4] as const) {
      const spacings = gather(beta, 250, 20260101, 8000);
      const histogram = densityHistogram(spacings, 3, 30);
      const distances = ([1, 2, 4] as const).map((b) => ({
        b,
        d: distanceToDensity(histogram, (s) => wignerSurmise(s, b)),
      }));
      const best = distances.reduce((a, b) => (a.d < b.d ? a : b));
      expect(best.b).toBe(beta);
      expect(best.d).toBeLessThan(0.08);
      // The runner-up is at least three times further away.
      const others = distances.filter((x) => x.b !== beta).map((x) => x.d);
      expect(Math.min(...others)).toBeGreaterThan(best.d * 3);
      expect(distanceToDensity(histogram, poissonSpacing)).toBeGreaterThan(0.5);
    }
  });

  it('gives the specific distances the lesson quotes at beta = 1', () => {
    // "the histogram lands on the beta = 1 curve at a distance around 0.05
    //  while the beta = 2 curve sits at about 0.25"
    const histogram = densityHistogram(gather(1, 250, 20260101, 8000), 3, 30);
    expect(distanceToDensity(histogram, (s) => wignerSurmise(s, 1))).toBeCloseTo(0.05, 1);
    expect(distanceToDensity(histogram, (s) => wignerSurmise(s, 2))).toBeCloseTo(0.26, 1);
  });
});

describe('beta between the classical values', () => {
  it('samples cleanly at non-integer beta and matches the general surmise', () => {
    for (const beta of [0.5, 1.5, 2.5, 3, 5]) {
      const spacings = gather(beta, 220, 770011, 6000);
      const histogram = densityHistogram(spacings, 3, 30);
      expect(moments(spacings).mean).toBeCloseTo(1, 1);
      const own = distanceToDensity(histogram, (s) => generalWignerSurmise(s, beta));
      const poisson = distanceToDensity(histogram, poissonSpacing);
      expect(own).toBeLessThan(0.1);
      expect(own).toBeLessThan(poisson / 3);
    }
  });

  it('lands between GUE and GSE at beta = 3, close to neither', () => {
    // The lesson says the classification "gives up" at beta = 3. Measured:
    // 0.134 from the beta = 4 curve, 0.147 from the beta = 2 curve.
    const spacings = gather(3, 220, 770011, 6000);
    const histogram = densityHistogram(spacings, 3, 30);
    const toGUE = distanceToDensity(histogram, (s) => wignerSurmise(s, 2));
    const toGSE = distanceToDensity(histogram, (s) => wignerSurmise(s, 4));
    const toOwn = distanceToDensity(histogram, (s) => generalWignerSurmise(s, 3));
    expect(toGUE).toBeGreaterThan(0.08);
    expect(toGSE).toBeGreaterThan(0.08);
    // Neither classical curve is dramatically better than the other.
    expect(Math.max(toGUE, toGSE) / Math.min(toGUE, toGSE)).toBeLessThan(1.6);
    // And its own curve beats both by a wide margin.
    expect(toOwn).toBeLessThan(Math.min(toGUE, toGSE) / 3);
  });

  it('measures variances that track the closed form from beta = 1 upwards', () => {
    for (const beta of [1, 2, 3, 4, 6]) {
      const spacings = gather(beta, 220, 770011, 6000);
      const measured = moments(spacings).variance;
      expect(Math.abs(measured - surmiseVariance(beta))).toBeLessThan(
        0.06 * surmiseVariance(beta),
      );
    }
  });
});

import { describe, it, expect } from 'vitest';
import {
  makeSeededRandom,
  gaussian,
  marchenkoPasturDensity,
  marchenkoPasturUpperEdge,
  wishartSpectrum,
} from '@/lib/random-matrix/ensembles';
import { symmetricEigenvalues } from '@/lib/random-matrix/eigen';
import {
  ginibreMatrix,
  hessenberg,
  powerSum,
  realMatrixEigenvalues,
  traceOfPower,
} from '@/components/RandomMatrix/BeyondSemicircle/nonsymmetric';
import {
  spikeLocation,
  spikeThreshold,
  spikedWishartSpectrum,
} from '@/components/RandomMatrix/BeyondSemicircle/spiked';

/**
 * The eigensolver in `nonsymmetric.ts` is the only substantial numerical routine
 * this module adds, and the circular law demo is only worth anything if the
 * eigenvalues it plots are real. So it is checked against facts that do not come
 * from it: hand-computable spectra, the identity sum(lambda^k) = trace(A^k), and
 * the existing symmetric solver.
 *
 * The spiked covariance predictions are checked the same way — against
 * simulation, at aspect ratios where the answer is not obvious.
 */

describe('the non-symmetric eigensolver', () => {
  it('finds the eigenvalues of a rotation', () => {
    // [[0,-1],[1,0]] rotates by a quarter turn; its eigenvalues are +/- i.
    const values = realMatrixEigenvalues([
      [0, -1],
      [1, 0],
    ]);
    expect(values.length).toBe(2);
    for (const z of values) {
      expect(z.re).toBeCloseTo(0, 12);
      expect(Math.abs(z.im)).toBeCloseTo(1, 12);
    }
    expect(values[0].im * values[1].im).toBeLessThan(0);
  });

  it('finds the roots of a cubic through its companion matrix', () => {
    // x^3 - 6x^2 + 11x - 6 = (x-1)(x-2)(x-3).
    const values = realMatrixEigenvalues([
      [6, -11, 6],
      [1, 0, 0],
      [0, 1, 0],
    ]);
    const real = values.map((z) => z.re).sort((a, b) => a - b);
    for (const z of values) expect(z.im).toBeCloseTo(0, 10);
    expect(real[0]).toBeCloseTo(1, 8);
    expect(real[1]).toBeCloseTo(2, 8);
    expect(real[2]).toBeCloseTo(3, 8);
  });

  it('preserves the spectrum under Hessenberg reduction', () => {
    // The reduction is a similarity transformation, so it must not move any
    // eigenvalue, and it must actually produce Hessenberg form.
    const random = makeSeededRandom(606);
    const n = 25;
    const a = Array.from({ length: n }, () => Array.from({ length: n }, () => gaussian(random)));
    const h = hessenberg(a);
    for (let i = 2; i < n; i++) {
      for (let j = 0; j < i - 1; j++) expect(h[i][j]).toBe(0);
    }
    expect(traceOfPower(h, 1)).toBeCloseTo(traceOfPower(a, 1), 8);
    expect(traceOfPower(h, 2)).toBeCloseTo(traceOfPower(a, 2), 6);
  });

  it('reproduces trace(A^k) from the eigenvalues alone, for k = 1 to 4', () => {
    // The strongest independent check available: the k-th power sum of the
    // eigenvalues equals trace(A^k) for every k, and trace(A^k) is computed by
    // matrix multiplication without going anywhere near the eigensolver.
    // Measured relative error stays below 1e-13 up to n = 80.
    const random = makeSeededRandom(31337);
    for (const n of [4, 9, 20, 40, 80]) {
      const a = Array.from({ length: n }, () => Array.from({ length: n }, () => gaussian(random)));
      const values = realMatrixEigenvalues(a);
      expect(values.length).toBe(n);
      for (const k of [1, 2, 3, 4]) {
        const measured = powerSum(values, k);
        const expected = traceOfPower(a, k);
        expect(Math.abs(measured.re - expected) / (Math.abs(expected) + 1)).toBeLessThan(1e-9);
        // Real matrices have conjugate-paired spectra, so every power sum is real.
        expect(Math.abs(measured.im)).toBeLessThan(1e-9);
      }
    }
  }, 30000);

  it('agrees with the symmetric solver on symmetric input', () => {
    // A second opinion from code that is already tested elsewhere in the module.
    const random = makeSeededRandom(4242);
    const n = 30;
    const a = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    for (let i = 0; i < n; i++) {
      for (let j = i; j < n; j++) {
        const v = gaussian(random);
        a[i][j] = v;
        a[j][i] = v;
      }
    }
    const values = realMatrixEigenvalues(a);
    for (const z of values) expect(Math.abs(z.im)).toBeLessThan(1e-9);
    const mine = values.map((z) => z.re).sort((x, y) => x - y);
    const reference = symmetricEigenvalues(a);
    for (let i = 0; i < n; i++) expect(mine[i]).toBeCloseTo(reference[i], 8);
  });
});

describe('the circular law', () => {
  it('fills the unit disc, and fills it uniformly', () => {
    // Uniform on the unit disc means P(radius <= r) = r^2 exactly. Checking the
    // median and the quartiles tests the shape of the distribution, not merely
    // that the points are contained. Measured over 960 eigenvalues: 96.9%
    // inside, median 0.7032 against 0.7071, quartile 0.5134 against 0.5.
    const random = makeSeededRandom(2024);
    const radii: number[] = [];
    for (let t = 0; t < 8; t++) {
      for (const z of realMatrixEigenvalues(ginibreMatrix(120, random))) {
        radii.push(Math.hypot(z.re, z.im));
      }
    }
    radii.sort((a, b) => a - b);
    const quantile = (p: number) => radii[Math.floor(p * radii.length)];

    expect(radii.length).toBe(960);
    expect(radii.filter((r) => r <= 1).length / radii.length).toBeGreaterThan(0.93);
    // P(R <= r) = r^2 gives the quantile function sqrt(p).
    for (const p of [0.25, 0.5, 0.75]) {
      expect(quantile(p)).toBeCloseTo(Math.sqrt(p), 1);
    }
    // Nothing strays far outside.
    expect(radii[radii.length - 1]).toBeLessThan(1.3);
  }, 30000);

  it('has about sqrt(2n/pi) exactly real eigenvalues', () => {
    // The stripe along the real axis in the demo is a genuine feature of real
    // Ginibre matrices, and the lesson quotes a growth rate for it. Measured:
    // 8.50 per matrix at n = 120 against sqrt(2n/pi) = 8.74, and 12.40 at
    // n = 240 against 12.36. The point the lesson makes is that this grows like
    // sqrt(n), so the stripe is a vanishing fraction of the spectrum.
    const count = (n: number, trials: number, seed: number) => {
      const random = makeSeededRandom(seed);
      let real = 0;
      for (let t = 0; t < trials; t++) {
        for (const z of realMatrixEigenvalues(ginibreMatrix(n, random))) {
          if (z.im === 0) real++;
        }
      }
      return real / trials;
    };
    const at120 = count(120, 12, 7 + 120);
    const at240 = count(240, 5, 7 + 240);
    expect(at120).toBeGreaterThan(0.6 * Math.sqrt((2 * 120) / Math.PI));
    expect(at120).toBeLessThan(1.5 * Math.sqrt((2 * 120) / Math.PI));
    expect(at240).toBeGreaterThan(0.6 * Math.sqrt((2 * 240) / Math.PI));
    expect(at240).toBeLessThan(1.5 * Math.sqrt((2 * 240) / Math.PI));
    // Growing like sqrt(n) rather than like n: the fraction must fall.
    expect(at240 / 240).toBeLessThan(at120 / 120);
  }, 60000);

  it('is not a disc for a symmetric matrix — the symmetry is what matters', () => {
    // The control. Impose symmetry on the same entries and the eigenvalues
    // collapse onto the real line and spread out to [-2, 2] instead.
    const random = makeSeededRandom(99);
    const n = 120;
    const a = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    const scale = Math.sqrt(1 / n);
    for (let i = 0; i < n; i++) {
      for (let j = i; j < n; j++) {
        const v = gaussian(random) * scale;
        a[i][j] = v;
        a[j][i] = v;
      }
    }
    const values = realMatrixEigenvalues(a);
    expect(Math.max(...values.map((z) => Math.abs(z.im)))).toBeLessThan(1e-9);
    // Real, and reaching out to about 2 rather than about 1.
    expect(Math.max(...values.map((z) => Math.abs(z.re)))).toBeGreaterThan(1.6);
  });
});

describe('Marchenko–Pastur', () => {
  it('is a probability density on its support', () => {
    for (const lambda of [0.25, 0.5, 1]) {
      const lower = (1 - Math.sqrt(lambda)) ** 2;
      const upper = marchenkoPasturUpperEdge(lambda);
      let integral = 0;
      const steps = 200000;
      for (let i = 0; i < steps; i++) {
        const x = lower + ((upper - lower) * (i + 0.5)) / steps;
        integral += marchenkoPasturDensity(x, lambda) * ((upper - lower) / steps);
      }
      expect(integral).toBeCloseTo(1, 2);
    }
  });

  it('has mean 1, matching a population covariance of the identity', () => {
    // The population eigenvalues are all exactly 1, so the sample eigenvalues
    // must average to 1 however widely they spread. This connects the density to
    // the thing it is modelling rather than to itself.
    for (const lambda of [0.25, 0.5, 1]) {
      const lower = (1 - Math.sqrt(lambda)) ** 2;
      const upper = marchenkoPasturUpperEdge(lambda);
      let mean = 0;
      const steps = 200000;
      for (let i = 0; i < steps; i++) {
        const x = lower + ((upper - lower) * (i + 0.5)) / steps;
        mean += x * marchenkoPasturDensity(x, lambda) * ((upper - lower) / steps);
      }
      expect(mean).toBeCloseTo(1, 2);
    }
  });

  it('contains the sampled eigenvalues within its predicted support', () => {
    // Measured at p = 80: the largest sampled eigenvalue exceeded the asymptotic
    // edge by 3.1%, 2.8% and 4.9% at lambda = 0.25, 0.5 and 1 — finite-size
    // overshoot at the edge, which is the Tracy-Widom fluctuation showing up.
    for (const lambda of [0.25, 0.5, 1]) {
      const p = 80;
      const nSamples = Math.round(p / lambda);
      const random = makeSeededRandom(1000 + p);
      let largest = 0;
      let total = 0;
      let count = 0;
      for (let t = 0; t < 12; t++) {
        const spectrum = wishartSpectrum(p, nSamples, random);
        largest = Math.max(largest, spectrum[spectrum.length - 1]);
        for (const x of spectrum) {
          total += x;
          count++;
          expect(x).toBeGreaterThanOrEqual(-1e-9);
        }
      }
      expect(total / count).toBeCloseTo(1, 1);
      const edge = marchenkoPasturUpperEdge(lambda);
      expect(largest).toBeGreaterThan(edge * 0.9);
      expect(largest).toBeLessThan(edge * 1.1);
    }
  }, 30000);
});

describe('the spiked covariance threshold', () => {
  const LAMBDA = 0.5;
  const P = 80;
  const N_SAMPLES = P / LAMBDA;

  const meanTop = (h: number, trials = 25) => {
    const random = makeSeededRandom(2222 + Math.round(h * 100));
    let total = 0;
    for (let t = 0; t < trials; t++) {
      const spectrum = spikedWishartSpectrum(P, N_SAMPLES, h, random);
      total += spectrum[spectrum.length - 1];
    }
    return total / trials;
  };

  it('puts the threshold at sqrt(lambda)', () => {
    expect(spikeThreshold(0.25)).toBeCloseTo(0.5, 12);
    expect(spikeThreshold(1)).toBeCloseTo(1, 12);
    // Below the threshold the formula must fall back to the bulk edge rather
    // than returning a location for a spike that is not there.
    expect(spikeLocation(0.3, LAMBDA)).toBeCloseTo(marchenkoPasturUpperEdge(LAMBDA), 12);
  });

  it('predicts a location strictly above the population spike', () => {
    // (1+h)(1+lambda/h) > 1+h whenever lambda > 0: the sample overstates the
    // signal. Worth asserting, because the lesson says so in words.
    for (const h of [0.8, 1.2, 2, 5]) {
      expect(spikeLocation(h, LAMBDA)).toBeGreaterThan(1 + h);
    }
    // And the overstatement shrinks as the signal grows.
    expect(spikeLocation(5, LAMBDA) / 6).toBeLessThan(spikeLocation(0.8, LAMBDA) / 1.8);
  });

  it('hides a real signal below the threshold', () => {
    // The claim the lesson leans on hardest: a population spike of 1.6 — a 60%
    // excess of variance in one direction — is invisible at this aspect ratio.
    // Measured mean top eigenvalues: 2.83 at h = 0, and 2.88, 2.86, 2.87 at
    // h = 0.2, 0.4, 0.6, against a bulk edge of 2.914.
    const edge = marchenkoPasturUpperEdge(LAMBDA);
    const noSignal = meanTop(0);
    for (const h of [0.2, 0.4, 0.6]) {
      const withSignal = meanTop(h);
      expect(Math.abs(withSignal - noSignal)).toBeLessThan(0.12);
      expect(withSignal).toBeLessThan(edge * 1.02);
    }
  }, 60000);

  it('detaches above the threshold, at the predicted place', () => {
    // Measured: 3.325 against 3.333 at h = 1.5, and 4.700 against 4.667 at h = 3.
    for (const h of [1.5, 2, 3]) {
      const measured = meanTop(h);
      const predicted = spikeLocation(h, LAMBDA);
      expect(measured).toBeGreaterThan(marchenkoPasturUpperEdge(LAMBDA));
      expect(Math.abs(measured - predicted) / predicted).toBeLessThan(0.05);
    }
  }, 60000);

  it('separates below-threshold from above-threshold behaviour sharply', () => {
    // Not merely "bigger h gives bigger eigenvalue": below the threshold the
    // top eigenvalue is flat in h, and above it climbs.
    const below = [0, 0.2, 0.4, 0.6].map((h) => meanTop(h));
    const above = [1.2, 1.5, 2, 3].map((h) => meanTop(h));
    const belowSpread = Math.max(...below) - Math.min(...below);
    const aboveSpread = Math.max(...above) - Math.min(...above);
    expect(belowSpread).toBeLessThan(0.15);
    expect(aboveSpread).toBeGreaterThan(1);
  }, 60000);
});

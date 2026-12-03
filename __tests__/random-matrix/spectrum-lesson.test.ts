import { describe, it, expect } from 'vitest';
import {
  betaEnsembleSpectrum,
  denseSymmetric,
  goeSpectrum,
  makeSeededRandom,
  semicircleDensity,
  type EntryDistribution,
} from '@/lib/random-matrix/ensembles';
import { symmetricEigenvalues } from '@/lib/random-matrix/eigen';
import {
  densityAtOrigin,
  fractionInSupport,
  SEMICIRCLE_PEAK,
  semicircleL1,
  spectralRadius,
  spectrumHistogram,
} from '@/components/RandomMatrix/Spectrum/spectrumHistogram';
import {
  coulombForces,
  coulombStep,
  hermiteEquilibrium,
  hermiteRoots,
  scatterCharges,
} from '@/components/RandomMatrix/Spectrum/coulombGas';

/**
 * Every quantitative claim made in prose on /random-matrix/spectrum, checked.
 *
 * Where possible the check is against something outside this codebase — the
 * closed form 1/pi for the peak, the published roots of the Hermite
 * polynomials, the analytic edge of the support — rather than against another
 * function in the same library.
 */

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};

describe('the semicircle density itself', () => {
  it('peaks at exactly 1/pi', () => {
    // sqrt(4 - 0) / (2 pi) = 2 / (2 pi) = 1 / pi.
    expect(semicircleDensity(0)).toBeCloseTo(1 / Math.PI, 15);
    expect(SEMICIRCLE_PEAK).toBeCloseTo(0.3183098861, 9);
  });

  it('integrates to 1 over [-2, 2] and vanishes outside', () => {
    let total = 0;
    const steps = 200000;
    for (let i = 0; i < steps; i++) {
      total += semicircleDensity(-2 + (4 * (i + 0.5)) / steps) * (4 / steps);
    }
    expect(total).toBeCloseTo(1, 4);
    expect(semicircleDensity(2)).toBe(0);
    expect(semicircleDensity(-2.0001)).toBe(0);
    expect(semicircleDensity(50)).toBe(0);
  });

  it('has variance 1, which is what fixes the edges at ±2', () => {
    let total = 0;
    const steps = 200000;
    for (let i = 0; i < steps; i++) {
      const x = -2 + (4 * (i + 0.5)) / steps;
      total += x * x * semicircleDensity(x) * (4 / steps);
    }
    expect(total).toBeCloseTo(1, 3);
  });
});

describe('the spectrum histogram helper', () => {
  it('normalises by the whole sample, so escaping mass shows as a deficit', () => {
    const inside = [0, 0.5, -0.5, 1];
    const withStrays = [...inside, 40, -40];
    const a = spectrumHistogram(inside);
    const b = spectrumHistogram(withStrays);
    const massOf = (h: ReturnType<typeof spectrumHistogram>) =>
      h.density.reduce((s, d) => s + d * h.binWidth, 0);
    expect(massOf(a)).toBeCloseTo(1, 12);
    expect(massOf(b)).toBeCloseTo(4 / 6, 12);
    expect(b.outside).toBe(2);
  });

  it('scores an actual semicircle sample near zero', () => {
    // Rejection sampling straight from the density — an idealised spectrum
    // built without touching any of the matrix code, so a small L1 here means
    // the scoring function is right rather than that two errors cancelled.
    const random = makeSeededRandom(606);
    const values: number[] = [];
    while (values.length < 300000) {
      const x = random() * 4 - 2;
      if (random() * SEMICIRCLE_PEAK < semicircleDensity(x)) values.push(x);
    }
    // Not zero: comparing a bin's average density to the density at the bin
    // centre leaves a systematic residue wherever the curve bends sharply,
    // which near ±2 it does. Measured, that floor is about 0.007 — far below
    // the 0.036 a single N = 800 spectrum scores, so the readout still means
    // what the lesson says it means.
    expect(semicircleL1(spectrumHistogram(values))).toBeLessThan(0.02);
    expect(densityAtOrigin(values)).toBeCloseTo(SEMICIRCLE_PEAK, 2);
  });
});

describe('an 8x8 matrix, as the first demo claims', () => {
  // Prose: "Pooled over thousands of 8x8 draws the density at the origin
  // measures 0.308 against the semicircle's 1/pi, and 97.1% of eigenvalues
  // land inside [-2, 2]."
  const random = makeSeededRandom(4004);
  const pooled: number[] = [];
  for (let t = 0; t < 4000; t++) pooled.push(...goeSpectrum(8, random));

  it('has the quoted density at the origin', () => {
    expect(densityAtOrigin(pooled)).toBeGreaterThan(0.30);
    expect(densityAtOrigin(pooled)).toBeLessThan(0.315);
    // Already within 4% of 1/pi at N = 8.
    expect(Math.abs(densityAtOrigin(pooled) - SEMICIRCLE_PEAK)).toBeLessThan(0.015);
  });

  it('has the quoted fraction inside the support', () => {
    expect(fractionInSupport(pooled)).toBeGreaterThan(0.965);
    expect(fractionInSupport(pooled)).toBeLessThan(0.978);
  });

  it('does overshoot ±2, which is why the demo plots [-3, 3]', () => {
    expect(spectralRadius(pooled)).toBeGreaterThan(2);
    expect(spectralRadius(pooled)).toBeLessThan(3);
  });

  it('gives its own matrix a trace equal to the sum of its eigenvalues', () => {
    // The provenance claim the demo makes: the spectrum belongs to the matrix
    // on screen.
    const local = makeSeededRandom(77);
    for (let t = 0; t < 20; t++) {
      const matrix = denseSymmetric(8, local);
      const spectrum = symmetricEigenvalues(matrix);
      const trace = matrix.reduce((s, row, i) => s + row[i], 0);
      expect(spectrum.reduce((s, x) => s + x, 0)).toBeCloseTo(trace, 9);
    }
  });
});

describe('the semicircle arriving as N grows', () => {
  // Prose: "the L1 gap between one spectrum's histogram and the curve averages
  // 1.33 at N = 10, 0.20 at N = 100 and 0.036 at N = 800: a factor of 37."
  // One pass up the ladder, shared by every assertion below.
  const ladder: Record<number, number> = (() => {
    const random = makeSeededRandom(777);
    const reps = 12;
    const result: Record<number, number> = {};
    for (const size of [10, 25, 50, 100, 200, 400, 800]) {
      let sum = 0;
      for (let r = 0; r < reps; r++) {
        sum += semicircleL1(spectrumHistogram(betaEnsembleSpectrum(size, 1, random)));
      }
      result[size] = sum / reps;
    }
    return result;
  })();

  it('matches the three numbers quoted', () => {
    const at10 = ladder[10];
    const at100 = ladder[100];
    const at800 = ladder[800];
    expect(at10).toBeGreaterThan(1.1);
    expect(at10).toBeLessThan(1.6);
    expect(at100).toBeGreaterThan(0.16);
    expect(at100).toBeLessThan(0.25);
    expect(at800).toBeGreaterThan(0.028);
    expect(at800).toBeLessThan(0.046);
    // "a factor of 37" over the range of the slider.
    expect(at10 / at800).toBeGreaterThan(28);
    expect(at10 / at800).toBeLessThan(48);
  });

  it('falls the whole way up the ladder', () => {
    const sizes = [10, 25, 50, 100, 200, 400, 800];
    for (let i = 1; i < sizes.length; i++) {
      expect(ladder[sizes[i]]).toBeLessThan(ladder[sizes[i - 1]]);
    }
  });

  it('converges on 1/pi at the origin, pooled', () => {
    for (const n of [50, 400, 800]) {
      const random = makeSeededRandom(1234 + n);
      const pooled: number[] = [];
      const trials = Math.max(4, Math.round(20000 / n));
      for (let t = 0; t < trials; t++) pooled.push(...betaEnsembleSpectrum(n, 1, random));
      // Measured over |x| < 0.1, the window the demo's readout uses at 0.25.
      expect(Math.abs(densityAtOrigin(pooled, 0.1) - SEMICIRCLE_PEAK)).toBeLessThan(0.008);
    }
  });
});

describe('universality across entry distributions, and where it stops', () => {
  /**
   * These have to be dense matrices — the tridiagonal sampler is exact for
   * beta = 1, 2, 4 but has no entries to swap, so it cannot answer the question
   * this section asks. Dense means O(n^3), so every sample is taken once here
   * and shared by the assertions rather than redrawn per test. N = 120 with 16
   * matrices is where the numbers below stop moving: raising it to N = 160 with
   * 40 matrices changes the fraction inside the support by half a percentage
   * point and quadruples the runtime.
   */
  const REPS = 16;
  const sample = (distribution: EntryDistribution, n: number) => {
    const random = makeSeededRandom(202608);
    const pooled: number[] = [];
    const radii: number[] = [];
    for (let r = 0; r < REPS; r++) {
      const spectrum = goeSpectrum(n, random, distribution);
      pooled.push(...spectrum);
      radii.push(spectralRadius(spectrum));
    }
    return { pooled, radii };
  };

  const finite = (['gaussian', 'rademacher', 'uniform'] as const).map(
    (distribution) => [distribution, sample(distribution, 120)] as const,
  );
  const cauchyLadder = [40, 80, 120].map((n) => sample('cauchy', n));
  const gaussianLadder = [40, 80, 120].map((n) => sample('gaussian', n));

  it('gives Gaussian, ±1 and uniform entries the same semicircle', () => {
    // Prose: "at N = 120, all three put over 99.8% of their eigenvalues inside
    // [-2, 2] with a median largest eigenvalue of about 1.96."
    for (const [, { pooled, radii }] of finite) {
      expect(fractionInSupport(pooled)).toBeGreaterThan(0.995);
      expect(median(radii)).toBeGreaterThan(1.9);
      expect(median(radii)).toBeLessThan(2.02);
      expect(semicircleL1(spectrumHistogram(pooled))).toBeLessThan(0.08);
      expect(Math.abs(densityAtOrigin(pooled) - SEMICIRCLE_PEAK)).toBeLessThan(0.02);
    }
  });

  it('makes the three agree with each other, not merely with a loose bound', () => {
    const origins = finite.map(([, s]) => densityAtOrigin(s.pooled));
    expect(Math.max(...origins) - Math.min(...origins)).toBeLessThan(0.01);
    const edges = finite.map(([, s]) => median(s.radii));
    expect(Math.max(...edges) - Math.min(...edges)).toBeLessThan(0.05);
  });

  it('does not give Cauchy entries a semicircle at all', () => {
    // Prose: "Cauchy entries put about 16% inside, and the median largest
    // eigenvalue is about 480."
    const { pooled, radii } = cauchyLadder[2];
    expect(fractionInSupport(pooled)).toBeGreaterThan(0.13);
    expect(fractionInSupport(pooled)).toBeLessThan(0.20);
    expect(median(radii)).toBeGreaterThan(250);
    expect(median(radii)).toBeLessThan(1200);
    expect(semicircleL1(spectrumHistogram(pooled))).toBeGreaterThan(0.7);
  });

  it('has the Cauchy spectrum spread further the larger the matrix gets', () => {
    // "The spectrum spreads without limit" has to mean the fraction near the
    // origin keeps falling, not that one draw happened to be wide. A converging
    // ensemble would hold these numbers steady instead. The trend is already
    // unambiguous at N = 40, 80, 120: measured 25.9%, 20.2%, 16.8% inside.
    const inside = cauchyLadder.map((s) => fractionInSupport(s.pooled));
    expect(inside[0]).toBeGreaterThan(inside[1]);
    expect(inside[1]).toBeGreaterThan(inside[2]);
    expect(inside[0]).toBeLessThan(0.3);

    const atOrigin = cauchyLadder.map((s) => densityAtOrigin(s.pooled));
    expect(atOrigin[0]).toBeGreaterThan(atOrigin[1]);
    expect(atOrigin[1]).toBeGreaterThan(atOrigin[2]);
    // The semicircle would hold this at 1/pi; instead it is a fraction of that
    // and falling.
    expect(atOrigin[2]).toBeLessThan(SEMICIRCLE_PEAK / 3);

    // The Gaussian control moves the other way over exactly the same sizes.
    const control = gaussianLadder.map((s) => fractionInSupport(s.pooled));
    expect(control[0]).toBeLessThan(control[2]);
    for (const value of control) expect(value).toBeGreaterThan(0.98);
  });
});

describe('the Coulomb gas', () => {
  it('reproduces the published roots of the Hermite polynomials', () => {
    // Abramowitz & Stegun, table 25.10: the abscissas of Gauss-Hermite
    // quadrature. Nothing in this repo produced these numbers.
    expect(hermiteRoots(2)).toEqual([
      expect.closeTo(-0.7071067811865475, 12),
      expect.closeTo(0.7071067811865475, 12),
    ]);
    const h4 = hermiteRoots(4);
    expect(h4[0]).toBeCloseTo(-1.6506801238857845, 10);
    expect(h4[1]).toBeCloseTo(-0.5246476232752903, 10);
    expect(h4[2]).toBeCloseTo(0.5246476232752903, 10);
    expect(h4[3]).toBeCloseTo(1.6506801238857845, 10);
    const h5 = hermiteRoots(5);
    expect(h5[0]).toBeCloseTo(-2.0201828704560856, 10);
    expect(h5[1]).toBeCloseTo(-0.9585724646138185, 10);
    expect(h5[2]).toBeCloseTo(0, 10);
  });

  it('has the Hermite scaling as an exact stationary point of the gas energy', () => {
    // The docstring claims sqrt(2/n) * roots of H_n minimises
    // E = (n/4) sum x^2 - sum log|x_i - x_j|. Stationarity means every force
    // vanishes; this asserts exactly that relationship rather than assuming it.
    for (const n of [8, 30, 90]) {
      const forces = coulombForces(hermiteEquilibrium(n));
      for (const f of forces) expect(Math.abs(f)).toBeLessThan(1e-12);
    }
  });

  it('settles gradient descent onto that same configuration', () => {
    for (const n of [20, 60, 120]) {
      const random = makeSeededRandom(4);
      let positions = scatterCharges(n, random);
      for (let i = 0; i < 4000; i++) positions = coulombStep(positions);
      const exact = hermiteEquilibrium(n);
      let worst = 0;
      for (let i = 0; i < n; i++) {
        worst = Math.max(worst, Math.abs(positions[i] - exact[i]));
      }
      expect(worst).toBeLessThan(0.02);
    }
  });

  it('puts the outermost charge where the lesson says', () => {
    // Prose: "at N = 60 the outermost charge rests at ±1.855, at N = 400 at
    // ±1.958" — short of 2, and approaching it.
    expect(hermiteEquilibrium(60)[59]).toBeCloseTo(1.855, 2);
    expect(hermiteEquilibrium(400)[399]).toBeCloseTo(1.958, 2);
    expect(hermiteEquilibrium(4000)[3999]).toBeGreaterThan(1.98);
    expect(hermiteEquilibrium(4000)[3999]).toBeLessThan(2);
  });

  it('has an equilibrium density that is the semicircle', () => {
    for (const n of [200, 400]) {
      const equilibrium = hermiteEquilibrium(n);
      expect(semicircleL1(spectrumHistogram(equilibrium))).toBeLessThan(0.06);
      expect(Math.abs(densityAtOrigin(equilibrium) - SEMICIRCLE_PEAK)).toBeLessThan(0.01);
    }
  });

  it('needs both forces — either one alone gives something else entirely', () => {
    const random = makeSeededRandom(12);
    const n = 40;

    let noRepulsion = scatterCharges(n, random);
    for (let i = 0; i < 3000; i++) {
      noRepulsion = coulombStep(noRepulsion, 0.05, 0.08, { repel: false });
    }
    // Everything crushed toward the origin.
    expect(Math.max(...noRepulsion.map(Math.abs))).toBeLessThan(0.5);

    let noWell = scatterCharges(n, random);
    const startSpan = noWell[n - 1] - noWell[0];
    for (let i = 0; i < 3000; i++) {
      noWell = coulombStep(noWell, 0.05, 0.08, { confine: false });
    }
    expect(noWell[n - 1] - noWell[0]).toBeGreaterThan(startSpan * 2);
  });
});

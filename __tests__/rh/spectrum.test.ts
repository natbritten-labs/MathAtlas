import { describe, expect, it, vi } from 'vitest';
import { integrate, makeRng } from '@/lib/rh/numerics';
import { primesUpTo } from '@/lib/rh/primes';
import { xi, zetaZeros } from '@/lib/rh/zeta';
import {
  FOURTH_MOMENT_POLYNOMIAL,
  HEAT_QUADRATURE_POINTS,
  advanceMomentRun,
  arithmeticFactor,
  characteristicAbs,
  eigenangles,
  flowZeros,
  fourthMomentPrediction,
  gapRoughness,
  gueNumberVariance,
  guePairCorrelation,
  haarUnitary,
  heatH,
  heatHScaled,
  heatZeroVelocity,
  heatZeros,
  keatingSnaithConstant,
  logAbsCharacteristic,
  logDetVariance,
  makeMomentRun,
  makePairSpectrum,
  makePrimeSide,
  makeZeroFlow,
  matchingMatrixSize,
  meanAndVariance,
  momentLeadingTerm,
  montgomeryF,
  montgomeryFDirect,
  montgomeryPrediction,
  montgomeryWeight,
  numberVariance,
  phiKernel,
  primeSideF,
  sampleLogAbsZeta,
  secondMomentPrediction,
  selbergVariance,
  sineCosineIntegrals,
  stepPairSpectrum,
  stepZeroFlow,
  toyHeat,
  toyHeatZeros,
  trace,
  unfoldZeros,
  unitarityError,
  unitaryMoment,
} from '@/lib/rh/spectrum';

vi.setConfig({ testTimeout: 30_000 });

const ZEROS = zetaZeros(2000);
const T = ZEROS[ZEROS.length - 1];

describe('unfolding', () => {
  it('gives the first 2000 zeros a mean spacing of one, to well within 2%', () => {
    const unfolded = unfoldZeros(ZEROS);
    const spacing = (unfolded[1999] - unfolded[0]) / 1999;
    expect(Math.abs(spacing - 1)).toBeLessThan(0.002);
    // The n-th unfolded zero stays close to n − ½.
    for (let n = 1; n <= 2000; n++) expect(Math.abs(unfolded[n - 1] - (n - 0.5))).toBeLessThan(1.6);
  });
});

describe('Montgomery’s function F(α, T)', () => {
  const spectrum = makePairSpectrum(ZEROS);
  while (!stepPairSpectrum(spectrum, 100));
  const primes = makePrimeSide(200_000);

  it('uses every pair of zeros', () => {
    expect(spectrum.pairs).toBe((2000 * 1999) / 2);
    expect(montgomeryWeight(0)).toBe(1);
    expect(montgomeryWeight(2)).toBe(0.5);
  });

  it('computed by binning and one Fourier transform agrees with the double sum to 2e-4', () => {
    for (const alpha of [0.05, 0.3, 0.7, 1, 1.5, 2]) {
      expect(Math.abs(montgomeryF(spectrum, alpha) - montgomeryFDirect(ZEROS, alpha))).toBeLessThan(2e-4);
    }
  });

  it('is within 0.25 of Montgomery’s asymptotic formula on 0.2 ≤ α ≤ 0.9, and always below it', () => {
    // At T ≈ 2515, ln T is 7.8: the formula's o(1) terms are far from negligible. The same
    // comparison with the prime-power sum computed at this height is the next test.
    for (let alpha = 0.2; alpha <= 0.9001; alpha += 0.05) {
      const difference = montgomeryPrediction(alpha, T) - montgomeryF(spectrum, alpha);
      expect(difference).toBeGreaterThan(0);
      expect(difference).toBeLessThan(0.25);
    }
  });

  it('matches the sum over prime powers from Montgomery’s proof: to 0.01 for α ≤ 0.4 and 0.06 for α ≤ 0.7', () => {
    for (let alpha = 0.05; alpha <= 0.4001; alpha += 0.05) {
      expect(Math.abs(montgomeryF(spectrum, alpha) - primeSideF(primes, alpha, T))).toBeLessThan(0.01);
    }
    for (let alpha = 0.45; alpha <= 0.7001; alpha += 0.05) {
      expect(Math.abs(montgomeryF(spectrum, alpha) - primeSideF(primes, alpha, T))).toBeLessThan(0.06);
    }
  });

  it('has a prime side that is the ramp F = α: the two sums over prime powers add up to ln x within 8%', () => {
    for (const alpha of [0.5, 0.7, 0.9]) {
      const x = T ** alpha;
      const sums = primeSideF(primes, alpha, T) * Math.log(T) - (Math.log(T / (2 * Math.PI)) ** 2 - 2 * Math.log(T / (2 * Math.PI)) + 2) / (x * x);
      expect(Math.abs(sums / Math.log(x) - 1)).toBeLessThan(0.08);
    }
  });

  it('levels off beyond α = 1 at the size of the diagonal terms, N/((T/2π) ln T)', () => {
    const diagonal = 2000 / ((T / (2 * Math.PI)) * Math.log(T));
    let sum = 0;
    let count = 0;
    for (let alpha = 1.2; alpha <= 2.0001; alpha += 0.02) {
      sum += montgomeryF(spectrum, alpha);
      count++;
    }
    expect(diagonal).toBeCloseTo(0.638, 3);
    expect(Math.abs(sum / count - diagonal)).toBeLessThan(0.03);
  });

  it('corresponds to the GUE pair correlation: the transform of (sin πu/πu)² is the triangle 1 − |α|', () => {
    for (const alpha of [0, 0.25, 0.5, 0.9]) {
      const transform = 2 * integrate((u) => (1 - guePairCorrelation(u)) * Math.cos(2 * Math.PI * alpha * u), 0, 400, 80_000);
      expect(transform).toBeCloseTo(1 - alpha, 2);
    }
  });
});

describe('number variance', () => {
  it('has the right sine and cosine integrals', () => {
    const a = sineCosineIntegrals(2 * Math.PI);
    expect(a.si).toBeCloseTo(1.4181515761326284, 10);
    expect(a.ci).toBeCloseTo(-0.0225607, 6);
    // The series and the asymptotic expansion agree where they meet.
    // The power series and the continued fraction agree where they meet.
    const below = sineCosineIntegrals(3.9999999);
    const above = sineCosineIntegrals(4.0000001);
    expect(Math.abs(below.si - above.si)).toBeLessThan(1e-7);
    expect(Math.abs(below.ci - above.ci)).toBeLessThan(1e-7);
    expect(sineCosineIntegrals(50).si).toBeCloseTo(1.5516170724859, 9);
  });

  it('GUE formula equals L − 2∫₀^L (L − u)(sin πu/πu)² du, and is 0.344 at L = 1', () => {
    for (const L of [0.3, 1, 2.5, 6]) {
      const fromPairs = L - 2 * integrate((u) => (L - u) * (1 - guePairCorrelation(u)), 0, L, 4000);
      expect(gueNumberVariance(L)).toBeCloseTo(fromPairs, 8);
    }
    expect(gueNumberVariance(1)).toBeCloseTo(0.3442, 3);
  });

  it('of the zeros at L = 1 is near the GUE value and far below the Poisson value 1', () => {
    const unfolded = unfoldZeros(ZEROS);
    const measured = numberVariance(unfolded, 1);
    expect(Math.abs(measured - gueNumberVariance(1))).toBeLessThan(0.05);
    expect(measured).toBeLessThan(0.4);
  });

  it('of the zeros stops growing: at L = 30 it is under 0.4 where GUE gives 0.69', () => {
    const unfolded = unfoldZeros(ZEROS);
    expect(gueNumberVariance(30)).toBeCloseTo(0.6906, 3);
    expect(numberVariance(unfolded, 30)).toBeLessThan(0.4);
    expect(numberVariance(unfolded, 12)).toBeLessThan(0.4);
  });

  it('of independent points is L', () => {
    const rng = makeRng(11);
    const points = Array.from({ length: 20_000 }, () => rng.uniform() * 20_000).sort((a, b) => a - b);
    expect(numberVariance(points, 2) / 2).toBeGreaterThan(0.93);
    expect(numberVariance(points, 2) / 2).toBeLessThan(1.07);
  });
});

describe('Haar-random unitary matrices', () => {
  it('are unitary to 1e-10', () => {
    const rng = makeRng(1);
    for (const n of [1, 2, 5, 12, 40]) expect(unitarityError(haarUnitary(n, rng))).toBeLessThan(1e-10);
  });

  it('have mean |tr U|² = 1 over 400 samples, within sampling error', () => {
    // For Haar measure |tr U|² has mean 1 and (for N ≥ 2) variance 1, so the mean of 400 has
    // standard error 0.05.
    const rng = makeRng(2);
    let sum = 0;
    for (let i = 0; i < 400; i++) {
      const t = trace(haarUnitary(8, rng));
      sum += t.re * t.re + t.im * t.im;
    }
    expect(Math.abs(sum / 400 - 1)).toBeLessThan(0.2);
  });

  it('fail that test without the phase correction', () => {
    // The uncorrected Q of a Householder QR is unitary but not Haar: every diagonal entry of R has
    // the phase the routine chose, here minus the phase of the leading entry, which leaves the
    // first entry of Q real and negative every time. The mean of |tr U|² comes out near 5
    // for N = 8, not 1. Deleting the correction in `haarUnitary` makes the previous test fail.
    const rng = makeRng(2);
    let sum = 0;
    for (let i = 0; i < 400; i++) {
      const u = haarUnitary(8, rng, false);
      expect(unitarityError(u)).toBeLessThan(1e-10);
      expect(u.im[0]).toBeCloseTo(0, 12);
      expect(u.re[0]).toBeLessThan(0);
      const t = trace(u);
      sum += t.re * t.re + t.im * t.im;
    }
    expect(sum / 400).toBeGreaterThan(3);
  });

  it('have N eigenangles whose product formula reproduces the determinant', () => {
    const rng = makeRng(3);
    for (const n of [1, 4, 11, 40]) {
      const u = haarUnitary(n, rng);
      const angles = eigenangles(u);
      expect(angles).toHaveLength(n);
      for (let i = 1; i < n; i++) expect(angles[i]).toBeGreaterThan(angles[i - 1]);
      for (const phi of [0, 0.3, 2, 5.5]) {
        expect(Math.log(characteristicAbs(angles, phi))).toBeCloseTo(logAbsCharacteristic(u, phi), 8);
      }
      // tr U = Σ e^(iθ)
      const t = trace(u);
      expect(angles.reduce((s, a) => s + Math.cos(a), 0)).toBeCloseTo(t.re, 9);
      expect(angles.reduce((s, a) => s + Math.sin(a), 0)).toBeCloseTo(t.im, 9);
    }
  });

  it('have eigenangles that repel: the smallest gap is rarely tiny', () => {
    // For independent angles the chance that a gap is under a tenth of the mean is about 10%; for
    // Haar unitaries it is about (π²/9)(0.1)³ ≈ 0.1%.
    const rng = makeRng(4);
    let small = 0;
    let gaps = 0;
    for (let i = 0; i < 60; i++) {
      const angles = eigenangles(haarUnitary(12, rng));
      for (let k = 1; k < 12; k++) {
        gaps++;
        if ((angles[k] - angles[k - 1]) * (12 / (2 * Math.PI)) < 0.1) small++;
      }
    }
    expect(small / gaps).toBeLessThan(0.01);
  });

  it('ln|det(I − U)| has mean 0 and variance ½ Σ ψ′(j), within sampling error', () => {
    expect(logDetVariance(1)).toBeCloseTo(Math.PI ** 2 / 12, 12);
    // ½(ln N + 1 + γ) for large N
    expect(logDetVariance(400)).toBeCloseTo(0.5 * (Math.log(400) + 1 + 0.5772156649), 5);
    const rng = makeRng(5);
    const values: number[] = [];
    for (let i = 0; i < 3000; i++) values.push(logAbsCharacteristic(haarUnitary(6, rng)));
    const { mean, variance } = meanAndVariance(values);
    // Standard error of the mean is √(1.69/3000) ≈ 0.024; of the variance about 5%.
    expect(Math.abs(mean)).toBeLessThan(0.1);
    expect(Math.abs(variance / logDetVariance(6) - 1)).toBeLessThan(0.15);
  });

  it('moments of |det(I − U)| follow Keating and Snaith’s product', () => {
    for (const N of [1, 2, 5, 12]) {
      expect(unitaryMoment(N, 1)).toBeCloseTo(N + 1, 10);
      expect(unitaryMoment(N, 2)).toBeCloseTo(((N + 1) * (N + 2) ** 2 * (N + 3)) / 12, 8);
    }
    const rng = makeRng(6);
    let sum = 0;
    for (let i = 0; i < 3000; i++) sum += Math.exp(2 * logAbsCharacteristic(haarUnitary(5, rng)));
    expect(Math.abs(sum / 3000 / 6 - 1)).toBeLessThan(0.12);
  });

  it('Keating–Snaith constants are 1, 2, 42 and 24024, and set the growth of the matrix moments', () => {
    expect([1, 2, 3, 4].map(keatingSnaithConstant)).toEqual([1, 2, 42, 24024]);
    const factorial = (n: number): number => (n <= 1 ? 1 : n * factorial(n - 1));
    for (const k of [1, 2, 3]) {
      const N = 20_000;
      expect(unitaryMoment(N, k) / ((keatingSnaithConstant(k) * N ** (k * k)) / factorial(k * k))).toBeCloseTo(1, 2);
    }
  });

  it('arithmetic factors: a₁ = 1 and a₂ = 6/π² from the primes up to 100 000', () => {
    const primes = primesUpTo(100_000);
    expect(arithmeticFactor(1, primes)).toBeCloseTo(1, 12);
    expect(arithmeticFactor(2, primes)).toBeCloseTo(6 / Math.PI ** 2, 6);
    // a₃ in the form Conrey and Ghosh wrote it: ∏ (1 − 1/p)⁴ (1 + 4/p + 1/p²).
    const closed = primes.reduce((product, p) => product * (1 - 1 / p) ** 4 * (1 + 4 / p + 1 / (p * p)), 1);
    expect(arithmeticFactor(3, primes)).toBeCloseTo(closed, 12);
  });
});

describe('the size of zeta on the critical line', () => {
  it('ln|ζ| sampled in [T, 2T] has mean near 0 and variance between 1 and 2 times ½ ln ln T', () => {
    // Selberg's theorem is a statement about T → ∞ with an error of relative size 1/√(ln ln T).
    // At T = 10⁴ the measured variance is about 1.6 times ½ ln ln T.
    const rng = makeRng(8);
    const values: number[] = [];
    for (let i = 0; i < 3000; i++) values.push(sampleLogAbsZeta(1e4, rng));
    const { mean, variance } = meanAndVariance(values);
    expect(selbergVariance(1e4)).toBeCloseTo(1.1102, 3);
    expect(Math.abs(mean)).toBeLessThan(0.15);
    expect(variance / selbergVariance(1e4)).toBeGreaterThan(1);
    expect(variance / selbergVariance(1e4)).toBeLessThan(2);
    // The matrix model at the matching size is closer: within 15%.
    const N = Math.round(matchingMatrixSize(1.5e4));
    expect(N).toBe(8);
    expect(Math.abs(variance / logDetVariance(N) - 1)).toBeLessThan(0.15);
  });

  it('second moment up to T = 1000 is within 1% of T ln(T/2π) + (2γ − 1)T', () => {
    // Main term with its lower-order part: Ingham (1926); see Titchmarsh, The Theory of the
    // Riemann Zeta-Function, §7.4. The leading term T ln T alone (Hardy and Littlewood, 1918) is 32% too big here.
    const run = makeMomentRun();
    while (run.t < 1000 - 1e-9) advanceMomentRun(run, 50);
    expect(run.t).toBeCloseTo(1000, 6);
    expect(Math.abs(run.second / secondMomentPrediction(1000) - 1)).toBeLessThan(0.01);
    expect(momentLeadingTerm(1, 1000) / run.second).toBeGreaterThan(1.3);
    // Fourth moment against the integral of the degree-four polynomial: within 3%.
    expect(Math.abs(run.fourth / fourthMomentPrediction(1000) - 1)).toBeLessThan(0.03);
    expect(Math.abs(run.fourth / momentLeadingTerm(2, 1000) - 1)).toBeLessThan(0.15);
    // Halving the step changes neither integral in the first seven figures.
    const fine = makeMomentRun(0.02);
    while (fine.t < 1000 - 1e-9) advanceMomentRun(fine, 50);
    expect(Math.abs(fine.second / run.second - 1)).toBeLessThan(1e-7);
    expect(Math.abs(fine.fourth / run.fourth - 1)).toBeLessThan(1e-7);
  });

  it('fourth-moment polynomial has leading coefficient 1/(2π²)', () => {
    expect(FOURTH_MOMENT_POLYNOMIAL[0]).toBeCloseTo(1 / (2 * Math.PI ** 2), 14);
    // ∫₀^T P₂(ln(t/2π)) dt, closed form against Simpson's rule.
    const numeric = integrate(
      (t) => {
        const x = Math.log(Math.max(t, 1e-12) / (2 * Math.PI));
        return FOURTH_MOMENT_POLYNOMIAL.reduce((value, c) => value * x + c, 0);
      },
      1,
      500,
      20_000,
    );
    expect(fourthMomentPrediction(500) - fourthMomentPrediction(1)).toBeCloseTo(numeric, 4);
  });
});

describe('the de Bruijn–Newman family', () => {
  it('Φ is positive, even and has the known value at 0', () => {
    // Evenness is the functional equation of the theta function in disguise.
    for (const u of [0.01, 0.1, 0.3, 0.5]) {
      expect(phiKernel(u)).toBeGreaterThan(0);
      expect(Math.abs(phiKernel(-u) / phiKernel(u) - 1)).toBeLessThan(1e-8);
    }
    expect(phiKernel(0)).toBeCloseTo(0.4466969, 6);
    expect(phiKernel(1)).toBeLessThan(1e-60);
  });

  it('H₀(x) equals ξ(½ + ix/2)/8 to 1e-10 relative at ten values of x', () => {
    // The normalisation: with Φ as written, the zeros of H₀ are at x = 2γ, twice the heights of the zeros of zeta.
    expect(HEAT_QUADRATURE_POINTS).toBeLessThan(200);
    for (const x of [0, 1, 5, 10, 20, 30, 37.3, 50, 77.7, 120]) {
      const reference = xi({ re: 0.5, im: x / 2 }).re / 8;
      expect(Math.abs(heatH(0, x) / reference - 1)).toBeLessThan(1e-10);
    }
    expect(heatH(0, -7)).toBe(heatH(0, 7));
    expect(Math.sign(heatHScaled(0.3, 31))).toBe(Math.sign(heatH(0.3, 31)));
  });

  it('agrees with the integral over the real axis where that can be computed', () => {
    for (const [t, x] of [[0.4, 3], [-0.5, 12], [2, 20]]) {
      const direct = integrate((u) => Math.exp(t * u * u) * phiKernel(u) * Math.cos(x * u), 0, 1.6, 4000);
      expect(Math.abs(heatH(t, x) / direct - 1)).toBeLessThan(1e-8);
    }
  });

  it('H₀ has its zeros at twice the first ten zeros of zeta, to 1e-6', () => {
    const zeros = heatZeros(0, 100);
    expect(zeros).toHaveLength(10);
    zeros.forEach((x, i) => expect(Math.abs(x / 2 - ZEROS[i])).toBeLessThan(1e-6));
  });

  it('zeros move as the equation dx_k/dt = 2 Σ 1/(x_k − x_j) says', () => {
    const start = ZEROS.slice(0, 100).map((g) => 2 * g);
    // Speeds at t = 0, from the flow and directly from H by implicit differentiation: equal to 1e-4.
    const probe = makeZeroFlow(start);
    stepZeroFlow(probe, 1e-5);
    for (let k = 0; k < 12; k++) {
      const fromFlow = (probe.singles[k] - start[k]) / 1e-5;
      expect(Math.abs(fromFlow - heatZeroVelocity(0, start[k]))).toBeLessThan(1e-4);
      expect(fromFlow).toBeLessThan(0);
    }
    // Positions after a step of 0.05 in t, forward and backward: equal to 1e-3 (they agree to 1e-5).
    for (const direction of [1, -1]) {
      const flow = makeZeroFlow(start);
      for (let i = 0; i < 10; i++) stepZeroFlow(flow, direction * 0.005);
      const predicted = flowZeros(flow, 130);
      const actual = heatZeros(direction * 0.05, 130);
      expect(actual).toHaveLength(14);
      expect(predicted).toHaveLength(14);
      actual.forEach((x, k) => expect(Math.abs(x - predicted[k].re)).toBeLessThan(1e-3));
      actual.forEach((x, k) => expect(Math.abs(x - start[k])).toBeGreaterThan(0.005));
    }
  });

  it('heated to t = 0.4, the zeros are more evenly spaced than at t = 0', () => {
    const roughness = (t: number) => gapRoughness(heatZeros(t, 130));
    expect(roughness(0.4)).toBeLessThan(roughness(0));
    expect(roughness(8)).toBeLessThan(0.5 * roughness(0));
    expect(roughness(-1)).toBeGreaterThan(roughness(0));
    expect(gapRoughness([1, 3, 5, 7, 9])).toBe(0);
  });

  it('cooled to t = −1.4, the zeros near x/2 = 60 have collided and left the real axis, as the flow predicts', () => {
    expect(heatZeros(-1.2, 130)).toHaveLength(14);
    expect(heatZeros(-1.4, 130)).toHaveLength(12);
    const flow = makeZeroFlow(ZEROS.slice(0, 100).map((g) => 2 * g));
    for (let i = 0; i < 280; i++) stepZeroFlow(flow, -0.005);
    const predicted = flowZeros(flow, 130);
    const real = predicted.filter((z) => z.im === 0);
    const complex = predicted.filter((z) => z.im > 0);
    expect(real).toHaveLength(12);
    expect(complex).toHaveLength(1);
    expect(complex[0].re / 2).toBeGreaterThan(60);
    expect(complex[0].re / 2).toBeLessThan(61);
    heatZeros(-1.4, 130).forEach((x, k) => expect(Math.abs(x - real[k].re)).toBeLessThan(5e-3));
  });

  it('the toy a + eᵗ cos x has all zeros real exactly when t ≥ ln a', () => {
    for (const a of [0.5, 1, 3]) {
      const threshold = Math.log(a);
      const above = toyHeatZeros(a, threshold + 0.2);
      const below = toyHeatZeros(a, threshold - 0.2);
      expect(above.real).toBe(true);
      expect(below.real).toBe(false);
      expect(toyHeat(a, threshold + 0.2, Math.PI + above.offset)).toBeCloseTo(0, 12);
      expect(toyHeat(a, threshold + 0.2, Math.PI - above.offset)).toBeCloseTo(0, 12);
      // A complex zero π + iy: cos(π + iy) = −cosh y.
      expect(a - Math.exp(threshold - 0.2) * Math.cosh(below.offset)).toBeCloseTo(0, 12);
      expect(toyHeatZeros(a, threshold).offset).toBeCloseTo(0, 6);
    }
  });
});

import { describe, expect, it } from 'vitest';
import {
  DIVISOR_OFFSETS, KNOWN_SD, LIKELIHOOD_MODELS, POPULATIONS, TANK_ESTIMATORS, addMoment, binomialInformation,
  binomialLogLikelihood, binomialMle, c4, climbStep, createMoments, curvatureStandardError, drawSerials,
  exponentialLogLikelihood, maximise, mseOptimalDivisor, normalGradient, normalInformation, normalLogLikelihood,
  normalMle, observedInformation, poissonLogLikelihood, sdEstimatorTheory, simulateMle, sumOfSquares,
  summariseMoments, tankEstimates, tankTheory, varianceEstimates, varianceEstimatorTheory,
  type PopulationShape, type RunningMoments,
} from '@/lib/statistics/estimators';
import { mean, sd, variance } from '@/lib/statistics/describe';
import { binomial, mulberry32, normal } from '@/lib/statistics/random';

/** Shoot `reps` samples of size n at the population's variance; moments of the three estimates. */
function shootVariance(shape: PopulationShape, n: number, reps: number, seed: number, root = false) {
  const rng = mulberry32(seed);
  const pop = POPULATIONS[shape];
  const moments: RunningMoments[] = DIVISOR_OFFSETS.map(() => createMoments());
  const xs = new Array<number>(n);
  for (let r = 0; r < reps; r++) {
    for (let i = 0; i < n; i++) xs[i] = pop.draw(rng);
    const est = varianceEstimates(xs);
    est.forEach((v, j) => addMoment(moments[j], root ? Math.sqrt(v) : v));
  }
  return moments;
}

describe('running moments', () => {
  it('mean squared error is bias squared plus variance', () => {
    const m = createMoments();
    const xs = [3, 5, 4, 8, 10];
    xs.forEach((x) => addMoment(m, x));
    const s = summariseMoments(m, 5);
    expect(s.mean).toBeCloseTo(6, 12);
    expect(s.bias).toBeCloseTo(1, 12);
    expect(s.variance).toBeCloseTo(variance(xs, true), 12);
    expect(s.mse).toBeCloseTo(mean(xs.map((x) => (x - 5) ** 2)), 12);
    expect(Number.isNaN(summariseMoments(createMoments(), 1).mean)).toBe(true);
  });
});

describe('estimators of a variance', () => {
  it('the three recipes divide the same sum of squares', () => {
    const xs = [2, 4, 4, 4, 5, 5, 7, 9];
    expect(sumOfSquares(xs)).toBe(32);
    const [a, b, c] = varianceEstimates(xs);
    expect(a).toBeCloseTo(variance(xs), 12);
    expect(b).toBe(4);
    expect(c).toBeCloseTo(32 / 9, 12);
  });

  it('closed forms for normal data: n − 1 is unbiased, n + 1 has the least mean squared error', () => {
    for (const n of [2, 5, 10, 50]) {
      const [minus, plain, plus] = DIVISOR_OFFSETS.map((c) => varianceEstimatorTheory(n, c, 4));
      expect(minus.bias).toBeCloseTo(0, 12);
      expect(plain.bias).toBeCloseTo(-4 / n, 12);
      expect(plus.bias).toBeCloseTo(-8 / (n + 1), 12);
      // Var(SS/d) = 2(n − 1)σ⁴/d² because SS/σ² is chi-squared on n − 1 degrees of freedom.
      expect(minus.variance).toBeCloseTo((2 * 16) / (n - 1), 10);
      expect(plus.mse).toBeCloseTo((2 * 16) / (n + 1), 10);
      expect(plus.mse).toBeLessThan(plain.mse);
      expect(plain.mse).toBeLessThan(minus.mse);
      // n + 1 beats every nearby divisor, not just the other two
      expect(mseOptimalDivisor(n)).toBe(n + 1);
      for (const c of [0.5, 0.9, 1.1, 1.5, 3]) {
        expect(varianceEstimatorTheory(n, c, 4).mse).toBeGreaterThan(plus.mse);
      }
    }
  });

  it('simulation of normal samples agrees with the closed forms', () => {
    const n = 6;
    const reps = 60000;
    const moments = shootVariance('normal', n, reps, 11);
    DIVISOR_OFFSETS.forEach((c, j) => {
      const theory = varianceEstimatorTheory(n, c, 4);
      const sim = summariseMoments(moments[j], 4);
      // Standard error of a simulated mean is √(variance/reps); allow four of them.
      expect(Math.abs(sim.mean - theory.mean)).toBeLessThan(4 * Math.sqrt(theory.variance / reps));
      // A sample variance of a scaled chi-squared (kurtosis well under 15 here)
      // has relative standard error below √(14/reps) ≈ 1.5%; allow 6%.
      expect(sim.variance / theory.variance).toBeGreaterThan(0.94);
      expect(sim.variance / theory.variance).toBeLessThan(1.06);
      expect(sim.mse / theory.mse).toBeGreaterThan(0.94);
      expect(sim.mse / theory.mse).toBeLessThan(1.06);
    });
    const mses = moments.map((m) => summariseMoments(m, 4).mse);
    expect(mses[2]).toBeLessThan(mses[1]);
    expect(mses[1]).toBeLessThan(mses[0]);
  });

  it('skewed population: still unbiased with n − 1, variance follows the kurtosis formula', () => {
    const n = 10;
    const reps = 80000;
    const pop = POPULATIONS.skewed;
    expect(pop.variance).toBe(POPULATIONS.normal.variance);
    const moments = shootVariance('skewed', n, reps, 5);
    const theory = varianceEstimatorTheory(n, -1, pop.variance, pop.excessKurtosis);
    const sim = summariseMoments(moments[0], pop.variance);
    expect(theory.bias).toBeCloseTo(0, 12);
    expect(theory.variance).toBeCloseTo(16 * (2 / 9 + 6 / 10), 10);
    expect(Math.abs(sim.bias)).toBeLessThan(4 * Math.sqrt(theory.variance / reps));
    // S² of exponential data is very heavy-tailed, so its simulated variance is noisy: allow 15%.
    expect(sim.variance / theory.variance).toBeGreaterThan(0.85);
    expect(sim.variance / theory.variance).toBeLessThan(1.15);
    // Heavier tails push the best divisor above n + 1.
    expect(mseOptimalDivisor(n, pop.excessKurtosis)).toBeCloseTo(11 + 5.4, 12);
    const best = mseOptimalDivisor(n, 6) - n;
    const atBest = varianceEstimatorTheory(n, best, 4, 6).mse;
    for (const c of [best - 1, best + 1]) expect(varianceEstimatorTheory(n, c, 4, 6).mse).toBeGreaterThan(atBest);
  });

  it('the square root of the unbiased variance is biased low', () => {
    // Tabulated values of c4.
    expect(c4(2)).toBeCloseTo(0.797885, 6);
    expect(c4(5)).toBeCloseTo(0.939986, 6);
    expect(c4(10)).toBeCloseTo(0.972659, 6);
    const n = 5;
    const reps = 60000;
    const moments = shootVariance('normal', n, reps, 3, true);
    DIVISOR_OFFSETS.forEach((c, j) => {
      const theory = sdEstimatorTheory(n, c, 2);
      const sim = summariseMoments(moments[j], 2);
      expect(theory.bias).toBeLessThan(0);
      expect(Math.abs(sim.mean - theory.mean)).toBeLessThan(4 * Math.sqrt(theory.variance / reps));
      expect(sim.mse / theory.mse).toBeGreaterThan(0.95);
      expect(sim.mse / theory.mse).toBeLessThan(1.05);
    });
    expect(sdEstimatorTheory(n, -1, 2).mean).toBeCloseTo(2 * c4(5), 12);
  });
});

describe('the German tank problem', () => {
  it('estimates from one capture', () => {
    const est = tankEstimates([19, 40, 42, 60]);
    expect(est.mean).toBeCloseTo(2 * 40.25 - 1, 12);
    expect(est.max).toBe(60);
    expect(est.corrected).toBe(60 + 15 - 1);
  });

  it('serials are distinct, in range, and every tank is equally likely', () => {
    const rng = mulberry32(2);
    const counts = new Array(11).fill(0);
    const reps = 30000;
    for (let r = 0; r < reps; r++) {
      const s = drawSerials(rng, 10, 3);
      expect(new Set(s).size).toBe(3);
      for (const v of s) counts[v]++;
    }
    expect(counts[0]).toBe(0);
    // Each serial appears with probability 3/10: standard error √(0.3 × 0.7 / reps) ≈ 0.0026.
    for (let v = 1; v <= 10; v++) expect(Math.abs(counts[v] / reps - 0.3)).toBeLessThan(0.011);
    expect(drawSerials(rng, 7, 7).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('closed forms', () => {
    const t = tankTheory(300, 5);
    expect(t.max.mean).toBeCloseTo((5 * 301) / 6, 12);
    expect(t.corrected.mean).toBe(300);
    expect(t.corrected.variance).toBeCloseTo((295 * 301) / 35, 12);
    expect(t.mean.variance).toBeCloseTo((301 * 295) / 15, 12);
    // The corrected maximum is a rescaling of the maximum: (k + 1)/k times it, minus 1.
    expect(t.corrected.variance).toBeCloseTo((6 / 5) ** 2 * t.max.variance, 9);
    // With one tank the two unbiased estimators coincide (2m − 1).
    expect(tankTheory(300, 1).corrected.variance).toBeCloseTo(tankTheory(300, 1).mean.variance, 9);
    // Capture every tank and nothing is left to chance.
    expect(tankTheory(40, 40).corrected.variance).toBe(0);
  });

  it('simulated means and variances match the closed forms', () => {
    const N = 300;
    const k = 5;
    const reps = 40000;
    const rng = mulberry32(8);
    const draws: Record<string, number[]> = { mean: [], max: [], corrected: [] };
    for (let r = 0; r < reps; r++) {
      const est = tankEstimates(drawSerials(rng, N, k));
      for (const key of TANK_ESTIMATORS) draws[key].push(est[key]);
    }
    const theory = tankTheory(N, k);
    for (const key of TANK_ESTIMATORS) {
      const t = theory[key];
      expect(Math.abs(mean(draws[key]) - t.mean)).toBeLessThan(4 * Math.sqrt(t.variance / reps));
      // Relative standard error of a simulated variance is about √(2/reps) ≈ 0.7% (more for the skewed maximum).
      expect(variance(draws[key]) / t.variance).toBeGreaterThan(0.95);
      expect(variance(draws[key]) / t.variance).toBeLessThan(1.05);
    }
    expect(mean(draws.max)).toBeLessThan(N - 40);
    expect(sd(draws.corrected)).toBeLessThan(sd(draws.mean) / 1.4);
  });
});

describe('likelihood', () => {
  const rng = mulberry32(21);
  const normalData = Array.from({ length: 12 }, () => normal(rng, 5, 2));
  const waits = Array.from({ length: 15 }, () => LIKELIHOOD_MODELS.exponential.draw(rng, 0.8));
  const counts = Array.from({ length: 20 }, () => LIKELIHOOD_MODELS.poisson.draw(rng, 4));

  it('a log-likelihood is the sum of the log densities', () => {
    const direct = (model: keyof typeof LIKELIHOOD_MODELS, xs: number[], theta: number) =>
      xs.reduce((s, x) => s + Math.log(LIKELIHOOD_MODELS[model].density(x, theta)), 0);
    expect(LIKELIHOOD_MODELS.normal.logLikelihood(normalData, 4.3)).toBeCloseTo(direct('normal', normalData, 4.3), 9);
    expect(exponentialLogLikelihood(waits, 1.3)).toBeCloseTo(direct('exponential', waits, 1.3), 9);
    expect(poissonLogLikelihood(counts, 3.2)).toBeCloseTo(direct('poisson', counts, 3.2), 9);
    // 7 successes in 10 trials at p = 0.5: C(10, 7)/2¹⁰
    expect(Math.exp(binomialLogLikelihood(7, 10, 0.5))).toBeCloseTo(120 / 1024, 12);
  });

  it('the numerical maximiser of each log-likelihood agrees with the closed-form estimate', () => {
    const cases: [keyof typeof LIKELIHOOD_MODELS, number[], number, number][] = [
      ['normal', normalData, 0, 10],
      ['exponential', waits, 0.05, 5],
      ['poisson', counts, 0.2, 12],
    ];
    for (const [name, xs, lo, hi] of cases) {
      const model = LIKELIHOOD_MODELS[name];
      const peak = maximise((t) => model.logLikelihood(xs, t), lo, hi);
      expect(peak).toBeCloseTo(model.mle(xs), 6);
    }
    expect(LIKELIHOOD_MODELS.normal.mle(normalData)).toBeCloseTo(mean(normalData), 12);
    expect(LIKELIHOOD_MODELS.exponential.mle(waits)).toBeCloseTo(1 / mean(waits), 12);
    expect(LIKELIHOOD_MODELS.poisson.mle(counts)).toBeCloseTo(mean(counts), 12);
    expect(maximise((p) => binomialLogLikelihood(7, 10, p), 0.001, 0.999)).toBeCloseTo(binomialMle(7, 10), 6);
  });

  it('curvature at the peak is n times the Fisher information at the estimate', () => {
    const cases: [keyof typeof LIKELIHOOD_MODELS, number[]][] = [
      ['normal', normalData],
      ['exponential', waits],
      ['poisson', counts],
    ];
    for (const [name, xs] of cases) {
      const model = LIKELIHOOD_MODELS[name];
      const peak = model.mle(xs);
      const logLik = (t: number) => model.logLikelihood(xs, t);
      expect(observedInformation(logLik, peak) / (xs.length * model.information(peak))).toBeCloseTo(1, 4);
      expect(curvatureStandardError(logLik, peak)).toBeCloseTo(1 / Math.sqrt(xs.length * model.information(peak)), 4);
    }
    expect(curvatureStandardError((t) => LIKELIHOOD_MODELS.normal.logLikelihood(normalData, t), mean(normalData)))
      .toBeCloseTo(KNOWN_SD / Math.sqrt(12), 5);
    const binomialCurvature = observedInformation((p) => binomialLogLikelihood(7, 10, p), 0.7, 1e-4);
    expect(binomialCurvature / (10 * binomialInformation(0.7))).toBeCloseTo(1, 4);
  });

  it('the simulated variance of the estimate approaches 1/(n I)', () => {
    const reps = 4000;
    const n = 200;
    const sim = mulberry32(77);
    for (const [name, theta] of [['exponential', 0.8], ['poisson', 4], ['normal', 5]] as const) {
      const model = LIKELIHOOD_MODELS[name];
      const estimates = Array.from({ length: reps }, () => simulateMle(sim, model, theta, n));
      const bound = 1 / (n * model.information(theta));
      // Relative standard error of a simulated variance: √(2/reps) ≈ 2.2%. The exponential rate
      // estimate also carries a small-sample excess of about 1.5% at n = 200. Allow 10%.
      expect(variance(estimates) / bound).toBeGreaterThan(0.9);
      expect(variance(estimates) / bound).toBeLessThan(1.1);
      expect(Math.abs(mean(estimates) - theta)).toBeLessThan(0.02 * theta);
    }
    // Binomial: the variance of k/n is exactly p(1 − p)/n = 1/(n I).
    const p = 0.3;
    const props = Array.from({ length: reps }, () => binomialMle(binomial(sim, n, p), n));
    expect(variance(props) * n * binomialInformation(p)).toBeGreaterThan(0.9);
    expect(variance(props) * n * binomialInformation(p)).toBeLessThan(1.1);
  });

  it('the normal likelihood is maximised at the sample mean and the divide-by-n standard deviation', () => {
    const { mu, sigma } = normalMle(normalData);
    expect(mu).toBeCloseTo(mean(normalData), 12);
    expect(sigma).toBeCloseTo(sd(normalData, true), 12);
    expect(sigma).toBeLessThan(sd(normalData));
    const peak = normalLogLikelihood(normalData, mu, sigma);
    for (const [dm, ds] of [[0.05, 0], [-0.05, 0], [0, 0.05], [0, -0.05], [0.03, -0.03]]) {
      expect(normalLogLikelihood(normalData, mu + dm, sigma + ds)).toBeLessThan(peak);
    }
    const g = normalGradient(normalData, mu, sigma);
    expect(g.mu).toBeCloseTo(0, 9);
    expect(g.sigma).toBeCloseTo(0, 9);
    // The gradient matches finite differences away from the peak.
    const h = 1e-6;
    const at = normalGradient(normalData, 3, 1.2);
    expect(at.mu).toBeCloseTo(
      (normalLogLikelihood(normalData, 3 + h, 1.2) - normalLogLikelihood(normalData, 3 - h, 1.2)) / (2 * h), 4);
    expect(at.sigma).toBeCloseTo(
      (normalLogLikelihood(normalData, 3, 1.2 + h) - normalLogLikelihood(normalData, 3, 1.2 - h)) / (2 * h), 4);
    const info = normalInformation(sigma);
    expect(info.mu).toBeCloseTo(1 / sigma ** 2, 12);
    expect(info.sigma).toBeCloseTo(2 * info.mu, 12);
  });

  it('gradient ascent climbs to the maximum from anywhere on the map', () => {
    const target = normalMle(normalData);
    for (const start of [{ mu: 1, sigma: 5 }, { mu: 9, sigma: 0.4 }, { mu: 5, sigma: 2 }]) {
      let p = start;
      let last = normalLogLikelihood(normalData, p.mu, p.sigma);
      for (let i = 0; i < 300; i++) {
        p = climbStep(normalData, p.mu, p.sigma);
        const now = normalLogLikelihood(normalData, p.mu, p.sigma);
        expect(now).toBeGreaterThanOrEqual(last);
        last = now;
      }
      expect(p.mu).toBeCloseTo(target.mu, 5);
      expect(p.sigma).toBeCloseTo(target.sigma, 5);
    }
  });
});

import { describe, expect, it } from 'vitest';
import {
  TRUTHS, addNoise, argMin, bootstrapLogisticCurve, crossValidatePolynomial, crossValidateStepwise, cvByDegree,
  errorsByDegree, fitLogistic, fitPolynomial, fitRegression, foldLabels, forwardStepwise, logistic, logisticCurve,
  makeJunkWorld, pointwiseBand, polynomialMse, predictPolynomial, predictionMse, sampleCurve, stepwisePath,
  type Domain,
} from '@/lib/statistics/models';
import { CHALLENGER } from '@/lib/statistics/datasets';
import { fitLine } from '@/lib/statistics/describe';
import { mulberry32, normal } from '@/lib/statistics/random';

/** Standard error of a simulated proportion p over `reps` repetitions. */
const binomialSe = (p: number, reps: number) => Math.sqrt((p * (1 - p)) / reps);

const UNIT: Domain = [0, 1];

describe('least squares with several predictors', () => {
  it('reproduces fitLine for one predictor', () => {
    const rng = mulberry32(11);
    const xs = Array.from({ length: 25 }, () => normal(rng, 10, 3));
    const ys = xs.map((x) => normal(rng, 2 - 0.7 * x, 1.5));
    const line = fitLine(xs, ys);
    const fit = fitRegression([xs], ys);
    expect(fit.coefficients[0]).toBeCloseTo(line.intercept, 9);
    expect(fit.coefficients[1]).toBeCloseTo(line.slope, 9);
    expect(fit.standardErrors[0]).toBeCloseTo(line.interceptSe, 9);
    expect(fit.standardErrors[1]).toBeCloseTo(line.slopeSe, 9);
    expect(fit.sigma).toBeCloseTo(line.sigma, 9);
    expect(fit.rSquared).toBeCloseTo(line.rSquared, 9);
    expect(fit.t[1]).toBeCloseTo(line.t, 8);
    expect(fit.p[1]).toBeCloseTo(line.p, 9);
    fit.residuals.forEach((e, i) => expect(e).toBeCloseTo(line.residuals[i], 9));
  });

  it('solves a two-predictor example worked by hand, with R², adjusted R², AIC and BIC', () => {
    // The predictors are orthogonal with mean zero, so b₁ = Σx₁y/Σx₁² = 2/2, b₂ = Σx₂y/Σx₂² = 4/2 and
    // the intercept is ȳ = 2.1. Residuals are −0.1 four times and 0.4, so RSS = 0.2; TSS = 32.25 − 5·2.1² = 10.2.
    const x1 = [1, 0, -1, 0, 0];
    const x2 = [0, 1, 0, -1, 0];
    const y = [3, 4, 1, 0, 2.5];
    const fit = fitRegression([x1, x2], y);
    expect(fit.coefficients[0]).toBeCloseTo(2.1, 12);
    expect(fit.coefficients[1]).toBeCloseTo(1, 12);
    expect(fit.coefficients[2]).toBeCloseTo(2, 12);
    expect(fit.rss).toBeCloseTo(0.2, 12);
    expect(fit.tss).toBeCloseTo(10.2, 12);
    expect(fit.df).toBe(2);
    expect(fit.rSquared).toBeCloseTo(1 - 0.2 / 10.2, 12);
    // adjusted R² = 1 − (0.2/2)/(10.2/4)
    expect(fit.adjustedRSquared).toBeCloseTo(1 - 0.1 / 2.55, 12);
    // σ̂² = 0.1: se(b₁) = √(0.1/2), se(intercept) = √(0.1/5)
    expect(fit.standardErrors[1]).toBeCloseTo(Math.sqrt(0.05), 12);
    expect(fit.standardErrors[2]).toBeCloseTo(Math.sqrt(0.05), 12);
    expect(fit.standardErrors[0]).toBeCloseTo(Math.sqrt(0.02), 12);
    // ln L = −(5/2)(ln 2π + ln(0.2/5) + 1) = 0.952497; k = 3 coefficients + the variance = 4
    expect(fit.logLik).toBeCloseTo(0.952497, 5);
    expect(fit.aic).toBeCloseTo(8 - 2 * 0.952497, 5);
    expect(fit.bic).toBeCloseTo(4 * Math.log(5) - 2 * 0.952497, 5);
    // the interval is estimate ± t(0.975, 2 df)·se, and t(0.975, 2) = 4.3027
    expect(fit.intervals[1][1] - fit.coefficients[1]).toBeCloseTo(4.3027 * Math.sqrt(0.05), 3);
  });

  it('leaves residuals orthogonal to every column', () => {
    const world = makeJunkWorld(mulberry32(5), { junk: 6 });
    const fit = fitRegression(world.columns, world.y);
    expect(fit.residuals.reduce((a, e) => a + e, 0)).toBeCloseTo(0, 9);
    for (const column of world.columns) {
      expect(column.reduce((a, v, i) => a + v * fit.residuals[i], 0)).toBeCloseTo(0, 9);
    }
  });

  it('still returns a least-squares fit when one column duplicates another', () => {
    const world = makeJunkWorld(mulberry32(6), { junk: 2 });
    const clean = fitRegression(world.columns, world.y);
    const doubled = fitRegression([...world.columns, world.columns[1]], world.y);
    expect(doubled.rss).toBeCloseTo(clean.rss, 9);
    expect(doubled.coefficients[doubled.coefficients.length - 1]).toBe(0);
  });
});

describe('polynomial fits', () => {
  it('a polynomial of degree n − 1 interpolates, even at degree 15', () => {
    const data = sampleCurve(mulberry32(3), TRUTHS.sine.f, 16, 0.3);
    const fit = fitPolynomial(data.xs, data.ys, 15, UNIT);
    expect(fit.degree).toBe(15);
    data.xs.forEach((x, i) => expect(predictPolynomial(fit, x)).toBeCloseTo(data.ys[i], 5));
    // asking for more than n − 1 changes nothing
    expect(fitPolynomial(data.xs.slice(0, 6), data.ys.slice(0, 6), 15, UNIT).degree).toBe(5);
  });

  it('recovers an exact cubic and agrees with fitLine at degree 1', () => {
    const xs = [0, 0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1];
    const cubic = (x: number) => 1 - 2 * x + 3 * x * x - 4 * x * x * x;
    const fit = fitPolynomial(xs, xs.map(cubic), 3, UNIT);
    for (const x of [0.05, 0.33, 0.9]) expect(predictPolynomial(fit, x)).toBeCloseTo(cubic(x), 10);
    const data = sampleCurve(mulberry32(8), TRUTHS.line.f, 20, 0.3);
    const line = fitLine(data.xs, data.ys);
    const linear = fitPolynomial(data.xs, data.ys, 1, UNIT);
    expect(predictPolynomial(linear, 0.3)).toBeCloseTo(line.intercept + 0.3 * line.slope, 10);
  });

  it('training error never rises with the degree', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const rng = mulberry32(seed);
      const train = sampleCurve(rng, TRUTHS.sine.f, 20, 0.3);
      const test = sampleCurve(rng, TRUTHS.sine.f, 50, 0.3);
      const { training } = errorsByDegree(train, test, 15, UNIT);
      for (let d = 1; d <= 15; d++) expect(training[d]).toBeLessThanOrEqual(training[d - 1] + 1e-9);
    }
  });

  it('average test error is U-shaped, and 5-fold cross-validation finds the bottom of the U', () => {
    const reps = 200;
    const maxDegree = 15;
    const rng = mulberry32(2024);
    const avgTest = new Array<number>(maxDegree + 1).fill(0);
    const avgTrain = new Array<number>(maxDegree + 1).fill(0);
    let near = 0;
    for (let r = 0; r < reps; r++) {
      const train = sampleCurve(rng, TRUTHS.sine.f, 20, 0.3);
      const test = sampleCurve(rng, TRUTHS.sine.f, 200, 0.3);
      const { training, testing } = errorsByDegree(train, test, maxDegree, UNIT);
      // medians would also do; clip so that one wild degree-15 fit cannot dominate the mean
      testing.forEach((e, d) => (avgTest[d] += Math.min(e, 100) / reps));
      training.forEach((e, d) => (avgTrain[d] += e / reps));
      const cv = cvByDegree(train.xs, train.ys, maxDegree, foldLabels(20, 5, rng), UNIT);
      if (Math.abs(argMin(cv) - argMin(testing)) <= 2) near++;
    }
    const best = argMin(avgTest);
    expect(best).toBeGreaterThanOrEqual(3);
    expect(best).toBeLessThanOrEqual(5);
    // both arms of the U: too stiff and too flexible are each far worse than the best
    expect(avgTest[0]).toBeGreaterThan(3 * avgTest[best]);
    expect(avgTest[1]).toBeGreaterThan(2 * avgTest[best]);
    expect(avgTest[15]).toBeGreaterThan(3 * avgTest[best]);
    for (let d = best + 2; d <= 15; d++) expect(avgTest[d]).toBeGreaterThan(avgTest[best]);
    // the noise variance is 0.09: the best test error is a little above it, the training error at degree 15 far below
    expect(avgTest[best]).toBeGreaterThan(0.09);
    expect(avgTest[best]).toBeLessThan(0.16);
    expect(avgTrain[15]).toBeLessThan(0.03);
    // measured 0.86; four binomial standard errors (4 × 0.025) below that
    expect(near / reps).toBeGreaterThan(0.86 - 4 * binomialSe(0.86, reps));
  });

  it('cross-validation scores every point with a fit that did not see it', () => {
    const data = sampleCurve(mulberry32(9), TRUTHS.sine.f, 20, 0.3);
    const labels = foldLabels(20, 5, mulberry32(10));
    for (let fold = 0; fold < 5; fold++) expect(labels.filter((l) => l === fold)).toHaveLength(4);
    const cv = crossValidatePolynomial(data.xs, data.ys, 3, labels, UNIT);
    expect(cv.fits).toHaveLength(5);
    data.xs.forEach((x, i) => {
      const keep = data.xs.map((_, j) => j).filter((j) => labels[j] !== labels[i]);
      const fit = fitPolynomial(keep.map((j) => data.xs[j]), keep.map((j) => data.ys[j]), 3, UNIT);
      expect(cv.heldOutResiduals[i]).toBeCloseTo(data.ys[i] - predictPolynomial(fit, x), 10);
    });
    expect(cv.mse).toBeCloseTo(cv.heldOutResiduals.reduce((a, e) => a + e * e, 0) / 20, 12);
    expect(cv.mse).toBeCloseTo(cv.foldMse.reduce((a, e) => a + e, 0) / 5, 12);
    // held-out error is larger than the error of the same degree on its own training data
    expect(cv.mse).toBeGreaterThan(polynomialMse(fitPolynomial(data.xs, data.ys, 3, UNIT), data.xs, data.ys));
  });

  it('new noise at the same x values gives a different dataset from the same curve', () => {
    const xs = [0.1, 0.5, 0.9];
    expect(addNoise(mulberry32(1), TRUTHS.step.f, xs, 0)).toEqual(xs.map(TRUTHS.step.f));
    expect(addNoise(mulberry32(1), TRUTHS.step.f, xs, 0.2)).not.toEqual(addNoise(mulberry32(2), TRUTHS.step.f, xs, 0.2));
  });
});

describe('junk predictors', () => {
  it('R² never falls as junk is added and reaches 1 with n − 1 predictors', () => {
    const world = makeJunkWorld(mulberry32(42));
    expect(world.columns).toHaveLength(39);
    expect(world.y).toHaveLength(40);
    let previous = 0;
    for (let k = 0; k <= 39; k++) {
      const fit = fitRegression(world.columns.slice(0, k), world.y);
      expect(fit.rSquared).toBeGreaterThanOrEqual(previous - 1e-12);
      previous = fit.rSquared;
    }
    const full = fitRegression(world.columns, world.y);
    expect(full.rSquared).toBe(1);
    expect(full.df).toBe(0);
    expect(full.adjustedRSquared).toBeNaN();
    expect(full.aic).toBe(-Infinity);
    // a perfect fit of the sample, and useless on fresh data from the same world
    const honest = fitRegression(world.columns.slice(0, 2), world.y);
    const fresh = (k: number, fit: typeof full) => predictionMse(fit, world.freshColumns.slice(0, k), world.freshY);
    expect(fresh(39, full)).toBeGreaterThan(5 * fresh(2, honest));
    expect(fresh(2, honest)).toBeGreaterThan(0.9);
    expect(fresh(2, honest)).toBeLessThan(1.4);
  });

  it('the stepwise path agrees with refitting from scratch', () => {
    const world = makeJunkWorld(mulberry32(7), { effects: [], junk: 30 });
    const path = stepwisePath(world.columns, world.y, 5);
    expect(path).toHaveLength(5);
    path.forEach((step, s) => {
      const chosen = path.slice(0, s + 1).map((q) => q.column);
      const fit = fitRegression(chosen.map((j) => world.columns[j]), world.y);
      expect(step.rSquared).toBeCloseTo(fit.rSquared, 9);
      expect(step.p).toBeCloseTo(fit.p[s + 1], 9);
      // no other candidate would have entered with a smaller p-value
      const before = path.slice(0, s).map((q) => q.column);
      for (let j = 0; j < 30; j++) {
        if (chosen.includes(j)) continue;
        const other = fitRegression([...before, j].map((c) => world.columns[c]), world.y);
        expect(other.p[s + 1]).toBeGreaterThanOrEqual(step.p - 1e-12);
      }
    });
  });

  it('on pure noise, stepwise selection by p-value finds "effects"; judged by cross-validation it finds none', () => {
    const reps = 200;
    const rng = mulberry32(99);
    let byP = 0;
    let byCv = 0;
    let picked = 0;
    for (let r = 0; r < reps; r++) {
      const world = makeJunkWorld(rng, { effects: [], junk: 30, fresh: 0 });
      const chosen = forwardStepwise(world.columns, world.y, 0.05);
      if (chosen.length > 0) byP++;
      picked += chosen.length;
      if (crossValidateStepwise(world.columns, world.y, foldLabels(40, 5, rng)).bestSize > 0) byCv++;
    }
    // With 30 independent candidates each tested at 5%, the first step alone enters with probability
    // 1 − 0.95³⁰ ≈ 0.79.
    expect(Math.abs(byP / reps - (1 - 0.95 ** 30))).toBeLessThan(4 * binomialSe(0.79, reps));
    // measured: cross-validation keeps something in 22% of datasets, and nothing in the other 78%
    expect(byCv / reps).toBeLessThan(0.22 + 4 * binomialSe(0.22, reps));
    expect(picked / reps).toBeGreaterThan(1.3);
  });
});

describe('logistic regression', () => {
  const temperature = CHALLENGER.map((f) => f.temperature);
  const distress = CHALLENGER.map((f) => f.distress);

  it('reproduces the published fit to the 23 shuttle flights', () => {
    const fit = fitLogistic([temperature], distress);
    expect(fit.converged).toBe(true);
    expect(fit.separated).toBe(false);
    expect(Math.abs(fit.coefficients[0] - 15.043)).toBeLessThan(0.01);
    expect(Math.abs(fit.coefficients[1] + 0.2322)).toBeLessThan(0.0005);
    expect(Math.abs(fit.standardErrors[0] - 7.38)).toBeLessThan(0.02);
    expect(Math.abs(fit.standardErrors[1] - 0.108)).toBeLessThan(0.001);
    expect(logisticCurve(fit.coefficients, 70)).toBeCloseTo(0.23, 2);
    expect(logisticCurve(fit.coefficients, 53)).toBeCloseTo(0.94, 2);
    expect(logisticCurve(fit.coefficients, 31)).toBeGreaterThan(0.99);
    // null deviance 28.267 and residual deviance 20.315 (as printed by R's glm)
    expect(-2 * fit.nullLogLik).toBeCloseTo(28.267, 3);
    expect(-2 * fit.logLik).toBeCloseTo(20.315, 3);
    expect(fit.lrStatistic).toBeCloseTo(7.952, 3);
    expect(fit.lrP).toBeCloseTo(0.0048, 4);
    expect(fit.z[1]).toBeCloseTo(-2.145, 2);
    expect(fit.p[1]).toBeCloseTo(0.032, 3);
  });

  it('the log-likelihood increases at every iteration, starting from the flat curve', () => {
    const fit = fitLogistic([temperature], distress);
    expect(fit.path[0].coefficients).toEqual([0, 0]);
    expect(fit.path[0].logLik).toBeCloseTo(23 * Math.log(0.5), 12);
    expect(fit.path.length).toBeGreaterThan(3);
    for (let i = 1; i < fit.path.length - 1; i++) expect(fit.path[i].logLik).toBeGreaterThan(fit.path[i - 1].logLik);
    expect(fit.path[fit.path.length - 1].logLik).toBeGreaterThanOrEqual(fit.path[fit.path.length - 2].logLik);
    expect(fit.path[fit.path.length - 1].logLik).toBe(fit.logLik);
  });

  it('the score equations hold at the fit: observed and fitted totals agree', () => {
    const fit = fitLogistic([temperature], distress);
    const fitted = temperature.map((t) => logisticCurve(fit.coefficients, t));
    expect(fitted.reduce((a, v) => a + v, 0)).toBeCloseTo(7, 6);
    expect(fitted.reduce((a, v, i) => a + v * temperature[i], 0)).toBeCloseTo(
      temperature.reduce((a, t, i) => a + t * distress[i], 0),
      4,
    );
    expect(logistic(0)).toBe(0.5);
    expect(logistic(-800)).toBe(0);
    expect(logistic(800)).toBe(1);
  });

  it('flags perfectly separated data instead of reporting a finite slope', () => {
    const xs = [50, 55, 60, 65, 70, 75, 80];
    const fit = fitLogistic([xs], [1, 1, 1, 0, 0, 0, 0]);
    expect(fit.separated).toBe(true);
    expect(logisticCurve(fit.coefficients, 52)).toBeGreaterThan(0.99);
    expect(logisticCurve(fit.coefficients, 78)).toBeLessThan(0.01);
  });

  it('bootstrap curves are probabilities, and their band contains the fitted curve', () => {
    const grid = [31, 53, 60, 70, 81];
    const rng = mulberry32(1986);
    const curves = Array.from({ length: 400 }, () => bootstrapLogisticCurve(rng, temperature, distress, grid));
    for (const curve of curves) for (const v of curve) expect(v >= 0 && v <= 1).toBe(true);
    const band = pointwiseBand(curves, 0.95);
    const fit = fitLogistic([temperature], distress);
    grid.forEach((t, g) => {
      const here = logisticCurve(fit.coefficients, t);
      expect(band.lower[g]).toBeLessThanOrEqual(here);
      expect(band.upper[g]).toBeGreaterThanOrEqual(here);
    });
    // a toy check of the band itself
    const toy = pointwiseBand([[0], [1], [2], [3], [4]], 0.5);
    expect(toy.lower[0]).toBe(1);
    expect(toy.upper[0]).toBe(3);
  });
});

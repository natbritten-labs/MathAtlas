import { describe, expect, it } from 'vitest';
import {
  CHALLENGER_MEAN_TEMPERATURE, GRID_CELLS, LEAGUE_MEAN, autocorrelation, betaInterval, betaMean, betaPredictive,
  betaPrior, betaProbabilityAbove, betaUpdate, binomialVariance, challengerLogPosterior, challengerMle,
  credibleCoverage, distressProbability, effectiveSampleSize, empiricalBayes, expectedOptimalShrinkage, flatPrior,
  flatPriorIntervals, gridInterval, gridMean, gridPosterior, gridProbabilityAbove, gridTheta, jamesSteinShrinkage,
  judgeSeason, metropolisStep, normaliseDensity, oracleShrinkage, runMetropolis, shrink, simulateSeason, startChain,
  totalSquaredError, totalVariation, uncentredIntercept,
} from '@/lib/statistics/bayes';
import { CHALLENGER } from '@/lib/statistics/datasets';
import { correlation, mean, sd, variance } from '@/lib/statistics/describe';
import { fitLogistic } from '@/lib/statistics/models';
import { binomial, mulberry32, normal, randn } from '@/lib/statistics/random';

/** Standard error of a simulated proportion p over `reps` repetitions. */
const binomialSe = (p: number, reps: number) => Math.sqrt((p * (1 - p)) / reps);

describe('a proportion on a grid', () => {
  it('with a flat prior matches Beta(k + 1, n − k + 1) in mean, 95% interval and tail probability', () => {
    for (const [k, n] of [[0, 0], [3, 10], [7, 10], [13, 20], [130, 200], [0, 12], [900, 1500]] as const) {
      const posterior = gridPosterior(flatPrior(), k, n);
      const exact = { a: k + 1, b: n - k + 1 };
      const interval = gridInterval(posterior);
      const exactInterval = betaInterval(exact);
      // the grid has 400 cells, so anything finer than 1/400 would be asking too much of it
      expect(gridMean(posterior)).toBeCloseTo(betaMean(exact), 3);
      expect(interval.lo).toBeCloseTo(exactInterval.lo, 3);
      expect(interval.hi).toBeCloseTo(exactInterval.hi, 3);
      expect(gridProbabilityAbove(posterior, 0.5)).toBeCloseTo(betaProbabilityAbove(exact, 0.5), 3);
    }
  });

  it('with a beta prior matches the conjugate update Beta(a + k, b + n − k)', () => {
    const posterior = gridPosterior(betaPrior(20, 20), 31, 50);
    const exact = betaUpdate({ a: 20, b: 20 }, 31, 50);
    expect(exact).toEqual({ a: 51, b: 39 });
    expect(gridMean(posterior)).toBeCloseTo(51 / 90, 4);
    expect(gridInterval(posterior).lo).toBeCloseTo(betaInterval(exact).lo, 3);
    expect(gridInterval(posterior).hi).toBeCloseTo(betaInterval(exact).hi, 3);
  });

  it('densities average 1, and the posterior with no data is the prior', () => {
    const bumpy = normaliseDensity(Array.from({ length: GRID_CELLS }, (_, i) => 0.2 + Math.sin(i / 17) ** 2));
    expect(mean(bumpy)).toBeCloseTo(1, 12);
    const same = gridPosterior(bumpy, 0, 0);
    expect(totalVariation(same, bumpy)).toBeLessThan(1e-12);
    expect(mean(gridPosterior(bumpy, 40, 100))).toBeCloseTo(1, 12);
    // nothing to normalise: all-zero heights stay zero
    expect(Math.max(...normaliseDensity(new Float64Array(10)))).toBe(0);
  });

  it('posteriors from different strictly positive priors merge as the data grow', () => {
    const flat = flatPrior();
    const sceptic = betaPrior(20, 20);
    const drawn = normaliseDensity(Array.from({ length: GRID_CELLS }, (_, i) => 0.05 + Math.exp(-(((gridTheta(i) - 0.2) / 0.08) ** 2))));
    const theta = 0.65;
    let previous = [Infinity, Infinity];
    for (const n of [0, 20, 200, 2000, 20000]) {
      const k = Math.round(theta * n);
      const posteriors = [flat, sceptic, drawn].map((prior) => gridPosterior(prior, k, n));
      const distances = [totalVariation(posteriors[0], posteriors[1]), totalVariation(posteriors[0], posteriors[2])];
      expect(distances[0]).toBeLessThan(previous[0]);
      expect(distances[1]).toBeLessThan(previous[1]);
      previous = distances;
    }
    // by 20,000 observations the three analysts all but agree
    expect(previous[0]).toBeLessThan(0.05);
    expect(previous[1]).toBeLessThan(0.05);
  });

  it('a prior that is zero at the truth never puts probability there (Cromwell’s rule)', () => {
    // certain that θ < 0.5, when in fact θ = 0.65
    const dogmatic = normaliseDensity(Array.from({ length: GRID_CELLS }, (_, i) => (gridTheta(i) < 0.5 ? 1 : 0)));
    for (const n of [10, 100, 1000, 20000]) {
      const posterior = gridPosterior(dogmatic, Math.round(0.65 * n), n);
      expect(gridProbabilityAbove(posterior, 0.5)).toBe(0);
      expect(gridMean(posterior)).toBeLessThan(0.5);
      expect(mean(posterior)).toBeCloseTo(1, 9);
      // and it never comes to agree with an open-minded analyst
      if (n >= 100) expect(totalVariation(posterior, gridPosterior(flatPrior(), Math.round(0.65 * n), n))).toBeGreaterThan(0.99);
    }
    // the posterior piles up against the edge of what the prior allowed
    expect(gridMean(gridPosterior(dogmatic, 13000, 20000))).toBeGreaterThan(0.49);
  });
});

describe('beta–binomial', () => {
  it('the posterior predictive is a distribution whose single-trial case is the posterior mean', () => {
    const posterior = betaUpdate({ a: 1, b: 1 }, 7, 10);
    expect(betaPredictive(posterior, 1, 1)).toBeCloseTo(betaMean(posterior), 12);
    let total = 0;
    let expected = 0;
    for (let j = 0; j <= 12; j++) {
      total += betaPredictive(posterior, 12, j);
      expected += j * betaPredictive(posterior, 12, j);
    }
    expect(total).toBeCloseTo(1, 10);
    expect(expected).toBeCloseTo(12 * betaMean(posterior), 10);
    // Laplace's rule of succession: after n successes in n trials, the next is a success with probability (n + 1)/(n + 2)
    expect(betaPredictive(betaUpdate({ a: 1, b: 1 }, 9, 9), 1, 1)).toBeCloseTo(10 / 11, 12);
    expect(betaPredictive(posterior, 12, 13)).toBe(0);
  });

  it('the predictive agrees with simulation: draw θ from the posterior, then the data', () => {
    // Beta(3, 2) posterior, 5 further trials: P(exactly 4) = C(5,4)·B(7,3)/B(3,2) = 5·(1/252)/(1/12) = 0.238095
    expect(betaPredictive({ a: 3, b: 2 }, 5, 4)).toBeCloseTo(5 * 12 / 252, 10);
    const rng = mulberry32(5);
    const reps = 20000;
    let hits = 0;
    for (let r = 0; r < reps; r++) {
      // a Beta(3, 2) draw is the third smallest of four uniforms
      const theta = [rng(), rng(), rng(), rng()].sort((x, y) => x - y)[2];
      if (binomial(rng, 5, theta) === 4) hits++;
    }
    expect(Math.abs(hits / reps - 60 / 252)).toBeLessThan(4 * binomialSe(60 / 252, reps));
  });

  it('flat-prior credible intervals have frequentist coverage close to 95% at θ = 0.3, n = 50', () => {
    const exact = credibleCoverage(50, 0.3);
    expect(Math.abs(exact - 0.95)).toBeLessThan(0.02);
    const intervals = flatPriorIntervals(50);
    expect(intervals).toHaveLength(51);
    const rng = mulberry32(12);
    const reps = 4000;
    let hits = 0;
    for (let r = 0; r < reps; r++) {
      const { lo, hi } = intervals[binomial(rng, 50, 0.3)];
      if (lo <= 0.3 && 0.3 <= hi) hits++;
    }
    // within 2 points of 95%, and within 4 binomial standard errors (about 1.3 points) of the exact value
    expect(Math.abs(hits / reps - 0.95)).toBeLessThan(0.02);
    expect(Math.abs(hits / reps - exact)).toBeLessThan(4 * binomialSe(exact, reps));
  });
});

describe('random-walk Metropolis', () => {
  it('recovers the means, variances and correlation of a known two-dimensional normal', () => {
    const [mx, my, sx, sy, rho] = [1, -2, 2, 0.5, 0.6];
    const target = (x: number, y: number) => {
      const u = (x - mx) / sx;
      const v = (y - my) / sy;
      return -(u * u - 2 * rho * u * v + v * v) / (2 * (1 - rho * rho));
    };
    const steps = 60000;
    const chain = runMetropolis(target, [mx, my], [1.7 * sx, 1.7 * sy], steps, mulberry32(21));
    const { ess } = effectiveSampleSize(steps, autocorrelation(chain.xs, 200));
    expect(ess).toBeGreaterThan(2000);
    // a mean from `ess` effectively independent draws has standard error sd/√ess; allow 5 of them
    expect(Math.abs(mean(chain.xs) - mx)).toBeLessThan((5 * sx) / Math.sqrt(ess));
    expect(Math.abs(mean(chain.ys) - my)).toBeLessThan((5 * sy) / Math.sqrt(ess));
    // a variance estimate has relative standard error about √(2/ess) ≈ 3%; allow 12%
    expect(variance(chain.xs) / (sx * sx)).toBeGreaterThan(0.88);
    expect(variance(chain.xs) / (sx * sx)).toBeLessThan(1.12);
    expect(variance(chain.ys) / (sy * sy)).toBeGreaterThan(0.88);
    expect(variance(chain.ys) / (sy * sy)).toBeLessThan(1.12);
    expect(Math.abs(correlation(chain.xs, chain.ys) - rho)).toBeLessThan(0.05);
  });

  it('always accepts an uphill move and never moves when the proposal is rejected', () => {
    const target = (x: number, y: number) => -(x * x + y * y) / 2;
    const rng = mulberry32(2);
    const state = startChain(target, 3, 3);
    for (let i = 0; i < 2000; i++) {
      const before = { ...state };
      const move = metropolisStep(target, state, [1, 1], rng);
      expect(move.ratio).toBeCloseTo(Math.exp(target(move.toX, move.toY) - before.logp), 12);
      if (move.ratio >= 1) expect(move.accepted).toBe(true);
      if (move.accepted) expect([state.x, state.y]).toEqual([move.toX, move.toY]);
      else expect(state).toEqual(before);
      expect(state.logp).toBe(target(state.x, state.y));
    }
  });

  it('autocorrelation and effective sample size are right for an AR(1) series', () => {
    // x(t) = φ·x(t − 1) + noise has autocorrelation φ^lag and effective size n(1 − φ)/(1 + φ)
    const phi = 0.8;
    const rng = mulberry32(8);
    const n = 40000;
    const xs = new Float64Array(n);
    for (let i = 1; i < n; i++) xs[i] = phi * xs[i - 1] + randn(rng);
    const acf = autocorrelation(xs, 100);
    expect(acf[0]).toBe(1);
    expect(acf[1]).toBeCloseTo(phi, 1);
    expect(acf[3]).toBeCloseTo(phi ** 3, 1);
    const { ess, truncated } = effectiveSampleSize(n, acf);
    expect(truncated).toBe(false);
    expect(ess / (n / 9)).toBeGreaterThan(0.8);
    expect(ess / (n / 9)).toBeLessThan(1.25);
    // too few lags to see the correlation die away: flagged as an overestimate
    expect(effectiveSampleSize(n, acf.slice(0, 5)).truncated).toBe(true);
    // a window of the series can be analysed on its own
    expect(autocorrelation(xs, 5, 1000, 31000)[1]).toBeCloseTo(phi, 1);
    expect(autocorrelation([4, 4, 4, 4], 2)).toEqual([1, 1, 1]);
  });
});

describe('the Challenger posterior', () => {
  const mle = challengerMle();
  const scale = (step: number): [number, number] => [step * mle.cSe, step * mle.bSe];

  it('is centred at the mean temperature and has the published maximum likelihood fit', () => {
    expect(CHALLENGER_MEAN_TEMPERATURE).toBeCloseTo(1600 / 23, 12);
    expect(mle.a).toBeCloseTo(15.04, 2);
    expect(mle.b).toBeCloseTo(-0.232, 3);
    expect(mle.bSe).toBeCloseTo(0.108, 3);
    expect(uncentredIntercept(mle.c, mle.b)).toBe(mle.a);
    // centring changes the intercept and nothing else: same likelihood, same curve as the uncentred fit
    const raw = fitLogistic([CHALLENGER.map((f) => f.temperature)], CHALLENGER.map((f) => f.distress));
    expect(challengerLogPosterior(mle.c, mle.b)).toBeCloseTo(raw.logLik, 8);
    expect(raw.coefficients[0]).toBeCloseTo(mle.a, 6);
    expect(distressProbability(mle.c, mle.b, 31)).toBeGreaterThan(0.99);
    expect(distressProbability(mle.c, mle.b, 70)).toBeCloseTo(0.23, 2);
  });

  it('the chain’s highest point agrees with the MLE, and the slope is almost surely negative', () => {
    const steps = 40000;
    // start from a far corner, as the demo does, and discard the first 1,000 draws
    const chain = runMetropolis(challengerLogPosterior, [0.9, 0.2], scale(1.5), steps, mulberry32(1986));
    const top = challengerLogPosterior(mle.c, mle.b);
    let best = 0;
    for (let i = 1; i < steps; i++) if (chain.logps[i] > chain.logps[best]) best = i;
    // nothing beats the maximum, and the best point visited is close to it
    expect(chain.logps[best]).toBeLessThanOrEqual(top + 1e-9);
    expect(chain.logps[best]).toBeGreaterThan(top - 0.01);
    expect(Math.abs(chain.ys[best] - mle.b)).toBeLessThan(0.02);
    expect(Math.abs(uncentredIntercept(chain.xs[best], chain.ys[best]) - 15.04)).toBeLessThan(1.5);

    const bs = Array.from(chain.ys.subarray(1000));
    expect(bs.filter((b) => b < 0).length / bs.length).toBeGreaterThan(0.99);
    // the posterior is skewed towards steeper slopes: its mean is beyond the MLE and its sd exceeds the standard error
    expect(mean(bs)).toBeLessThan(mle.b - 0.02);
    expect(mean(bs)).toBeGreaterThan(-0.36);
    expect(sd(bs)).toBeGreaterThan(mle.bSe);
  });

  it('acceptance rate falls as the proposal step grows', () => {
    const rates = [0.05, 0.3, 1, 2.4, 6, 15].map(
      (step) => runMetropolis(challengerLogPosterior, [mle.c, mle.b], scale(step), 8000, mulberry32(4)).acceptanceRate,
    );
    for (let i = 1; i < rates.length; i++) expect(rates[i]).toBeLessThan(rates[i - 1]);
    expect(rates[0]).toBeGreaterThan(0.9);
    expect(rates[rates.length - 1]).toBeLessThan(0.05);
  });

  it('tiny and huge steps both give fewer effective draws than a moderate one', () => {
    const size = (step: number) => {
      const chain = runMetropolis(challengerLogPosterior, [mle.c, mle.b], scale(step), 20000, mulberry32(9));
      return effectiveSampleSize(20000, autocorrelation(chain.ys, 200)).ess;
    };
    const moderate = size(2);
    expect(size(0.05)).toBeLessThan(moderate / 4);
    expect(size(15)).toBeLessThan(moderate / 4);
  });
});

describe('shrinkage', () => {
  it('positive-part James–Stein never shrinks past the grand mean', () => {
    const rng = mulberry32(31);
    for (let r = 0; r < 500; r++) {
      const players = 2 + Math.floor(rng() * 40);
      const season = simulateSeason(rng, players, 45, 0.08 * rng());
      const centre = mean(season.observed);
      const s = jamesSteinShrinkage(season.observed, binomialVariance(centre, 45));
      expect(s).toBeGreaterThanOrEqual(0);
      expect(s).toBeLessThanOrEqual(1);
      if (players <= 3) expect(s).toBe(0);
      shrink(season.observed, s).forEach((estimate, i) => {
        const y = season.observed[i];
        expect(estimate).toBeGreaterThanOrEqual(Math.min(y, centre) - 1e-12);
        expect(estimate).toBeLessThanOrEqual(Math.max(y, centre) + 1e-12);
      });
    }
    // identical observations: everything is already at the grand mean
    expect(jamesSteinShrinkage([0.3, 0.3, 0.3, 0.3, 0.3], 0.004)).toBe(1);
    expect(shrink([0.2, 0.4], 0)).toEqual([0.2, 0.4]);
    shrink([0.2, 0.4], 1).forEach((estimate) => expect(estimate).toBeCloseTo(0.3, 12));
    expect(shrink([0.2, 0.4], 0.5, 0)).toEqual([0.1, 0.2]);
  });

  it('beats the individual averages over 2,000 simulated seasons of 20 players', () => {
    const rng = mulberry32(1970);
    const reps = 2000;
    const gains: number[] = [];
    let wins = 0;
    let raw = 0;
    for (let r = 0; r < reps; r++) {
      const result = judgeSeason(simulateSeason(rng, 20, 45, 0.045));
      gains.push(result.rawError - result.steinError);
      raw += result.rawError;
      if (result.steinError < result.rawError) wins++;
    }
    // the average gain is many standard errors above zero, and most of the raw error goes
    expect(mean(gains)).toBeGreaterThan((10 * sd(gains)) / Math.sqrt(reps));
    expect(mean(gains) / (raw / reps)).toBeGreaterThan(0.4);
    expect(wins / reps).toBeGreaterThan(0.95);
  });

  it('Stein’s theorem at its smallest: three normal means, shrunk towards a fixed point', () => {
    // normal observations with variance 1 about fixed true means, the setting of the theorem
    const truth = [0.4, -0.3, 0.6];
    const rng = mulberry32(1956);
    const reps = 2000;
    const gains: number[] = [];
    for (let r = 0; r < reps; r++) {
      const observed = truth.map((t) => normal(rng, t, 1));
      const s = jamesSteinShrinkage(observed, 1, 0);
      gains.push(totalSquaredError(observed, truth) - totalSquaredError(shrink(observed, s, 0), truth));
    }
    expect(mean(gains)).toBeGreaterThan((4 * sd(gains)) / Math.sqrt(reps));
    // towards the grand mean a degree of freedom is lost: no shrinkage at k = 3, a gain again at k = 4
    expect(jamesSteinShrinkage([1.2, -0.4, 0.3], 1)).toBe(0);
    const four = [0.4, -0.3, 0.6, 0.1];
    const gains4: number[] = [];
    for (let r = 0; r < reps; r++) {
      const observed = four.map((t) => normal(rng, t, 1));
      const s = jamesSteinShrinkage(observed, 1);
      gains4.push(totalSquaredError(observed, four) - totalSquaredError(shrink(observed, s), four));
    }
    expect(mean(gains4)).toBeGreaterThan((4 * sd(gains4)) / Math.sqrt(reps));
  });

  it('the closed-form oracle shrinkage is the minimum of the error curve', () => {
    const rng = mulberry32(77);
    const grid = Array.from({ length: 1001 }, (_, i) => -0.5 + i / 500);
    for (let r = 0; r < 20; r++) {
      const season = simulateSeason(rng, 20, 45, 0.045);
      const errors = grid.map((s) => totalSquaredError(shrink(season.observed, s), season.truth));
      let best = 0;
      errors.forEach((e, i) => {
        if (e < errors[best]) best = i;
      });
      const oracle = oracleShrinkage(season.observed, season.truth);
      if (oracle > -0.5 && oracle < 1.5) expect(Math.abs(grid[best] - oracle)).toBeLessThanOrEqual(0.002 + 1e-9);
    }
  });

  it('averaged over seasons, the error curve bottoms out at variance/(variance + spread²)', () => {
    const [players, atBats, spread, reps] = [20, 45, 0.045, 2000];
    const rng = mulberry32(1975);
    const grid = Array.from({ length: 101 }, (_, i) => i / 100);
    const totals = new Float64Array(grid.length);
    for (let r = 0; r < reps; r++) {
      const season = simulateSeason(rng, players, atBats, spread);
      grid.forEach((s, i) => (totals[i] += totalSquaredError(shrink(season.observed, s), season.truth)));
    }
    let best = 0;
    totals.forEach((e, i) => {
      if (e < totals[best]) best = i;
    });
    // E[θ(1 − θ)] = μ(1 − μ) − spread² for abilities with mean μ
    const noise = (LEAGUE_MEAN * (1 - LEAGUE_MEAN) - spread * spread) / atBats;
    const theory = expectedOptimalShrinkage(noise, spread * spread);
    expect(theory).toBeCloseTo(0.68, 2);
    expect(Math.abs(grid[best] - theory)).toBeLessThan(0.03);
    expect(expectedOptimalShrinkage(0, 0)).toBe(1);
  });

  it('empirical Bayes recovers the spread of true abilities from the observed averages alone', () => {
    const season = simulateSeason(mulberry32(6), 4000, 45, 0.045);
    const fit = empiricalBayes(season.observed, binomialVariance(mean(season.observed), 45));
    expect(fit.spread).toBeGreaterThan(0.039);
    expect(fit.spread).toBeLessThan(0.051);
    expect(fit.shrinkage).toBeCloseTo(expectedOptimalShrinkage(binomialVariance(LEAGUE_MEAN, 45), 0.045 ** 2), 1);
    // with many players, James–Stein and empirical Bayes are the same recipe
    expect(jamesSteinShrinkage(season.observed, binomialVariance(mean(season.observed), 45))).toBeCloseTo(fit.shrinkage, 2);
    // no real differences between players: the estimated spread is small and shrinkage nearly complete
    const equal = simulateSeason(mulberry32(7), 4000, 45, 0);
    expect(empiricalBayes(equal.observed, binomialVariance(mean(equal.observed), 45)).shrinkage).toBeGreaterThan(0.93);
    expect(empiricalBayes([0.3], 0.004).shrinkage).toBe(0);
  });

  it('judging a season adds up the same errors as doing it by hand', () => {
    const season = simulateSeason(mulberry32(44), 20, 45, 0.045);
    const result = judgeSeason(season);
    const centre = mean(season.observed);
    expect(result.rawError).toBeCloseTo(totalSquaredError(season.observed, season.truth), 12);
    expect(result.pooledError).toBeCloseTo(totalSquaredError(season.truth.map(() => centre), season.truth), 12);
    expect(result.steinError).toBeCloseTo(totalSquaredError(shrink(season.observed, result.shrinkage), season.truth), 12);
    const best = season.truth.indexOf(Math.max(...season.truth));
    expect(result.bestRaw).toBeCloseTo((season.observed[best] - season.truth[best]) ** 2, 12);
    expect(season.truth.every((t) => t >= 0.05 && t <= 0.6)).toBe(true);
    expect(season.observed.every((y) => Number.isInteger(Math.round(y * 45 * 1e6) / 1e6))).toBe(true);
  });
});

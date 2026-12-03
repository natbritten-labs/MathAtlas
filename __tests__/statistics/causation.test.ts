import { describe, expect, it } from 'vitest';
import {
  BERKELEY_STRATA,
  TRIAL,
  applicationShares,
  blendShares,
  coinFlip,
  confoundingBias,
  differenceInMeans,
  drawPatients,
  expectedSeverityGap,
  fitAmong,
  impliedCovariance,
  isAcyclic,
  isReversal,
  observationalTwin,
  partialSlope,
  pooledCell,
  populationSlopes,
  rate,
  runStudyPair,
  selectRange,
  selfSelect,
  simpleSlope,
  simulateDiagram,
  standardisedRate,
  strataFavouring,
  totalEffect,
  trialOutcomes,
  vectorChain,
  type Diagram,
  type Stratum,
} from '@/lib/statistics/causation';
import { correlation, mean, quantile, sd, variance } from '@/lib/statistics/describe';
import { mulberry32 } from '@/lib/statistics/random';

describe('Berkeley admissions, 1973', () => {
  const men = pooledCell(BERKELEY_STRATA, 'first');
  const women = pooledCell(BERKELEY_STRATA, 'second');

  it('pooled rates favour men by 14 points', () => {
    expect(men).toEqual({ successes: 1198, total: 2691 });
    expect(women).toEqual({ successes: 557, total: 1835 });
    expect(rate(men)).toBeCloseTo(0.445, 3);
    expect(rate(women)).toBeCloseTo(0.304, 3);
    expect(100 * (rate(men) - rate(women))).toBeCloseTo(14.2, 1);
  });

  it('women are ahead in departments A, B, D and F', () => {
    const lead = strataFavouring(BERKELEY_STRATA);
    expect(lead.second).toEqual(['A', 'B', 'D', 'F']);
    expect(lead.first).toEqual(['C', 'E']);
    expect(lead.tied).toEqual([]);
    const a = BERKELEY_STRATA[0];
    expect(rate(a.second)).toBeCloseTo(0.824, 3);
    expect(rate(a.first)).toBeCloseTo(0.621, 3);
    // Not a reversal in every department, so not the strict form of the paradox.
    expect(isReversal(BERKELEY_STRATA)).toBe(false);
  });

  it('men applied mostly to A and B, women mostly to C to F', () => {
    const m = applicationShares(BERKELEY_STRATA, 'first');
    const w = applicationShares(BERKELEY_STRATA, 'second');
    expect(m[0] + m[1]).toBeCloseTo(1385 / 2691, 12);
    expect(m[0] + m[1]).toBeGreaterThan(0.5);
    expect(w[0] + w[1]).toBeLessThan(0.08);
    expect(m.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 12);
    // A and B admitted over 60% of all their applicants; C to F about a third or less.
    const overall = BERKELEY_STRATA.map((s) => (s.first.successes + s.second.successes) / (s.first.total + s.second.total));
    expect(Math.min(overall[0], overall[1])).toBeGreaterThan(0.6);
    expect(Math.max(...overall.slice(2))).toBeLessThan(0.36);
    expect(overall[5]).toBeLessThan(0.07);
  });

  it('standardising reverses the gap in both directions', () => {
    const menMix = applicationShares(BERKELEY_STRATA, 'first');
    const womenMix = applicationShares(BERKELEY_STRATA, 'second');
    // With their own mix, each group gets its pooled rate back.
    expect(standardisedRate(BERKELEY_STRATA, 'first', menMix)).toBeCloseTo(rate(men), 12);
    expect(standardisedRate(BERKELEY_STRATA, 'second', womenMix)).toBeCloseTo(rate(women), 12);
    // Women's departmental rates on the men's application mix: 51.6%, above the men's 44.5%.
    const womenAsMen = standardisedRate(BERKELEY_STRATA, 'second', menMix);
    expect(womenAsMen).toBeCloseTo(0.5162, 3);
    expect(womenAsMen).toBeGreaterThan(rate(men));
    // Men's rates on the women's mix: 30.2%, a shade below the women's 30.4%.
    const menAsWomen = standardisedRate(BERKELEY_STRATA, 'first', womenMix);
    expect(menAsWomen).toBeCloseTo(0.3025, 3);
    expect(menAsWomen).toBeLessThan(rate(women));
    // Half-way between the two mixes is half-way between the two rates.
    const half = standardisedRate(BERKELEY_STRATA, 'second', blendShares(womenMix, menMix, 0.5));
    expect(half).toBeCloseTo((rate(women) + womenAsMen) / 2, 12);
  });

  it('vector chains end at (applicants, admitted) and follow the mix', () => {
    const chain = vectorChain(BERKELEY_STRATA, 'second');
    expect(chain).toHaveLength(7);
    expect(chain[1]).toEqual([108, 89]);
    expect(chain[6]).toEqual([1835, 557]);
    const moved = vectorChain(BERKELEY_STRATA, 'second', applicationShares(BERKELEY_STRATA, 'first'));
    expect(moved[6][0]).toBeCloseTo(1835, 9);
    expect(moved[6][1] / moved[6][0]).toBeCloseTo(0.5162, 3);
  });

  it('recognises a full reversal in a two-by-two-by-two table', () => {
    const table: Stratum[] = [
      { name: 'easy', first: { successes: 18, total: 20 }, second: { successes: 64, total: 80 } },
      { name: 'hard', first: { successes: 24, total: 80 }, second: { successes: 4, total: 20 } },
    ];
    expect(isReversal(table)).toBe(true);
    expect(rate(pooledCell(table, 'first'))).toBeCloseTo(0.42, 12);
    expect(rate(pooledCell(table, 'second'))).toBeCloseTo(0.68, 12);
    // Give both groups the same mix and the reversal is impossible.
    const even: Stratum[] = table.map((s) => ({
      ...s,
      first: { successes: rate(s.first) * 50, total: 50 },
      second: { successes: rate(s.second) * 50, total: 50 },
    }));
    expect(isReversal(even)).toBe(false);
  });
});

const NONE: Diagram = { xy: 0, zx: 0, zy: 0, xz: 0, yz: 0 };
const CONFOUNDER: Diagram = { ...NONE, zx: 0.9, zy: 0.9 };
const CONFOUNDED_EFFECT: Diagram = { ...NONE, zx: 0.9, zy: 0.9, xy: 0.4 };
const MEDIATOR: Diagram = { ...NONE, xz: 0.9, zy: 0.8 };
const COLLIDER: Diagram = { ...NONE, xz: 1, yz: 1 };

describe('three-variable causal diagrams', () => {
  it('rejects contradictory arrows and cycles', () => {
    expect(isAcyclic(CONFOUNDER)).toBe(true);
    expect(isAcyclic({ ...NONE, zx: 1, xz: 1 })).toBe(false);
    expect(isAcyclic({ ...NONE, zy: 1, yz: 1 })).toBe(false);
    expect(isAcyclic({ ...NONE, xy: 1, yz: 1, zx: 1 })).toBe(false);
    expect(isAcyclic({ ...NONE, yz: 1, zx: 1 })).toBe(true);
  });

  it('closed-form slopes for the three junctions', () => {
    // Fork: Cov(X, Y) = ab, Var(X) = 1 + a².
    const fork = populationSlopes(CONFOUNDER);
    expect(fork.raw).toBeCloseTo(0.81 / 1.81, 12);
    expect(fork.adjusted).toBeCloseTo(0, 12);
    expect(totalEffect(CONFOUNDER)).toBe(0);
    // Chain: the raw slope is the product of the two arrows; adjusting removes it.
    const chain = populationSlopes(MEDIATOR);
    expect(chain.raw).toBeCloseTo(0.72, 12);
    expect(chain.adjusted).toBeCloseTo(0, 12);
    expect(totalEffect(MEDIATOR)).toBeCloseTo(0.72, 12);
    // Collider: nothing to find, until Z enters the regression: −ab / (1 + b²).
    const collider = populationSlopes(COLLIDER);
    expect(collider.raw).toBeCloseTo(0, 12);
    expect(collider.correlation).toBeCloseTo(0, 12);
    expect(collider.adjusted).toBeCloseTo(-0.5, 12);
    expect(totalEffect(COLLIDER)).toBe(0);
    // A confounded real effect: adjustment returns exactly the arrow X → Y.
    const both = populationSlopes(CONFOUNDED_EFFECT);
    expect(both.adjusted).toBeCloseTo(0.4, 12);
    expect(both.raw).toBeCloseTo(0.4 + 0.81 / 1.81, 12);
    expect(impliedCovariance(CONFOUNDED_EFFECT)[2][2]).toBe(1);
  });

  it('simulated slopes match the covariance algebra', () => {
    const n = 40000;
    // The slope's standard error is at most about 1.6 / (1 × √40000) = 0.008; allow four of them.
    const tolerance = 0.032;
    [CONFOUNDER, CONFOUNDED_EFFECT, MEDIATOR, COLLIDER].forEach((diagram, i) => {
      const sample = simulateDiagram(mulberry32(100 + i), diagram, n);
      const theory = populationSlopes(diagram);
      expect(Math.abs(simpleSlope(sample.x, sample.y) - theory.raw)).toBeLessThan(tolerance);
      expect(Math.abs(partialSlope(sample.x, sample.y, sample.z) - theory.adjusted)).toBeLessThan(tolerance);
      expect(Math.abs(variance(sample.x) - impliedCovariance(diagram)[0][0])).toBeLessThan(0.08);
    });
  });

  it('adjustment recovers the direct effect under confounding', () => {
    const sample = simulateDiagram(mulberry32(7), CONFOUNDED_EFFECT, 40000);
    expect(simpleSlope(sample.x, sample.y)).toBeGreaterThan(0.8);
    expect(Math.abs(partialSlope(sample.x, sample.y, sample.z) - 0.4)).toBeLessThan(0.03);
  });

  it('adjusting for a mediator removes a real total effect', () => {
    const sample = simulateDiagram(mulberry32(8), MEDIATOR, 40000);
    expect(Math.abs(simpleSlope(sample.x, sample.y) - totalEffect(MEDIATOR))).toBeLessThan(0.03);
    expect(Math.abs(partialSlope(sample.x, sample.y, sample.z))).toBeLessThan(0.03);
  });

  it('selecting on a collider makes independent causes negatively correlated', () => {
    const sample = simulateDiagram(mulberry32(9), COLLIDER, 40000);
    // Standard error of a correlation near zero is 1/√n = 0.005.
    expect(Math.abs(correlation(sample.x, sample.y))).toBeLessThan(0.02);
    const cut = quantile(sample.z, 0.7);
    const kept = selectRange(sample.z, cut, Infinity);
    expect(kept.length).toBeGreaterThan(11800);
    expect(kept.length).toBeLessThan(12200);
    const fit = fitAmong(sample.x, sample.y, kept);
    expect(fit.n).toBe(kept.length);
    expect(fit.r).toBeLessThan(-0.2);
    expect(fit.slope).toBeLessThan(-0.2);
    // Selecting on Z in a fork does the opposite: it removes the association.
    const fork = simulateDiagram(mulberry32(10), CONFOUNDER, 40000);
    const band = fitAmong(fork.x, fork.y, selectRange(fork.z, -0.1, 0.1));
    expect(Math.abs(band.r)).toBeLessThan(0.06);
    expect(fitAmong(fork.x, fork.y, [0, 1]).slope).toBeNaN();
  });

  it('a twin diagram with no third variable gives the same X–Y distribution', () => {
    const twin = observationalTwin(CONFOUNDER);
    expect(twin.zx).toBe(0);
    expect(twin.zy).toBe(0);
    const a = impliedCovariance(CONFOUNDER);
    const b = impliedCovariance(twin);
    expect(b[0][0]).toBeCloseTo(a[0][0], 12);
    expect(b[0][1]).toBeCloseTo(a[0][1], 12);
    expect(b[1][1]).toBeCloseTo(a[1][1], 12);
    expect(populationSlopes(twin).raw).toBeCloseTo(populationSlopes(CONFOUNDER).raw, 12);
    // Same data, opposite answers to "what happens to Y if we change X?"
    expect(totalEffect(CONFOUNDER)).toBe(0);
    expect(totalEffect(twin)).toBeCloseTo(0.81 / 1.81, 12);
  });
});

describe('self-selected treatment against a coin flip', () => {
  const settings = { n: 200, effect: 5, selection: 1, proxyNoise: 1 };

  it('closed-form bias has the wrong sign at the default settings', () => {
    // ρ = 1/√2, severity gap 2ρ√(2/π) = 1.128, bias −11.28: a drug worth +5 looks like −6.3.
    expect(expectedSeverityGap(1)).toBeCloseTo(2 / Math.sqrt(Math.PI), 12);
    const bias = confoundingBias(1, 'none', 1);
    expect(bias).toBeCloseTo(-TRIAL.severityCost * 1.1284, 3);
    expect(settings.effect + bias).toBeLessThan(0);
    expect(confoundingBias(0, 'none', 1)).toBeCloseTo(0, 12);
    expect(confoundingBias(1, 'severity', 1)).toBe(0);
    // A perfect proxy is as good as severity itself; a noisy one removes part of the bias.
    expect(confoundingBias(1, 'proxy', 0)).toBeCloseTo(0, 12);
    const partial = confoundingBias(1, 'proxy', 1);
    expect(partial).toBeLessThan(0);
    expect(partial).toBeGreaterThan(bias);
    expect(confoundingBias(1, 'proxy', 50)).toBeCloseTo(bias, 1);
  });

  it('one very large observational study lands on the closed forms', () => {
    const n = 200000;
    const rng = mulberry32(31);
    const patients = drawPatients(rng, n, 1);
    const treated = selfSelect(rng, patients.severity, 1);
    const y = trialOutcomes(patients, treated, 5);
    expect(Math.abs(mean(treated) - 0.5)).toBeLessThan(0.005);
    // Standard errors here are about √(4 × 200 / n) = 0.063; allow four.
    const tolerance = 0.25;
    expect(Math.abs(differenceInMeans(patients.severity, treated) - expectedSeverityGap(1))).toBeLessThan(0.02);
    expect(Math.abs(differenceInMeans(y, treated) - (5 + confoundingBias(1, 'none', 1)))).toBeLessThan(tolerance);
    expect(Math.abs(partialSlope(treated, y, patients.severity) - 5)).toBeLessThan(tolerance);
    expect(Math.abs(partialSlope(treated, y, patients.proxy) - (5 + confoundingBias(1, 'proxy', 1)))).toBeLessThan(tolerance);
  });

  it('over 2,000 replications the coin is unbiased and self-selection is not', () => {
    const rng = mulberry32(2024);
    const reps = 2000;
    const randomised: number[] = [];
    const naive: number[] = [];
    const adjusted: number[] = [];
    const proxy: number[] = [];
    const gaps: number[] = [];
    for (let i = 0; i < reps; i++) {
      const pair = runStudyPair(rng, settings);
      randomised.push(pair.randomised);
      naive.push(pair.observational.none);
      adjusted.push(pair.observational.severity);
      proxy.push(pair.observational.proxy);
      gaps.push(pair.randomisedGap);
    }
    const se = (xs: number[]) => sd(xs) / Math.sqrt(reps);
    // Randomised: the mean of the estimates is within two standard errors of the truth.
    expect(Math.abs(mean(randomised) - settings.effect)).toBeLessThan(2 * se(randomised));
    expect(Math.abs(mean(gaps))).toBeLessThan(2 * se(gaps));
    // Its spread is the textbook √(4(severityCost² + noise²)/n) = 2.
    expect(sd(randomised)).toBeGreaterThan(1.85);
    expect(sd(randomised)).toBeLessThan(2.15);
    // Observational, unadjusted: tightly clustered around the wrong value.
    expect(Math.abs(mean(naive) - (settings.effect + confoundingBias(1, 'none', 1)))).toBeLessThan(4 * se(naive));
    expect(mean(naive)).toBeLessThan(0);
    expect(sd(naive)).toBeLessThan(sd(randomised));
    // Adjusting for the true severity removes the bias; a noisy proxy removes part of it.
    expect(Math.abs(mean(adjusted) - settings.effect)).toBeLessThan(3 * se(adjusted));
    const proxyBias = mean(proxy) - settings.effect;
    expect(Math.abs(proxyBias - confoundingBias(1, 'proxy', 1))).toBeLessThan(0.3);
    expect(proxyBias).toBeLessThan(-3);
    expect(proxyBias).toBeGreaterThan(mean(naive) - settings.effect + 3);
  });

  it('a fair coin splits the patients evenly', () => {
    const flips = coinFlip(mulberry32(5), 10000);
    // Binomial standard error 0.005.
    expect(Math.abs(mean(flips) - 0.5)).toBeLessThan(0.015);
  });
});

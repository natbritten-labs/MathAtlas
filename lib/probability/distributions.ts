/**
 * The named distributions of the module, each with its probability function, cumulative
 * distribution, mean, variance and a sampler. The numerical special functions come from the
 * Statistics module's library; this file only arranges them into families with parameters a
 * reader can change.
 */

import { binomialCdf, binomialPmf, normalCdf, normalPdf, poissonCdf, poissonPmf } from '@/lib/statistics/distributions';
import { binomial, exponential, geometric, poisson, randn, type Rng } from './random';

export type FamilyId = 'bernoulli' | 'binomial' | 'geometric' | 'poisson' | 'uniform' | 'exponential' | 'normal';

export interface Params {
  n: number;
  p: number;
  lambda: number;
  a: number;
  b: number;
  mu: number;
  sigma: number;
}

export const DEFAULT_PARAMS: Params = { n: 20, p: 0.3, lambda: 4, a: 0, b: 1, mu: 0, sigma: 1 };

export interface ParamSpec {
  key: keyof Params;
  label: string;
  min: number;
  max: number;
  step: number;
}

export interface Family {
  id: FamilyId;
  name: string;
  discrete: boolean;
  params: readonly ParamSpec[];
  /** Probability of exactly x (discrete) or density at x (continuous). */
  f: (x: number, q: Params) => number;
  /** P(X ≤ x). */
  cdf: (x: number, q: Params) => number;
  mean: (q: Params) => number;
  variance: (q: Params) => number;
  sample: (rng: Rng, q: Params) => number;
  /** A range that holds all but a sliver of the probability, for plotting. */
  range: (q: Params) => [number, number];
  /** The formula of f, as text. */
  formula: string;
}

const P_SPEC: ParamSpec = { key: 'p', label: 'Success probability p', min: 0.01, max: 0.99, step: 0.01 };

function geometricPmf(k: number, p: number): number {
  return Number.isInteger(k) && k >= 1 ? p * Math.pow(1 - p, k - 1) : 0;
}

export const FAMILIES: readonly Family[] = [
  {
    id: 'bernoulli',
    name: 'Bernoulli',
    discrete: true,
    params: [P_SPEC],
    f: (x, q) => (x === 1 ? q.p : x === 0 ? 1 - q.p : 0),
    cdf: (x, q) => (x < 0 ? 0 : x < 1 ? 1 - q.p : 1),
    mean: (q) => q.p,
    variance: (q) => q.p * (1 - q.p),
    sample: (rng, q) => (rng() < q.p ? 1 : 0),
    range: () => [0, 1],
    formula: 'P(X = 1) = p, P(X = 0) = 1 − p',
  },
  {
    id: 'binomial',
    name: 'Binomial',
    discrete: true,
    params: [{ key: 'n', label: 'Trials n', min: 1, max: 200, step: 1 }, P_SPEC],
    f: (x, q) => binomialPmf(x, q.n, q.p),
    cdf: (x, q) => binomialCdf(x, q.n, q.p),
    mean: (q) => q.n * q.p,
    variance: (q) => q.n * q.p * (1 - q.p),
    sample: (rng, q) => binomial(rng, q.n, q.p),
    range: (q) => [0, q.n],
    formula: 'P(X = k) = C(n, k) pᵏ (1 − p)ⁿ⁻ᵏ',
  },
  {
    id: 'geometric',
    name: 'Geometric',
    discrete: true,
    params: [P_SPEC],
    f: (x, q) => geometricPmf(x, q.p),
    cdf: (x, q) => (x < 1 ? 0 : 1 - Math.pow(1 - q.p, Math.floor(x))),
    mean: (q) => 1 / q.p,
    variance: (q) => (1 - q.p) / (q.p * q.p),
    sample: (rng, q) => geometric(rng, q.p),
    range: (q) => [1, Math.max(4, Math.ceil(Math.log(0.002) / Math.log(1 - q.p)))],
    formula: 'P(X = k) = (1 − p)ᵏ⁻¹ p, k = 1, 2, 3, …',
  },
  {
    id: 'poisson',
    name: 'Poisson',
    discrete: true,
    params: [{ key: 'lambda', label: 'Rate λ', min: 0.1, max: 60, step: 0.1 }],
    f: (x, q) => poissonPmf(x, q.lambda),
    cdf: (x, q) => poissonCdf(x, q.lambda),
    mean: (q) => q.lambda,
    variance: (q) => q.lambda,
    sample: (rng, q) => poisson(rng, q.lambda),
    range: (q) => [0, Math.max(5, Math.ceil(q.lambda + 5 * Math.sqrt(q.lambda) + 2))],
    formula: 'P(X = k) = e^−λ λᵏ / k!',
  },
  {
    id: 'uniform',
    name: 'Uniform',
    discrete: false,
    params: [
      { key: 'a', label: 'Left end a', min: -5, max: 4.5, step: 0.5 },
      { key: 'b', label: 'Right end b', min: -4.5, max: 5, step: 0.5 },
    ],
    f: (x, q) => (x >= q.a && x <= q.b && q.b > q.a ? 1 / (q.b - q.a) : 0),
    cdf: (x, q) => (x <= q.a ? 0 : x >= q.b ? 1 : (x - q.a) / (q.b - q.a)),
    mean: (q) => (q.a + q.b) / 2,
    variance: (q) => (q.b - q.a) ** 2 / 12,
    sample: (rng, q) => q.a + (q.b - q.a) * rng(),
    range: (q) => [q.a - 0.25 * (q.b - q.a), q.b + 0.25 * (q.b - q.a)],
    formula: 'f(x) = 1/(b − a) on [a, b]',
  },
  {
    id: 'exponential',
    name: 'Exponential',
    discrete: false,
    params: [{ key: 'lambda', label: 'Rate λ', min: 0.1, max: 5, step: 0.1 }],
    f: (x, q) => (x < 0 ? 0 : q.lambda * Math.exp(-q.lambda * x)),
    cdf: (x, q) => (x < 0 ? 0 : 1 - Math.exp(-q.lambda * x)),
    mean: (q) => 1 / q.lambda,
    variance: (q) => 1 / (q.lambda * q.lambda),
    sample: (rng, q) => exponential(rng, q.lambda),
    range: (q) => [0, 6 / q.lambda],
    formula: 'f(x) = λ e^−λx for x ≥ 0',
  },
  {
    id: 'normal',
    name: 'Normal',
    discrete: false,
    params: [
      { key: 'mu', label: 'Mean μ', min: -5, max: 5, step: 0.1 },
      { key: 'sigma', label: 'Standard deviation σ', min: 0.2, max: 4, step: 0.1 },
    ],
    f: (x, q) => normalPdf(x, q.mu, q.sigma),
    cdf: (x, q) => normalCdf(x, q.mu, q.sigma),
    mean: (q) => q.mu,
    variance: (q) => q.sigma * q.sigma,
    sample: (rng, q) => q.mu + q.sigma * randn(rng),
    range: (q) => [q.mu - 4 * q.sigma, q.mu + 4 * q.sigma],
    formula: 'f(x) = e^(−(x − μ)²/2σ²) / (σ√(2π))',
  },
];

export function getFamily(id: FamilyId): Family {
  return FAMILIES.find((f) => f.id === id) ?? FAMILIES[0];
}

/** Clamp parameters into a family's ranges and repair a uniform with b ≤ a. */
export function validParams(family: Family, q: Params): Params {
  const out = { ...q };
  for (const s of family.params) {
    const v = Number.isFinite(out[s.key]) ? out[s.key] : DEFAULT_PARAMS[s.key];
    out[s.key] = Math.min(s.max, Math.max(s.min, v));
  }
  if (family.id === 'binomial') out.n = Math.round(out.n);
  if (family.id === 'uniform' && out.b <= out.a) {
    if (out.a + 0.5 <= 5) out.b = out.a + 0.5;
    else out.a = out.b - 0.5;
  }
  return out;
}

/**
 * Total variation distance between Binomial(n, λ/n) and Poisson(λ): half the summed absolute
 * difference of the two probability functions.
 */
export function binomialPoissonDistance(n: number, lambda: number): number {
  const p = lambda / n;
  let sum = 0;
  let poissonMass = 0;
  for (let k = 0; k <= n; k++) {
    const pk = poissonPmf(k, lambda);
    poissonMass += pk;
    sum += Math.abs(binomialPmf(k, n, p) - pk);
  }
  return 0.5 * (sum + Math.max(0, 1 - poissonMass));
}

/** Le Cam's bound on that distance: at most n p² = λ²/n. */
export function leCamBound(n: number, lambda: number): number {
  return (lambda * lambda) / n;
}

/**
 * The largest gap between the Binomial(n, p) cumulative distribution and its normal
 * approximation, over the integers 0..n, with or without the continuity correction.
 */
export function normalApproximationError(n: number, p: number, continuity: boolean): number {
  const mu = n * p;
  const sd = Math.sqrt(n * p * (1 - p));
  let worst = 0;
  for (let k = 0; k <= n; k++) {
    const approx = normalCdf(k + (continuity ? 0.5 : 0), mu, sd);
    worst = Math.max(worst, Math.abs(binomialCdf(k, n, p) - approx));
  }
  return worst;
}

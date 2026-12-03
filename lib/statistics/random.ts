/**
 * Seeded randomness for the Statistics module.
 *
 * Every simulation is driven by an explicit generator so that a demo shows
 * the same thing on every visit until the reader asks for a new seed, and so
 * that tests are repeatable.
 */

import { mulberry32, randn, randInt, sampleBeta, shuffle, type Rng } from '@/lib/rl/random';

export { mulberry32, randn, randInt, sampleBeta, shuffle };
export type { Rng };

/** A Gamma(shape, 1) draw (Marsaglia and Tsang's method; boosted for shape < 1). */
function sampleGamma(rng: Rng, shape: number): number {
  if (shape < 1) {
    const u = rng() || 1e-12;
    return sampleGamma(rng, shape + 1) * Math.pow(u, 1 / shape);
  }
  const d = shape - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  for (;;) {
    let x = 0;
    let v = 0;
    do {
      x = randn(rng);
      v = 1 + c * x;
    } while (v <= 0);
    v = v * v * v;
    const u = rng();
    if (u < 1 - 0.0331 * x * x * x * x) return d * v;
    if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
  }
}

/** A normal draw with the given mean and standard deviation. */
export function normal(rng: Rng, mean = 0, sd = 1): number {
  return mean + sd * randn(rng);
}

/** An exponential draw with the given mean. */
export function exponential(rng: Rng, mean = 1): number {
  return -mean * Math.log(1 - rng());
}

/** A uniform draw on [lo, hi). */
export function uniform(rng: Rng, lo = 0, hi = 1): number {
  return lo + (hi - lo) * rng();
}

/** Number of successes in n independent trials with success probability p. */
export function binomial(rng: Rng, n: number, p: number): number {
  if (n > 60 && n * p > 12 && n * (1 - p) > 12) {
    // Count the uniforms falling below p in batches via the beta–binomial split
    // (exact): the k-th smallest of n uniforms is Beta(k, n + 1 − k).
    const k = Math.floor((n + 1) / 2);
    const x = sampleBeta(rng, k, n + 1 - k);
    return x >= p
      ? binomial(rng, k - 1, p / x)
      : k + binomial(rng, n - k, (p - x) / (1 - x));
  }
  let count = 0;
  for (let i = 0; i < n; i++) if (rng() < p) count++;
  return count;
}

/** A Poisson draw with the given mean. */
export function poisson(rng: Rng, mean: number): number {
  if (mean > 30) {
    // Split through a gamma variate (exact): the m-th arrival time is Gamma(m).
    const m = Math.floor(mean * 0.875);
    const x = sampleGamma(rng, m);
    return x < mean ? m + poisson(rng, mean - x) : binomial(rng, m - 1, mean / x);
  }
  const limit = Math.exp(-mean);
  let k = 0;
  let product = rng();
  while (product > limit) {
    k++;
    product *= rng();
  }
  return k;
}

/** A chi-squared draw with k degrees of freedom. */
export function chiSquared(rng: Rng, k: number): number {
  return 2 * sampleGamma(rng, k / 2);
}

/** A Student t draw with k degrees of freedom. */
export function studentT(rng: Rng, k: number): number {
  return randn(rng) / Math.sqrt(chiSquared(rng, k) / k);
}

/** n values drawn with replacement from `values` (a bootstrap resample). */
export function resample<T>(rng: Rng, values: readonly T[], n = values.length): T[] {
  const out = new Array<T>(n);
  for (let i = 0; i < n; i++) out[i] = values[randInt(rng, values.length)];
  return out;
}

/** k distinct values drawn without replacement from `values`. */
export function sampleWithoutReplacement<T>(rng: Rng, values: readonly T[], k: number): T[] {
  const pool = values.slice();
  const n = Math.min(k, pool.length);
  for (let i = 0; i < n; i++) {
    const j = i + randInt(rng, pool.length - i);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, n);
}

/** A pair of normals with unit variances and correlation rho. */
export function correlatedNormals(rng: Rng, rho: number): [number, number] {
  const x = randn(rng);
  const y = rho * x + Math.sqrt(1 - rho * rho) * randn(rng);
  return [x, y];
}

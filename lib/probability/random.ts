/**
 * Seeded randomness for the Probability demos. Every simulation takes an explicit generator, so
 * a demo shows the same run on every visit until the reader asks for new random numbers, the
 * server and the browser agree, and the tests are repeatable.
 */

import { mulberry32, randInt, randn, shuffle, type Rng } from '@/lib/rl/random';
import { binomial, poisson } from '@/lib/statistics/random';

export { mulberry32, randInt, randn, shuffle, binomial, poisson };
export type { Rng };

/** An exponential waiting time with the given rate (mean 1/rate). */
export function exponential(rng: Rng, rate = 1): number {
  return -Math.log(1 - rng()) / rate;
}

/** A standard Cauchy draw: the tangent of a uniform angle. It has no mean. */
export function cauchy(rng: Rng): number {
  return Math.tan(Math.PI * (rng() - 0.5));
}

/** A Pareto draw with tail index alpha and minimum xm: P(X > x) = (xm/x)^alpha. */
export function pareto(rng: Rng, alpha: number, xm = 1): number {
  return xm / Math.pow(1 - rng(), 1 / alpha);
}

/** The number of trials up to and including the first success, success probability p. */
export function geometric(rng: Rng, p: number): number {
  if (p >= 1) return 1;
  if (p <= 0) return Infinity;
  return Math.max(1, Math.ceil(Math.log(1 - rng()) / Math.log(1 - p)));
}

/** Index drawn with probability proportional to the (non-negative) weights. */
export function pick(rng: Rng, weights: readonly number[]): number {
  let total = 0;
  for (const w of weights) total += Math.max(0, w);
  let r = rng() * total;
  for (let i = 0; i < weights.length; i++) {
    r -= Math.max(0, weights[i]);
    if (r < 0) return i;
  }
  // Rounding can leave r at 0: fall back to the last index that has weight.
  for (let i = weights.length - 1; i >= 0; i--) if (weights[i] > 0) return i;
  return weights.length - 1;
}

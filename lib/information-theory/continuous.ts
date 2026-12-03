/**
 * Continuous distributions and differential entropy.
 *
 * Differential entropy of a continuous random variable X with density f:
 *   h(X) = -∫ f(x) log f(x) dx
 *
 * Unlike discrete entropy this can be negative and is not invariant under
 * change of units. The maximum-entropy principle says: among all densities
 * satisfying a given set of constraints, the one that maximizes h is the
 * "least biased" choice. Three canonical examples:
 *
 *   - bounded support [a, b]                  → uniform
 *   - positive support with fixed mean μ      → exponential with rate 1/μ
 *   - real line with fixed mean μ, variance σ²→ Gaussian N(μ, σ²)
 *
 * All log conversions are funneled through the EntropyUnit helpers in
 * `entropy.ts` so units stay consistent with the discrete demos.
 */

import { unitBase, type EntropyUnit } from './entropy';

// ---------- Probability density functions ----------

export function uniformPdf(x: number, a: number, b: number): number {
  if (b <= a) return 0;
  return x >= a && x <= b ? 1 / (b - a) : 0;
}

export function exponentialPdf(x: number, rate: number): number {
  if (rate <= 0 || x < 0) return 0;
  return rate * Math.exp(-rate * x);
}

export function gaussianPdf(x: number, mu: number, sigma: number): number {
  if (sigma <= 0) return 0;
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

export function laplacePdf(x: number, mu: number, b: number): number {
  if (b <= 0) return 0;
  return Math.exp(-Math.abs(x - mu) / b) / (2 * b);
}

export function cauchyPdf(x: number, x0: number, gamma: number): number {
  if (gamma <= 0) return 0;
  const z = (x - x0) / gamma;
  return 1 / (Math.PI * gamma * (1 + z * z));
}

// ---------- Closed-form differential entropies ----------
//
// All formulas are derived in nats and converted to the requested base
// via division by ln(b). This matches the convention in `entropy.ts`.

export function uniformEntropy(
  a: number,
  b: number,
  unit: EntropyUnit = 'bits'
): number {
  if (b <= a) return -Infinity;
  return Math.log(b - a) / Math.log(unitBase(unit));
}

export function exponentialEntropy(
  rate: number,
  unit: EntropyUnit = 'bits'
): number {
  if (rate <= 0) return -Infinity;
  // h = 1 - ln(rate)   nats
  return (1 - Math.log(rate)) / Math.log(unitBase(unit));
}

export function gaussianEntropy(
  sigma: number,
  unit: EntropyUnit = 'bits'
): number {
  if (sigma <= 0) return -Infinity;
  // h = (1/2) ln(2 π e σ²)   nats
  return (
    (0.5 * Math.log(2 * Math.PI * Math.E * sigma * sigma)) /
    Math.log(unitBase(unit))
  );
}

export function laplaceEntropy(b: number, unit: EntropyUnit = 'bits'): number {
  if (b <= 0) return -Infinity;
  // h = 1 + ln(2 b)   nats
  return (1 + Math.log(2 * b)) / Math.log(unitBase(unit));
}

export function cauchyEntropy(
  gamma: number,
  unit: EntropyUnit = 'bits'
): number {
  if (gamma <= 0) return -Infinity;
  // h = ln(4 π γ)   nats
  return Math.log(4 * Math.PI * gamma) / Math.log(unitBase(unit));
}

// ---------- Numerical integrator ----------

/**
 * Composite Simpson's rule on a fixed grid. Used as a sanity check for
 * the closed-form entropies and as a fallback for densities without a
 * convenient analytical formula. `steps` must be even; if it's not, we
 * silently bump it up by one.
 */
function simpson(
  f: (x: number) => number,
  a: number,
  b: number,
  steps = 1024
): number {
  if (b === a) return 0;
  let n = Math.max(2, steps);
  if (n % 2 !== 0) n += 1;
  const h = (b - a) / n;
  let sum = f(a) + f(b);
  for (let i = 1; i < n; i++) {
    const x = a + i * h;
    sum += (i % 2 === 0 ? 2 : 4) * f(x);
  }
  return (sum * h) / 3;
}

/**
 * Numerical differential entropy h(X) = -∫ f log f dx by Simpson's rule.
 * Caller chooses [a, b] to cover essentially all the mass; the integrand
 * f log f vanishes at the tails so a wide-enough window is fine.
 */
export function differentialEntropyNumeric(
  pdf: (x: number) => number,
  a: number,
  b: number,
  unit: EntropyUnit = 'bits',
  steps = 2048
): number {
  const lnB = Math.log(unitBase(unit));
  const integrand = (x: number) => {
    const p = pdf(x);
    if (p <= 0) return 0;
    return -p * Math.log(p);
  };
  return simpson(integrand, a, b, steps) / lnB;
}

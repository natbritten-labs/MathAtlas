/**
 * The Cohn–Elkies linear programming bound, made interactive.
 *
 * The theorem (Cohn and Elkies, 2003). Suppose f : R^n -> R is a radial
 * function, not identically zero, with
 *
 *   (1) f(x) <= 0 whenever |x| >= r,
 *   (2) its Fourier transform satisfies f-hat(y) >= 0 everywhere,
 *   (3) f(0) > 0 and f-hat(0) > 0.
 *
 * Then no packing of spheres of radius r/2 in R^n can have density greater
 * than vol(B_{r/2}) · f(0) / f-hat(0).
 *
 * A single function, satisfying two sign conditions, certifies that every
 * packing in the entire dimension is worse than a number. Finding the best
 * such function is a linear program — hence the name — and in dimensions 8 and
 * 24 Viazovska and collaborators found functions that hit the true optimum
 * exactly, which is how those dimensions were solved.
 *
 * ---
 *
 * To make this something a reader can actually manipulate, we need a family of
 * functions whose Fourier transforms are known exactly. Laguerre functions are
 * the natural choice: with alpha = n/2 - 1, the function
 *
 *   L_k^alpha(2*pi*|x|^2) * exp(-pi*|x|^2)
 *
 * is an eigenfunction of the n-dimensional Fourier transform with eigenvalue
 * (-1)^k. So a combination with coefficients c_k transforms into the same
 * combination with coefficients (-1)^k c_k — no numerical integration
 * anywhere, and the two sign conditions become directly checkable.
 *
 * This is the real machinery, restricted to a finite-dimensional slice of it.
 */

import { unitBallVolume } from './highdim';

/**
 * Generalised Laguerre polynomial L_k^alpha(x), by the standard recurrence.
 */
export function laguerre(k: number, alpha: number, x: number): number {
  if (k === 0) return 1;
  let previous = 1;
  let current = 1 + alpha - x;
  for (let i = 1; i < k; i++) {
    const next = ((2 * i + 1 + alpha - x) * current - (i + alpha) * previous) / (i + 1);
    previous = current;
    current = next;
  }
  return current;
}

/**
 * Evaluate f(radius) for coefficients c_k in the Laguerre basis.
 */
export function evaluateF(coefficients: number[], dimension: number, radius: number): number {
  const alpha = dimension / 2 - 1;
  const t = 2 * Math.PI * radius * radius;
  const envelope = Math.exp(-Math.PI * radius * radius);
  let sum = 0;
  for (let k = 0; k < coefficients.length; k++) {
    if (coefficients[k] === 0) continue;
    sum += coefficients[k] * laguerre(k, alpha, t);
  }
  return sum * envelope;
}

/**
 * Evaluate f-hat(radius). Same basis, with the sign of every odd term flipped,
 * because the eigenvalue of the k-th Laguerre function is (-1)^k.
 */
export function evaluateFHat(coefficients: number[], dimension: number, radius: number): number {
  const flipped = coefficients.map((c, k) => (k % 2 === 0 ? c : -c));
  return evaluateF(flipped, dimension, radius);
}

interface LPCheck {
  /** The radius beyond which f stays non-positive, or null if it never does. */
  r: number | null;
  /** True when f(x) <= 0 for every sampled |x| >= r. */
  fConditionHolds: boolean;
  /** True when f-hat >= 0 at every sampled radius. */
  fHatConditionHolds: boolean;
  /** The worst violation of f-hat >= 0, for pointing at on a chart. */
  worstFHat: { radius: number; value: number } | null;
  /** The certified density bound, or null when the conditions fail. */
  bound: number | null;
  f0: number;
  fHat0: number;
}

/** How far out the sign conditions are sampled, in units of radius. */
const SAMPLE_MAX_RADIUS = 5;
const SAMPLE_COUNT = 1400;

/**
 * Check the two sign conditions numerically and compute the bound.
 *
 * The conditions are checked on a fine grid rather than proved. Beyond
 * SAMPLE_MAX_RADIUS the Gaussian envelope dominates any polynomial, so the
 * sign there is fixed by the highest-order term, which we check separately.
 * This is a demonstration of the mechanism, not a verifier — a real
 * application of the bound needs a proof that the inequalities hold
 * everywhere, and supplying that proof is exactly the hard part of the
 * dimension 8 and 24 results.
 */
export function checkLP(coefficients: number[], dimension: number): LPCheck {
  const f0 = evaluateF(coefficients, dimension, 0);
  const fHat0 = evaluateFHat(coefficients, dimension, 0);

  const step = SAMPLE_MAX_RADIUS / SAMPLE_COUNT;

  // Where does f last cross zero going upward? Everything beyond must be <= 0.
  let lastPositive = -1;
  for (let i = 1; i <= SAMPLE_COUNT; i++) {
    const radius = i * step;
    if (evaluateF(coefficients, dimension, radius) > 0) lastPositive = radius;
  }

  // Refine that crossing by bisection. The bound scales like r^n, so at
  // dimension 24 a single grid step of slop in r moves the answer by several
  // percent — far too coarse to compare functions against each other.
  if (lastPositive > 0) {
    let low = lastPositive;
    let high = lastPositive + step;
    for (let i = 0; i < 60; i++) {
      const mid = (low + high) / 2;
      if (evaluateF(coefficients, dimension, mid) > 0) low = mid;
      else high = mid;
    }
    lastPositive = high;
  }

  // The tail sign: the leading Laguerre term controls large radii.
  const leadingIndex = (() => {
    for (let k = coefficients.length - 1; k >= 0; k--) {
      if (coefficients[k] !== 0) return k;
    }
    return -1;
  })();
  // L_k^alpha(t) ~ (-t)^k / k! for large t, so the tail sign of f is the sign
  // of c_k * (-1)^k.
  const tailSign =
    leadingIndex < 0 ? 0 : Math.sign(coefficients[leadingIndex] * (leadingIndex % 2 === 0 ? 1 : -1));

  const r = lastPositive > 0 ? lastPositive : null;
  const fConditionHolds = r !== null && r < SAMPLE_MAX_RADIUS && tailSign <= 0;

  // f-hat must be non-negative everywhere.
  let fHatConditionHolds = true;
  let worstFHat: { radius: number; value: number } | null = null;
  for (let i = 0; i <= SAMPLE_COUNT; i++) {
    const radius = i * step;
    const value = evaluateFHat(coefficients, dimension, radius);
    if (value < 0) {
      fHatConditionHolds = false;
      if (worstFHat === null || value < worstFHat.value) {
        worstFHat = { radius, value };
      }
    }
  }

  const valid =
    fConditionHolds && fHatConditionHolds && f0 > 0 && fHat0 > 0 && r !== null;

  return {
    r,
    fConditionHolds,
    fHatConditionHolds,
    worstFHat,
    f0,
    fHat0,
    // Spheres have radius r/2, and the bound is their volume times f(0)/f-hat(0).
    bound: valid ? unitBallVolume(dimension) * Math.pow(r / 2, dimension) * (f0 / fHat0) : null,
  };
}

/**
 * Which coefficient vectors can possibly satisfy both sign conditions.
 *
 * For large t, L_k^alpha(t) behaves like (-t)^k / k!, so the tail sign of f is
 * the sign of c_k·(-1)^k for the highest nonzero index k, and the tail sign of
 * f-hat — whose coefficients are (-1)^k c_k — is the sign of c_k.
 *
 * Condition (1) wants the first to be non-positive and condition (2) wants the
 * second non-negative. If k is even those demand c_k <= 0 and c_k >= 0 at
 * once, so the leading index must be **odd**. Anything else fails before a
 * single number is tuned, which is worth knowing before hunting for
 * coefficients that do not exist.
 */
export function hasViableLeadingTerm(coefficients: number[]): boolean {
  for (let k = coefficients.length - 1; k >= 0; k--) {
    if (coefficients[k] !== 0) return k % 2 === 1 && coefficients[k] > 0;
  }
  return false;
}

/**
 * The best two-term function, c = [1, 2/(n+4)].
 *
 * With c0 = 1 and c1 = beta/(n/2), f vanishes at 2*pi*r^2 = (n/2)(1+beta)/beta
 * and the ratio f(0)/f-hat(0) is (1+beta)/(1-beta), so the certified bound is
 *
 *   V_n · (n(1+beta) / (16·pi·beta))^(n/2) · (1+beta)/(1-beta).
 *
 * Differentiating its logarithm collapses to (n/2)(1 − beta) = 2·beta, giving
 * beta = n/(n+4) and hence c1 = 2/(n+4).
 */
export function optimalTwoTermCoefficients(dimension: number): number[] {
  return [1, 2 / (dimension + 4)];
}

/**
 * A valid starting point for the interactive demo.
 */
export function defaultCoefficients(dimension: number): number[] {
  const [c0, c1] = optimalTwoTermCoefficients(dimension);
  return [c0, c1, 0, 0, 0];
}

/**
 * How much worse this two-term bound is than the truth, where the truth is
 * known. It is within 10% in the plane and off by a factor of about 20 in
 * dimension 24 — the gap that better functions have to close, and a measure of
 * how much work Viazovska's construction is really doing.
 */
export function twoTermBound(dimension: number): number | null {
  return checkLP(optimalTwoTermCoefficients(dimension), dimension).bound;
}

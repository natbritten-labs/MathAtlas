/**
 * L(E, s) near s = 1: the Euler product, the fast series for L(E, 1) and
 * L′(E, 1), and the Taylor coefficients at s = 1.
 *
 * Write c = 2π/√N for a curve of conductor N and F(u) = Σ a(n) e^(−cnu). The
 * theta relation F(1/u) = w u² F(u) (modularity) folds the Mellin transform
 * of F onto u ≥ 1:
 *
 *   Λ(s) = N^(s/2) (2π)^(−s) Γ(s) L(E, s) = ∫₁^∞ F(u) (u^s + w u^(2−s)) du/u.
 *
 * At s = 1 the bracket is u(1 + w), so for w = +1
 *   Λ(1) = 2 Σ a(n) ∫₁^∞ e^(−cnu) du = 2 Σ a(n) e^(−cn)/(cn),
 * and multiplying by the gamma factor G(1) = c gives
 *   L(E, 1) = 2 Σ (a(n)/n) e^(−2πn/√N).
 * For w = −1, Λ(1) = 0 and the derivative of the bracket is 2u log u, so
 *   Λ′(1) = 2 Σ a(n) ∫₁^∞ log u · e^(−cnu) du = 2 Σ a(n) E₁(cn)/(cn)
 * (integrate by parts), and since Λ(1) = 0, L′(E, 1) = G(1) Λ′(1):
 *   L′(E, 1) = 2 Σ (a(n)/n) E₁(2πn/√N).
 * The terms shrink like e^(−2πn/√N), so about √N terms give each digit's worth.
 *
 * Taylor coefficients. Langlands' `leadingTaylorCoefficient(data, k)` returns
 * G(1) · Λ⁽ᵏ⁾(1)/k!, which equals L⁽ᵏ⁾(E, 1)/k! only when the lower
 * derivatives of Λ vanish: L = Λ · G and the product rule mixes in the
 * derivatives of G(s) = (2π/√N)^s / Γ(s). For example for a rank-0 curve it
 * returns 0 at k = 1 (Λ′(1) = 0 by symmetry) while L′(E, 1) is not 0.
 * `taylorAtOne` does the product properly: it takes λⱼ = Λ⁽ʲ⁾(1)/j! from that
 * integral and the exact Taylor series of G at 1,
 *   log G(1 + h) = log c + (log c + γ) h − Σ_{k≥2} (−1)ᵏ ζ(k) hᵏ / k,
 * from the series of log Γ(1 + h), and convolves them.
 */

import { leadingTaylorCoefficient, type LData } from '@/lib/langlands/lfunction';

const EULER_GAMMA = 0.57721566490153286;

/** ζ(2) … ζ(10). */
const ZETA = [
  0, 0, 1.6449340668482264, 1.2020569031595943, 1.0823232337111382, 1.0369277551433699, 1.0173430619844491,
  1.0083492773819228, 1.0040773561979443, 1.0020083928260822, 1.0009945751278181,
];

/**
 * The exponential integral E₁(x) = ∫ₓ^∞ e^(−t)/t dt for x > 0: the power
 * series −γ − ln x − Σ (−x)ᵏ/(k·k!) up to x = 1, and the continued fraction
 * e^(−x)/(x + 1 − 1²/(x + 3 − 2²/(x + 5 − …))) beyond (modified Lentz). Returns
 * NaN for x ≤ 0, where it is not defined.
 */
export function expIntegralE1(x: number): number {
  if (!(x > 0)) return NaN;
  if (x <= 1) {
    let sum = 0;
    let term = 1;
    for (let k = 1; k < 60; k++) {
      term *= -x / k;
      const add = term / k;
      sum += add;
      if (Math.abs(add) < 1e-17 * Math.abs(sum)) break;
    }
    return -EULER_GAMMA - Math.log(x) - sum;
  }
  const tiny = 1e-300;
  let b = x + 1;
  let c = 1 / tiny;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i < 500; i++) {
    const an = -i * i;
    b += 2;
    d = 1 / (an * d + b);
    c = b + an / c;
    const del = c * d;
    h *= del;
    if (Math.abs(del - 1) < 1e-16) break;
  }
  return h * Math.exp(-x);
}

/** Number of terms after which the fast series' terms are below e^(−40) of the first. */
export function fastSeriesLength(conductor: number): number {
  return Math.ceil((40 * Math.sqrt(conductor)) / (2 * Math.PI));
}

export interface SeriesRun {
  /** terms[i] is the term for n = i + 1. */
  terms: number[];
  /** partial[i] is the sum of the first i + 1 terms. */
  partial: number[];
}

function runSeries(a: ArrayLike<number>, conductor: number, weight: (x: number) => number): SeriesRun {
  const c = (2 * Math.PI) / Math.sqrt(conductor);
  const count = Math.min(a.length - 1, fastSeriesLength(conductor));
  const terms: number[] = [];
  const partial: number[] = [];
  let sum = 0;
  for (let n = 1; n <= count; n++) {
    const t = (2 * a[n] * weight(c * n)) / n;
    sum += t;
    terms.push(t);
    partial.push(sum);
  }
  return { terms, partial };
}

/**
 * L(E, 1) = 2 Σ (a(n)/n) e^(−2πn/√N), valid when the root number is +1, term by
 * term. `a` holds a(0 … M) (a(0) unused); it should reach fastSeriesLength(N).
 */
export function fastSeriesL1(a: ArrayLike<number>, conductor: number): SeriesRun {
  return runSeries(a, conductor, (x) => Math.exp(-x));
}

/** L′(E, 1) = 2 Σ (a(n)/n) E₁(2πn/√N), valid when the root number is −1, term by term. */
export function fastSeriesLprime1(a: ArrayLike<number>, conductor: number): SeriesRun {
  return runSeries(a, conductor, expIntegralE1);
}

/**
 * Taylor coefficients at s = 1 of G(s) = (2π/√N)^s / Γ(s), the factor with
 * L(E, s) = G(s) Λ(s), for k = 0 … kMax (kMax ≤ 10).
 */
export function gammaFactorTaylor(conductor: number, kMax: number): number[] {
  const ell = Math.log((2 * Math.PI) / Math.sqrt(conductor));
  const b = [0, ell + EULER_GAMMA];
  for (let k = 2; k <= kMax; k++) b.push(-((k % 2 === 0 ? 1 : -1) * ZETA[k]) / k);
  // exp of the power series Σ b_k h^k: e_n = (1/n) Σ_{k=1}^n k b_k e_{n−k}.
  const e = [1];
  for (let n = 1; n <= kMax; n++) {
    let s = 0;
    for (let k = 1; k <= n; k++) s += k * b[k] * e[n - k];
    e.push(s / n);
  }
  const g0 = Math.exp(ell);
  return e.map((v) => v * g0);
}

/**
 * The Taylor coefficients L⁽ᵏ⁾(E, 1)/k! for k = 0 … kMax (kMax ≤ 10), valid for
 * every k, not only up to the order of vanishing (see the header).
 */
export function taylorAtOne(data: LData, kMax: number): number[] {
  const g = gammaFactorTaylor(data.conductor, kMax);
  const lambda: number[] = [];
  for (let j = 0; j <= kMax; j++) lambda.push(leadingTaylorCoefficient(data, j) / g[0]);
  const out: number[] = [];
  for (let k = 0; k <= kMax; k++) {
    let s = 0;
    for (let j = 0; j <= k; j++) s += lambda[j] * g[k - j];
    out.push(s);
  }
  return out;
}

/** The index of the first coefficient above `tolerance` in size: the order of vanishing found numerically (or the length if none is). */
export function firstNonZero(coefficients: number[], tolerance = 1e-10): number {
  const i = coefficients.findIndex((c) => Math.abs(c) > tolerance);
  return i < 0 ? coefficients.length : i;
}

/** The Euler factor L_p(E, s) at a real s: (1 − a_p p⁻ˢ + p¹⁻²ˢ)⁻¹ at a good prime, (1 − a_p p⁻ˢ)⁻¹ at a bad one (p | N). */
export function eulerFactor(ap: number, p: number, s: number, conductor: number): number {
  const ps = Math.pow(p, -s);
  const good = conductor % p !== 0;
  return 1 / (1 - ap * ps + (good ? p * ps * ps : 0));
}

/**
 * The truncated Euler product ∏_{p in primes} L_p(E, s) for real s, with a_p read
 * from a(p) in `a`. It converges absolutely for s > 3/2 (Hasse: |a_p| ≤ 2√p).
 */
export function eulerProductPartial(a: ArrayLike<number>, primes: readonly number[], s: number, conductor: number): number {
  let product = 1;
  for (const p of primes) product *= eulerFactor(a[p], p, s, conductor);
  return product;
}

/** Digits of agreement between an approximation and a reference: −log₁₀ of the relative error, clamped to [0, 16]. */
export function digitsCorrect(approx: number, exact: number): number {
  if (!Number.isFinite(approx) || !Number.isFinite(exact)) return 0;
  const scale = Math.max(Math.abs(exact), 1e-300);
  const err = Math.abs(approx - exact) / scale;
  if (err === 0) return 16;
  return Math.max(0, Math.min(16, -Math.log10(err)));
}

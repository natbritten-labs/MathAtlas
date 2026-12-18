/**
 * Two mechanisms behind non-uniqueness, small enough to compute exactly.
 *
 * - Oscillations make stress. If w = √(2R) cos(λx) then w² = R + R cos(2λx): as λ grows, w² tends
 *   weakly to R while w itself does not shrink. Convex integration (Nash, De Lellis–Székelyhidi,
 *   Isett, Buckmaster–Vicol) builds wild solutions by cancelling an error term R this way, stage
 *   after stage, at ever higher frequencies. Here the error that is left, R cos(2λx), is measured
 *   in the negative Sobolev norm H⁻¹, where it is about ‖R‖/(2λ).
 * - Leaving a state that should be stable. y′ = 2√|y| with y(0) = 0 has the solution y = 0 and,
 *   for every c ≥ 0, the solution that waits until c and then follows (t − c)². Uniqueness fails
 *   because the right side is not Lipschitz at 0. The non-uniqueness theorems for Navier–Stokes find
 *   the same branching in a scaled picture, where an unstable self-similar solution lets a second
 *   solution peel away from the first.
 */
import { fft } from './fft';

const TAU = 2 * Math.PI;

/** The H⁻¹ norm (Σ |ĝ_k|²/k² over k ≠ 0, plus the mean squared) of grid values on [0, 2π). */
export function negativeNorm(values: ArrayLike<number>): number {
  const n = values.length;
  const re = Float64Array.from(values);
  const im = new Float64Array(n);
  fft(re, im);
  let s = 0;
  for (let j = 0; j < n; j++) {
    const k = j < n / 2 ? j : j - n;
    const c = (re[j] ** 2 + im[j] ** 2) / (n * n);
    s += k === 0 ? c : c / (k * k);
  }
  return Math.sqrt(s);
}

export interface OscillationStage {
  /** Frequency of this stage's oscillation. */
  lambda: number;
  /** The oscillation added, sampled on the grid. */
  wave: Float64Array;
  /** The error left after this stage, R_{q+1} = R_q cos(2λ_q x) / 2 (sampled). */
  error: Float64Array;
  /** H⁻¹ size of the error left. */
  errorNorm: number;
  /** Largest |w| and |w′| of this stage's oscillation. */
  amplitude: number;
  slope: number;
}

/**
 * Cancel a non-negative target R₀ in stages: stage q adds w_q = √(2 R_q⁺) cos(λ_q x) with
 * R_q⁺ = (R_q + max|R_q|)/2 ≥ 0 its shifted copy, so that w_q² − R_q⁺ = R_q⁺ cos(2λ_q x) is the
 * new error (the shift, a constant, is a pressure-like term that is discarded). Frequencies grow
 * geometrically: λ_q = λ₀ bᵠ.
 */
export function oscillationStages(target: (x: number) => number, lambda0: number, ratio: number, stages: number, n = 2048): OscillationStage[] {
  const out: OscillationStage[] = [];
  let R = Float64Array.from({ length: n }, (_, j) => Math.max(0, target((j * TAU) / n)));
  for (let q = 0; q < stages; q++) {
    const lambda = Math.max(1, Math.round(lambda0 * ratio ** q));
    let rmax = 0;
    for (let j = 0; j < n; j++) rmax = Math.max(rmax, Math.abs(R[j]));
    const Rp = q === 0 ? R : Float64Array.from(R, (v) => (v + rmax) / 2);
    const wave = new Float64Array(n);
    const error = new Float64Array(n);
    let amplitude = 0;
    let slope = 0;
    for (let j = 0; j < n; j++) {
      const x = (j * TAU) / n;
      const a = Math.sqrt(2 * Math.max(0, Rp[j]));
      wave[j] = a * Math.cos(lambda * x);
      error[j] = Rp[j] * Math.cos(2 * lambda * x);
      amplitude = Math.max(amplitude, Math.abs(wave[j]));
      // Leading part of the derivative, a λ sin(λx).
      slope = Math.max(slope, a * lambda);
    }
    out.push({ lambda, wave, error, errorNorm: negativeNorm(error), amplitude, slope });
    R = error;
  }
  return out;
}

/**
 * A solution of y′ = (y − y³)/t, y(0) = 0, for each constant C: y = Ct/√(1 + C²t²). In the clock
 * τ = ln t the equation is dy/dτ = y − y³, whose state y = 0 is unstable, so a whole family leaves it
 * from τ = −∞. This is the branching of Jia and Šverák's programme in one variable.
 */
export function logClockSolution(C: number, t: number): number {
  const s = C * t;
  return s / Math.sqrt(1 + s * s);
}

/** A moving average of periodic samples over a window of `width` samples centred on each one. */
export function periodicAverage(values: ArrayLike<number>, width: number): Float64Array {
  const n = values.length;
  const half = Math.max(0, Math.min(Math.floor(n / 2) - 1, Math.round(width / 2)));
  let sum = 0;
  for (let j = -half; j <= half; j++) sum += values[(j + n) % n];
  const out = new Float64Array(n);
  for (let j = 0; j < n; j++) {
    out[j] = sum / (2 * half + 1);
    sum += values[(j + half + 1) % n] - values[(j - half + n) % n];
  }
  return out;
}

/**
 * A family of weak solutions of Burgers' equation from the same rising step (uL < uR): insert any
 * middle value m, bounded by two jumps that each move at the average of their sides. `creation` is
 * the energy the jumps create per unit time, Σ(rise)³/12, positive for every m.
 */
export function twoJumpSolution(uL: number, uR: number, m: number): { u: (x: number, t: number) => number; speeds: [number, number]; creation: number } {
  const s1 = (uL + m) / 2;
  const s2 = (m + uR) / 2;
  return {
    u: (x, t) => (x < s1 * t ? uL : x < s2 * t ? m : uR),
    speeds: [s1, s2],
    creation: ((m - uL) ** 3 + (uR - m) ** 3) / 12,
  };
}

/** The branching solutions of y′ = 2√|y|, y(0) = 0: zero until c, then (t − c)². */
export function peanoSolution(c: number, t: number): number {
  return t <= c ? 0 : (t - c) ** 2;
}

/**
 * Solve y′ = 2√|y| from y(0) = y₀ ≥ 0 by RK4. From y₀ = 0 exactly the computer stays at zero; from
 * any y₀ > 0 it follows (t + √y₀)², and as y₀ → 0 that tends to the branch with c = 0. A computer
 * picks one branch for you; the equation does not.
 */
export function peanoNumerical(y0: number, until: number, steps = 2000): { t: number; y: number }[] {
  const f = (y: number) => 2 * Math.sqrt(Math.abs(y));
  const h = until / steps;
  let y = y0;
  const out = [{ t: 0, y }];
  for (let i = 1; i <= steps; i++) {
    const k1 = f(y);
    const k2 = f(y + (h / 2) * k1);
    const k3 = f(y + (h / 2) * k2);
    const k4 = f(y + h * k3);
    y += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    out.push({ t: i * h, y });
  }
  return out;
}

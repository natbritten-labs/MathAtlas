/**
 * L-functions of elliptic curves, evaluated numerically.
 *
 * For a curve of conductor N with Dirichlet coefficients a(n), the completed
 * L-function is
 *   Λ(s) = N^(s/2) (2π)^(−s) Γ(s) L(E, s),   with   Λ(s) = w · Λ(2 − s).
 * Because the curve is modular, F(u) = Σ a(n) e^(−2πnu/√N) satisfies
 * F(1/u) = w u² F(u), which turns the Mellin transform into an integral
 * over u ≥ 1 that converges for every complex s:
 *   Λ(s) = ∫₁^∞ F(u) (u^s + w u^(2−s)) du/u.
 * That formula gives the analytic continuation and the functional equation
 * at once, and it is what this file integrates.
 */

import { getCurve, lSeriesCoefficients, type CatalogueCurve } from './elliptic';

export interface LData {
  conductor: number;
  rootNumber: 1 | -1;
  /** a(0 … M); a(0) unused. */
  coefficients: ArrayLike<number>;
}

/** Number of Dirichlet coefficients needed for about 15 digits in the integral. */
function coefficientsNeeded(conductor: number): number {
  return Math.ceil((36 * Math.sqrt(conductor)) / (2 * Math.PI)) + 5;
}

const cache = new Map<string, LData>();

/** L-function data for a catalogue curve, computed from point counts and cached. */
export function lDataFor(label: string): LData {
  let data = cache.get(label);
  if (!data) {
    const entry: CatalogueCurve = getCurve(label);
    data = {
      conductor: entry.conductor,
      rootNumber: entry.rootNumber,
      coefficients: lSeriesCoefficients(entry.curve, coefficientsNeeded(entry.conductor)),
    };
    cache.set(label, data);
  }
  return data;
}

/** F(u) = Σ a(n) e^(−2πnu/√N). */
function thetaSum(data: LData, u: number): number {
  const rate = (2 * Math.PI * u) / Math.sqrt(data.conductor);
  const a = data.coefficients;
  let sum = 0;
  for (let n = 1; n < a.length; n++) {
    const e = rate * n;
    if (e > 40) break;
    sum += a[n] * Math.exp(-e);
  }
  return sum;
}

interface Samples {
  /** x = log u at the Simpson nodes. */
  x: Float64Array;
  /** F(e^x) times the Simpson weight. */
  weighted: Float64Array;
}

const sampleCache = new WeakMap<LData, Samples>();

function samples(data: LData): Samples {
  let s = sampleCache.get(data);
  if (s) return s;
  // F(u) ~ a(1) e^(−2πu/√N); stop where that drops below e^(−38).
  const uMax = (38 * Math.sqrt(data.conductor)) / (2 * Math.PI) + 1;
  const xMax = Math.log(uMax);
  const steps = 4000; // even
  const h = xMax / steps;
  const x = new Float64Array(steps + 1);
  const weighted = new Float64Array(steps + 1);
  for (let i = 0; i <= steps; i++) {
    x[i] = i * h;
    const w = i === 0 || i === steps ? 1 : i % 2 === 1 ? 4 : 2;
    weighted[i] = ((w * h) / 3) * thetaSum(data, Math.exp(x[i]));
  }
  s = { x, weighted };
  sampleCache.set(data, s);
  return s;
}

export interface Complex {
  re: number;
  im: number;
}

/** The completed L-function Λ(s) at a complex point s = σ + it. */
export function completedL(data: LData, sigma: number, t = 0): Complex {
  const { x, weighted } = samples(data);
  const w = data.rootNumber;
  let re = 0;
  let im = 0;
  for (let i = 0; i < x.length; i++) {
    const xi = x[i];
    // u^s + w u^(2−s) with u = e^x.
    const e1 = Math.exp(sigma * xi);
    const e2 = w * Math.exp((2 - sigma) * xi);
    const c = Math.cos(t * xi);
    const sn = Math.sin(t * xi);
    re += weighted[i] * (e1 + e2) * c;
    im += weighted[i] * (e1 - e2) * sn;
  }
  return { re, im };
}

/** ln Γ(x) for real x > 0 (Lanczos approximation, about 15 digits). */
export function logGamma(x: number): number {
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - logGamma(1 - x);
  const g = 7;
  const c = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6,
    1.5056327351493116e-7,
  ];
  const z = x - 1;
  let a = c[0];
  for (let i = 1; i < g + 2; i++) a += c[i] / (z + i);
  const tt = z + g + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(tt) - tt + Math.log(a);
}

/** L(E, s) for real s > 0, by dividing Λ(s) by its gamma factor. */
export function lValue(data: LData, s: number): number {
  const lambda = completedL(data, s).re;
  const logFactor = s * Math.log((2 * Math.PI) / Math.sqrt(data.conductor)) - logGamma(s);
  return lambda * Math.exp(logFactor);
}

/**
 * A real function of t whose absolute value is |L(E, 1 + it)|, the analogue
 * of Hardy's Z-function on the critical line Re s = 1. Its sign changes mark
 * zeros of L(E, s). Uses |Γ(1 + it)|² = πt / sinh(πt).
 *
 * Λ(1 + it) decays like e^(−πt/2), so in double precision the value is
 * dominated by rounding error once t passes about 20. Keep t below 18.
 */
export function hardyZ(data: LData, t: number): number {
  const lambda = completedL(data, 1, t);
  // Λ(1 + it) is real when w = +1 and purely imaginary when w = −1.
  const value = data.rootNumber === 1 ? lambda.re : lambda.im;
  const absGamma =
    Math.abs(t) < 1e-8 ? 1 : Math.sqrt((Math.PI * Math.abs(t)) / Math.sinh(Math.PI * Math.abs(t)));
  return (value * 2 * Math.PI) / Math.sqrt(data.conductor) / absGamma;
}

/**
 * The k-th derivative of L(E, s) at s = 1 divided by k!, i.e. the k-th Taylor
 * coefficient there, by differentiating the integral for Λ under the integral
 * sign. Valid for k up to the order of vanishing, where the lower derivatives
 * of L are zero and the gamma factor contributes only its value at s = 1.
 */
export function leadingTaylorCoefficient(data: LData, k: number): number {
  const { x, weighted } = samples(data);
  const w = data.rootNumber;
  let factorial = 1;
  for (let i = 2; i <= k; i++) factorial *= i;
  let sum = 0;
  for (let i = 0; i < x.length; i++) {
    const xi = x[i];
    // d^k/ds^k of (e^(sx) + w e^((2−s)x)) at s = 1 is x^k e^x (1 + w(−1)^k).
    sum += weighted[i] * xi ** k * Math.exp(xi) * (1 + w * (k % 2 === 0 ? 1 : -1));
  }
  return ((sum / factorial) * 2 * Math.PI) / Math.sqrt(data.conductor);
}

/** The order of vanishing of L(E, s) at s = 1, found numerically (0 … 4). */
export function analyticRank(data: LData, tolerance = 1e-8): number {
  for (let k = 0; k <= 4; k++) {
    if (Math.abs(leadingTaylorCoefficient(data, k)) > tolerance) return k;
  }
  return 5;
}

/** Zeros of hardyZ in [tMin, tMax], located by sign changes and bisection. */
export function criticalZeros(data: LData, tMin: number, tMax: number, step = 0.05): number[] {
  const zeros: number[] = [];
  let prevT = tMin;
  let prev = hardyZ(data, prevT);
  for (let t = tMin + step; t <= tMax + 1e-12; t += step) {
    const cur = hardyZ(data, t);
    if (prev === 0) zeros.push(prevT);
    else if (prev * cur < 0) {
      let lo = prevT;
      let hi = t;
      let flo = prev;
      for (let i = 0; i < 50; i++) {
        const mid = (lo + hi) / 2;
        const fm = hardyZ(data, mid);
        if (flo * fm <= 0) hi = mid;
        else {
          lo = mid;
          flo = fm;
        }
      }
      zeros.push((lo + hi) / 2);
    }
    prevT = t;
    prev = cur;
  }
  return zeros;
}

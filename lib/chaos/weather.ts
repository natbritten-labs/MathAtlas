/**
 * A small atmosphere: Edward Lorenz's model of 1996. N places round a circle of latitude each hold
 * one number, stirred by their neighbours, damped, and driven by a constant push F:
 *   dx_j/dt = (x_{j+1} − x_{j−2}) x_{j−1} − x_j + F.
 * One unit of time stands for five days, Lorenz's own scaling: with F = 8 and N = 40 small errors
 * then double in about two days, as they did in the forecast models of the time.
 */
import { makeRng } from '@/lib/mechanics/numerics';

export const DAYS_PER_UNIT = 5;
export const PLACES = 40;
export const PUSH = 8;
/** Six hours. */
export const STEP = 0.05;

function tendency(x: Float64Array, F: number, out: Float64Array) {
  const n = x.length;
  for (let j = 0; j < n; j++) {
    const a = x[j + 1 === n ? 0 : j + 1];
    const b = x[j - 2 < 0 ? j - 2 + n : j - 2];
    const c = x[j === 0 ? n - 1 : j - 1];
    out[j] = (a - b) * c - x[j] + F;
  }
}
const pads = new Map<number, Float64Array[]>();
/** One Runge–Kutta step, in place. */
export function stepWeather(x: Float64Array, F = PUSH, h = STEP): void {
  const n = x.length;
  let p = pads.get(n);
  if (!p) pads.set(n, (p = Array.from({ length: 5 }, () => new Float64Array(n))));
  const [k1, k2, k3, k4, t] = p;
  tendency(x, F, k1);
  for (let j = 0; j < n; j++) t[j] = x[j] + (h / 2) * k1[j];
  tendency(t, F, k2);
  for (let j = 0; j < n; j++) t[j] = x[j] + (h / 2) * k2[j];
  tendency(t, F, k3);
  for (let j = 0; j < n; j++) t[j] = x[j] + h * k3[j];
  tendency(t, F, k4);
  for (let j = 0; j < n; j++) x[j] += (h / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]);
}
/** Weather that has forgotten how it began. */
export function someWeather(seed: number, n = PLACES, F = PUSH, settle = 400): Float64Array {
  const { gaussian } = makeRng(seed);
  const x = Float64Array.from({ length: n }, () => F + gaussian());
  for (let i = 0; i < settle; i++) stepWeather(x, F);
  return x;
}
export function rmse(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let s = 0;
  for (let j = 0; j < a.length; j++) s += (a[j] - b[j]) ** 2;
  return Math.sqrt(s / a.length);
}
/** The largest Lyapunov exponent, per day. */
export function weatherExponent(n = PLACES, F = PUSH, days = 1500, seed = 1): number {
  const a = someWeather(seed, n, F);
  const { gaussian } = makeRng(seed + 1);
  const d0 = 1e-7;
  const b = a.map((v) => v + d0 * gaussian());
  let sum = 0;
  const steps = Math.round(days / (DAYS_PER_UNIT * STEP));
  const settle = 80;
  for (let i = -settle; i < steps; i++) {
    const before = rmse(a, b);
    stepWeather(a, F);
    stepWeather(b, F);
    const d = rmse(a, b);
    if (i >= 0) sum += Math.log(d / before);
    for (let j = 0; j < n; j++) b[j] = a[j] + ((b[j] - a[j]) * d0) / d;
  }
  return sum / (steps * STEP * DAYS_PER_UNIT);
}

/** Round to so many digits after the point, as a printed table does. */
export const roundTo = (v: number, digits: number) => Math.round(v * 10 ** digits) / 10 ** digits;

export interface Ensemble {
  members: Float64Array[];
}
export function newEnsemble(around: ArrayLike<number>, size: number, error: number, seed: number): Ensemble {
  const { gaussian } = makeRng(seed);
  return { members: Array.from({ length: size }, () => Float64Array.from(around, (v) => v + error * gaussian())) };
}
export function stepEnsemble(e: Ensemble, F = PUSH): void {
  for (const m of e.members) stepWeather(m, F);
}
export function meanOf(e: Ensemble): Float64Array {
  const n = e.members[0].length;
  const out = new Float64Array(n);
  for (const m of e.members) for (let j = 0; j < n; j++) out[j] += m[j] / e.members.length;
  return out;
}
/** Standard deviation of the members at each place. */
export function spreadOf(e: Ensemble, mean = meanOf(e)): Float64Array {
  const out = new Float64Array(mean.length);
  for (const m of e.members) for (let j = 0; j < out.length; j++) out[j] += (m[j] - mean[j]) ** 2;
  return out.map((v) => Math.sqrt(v / (e.members.length - 1)));
}
export const typical = (v: ArrayLike<number>): number => {
  let s = 0;
  for (let j = 0; j < v.length; j++) s += v[j] ** 2;
  return Math.sqrt(s / v.length);
};

/** How far one place's reading may correct another (Gaspari and Cohn 1999): 1 at home, 0 at twice `reach`. */
export function taper(distance: number, reach: number): number {
  const r = distance / reach;
  if (r >= 2) return 0;
  if (r <= 1) return 1 - (5 / 3) * r ** 2 + (5 / 8) * r ** 3 + (1 / 2) * r ** 4 - (1 / 4) * r ** 5;
  return 4 - 5 * r + (5 / 3) * r ** 2 + (5 / 8) * r ** 3 - (1 / 2) * r ** 4 + (1 / 12) * r ** 5 - 2 / (3 * r);
}
export interface Reading {
  place: number;
  value: number;
}
/**
 * Pull an ensemble towards readings, one reading at a time: the square-root ensemble Kalman filter
 * of Whitaker and Hamill (2002), with inflation of the spread and influence that fades with distance.
 */
export function assimilate(e: Ensemble, readings: readonly Reading[], error: number, { reach = 6, inflation = 1.04 } = {}): void {
  const { members } = e;
  const N = members.length;
  const n = members[0].length;
  const mean = meanOf(e);
  const dev = members.map((m) => m.map((v, j) => (v - mean[j]) * inflation));
  const R = error * error;
  const cov = new Float64Array(n);
  for (const { place, value } of readings) {
    let variance = 0;
    for (const d of dev) variance += d[place] ** 2 / (N - 1);
    cov.fill(0);
    for (const d of dev) for (let j = 0; j < n; j++) cov[j] += (d[j] * d[place]) / (N - 1);
    const total = variance + R;
    const surprise = value - mean[place];
    const shrink = 1 / (1 + Math.sqrt(R / total));
    const gain = cov.map((c, j) => {
      const gap = Math.abs(j - place);
      return (c * taper(Math.min(gap, n - gap), reach)) / total;
    });
    for (let j = 0; j < n; j++) mean[j] += gain[j] * surprise;
    for (const d of dev) {
      const here = d[place];
      for (let j = 0; j < n; j++) d[j] -= shrink * gain[j] * here;
    }
  }
  members.forEach((m, i) => {
    for (let j = 0; j < n; j++) m[j] = mean[j] + dev[i][j];
  });
}

/** Days until a forecast from a start that is off by `error` at every place goes wrong by `limit`; averaged over several weathers. */
export function horizon(error: number, limit: number, runs = 12, seed = 11): number {
  const rng = makeRng(seed);
  let sum = 0;
  for (let r = 0; r < runs; r++) {
    const truth = someWeather(seed + r);
    const guess = truth.map((v) => v + error * rng.gaussian());
    let steps = 0;
    while (steps < 4000 && rmse(truth, guess) < limit) {
      stepWeather(truth);
      stepWeather(guess);
      steps++;
    }
    sum += steps * STEP * DAYS_PER_UNIT;
  }
  return sum / runs;
}

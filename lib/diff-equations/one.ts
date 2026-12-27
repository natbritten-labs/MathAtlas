/** Laws for a single number: falling, medicine, growth, harvest, leaking buckets, blow-up, and rules drawn by hand. */
import { adaptive } from './solve';

// ---------------------------------------------------------------- falling
/** A skydiver of 80 kg. Terminal speeds of about 55 m/s belly down and 5.5 m/s under a canopy are typical figures. */
export const FALL = { g: 9.81, free: 55, canopy: 5.5, height: 4000 };
/** Speed after t seconds under v′ = g(1 − (v/V)²), from speed v0. Exact on both sides of the terminal speed V. */
export function fallSpeed(v0: number, V: number, t: number, g = FALL.g): number {
  const th = Math.tanh((g * t) / V);
  return (V * (v0 + V * th)) / (V + v0 * th);
}
/** Distance fallen in the same time: the integral of the speed. */
export function fallDistance(v0: number, V: number, t: number, g = FALL.g): number {
  const a = (g * t) / V;
  // ln(cosh a + (v0/V) sinh a), kept finite for large a.
  return ((V * V) / g) * (a + Math.log((1 + Math.exp(-2 * a) + (v0 / V) * (1 - Math.exp(-2 * a))) / 2));
}

// ---------------------------------------------------------------- medicine
export interface Dose {
  at: number;
  mg: number;
}
/** What is left at time t of all doses taken so far, when a fixed share is cleared each hour. */
export const remaining = (doses: readonly Dose[], halfLife: number, t: number): number => doses.reduce((s, d) => (d.at <= t ? s + d.mg * 2 ** (-(t - d.at) / halfLife) : s), 0);
/** The same when a fixed amount is cleared each hour, as with alcohol. */
export function remainingSteady(doses: readonly Dose[], rate: number, t: number): number {
  let [now, left] = [-Infinity, 0];
  for (const d of [...doses].sort((a, b) => a.at - b.at)) {
    if (d.at > t) break;
    left = Math.max(0, left - rate * (d.at - now)) + d.mg;
    now = d.at;
  }
  return now === -Infinity ? 0 : Math.max(0, left - rate * (t - now));
}

// ---------------------------------------------------------------- growth
/** The solution of y′ = r y (1 − y/K). */
export const logistic = (y0: number, r: number, K: number, t: number): number => K / (1 + (K / y0 - 1) * Math.exp(-r * t));
/** Amount of yeast hour by hour. T. Carlson, Biochemische Zeitschrift 57 (1913), 313; table as given by the University of Arizona (math.arizona.edu/~dsl/byeast.htm), read 2026-12-26. */
export const YEAST: readonly (readonly [number, number])[] = [9.6, 18.3, 29.0, 47.2, 71.1, 119.1, 174.6, 257.3, 350.7, 441.0, 513.3, 559.7, 594.8, 629.4, 640.8, 651.1, 655.9, 659.6, 661.8].map((v, i) => [i, v]);
/** Resident population of the United States in millions, decennial censuses 1790–2020. U.S. Census Bureau, public domain. */
export const CENSUS: readonly (readonly [number, number])[] = [3.929, 5.308, 7.24, 9.638, 12.866, 17.069, 23.192, 31.443, 38.558, 50.189, 62.98, 76.212, 92.228, 106.022, 123.203, 132.165, 151.326, 179.323, 203.302, 226.542, 248.71, 281.422, 308.746, 331.449].map((v, i) => [1790 + 10 * i, v]);
/** Root of the mean squared relative error (in logarithms) of a curve against data. */
export function misfit(data: readonly (readonly [number, number])[], f: (t: number) => number): number {
  return Math.sqrt(data.reduce((s, [t, v]) => s + Math.log(Math.max(1e-9, f(t)) / v) ** 2, 0) / data.length);
}
/** The logistic curve that fits best in absolute numbers, by Gauss–Newton steps with a damping term. Time runs from the first data point. */
export function fitLogistic(data: readonly (readonly [number, number])[], start: [number, number, number]): { y0: number; r: number; K: number } {
  const t0 = data[0][0];
  const cost = (p: number[]) => data.reduce((s, [t, v]) => s + (logistic(...(p.map(Math.exp) as [number, number, number]), t - t0) - v) ** 2, 0);
  let p = start.map(Math.log);
  let c = cost(p);
  let damp = 1e-2;
  for (let k = 0; k < 200 && damp < 1e12; k++) {
    const J = data.map(([t]) => p.map((_, j) => {
      const up = p.map((v, i) => (i === j ? v + 1e-6 : v)).map(Math.exp);
      const dn = p.map((v, i) => (i === j ? v - 1e-6 : v)).map(Math.exp);
      return (logistic(up[0], up[1], up[2], t - t0) - logistic(dn[0], dn[1], dn[2], t - t0)) / 2e-6;
    }));
    const r = data.map(([t, v]) => v - logistic(...(p.map(Math.exp) as [number, number, number]), t - t0));
    const M = [0, 1, 2].map((a) => [0, 1, 2].map((b) => J.reduce((s, row) => s + row[a] * row[b], 0)));
    const g = [0, 1, 2].map((a) => J.reduce((s, row, i) => s + row[a] * r[i], 0));
    const step = solve3(M.map((row, i) => row.map((v, j) => (i === j ? v * (1 + damp) + 1e-12 : v))), g);
    const q = p.map((v, i) => v + step[i]);
    const d = cost(q);
    if (d < c) {
      const small = c - d < 1e-12 * c;
      [p, c, damp] = [q, d, damp / 4];
      if (small) break;
    } else damp *= 5;
  }
  const [y0, r, K] = p.map(Math.exp);
  return { y0, r, K };
}
function solve3(m: number[][], b: number[]): number[] {
  const det = (a: number[][]) => a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) - a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) + a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0]);
  const D = det(m) || 1e-300;
  return [0, 1, 2].map((c) => det(m.map((row, i) => row.map((v, j) => (j === c ? b[i] : v)))) / D);
}

/** Fish that grow by r N (1 − N/K) while boats take a fixed catch H. Rest points: none, one or two. */
export function harvestRests(r: number, K: number, H: number): number[] {
  const d = 1 - (4 * H) / (r * K);
  if (d < 0) return [];
  const s = Math.sqrt(d);
  return d === 0 ? [K / 2] : [(K / 2) * (1 - s), (K / 2) * (1 + s)];
}
export const bestCatch = (r: number, K: number): number => (r * K) / 4;

// ---------------------------------------------------------------- a rule drawn by hand
/** Value of a curve given by samples at even distances over [lo, hi], with straight lines between. */
export function between(values: ArrayLike<number>, lo: number, hi: number, y: number): number {
  const s = Math.max(0, Math.min(1, (y - lo) / (hi - lo))) * (values.length - 1);
  const i = Math.min(values.length - 2, Math.floor(s));
  return values[i] + (s - i) * (values[i + 1] - values[i]);
}
export interface Still {
  y: number;
  kind: 'stable' | 'unstable' | 'half-stable';
}
/** Where a drawn rule y′ = f(y) is zero, and whether neighbours come home. A stretch of zeros counts once, at its middle. */
export function stillPoints(values: ArrayLike<number>, lo: number, hi: number): Still[] {
  const out: Still[] = [];
  const n = values.length;
  const Y = (s: number) => lo + ((hi - lo) * s) / (n - 1);
  let sign = 0;
  let since = 0;
  for (let i = 0; i < n; i++) {
    const s = Math.abs(values[i]) < 1e-9 ? 0 : Math.sign(values[i]);
    if (s === 0) continue;
    const zeros = i - since > 1 && i > 0;
    if (sign && s !== sign) {
      const where = zeros && Math.abs(values[i - 1]) < 1e-9 ? (since + i) / 2 : i - 1 + values[i - 1] / (values[i - 1] - values[i]);
      out.push({ y: Y(where), kind: sign > 0 ? 'stable' : 'unstable' });
    } else if (sign && zeros) out.push({ y: Y((since + i) / 2), kind: 'half-stable' });
    sign = s;
    since = i;
  }
  return out;
}

// ---------------------------------------------------------------- forks
/** Depth in a bucket that leaks by h′ = −k√h (Torricelli 1643), t seconds after it stood at h0. */
export const leak = (h0: number, k: number, t: number): number => Math.max(0, Math.sqrt(h0) - (k * t) / 2) ** 2;
export const emptyAfter = (h0: number, k: number): number => (2 * Math.sqrt(h0)) / k;
/** k for a round bucket of radius R with a hole of radius a: the stream narrows, so its area counts about 0.62 times. Depth in metres. */
export const leakRate = (a: number, R: number, g = 9.81, narrow = 0.62): number => narrow * (a / R) ** 2 * Math.sqrt(2 * g);

/** One round of Picard's recipe: put the guess into the right side and add up. Simpson's rule on each cell keeps the adding-up exact for all practical purposes. */
export function picard(f: (t: number, y: number) => number, y0: number, guess: ArrayLike<number>, length: number, limit = 1e6): Float64Array {
  const n = guess.length;
  const h = length / (n - 1);
  const out = new Float64Array(n);
  out[0] = y0;
  const g = Float64Array.from({ length: n }, (_, i) => f(i * h, guess[i]));
  for (let i = 1; i < n; i++) {
    const mid = f((i - 0.5) * h, (guess[i] + guess[i - 1]) / 2);
    const v = out[i - 1] + (h / 6) * (g[i - 1] + 4 * mid + g[i]);
    out[i] = Number.isFinite(v) ? Math.max(-limit, Math.min(limit, v)) : out[i - 1];
  }
  return out;
}
/** Largest distance between two sampled curves. */
export const gap = (a: ArrayLike<number>, b: ArrayLike<number>): number => {
  let m = 0;
  for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i]));
  return m;
};

/** When y′ = |y|^p y/|y| + c·… reaches infinity from y0 > 0: for y′ = y^p the wait is y0^(1−p)/(p − 1), and never for p ≤ 1. */
export const escapeTime = (y0: number, p: number): number => (y0 > 0 && p > 1 ? y0 ** (1 - p) / (p - 1) : Infinity);
/** The solution itself. */
export function powerLaw(y0: number, p: number, t: number): number {
  if (y0 <= 0) return 0;
  if (Math.abs(p - 1) < 1e-9) return y0 * Math.exp(t);
  const b = y0 ** (1 - p) + (1 - p) * t;
  return b > 0 ? b ** (1 / (1 - p)) : p > 1 ? Infinity : 0;
}

// ---------------------------------------------------------------- separable
export interface Separated {
  /** The solution from x = 0 on. */
  path: [number, number][];
  /** Area under f from 0 to each point of the path. */
  area: number[];
  /** The whole width, out of the window, or up to a height where g changes sign and the solution stands upright. */
  end: 'whole' | 'window' | 'upright';
}
/** Solves g(y) y′ = f(x), y(0) = y0 by balancing areas: the area under g from y0 to y must equal the area under f from 0 to x. */
export function separate(f: (x: number) => number, g: (y: number) => number, y0: number, x1: number, lo: number, hi: number, n = 400): Separated | null {
  const sign = Math.sign(g(y0));
  if (!sign || !Number.isFinite(g(y0))) return null;
  // The area under g grows or falls all the way, up to where g changes sign.
  const table = (to: number) => {
    const m = 3000;
    const h = (to - y0) / m;
    const [ys, G] = [[y0], [0]];
    for (let i = 0; i < m; i++) {
      const v = g(y0 + (i + 0.5) * h);
      if (!Number.isFinite(v) || Math.sign(v) !== sign) return { ys, G, upright: true };
      ys.push(y0 + (i + 1) * h);
      G.push(G[i] + v * h);
    }
    return { ys, G, upright: false };
  };
  const [up, down] = [table(hi), table(lo)];
  const out: Separated = { path: [[0, y0]], area: [0], end: 'whole' };
  let F = 0;
  let [i, side] = [0, up];
  for (let k = 0; k < n; k++) {
    const h = x1 / n;
    const v = (f(k * h) + 4 * f((k + 0.5) * h) + f((k + 1) * h)) / 6;
    if (!Number.isFinite(v)) return { ...out, end: 'window' };
    F += v * h;
    const now = F * sign >= 0 ? up : down;
    if (now !== side) [side, i] = [now, 0];
    const A = Math.abs(F);
    while (i < side.G.length - 1 && Math.abs(side.G[i + 1]) < A) i++;
    while (i > 0 && Math.abs(side.G[i]) > A) i--;
    if (i >= side.G.length - 1) return { ...out, end: side.upright ? 'upright' : 'window' };
    const [a, b] = [side.G[i], side.G[i + 1]];
    out.path.push([(k + 1) * h, side.ys[i] + ((F - a) / (b - a)) * (side.ys[i + 1] - side.ys[i])]);
    out.area.push(F);
  }
  return out;
}
/** A single unknown from t0 to t1, as points for a chart. */
export function curve1(f: (t: number, y: number) => number, t0: number, y0: number, t1: number, bound = 1e4): [number, number][] {
  const s = adaptive((t, y, o) => void (o[0] = f(t, y[0])), t0, [y0], t1, { tol: 1e-7, longest: Math.abs(t1 - t0) / 160, most: 3000, bound });
  return s.t.map((t, i) => [t, s.y[i][0]]);
}

/** World population: years in which each billion was passed, by the United Nations' reckoning (the first two are rough). */
export const BILLIONS: readonly (readonly [number, number])[] = [[1804, 1], [1927, 2], [1960, 3], [1974, 4], [1987, 5], [1999, 6], [2011, 7], [2022, 8]];
/** The fit of von Foerster, Mora and Amiot, Science 132 (1960), equations 10 and 11, in billions: infinite in November 2026. */
export const DOOM = { when: 2026.87, power: 0.99, top: 179 };
export const doomsday = (year: number): number => (year < DOOM.when ? DOOM.top / (DOOM.when - year) ** DOOM.power : Infinity);

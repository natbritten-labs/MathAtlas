/** Questions with a number for an answer, the functions behind them, and spaces that know their points. */
import { solve } from '@/lib/linear-algebra/dense';
import { inner, N, sample, slopeInner, type Curve } from './curves';

/** The average of f over a window of the given width about c. As a weight: a box of area 1. */
export function windowWeight(c: number, width: number): Curve {
  const half = Math.max(width, 1 / N) / 2;
  const w = sample((x) => (Math.abs(x - c) <= half + 1e-9 ? 1 : 0));
  const area = w.reduce((s, v) => s + v, 0) / N;
  if (area === 0) w[Math.min(N - 1, Math.floor(c * N))] = N;
  else for (let i = 0; i < N; i++) w[i] /= area;
  return w;
}
export const QUESTIONS = {
  window: 'Average near a place',
  middle: 'Second half minus first half',
  tilt: 'Weighted towards the end',
} as const;
export type QuestionId = keyof typeof QUESTIONS;
export function weightOf(id: QuestionId, c: number, width: number): Curve {
  if (id === 'window') return windowWeight(c, width);
  return id === 'middle' ? sample((x) => (x < 0.5 ? -1 : 1)) : sample((x) => 2 * x);
}
/** The g with ∫ f k = ∫ f g + ∫ f′ g′ for every f on the grid: solves g − g″ = k with level ends. */
export function slopeRepresenter(k: Curve): Curve {
  const n = k.length;
  const c = n * n;
  const [up, rhs] = [new Float64Array(n), new Float64Array(n)];
  for (let i = 0; i < n; i++) {
    const d = 1 + c * ((i > 0 ? 1 : 0) + (i < n - 1 ? 1 : 0)) + (i ? c * up[i - 1] : 0);
    up[i] = -c / d;
    rhs[i] = (k[i] + (i ? c * rhs[i - 1] : 0)) / d;
  }
  for (let i = n - 2; i >= 0; i--) rhs[i] -= up[i] * rhs[i + 1];
  return rhs;
}
export const slopeDot = (f: Curve, g: Curve) => inner(f, g) + slopeInner(f, g);

/** ∫₀^½ f − ∫_½^1 f for the broken line through the samples. */
export function halves(f: Curve): number {
  let s = 0;
  for (let i = 0; i < f.length; i++) s += (i < f.length / 2 ? 1 : -1) * f[i];
  return s / f.length;
}

export const KINDS = {
  smooth: { name: 'Very smooth', at: (x: number, y: number, w: number) => Math.exp(-((x - y) ** 2) / (2 * w * w)) },
  rough: { name: 'Rough', at: (x: number, y: number, w: number) => Math.exp(-Math.abs(x - y) / w) },
  thread: { name: 'Thread pinned at 0', at: (x: number, y: number, w: number) => Math.min(x, y) / w },
  waves: { name: 'No fast waves', at: (x: number, y: number, w: number) => (Math.abs(x - y) < 1e-9 ? 1 : Math.sin((Math.PI * (x - y)) / w) / ((Math.PI * (x - y)) / w)) },
} as const;
export type KindId = keyof typeof KINDS;
export interface Fit {
  /** The least function through the points, or near them if some slack is allowed. */
  at: (x: number) => number;
  /** Its length in the space of this kernel. */
  length: number;
  /** The largest value at x of a function of length 1 that is 0 at every point: how much is still unknown there. */
  unknown: (x: number) => number;
  weights: number[];
}
export function fitThrough(points: readonly (readonly [number, number])[], kind: KindId, width: number, slack = 0): Fit | null {
  const k = (x: number, y: number) => KINDS[kind].at(x, y, width);
  if (!points.length) return { at: () => 0, length: 0, unknown: (x) => Math.sqrt(k(x, x)), weights: [] };
  // A whisper on the diagonal keeps nearly equal points apart in the arithmetic.
  const K = points.map(([x], i) => points.map(([y], j) => k(x, y) + (i === j ? slack + 1e-9 : 0)));
  const weights = solve(K, points.map((p) => p[1]), 1e-14);
  if (!weights || !weights.every(Number.isFinite)) return null;
  const at = (x: number) => points.reduce((s, [y], i) => s + weights[i] * k(x, y), 0);
  const length = Math.sqrt(Math.max(0, points.reduce((s, [x], i) => s + weights[i] * at(x), 0)));
  return {
    at, length, weights,
    unknown: (x) => {
      const v = points.map(([y]) => k(x, y));
      const w = solve(K, v, 1e-14);
      return w ? Math.sqrt(Math.max(0, k(x, x) - v.reduce((s, a, i) => s + a * w[i], 0))) : 0;
    },
  };
}

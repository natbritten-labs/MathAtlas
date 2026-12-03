import { integrate, seededRandom, type Fn1, type Fn2 } from './numeric';

/**
 * Double integrals two ways. As a limit of sums: an n × n grid of prisms
 * whose heights are f at one sample point per cell. And as iterated single
 * integrals: slice the solid, integrate the area of each slice, and get the
 * same volume whichever way you slice (Fubini’s theorem).
 */

export interface Rect {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export type SampleRule = 'corner' | 'midpoint' | 'random';

/**
 * Sample points and heights for an n × n Riemann sum over `rect`: the
 * lower-left corner of each cell, its centre, or a uniformly random point
 * (seeded, so the picture is stable). Cell (i, j) is entry j·n + i.
 */
export function riemannSamples(f: Fn2, rect: Rect, n: number, rule: SampleRule, seed = 1) {
  const dx = (rect.x1 - rect.x0) / n;
  const dy = (rect.y1 - rect.y0) / n;
  const xs = new Float64Array(n * n);
  const ys = new Float64Array(n * n);
  const heights = new Float64Array(n * n);
  const rand = seededRandom(seed);
  let sum = 0;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const u = rule === 'corner' ? 0 : rule === 'midpoint' ? 0.5 : rand();
      const v = rule === 'corner' ? 0 : rule === 'midpoint' ? 0.5 : rand();
      const x = rect.x0 + (i + u) * dx;
      const y = rect.y0 + (j + v) * dy;
      const h = f(x, y);
      const k = j * n + i;
      xs[k] = x;
      ys[k] = y;
      heights[k] = Number.isFinite(h) ? h : 0;
      sum += heights[k];
    }
  return { xs, ys, heights, dx, dy, sum: sum * dx * dy };
}

/** Just the Riemann sum. */
export function riemann2(f: Fn2, rect: Rect, n: number, rule: SampleRule, seed = 1): number {
  return riemannSamples(f, rect, n, rule, seed).sum;
}

/**
 * A region of type I and type II at once: a ≤ x ≤ b with lo(x) ≤ y ≤ hi(x),
 * and c ≤ y ≤ d with left(y) ≤ x ≤ right(y).
 */
export interface SlicedRegion {
  x: [number, number];
  yLo: Fn1;
  yHi: Fn1;
  y: [number, number];
  xLo: Fn1;
  xHi: Fn1;
}

export const UNIT_SQUARE: SlicedRegion = {
  x: [0, 1],
  yLo: () => 0,
  yHi: () => 1,
  y: [0, 1],
  xLo: () => 0,
  xHi: () => 1,
};

/** The triangle 0 ≤ y ≤ x ≤ 1. */
export const TRIANGLE: SlicedRegion = {
  x: [0, 1],
  yLo: () => 0,
  yHi: (x) => x,
  y: [0, 1],
  xLo: (y) => y,
  xHi: () => 1,
};

/** The lens between y = x² and y = √x. */
export const LENS: SlicedRegion = {
  x: [0, 1],
  yLo: (x) => x * x,
  yHi: (x) => Math.sqrt(Math.max(0, x)),
  y: [0, 1],
  xLo: (y) => y * y,
  xHi: (y) => Math.sqrt(Math.max(0, y)),
};

export type SliceOrder = 'dy-dx' | 'dx-dy';

/**
 * The area of the slice at `t`: A(x) = ∫ f(x, y) dy across the region when
 * slicing in x (order dy dx), or B(y) = ∫ f(x, y) dx when slicing in y.
 */
export function sliceArea(f: Fn2, region: SlicedRegion, order: SliceOrder, t: number, tol = 1e-9): number {
  if (order === 'dy-dx') return integrate((y) => f(t, y), region.yLo(t), region.yHi(t), tol);
  return integrate((x) => f(x, t), region.xLo(t), region.xHi(t), tol);
}

/** The iterated integral in the given order: ∫ A(x) dx or ∫ B(y) dy. */
export function iterated(f: Fn2, region: SlicedRegion, order: SliceOrder): number {
  const [a, b] = order === 'dy-dx' ? region.x : region.y;
  return integrate((t) => sliceArea(f, region, order, t, 1e-11), a, b, 1e-9);
}

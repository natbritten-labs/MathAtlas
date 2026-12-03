'use client';

import type { Board } from '@/components/Geometry/shared/board';
import type { Vec as P } from '@/lib/geometry/core';
import type { Matrix } from '@/lib/linear-algebra/dense';
import { INK } from '@/components/LinearAlgebra/shared/canvas';

/**
 * Drawing pieces shared by the plane demos of the Linear Transformations lesson: the letter F
 * (which shows a reflection, since it has no mirror symmetry), and grids pushed through a map.
 */

/** The letter F, with its lower-left corner at the origin, as a closed polygon. */
export const F_SHAPE: readonly [number, number][] = [
  [0, 0],
  [0.45, 0],
  [0.45, 0.85],
  [1.05, 0.85],
  [1.05, 1.25],
  [0.45, 1.25],
  [0.45, 1.6],
  [1.3, 1.6],
  [1.3, 2],
  [0, 2],
];

export const apply2 = (m: Matrix, p: readonly [number, number]): P => ({
  x: m[0][0] * p[0] + m[0][1] * p[1],
  y: m[1][0] * p[0] + m[1][1] * p[1],
});

/** The original grid, faint, with its axes a little stronger. */
export function drawGridBefore(b: Board) {
  b.grid(1, INK.gridBefore);
  b.axes(undefined, 'rgba(148, 163, 184, 0.35)');
}

/**
 * The image of the grid under a linear map: the lines k·Ae₁ + t·Ae₂ and t·Ae₁ + k·Ae₂ for whole k.
 * Straight lines stay straight, so each is drawn from two points. When the columns are parallel all
 * the lines fall on one line; when a column is zero its family collapses to points (not drawn).
 */
export function drawGridAfter(b: Board, m: Matrix, reach = 14) {
  const c1 = { x: m[0][0], y: m[1][0] };
  const c2 = { x: m[0][1], y: m[1][1] };
  const len1 = Math.hypot(c1.x, c1.y);
  const len2 = Math.hypot(c2.x, c2.y);
  // Enough lines to fill the view however short the columns are, but never thousands.
  const span = Math.hypot(b.visible.xMax - b.visible.xMin, b.visible.yMax - b.visible.yMin);
  const count = (len: number) => Math.min(60, Math.max(reach, Math.ceil(span / Math.max(len, 1e-9))));
  const family = (step: { x: number; y: number }, dir: { x: number; y: number }, n: number) => {
    if (Math.hypot(dir.x, dir.y) < 1e-9) return;
    for (let k = -n; k <= n; k++) {
      const p = { x: k * step.x, y: k * step.y };
      const q = { x: p.x + dir.x, y: p.y + dir.y };
      b.line(p, q, { colour: k === 0 ? 'rgba(165, 180, 252, 0.85)' : INK.gridAfter, width: k === 0 ? 1.6 : 1 });
    }
  };
  family(c1, c2, len1 < 1e-9 ? 0 : count(len1));
  family(c2, c1, len2 < 1e-9 ? 0 : count(len2));
}

/** The images of whole grid lines under any map of the plane, sampled finely (lines may bend). */
export function drawCurvedGrid(b: Board, t: (p: [number, number]) => [number, number], reach = 7) {
  const ctx = b.ctx;
  const step = 0.1;
  const steps = Math.round((2 * reach) / step);
  const trace = (point: (s: number) => [number, number], strong: boolean) => {
    const pts: P[] = [];
    for (let i = 0; i <= steps; i++) {
      const [x, y] = t(point(-reach + i * step));
      pts.push({ x, y });
    }
    b.path(pts, { colour: strong ? 'rgba(165, 180, 252, 0.85)' : INK.gridAfter, width: strong ? 1.6 : 1 });
  };
  ctx.save();
  for (let k = -reach; k <= reach; k++) {
    trace((s) => [k, s], k === 0);
    trace((s) => [s, k], k === 0);
  }
  ctx.restore();
}

/** Points along the outline of the F, finely spaced, so a curved map can bend its edges. */
export function denseOutline(shape: readonly [number, number][], perEdge = 12): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < shape.length; i++) {
    const a = shape[i];
    const c = shape[(i + 1) % shape.length];
    for (let k = 0; k < perEdge; k++) out.push([a[0] + ((c[0] - a[0]) * k) / perEdge, a[1] + ((c[1] - a[1]) * k) / perEdge]);
  }
  return out;
}

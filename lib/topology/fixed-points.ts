/**
 * Brouwer's fixed-point theorem, computed. In one dimension a piecewise-linear f: [0, 1] → [0, 1]
 * has its fixed points found exactly, segment by segment. In two dimensions a "stirred" map of the
 * disc has a fixed point found by winding numbers: the displacement f(p) − p winds once round 0
 * along the boundary, and a square whose boundary has nonzero winding must contain a zero, so the
 * search keeps subdividing such squares.
 */
import type { Pt } from './plane-curves';

/** Fixed points of the piecewise-linear function through (k/(m−1), ys[k]), k = 0 … m − 1. */
export function plFixedPoints(ys: readonly number[]): { points: number[]; wholeSegments: [number, number][] } {
  const m = ys.length;
  const points: number[] = [];
  const wholeSegments: [number, number][] = [];
  if (m < 2) return { points, wholeSegments };
  const push = (x: number) => {
    if (!points.some((p) => Math.abs(p - x) < 1e-12)) points.push(x);
  };
  for (let k = 0; k < m - 1; k++) {
    const x0 = k / (m - 1);
    const x1 = (k + 1) / (m - 1);
    // g(x) = f(x) − x is linear on the segment.
    const g0 = ys[k] - x0;
    const g1 = ys[k + 1] - x1;
    if (g0 === 0 && g1 === 0) {
      wholeSegments.push([x0, x1]);
      continue;
    }
    if (g0 === 0) push(x0);
    if (g1 === 0) push(x1);
    if ((g0 < 0 && g1 > 0) || (g0 > 0 && g1 < 0)) push(x0 + (g0 / (g0 - g1)) * (x1 - x0));
  }
  points.sort((a, b) => a - b);
  return { points, wholeSegments };
}

/** Evaluate the piecewise-linear function at x in [0, 1]. */
export function plValue(ys: readonly number[], x: number): number {
  const m = ys.length;
  const t = Math.max(0, Math.min(1, x)) * (m - 1);
  const k = Math.min(m - 2, Math.floor(t));
  return ys[k] + (t - k) * (ys[k + 1] - ys[k]);
}

export interface StirParams {
  /** A turn of the whole disc, in radians. */
  turn: number;
  /** Extra turn at the rim compared with the centre: turn + swirl·|p|². */
  swirl: number;
  /** How far every point is then pulled towards `target`, from 0 to 1. */
  pull: number;
  target: Pt;
}

/**
 * The stirred map of the unit disc: swirl each point round the centre, then move it a fraction
 * `pull` of the way to `target`. A rotation keeps the disc in place and a convex combination with
 * a point of the disc stays in the disc, so this maps the disc into itself. Points outside the
 * disc are first pushed radially onto its rim, which extends the map continuously.
 */
export function stir(p: Pt, s: StirParams): Pt {
  let [x, y] = p;
  const r = Math.hypot(x, y);
  if (r > 1) {
    x /= r;
    y /= r;
  }
  const a = s.turn + s.swirl * (x * x + y * y);
  const c = Math.cos(a);
  const sn = Math.sin(a);
  const rx = c * x - sn * y;
  const ry = sn * x + c * y;
  const t = Math.max(0, Math.min(1, s.pull));
  return [(1 - t) * rx + t * s.target[0], (1 - t) * ry + t * s.target[1]];
}

/**
 * Winding number round 0 of a vector field v along the boundary of the square [x0, x1] × [y0, y1],
 * anticlockwise, sampled `perSide` times a side. Steps larger than a quarter turn trigger finer
 * sampling. Null if v (nearly) vanishes on the boundary.
 */
export function squareWinding(v: (p: Pt) => Pt, x0: number, y0: number, x1: number, y1: number, perSide = 16, scaleHint = 1): number | null {
  for (let n = perSide; n <= perSide * 64; n *= 4) {
    const pts: Pt[] = [];
    for (let k = 0; k < n; k++) pts.push([x0 + ((x1 - x0) * k) / n, y0]);
    for (let k = 0; k < n; k++) pts.push([x1, y0 + ((y1 - y0) * k) / n]);
    for (let k = 0; k < n; k++) pts.push([x1 - ((x1 - x0) * k) / n, y1]);
    for (let k = 0; k < n; k++) pts.push([x0, y1 - ((y1 - y0) * k) / n]);
    let total = 0;
    let ok = true;
    let prev = v(pts[0]);
    const tiny = 1e-12 * scaleHint;
    for (let k = 1; k <= pts.length; k++) {
      const w = v(pts[k % pts.length]);
      if (Math.hypot(w[0], w[1]) <= tiny || Math.hypot(prev[0], prev[1]) <= tiny) return null;
      const step = Math.atan2(prev[0] * w[1] - prev[1] * w[0], prev[0] * w[0] + prev[1] * w[1]);
      if (Math.abs(step) > Math.PI / 2) {
        ok = false;
        break;
      }
      total += step;
      prev = w;
    }
    if (ok) return Math.round(total / (2 * Math.PI));
  }
  return null;
}

interface Cell {
  x0: number;
  y0: number;
  size: number;
  winding: number | null;
}

export interface ZeroSearch {
  /** Every square examined, with its winding number, for drawing the search. */
  cells: Cell[];
  /** Centres of the smallest squares that still had nonzero winding: approximate zeros. */
  zeros: Pt[];
  /** Winding number round the outer square. */
  total: number | null;
}

/**
 * Find zeros of a planar vector field inside a square by subdividing squares with nonzero
 * winding (or a zero on their boundary) into four, `depth` times. At most `maxCells` squares are
 * examined, so the cost is bounded whatever the field.
 */
export function windingSearch(v: (p: Pt) => Pt, x0: number, y0: number, size: number, depth = 10, maxCells = 400): ZeroSearch {
  const cells: Cell[] = [];
  const total = squareWinding(v, x0, y0, x0 + size, y0 + size, 32);
  cells.push({ x0, y0, size, winding: total });
  let live: Cell[] = total === 0 ? [] : [cells[0]];
  for (let level = 1; level <= depth && live.length; level++) {
    const next: Cell[] = [];
    for (const c of live) {
      const h = c.size / 2;
      for (const [dx, dy] of [
        [0, 0],
        [h, 0],
        [0, h],
        [h, h],
      ]) {
        if (cells.length >= maxCells) break;
        const w = squareWinding(v, c.x0 + dx, c.y0 + dy, c.x0 + dx + h, c.y0 + dy + h, 8, h);
        const cell = { x0: c.x0 + dx, y0: c.y0 + dy, size: h, winding: w };
        cells.push(cell);
        if (w !== 0) next.push(cell);
      }
    }
    // Keep the search narrow: a handful of candidate squares per level is plenty to show.
    live = next.slice(0, 8);
    if (!live.length) break;
    if (level === depth || cells.length >= maxCells) {
      return { cells, zeros: live.map((c) => [c.x0 + c.size / 2, c.y0 + c.size / 2] as Pt), total };
    }
  }
  return { cells, zeros: live.map((c) => [c.x0 + c.size / 2, c.y0 + c.size / 2] as Pt), total };
}

/** Refine an approximate zero of v by Newton's method with a numerical Jacobian. */
export function newtonZero(v: (p: Pt) => Pt, start: Pt, iterations = 20): Pt {
  let p = start;
  for (let it = 0; it < iterations; it++) {
    const f = v(p);
    if (Math.hypot(f[0], f[1]) < 1e-14) break;
    const h = 1e-7;
    const fx = v([p[0] + h, p[1]]);
    const fy = v([p[0], p[1] + h]);
    const a = (fx[0] - f[0]) / h;
    const b = (fy[0] - f[0]) / h;
    const c = (fx[1] - f[1]) / h;
    const d = (fy[1] - f[1]) / h;
    const det = a * d - b * c;
    if (!Number.isFinite(det) || Math.abs(det) < 1e-14) break;
    const nx = p[0] - (d * f[0] - b * f[1]) / det;
    const ny = p[1] - (-c * f[0] + a * f[1]) / det;
    if (!Number.isFinite(nx) || !Number.isFinite(ny) || Math.hypot(nx - start[0], ny - start[1]) > 0.1) break;
    p = [nx, ny];
  }
  return p;
}

/** A fixed point of the stirred map, by the winding search on f(p) − p over [−1.05, 1.05]². */
export function stirFixedPoint(s: StirParams, depth = 12): ZeroSearch & { point: Pt | null; residual: number } {
  const v = (p: Pt): Pt => {
    const q = stir(p, s);
    return [q[0] - p[0], q[1] - p[1]];
  };
  const search = windingSearch(v, -1.05, -1.05, 2.1, depth, 400);
  if (!search.zeros.length) return { ...search, point: null, residual: Infinity };
  const refined = newtonZero(v, search.zeros[0]);
  const r0 = Math.hypot(...v(search.zeros[0]));
  const r1 = Math.hypot(...v(refined));
  const point = r1 <= r0 ? refined : search.zeros[0];
  return { ...search, point, residual: Math.min(r0, r1) };
}

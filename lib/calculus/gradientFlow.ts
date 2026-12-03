import type { Fn2 } from './numeric';

/**
 * Gradient ascent and descent with a fixed step: x ← x ± η ∇f(x). Small
 * steps creep, large ones overshoot; on a quadratic bowl with curvatures
 * λ₁ ≥ λ₂ > 0 descent converges exactly when η < 2/λ₁, which is why long
 * narrow valleys force tiny steps and zig-zags.
 */

export type FlowStatus = 'running' | 'converged' | 'diverged' | 'left' | 'stalled';

export interface FlowOptions {
  /** step size η */
  eta: number;
  /** +1 climbs (ascent), −1 descends */
  sign: 1 | -1;
  /** stop when the step is shorter than this */
  tol?: number;
  /** stop when the walker leaves this box (enlarged by half its size) */
  box?: { x0: number; x1: number; y0: number; y1: number };
}

/** One step from (x, y); returns the new point and the status after it. */
export function flowStep(fx: Fn2, fy: Fn2, x: number, y: number, { eta, sign, tol = 1e-7, box }: FlowOptions): {
  x: number;
  y: number;
  status: FlowStatus;
} {
  const gx = fx(x, y);
  const gy = fy(x, y);
  if (!Number.isFinite(gx) || !Number.isFinite(gy)) return { x, y, status: 'diverged' };
  const nx = x + sign * eta * gx;
  const ny = y + sign * eta * gy;
  if (!Number.isFinite(nx) || !Number.isFinite(ny) || Math.abs(nx) > 1e8 || Math.abs(ny) > 1e8) {
    return { x, y, status: 'diverged' };
  }
  if (box) {
    const mx = (box.x1 - box.x0) / 2;
    const my = (box.y1 - box.y0) / 2;
    if (nx < box.x0 - mx || nx > box.x1 + mx || ny < box.y0 - my || ny > box.y1 + my) return { x: nx, y: ny, status: 'left' };
  }
  const step = Math.hypot(nx - x, ny - y);
  return { x: nx, y: ny, status: step < tol ? 'converged' : 'running' };
}

/** A whole path, as a flat [x0, y0, x1, y1, …] array, up to `maxSteps` steps. */
export function gradientPath(
  fx: Fn2,
  fy: Fn2,
  start: [number, number],
  options: FlowOptions & { maxSteps?: number }
): { points: number[]; steps: number; status: FlowStatus } {
  const { maxSteps = 2000 } = options;
  let [x, y] = start;
  const points = [x, y];
  let status: FlowStatus = 'running';
  let steps = 0;
  while (steps < maxSteps) {
    const r = flowStep(fx, fy, x, y, options);
    steps++;
    status = r.status;
    if (r.status === 'diverged') break;
    x = r.x;
    y = r.y;
    points.push(x, y);
    if (r.status !== 'running') break;
  }
  if (status === 'running') status = 'stalled';
  return { points, steps, status };
}

export interface Basins {
  /** n × n labels, row-major from (x0, y0): −1 means it did not settle */
  labels: Int16Array;
  /** where each label ends up */
  attractors: [number, number][];
  n: number;
}

/**
 * Start a walker at the centre of each cell of an n × n grid over `box`,
 * run it, and label the cell by the critical point it settles on.
 */
export function basins(
  fx: Fn2,
  fy: Fn2,
  box: { x0: number; x1: number; y0: number; y1: number },
  n: number,
  options: FlowOptions & { maxSteps?: number }
): Basins {
  const labels = new Int16Array(n * n).fill(-1);
  const attractors: [number, number][] = [];
  const span = Math.max(box.x1 - box.x0, box.y1 - box.y0);
  const merge = 0.02 * span;
  const maxSteps = options.maxSteps ?? 600;
  const opts = { ...options, tol: options.tol ?? 1e-6 * span };
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      let x = box.x0 + ((box.x1 - box.x0) * (i + 0.5)) / n;
      let y = box.y0 + ((box.y1 - box.y0) * (j + 0.5)) / n;
      let settled = false;
      for (let s = 0; s < maxSteps; s++) {
        const r = flowStep(fx, fy, x, y, opts);
        if (r.status === 'diverged' || r.status === 'left') break;
        x = r.x;
        y = r.y;
        if (r.status === 'converged') {
          settled = true;
          break;
        }
      }
      if (!settled) continue;
      let k = attractors.findIndex(([u, v]) => Math.hypot(u - x, v - y) < merge);
      if (k < 0) {
        k = attractors.length;
        attractors.push([x, y]);
      }
      labels[j * n + i] = k;
    }
  return { labels, attractors, n };
}

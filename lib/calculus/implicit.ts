/**
 * Curves given implicitly by F(x, y) = 0: drawing them with marching
 * squares, snapping a point onto them with Newton’s method along the
 * gradient, and the implicit slope dy/dx = −F_x/F_y.
 */

import type { Fn2 } from './numeric';

export type Segment = [number, number, number, number];

/**
 * The zero set of F on a rectangle as line segments (marching squares on an
 * n × n grid with linear interpolation along cell edges). Saddle cells are
 * resolved with the value at the cell centre.
 */
export function zeroSet(F: Fn2, xMin: number, xMax: number, yMin: number, yMax: number, n = 200): Segment[] {
  const m = n + 1;
  const vals = new Float64Array(m * m);
  const X = (i: number) => xMin + ((xMax - xMin) * i) / n;
  const Y = (j: number) => yMin + ((yMax - yMin) * j) / n;
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) vals[j * m + i] = F(X(i), Y(j));
  const segments: Segment[] = [];
  const pts: [number, number][] = [];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const a = vals[j * m + i];
      const b = vals[j * m + i + 1];
      const c = vals[(j + 1) * m + i + 1];
      const d = vals[(j + 1) * m + i];
      if (!(Number.isFinite(a) && Number.isFinite(b) && Number.isFinite(c) && Number.isFinite(d))) continue;
      pts.length = 0;
      const edge = (p: number, q: number, xa: number, ya: number, xb: number, yb: number) => {
        if ((p < 0) !== (q < 0)) {
          const t = p / (p - q);
          pts.push([xa + t * (xb - xa), ya + t * (yb - ya)]);
        }
      };
      edge(a, b, X(i), Y(j), X(i + 1), Y(j));
      edge(b, c, X(i + 1), Y(j), X(i + 1), Y(j + 1));
      edge(c, d, X(i + 1), Y(j + 1), X(i), Y(j + 1));
      edge(d, a, X(i), Y(j + 1), X(i), Y(j));
      if (pts.length === 2) segments.push([pts[0][0], pts[0][1], pts[1][0], pts[1][1]]);
      else if (pts.length === 4) {
        // saddle: pair the crossings according to the sign at the centre
        const centre = F((X(i) + X(i + 1)) / 2, (Y(j) + Y(j + 1)) / 2);
        const sameAsA = (centre < 0) === (a < 0);
        if (sameAsA) {
          segments.push([pts[0][0], pts[0][1], pts[1][0], pts[1][1]]);
          segments.push([pts[2][0], pts[2][1], pts[3][0], pts[3][1]]);
        } else {
          segments.push([pts[0][0], pts[0][1], pts[3][0], pts[3][1]]);
          segments.push([pts[1][0], pts[1][1], pts[2][0], pts[2][1]]);
        }
      }
    }
  return segments;
}

/**
 * Newton’s method along the gradient: p ← p − F(p)·∇F/|∇F|². Converges to a
 * nearby point of F = 0 (roughly the closest one when started close).
 * Returns null if it does not converge.
 */
export function projectOntoCurve(
  F: Fn2,
  grad: (x: number, y: number) => [number, number],
  x: number,
  y: number,
  steps = 40
): [number, number] | null {
  for (let k = 0; k < steps; k++) {
    const v = F(x, y);
    if (!Number.isFinite(v)) return null;
    const [gx, gy] = grad(x, y);
    const g2 = gx * gx + gy * gy;
    if (!(g2 > 1e-24)) return Math.abs(v) < 1e-10 ? [x, y] : null;
    let dx = (v * gx) / g2;
    let dy = (v * gy) / g2;
    // damp wild steps
    const len = Math.hypot(dx, dy);
    if (len > 0.5) {
      dx *= 0.5 / len;
      dy *= 0.5 / len;
    }
    x -= dx;
    y -= dy;
    if (len < 1e-13) break;
  }
  const v = F(x, y);
  return Number.isFinite(v) && Math.abs(v) < 1e-8 ? [x, y] : null;
}

/** The closest point to (x, y) among segment endpoints, as a starting guess for projection. */
export function nearestOnSegments(segments: Segment[], x: number, y: number): [number, number] | null {
  let best: [number, number] | null = null;
  let bestD = Infinity;
  for (const [x0, y0, x1, y1] of segments) {
    // closest point on the segment
    const vx = x1 - x0;
    const vy = y1 - y0;
    const L = vx * vx + vy * vy;
    const t = L > 0 ? Math.max(0, Math.min(1, ((x - x0) * vx + (y - y0) * vy) / L)) : 0;
    const px = x0 + t * vx;
    const py = y0 + t * vy;
    const d = (px - x) ** 2 + (py - y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = [px, py];
    }
  }
  return best;
}

/**
 * The implicit slope dy/dx = −F_x/F_y, as Infinity for a vertical tangent and
 * null at a singular point where both partials vanish.
 */
export function implicitSlope(fx: number, fy: number, tol = 1e-9): number | null {
  const scale = Math.hypot(fx, fy);
  if (scale < tol) return null;
  if (Math.abs(fy) < tol * Math.max(1, scale)) return Infinity;
  return -fx / fy;
}

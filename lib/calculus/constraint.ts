import type { Fn2 } from './numeric';

/**
 * Optimisation on a constraint curve g(x, y) = c. The curve comes out of
 * marching squares as a soup of little segments; `chainSegments` threads
 * them into polylines, `constraintPath` measures arc length along one so a
 * point can slide along it, and `extremaAlong` finds where f is largest and
 * smallest on it. At those points ∇f ∥ ∇g, and λ = ∇f·∇g / |∇g|² is the
 * Lagrange multiplier.
 */

export type Segment = readonly [number, number, number, number];

export interface Polyline {
  points: [number, number][];
  closed: boolean;
}

/**
 * Join segments that share endpoints (to within `tol`) into polylines.
 * Marching squares computes each crossing once per neighbouring cell, so
 * shared endpoints agree to rounding error.
 */
export function chainSegments(segments: readonly Segment[], tol = 1e-9): Polyline[] {
  const key = (x: number, y: number) => `${Math.round(x / tol)},${Math.round(y / tol)}`;
  const ends = new Map<string, number[]>();
  segments.forEach(([x0, y0, x1, y1], i) => {
    for (const k of [key(x0, y0), key(x1, y1)]) {
      const list = ends.get(k);
      if (list) list.push(i);
      else ends.set(k, [i]);
    }
  });
  const used = new Uint8Array(segments.length);
  const other = (i: number, x: number, y: number): [number, number] => {
    const [x0, y0, x1, y1] = segments[i];
    return key(x0, y0) === key(x, y) ? [x1, y1] : [x0, y0];
  };
  const extend = (pts: [number, number][]) => {
    for (;;) {
      const [x, y] = pts[pts.length - 1];
      const next = (ends.get(key(x, y)) ?? []).find((j) => !used[j]);
      if (next === undefined) return;
      used[next] = 1;
      pts.push(other(next, x, y));
    }
  };
  const lines: Polyline[] = [];
  segments.forEach(([x0, y0, x1, y1], i) => {
    if (used[i]) return;
    used[i] = 1;
    const forward: [number, number][] = [[x0, y0], [x1, y1]];
    extend(forward);
    const backward: [number, number][] = [[x0, y0]];
    extend(backward);
    const points = [...backward.slice(1).reverse(), ...forward];
    const [ax, ay] = points[0];
    const [bx, by] = points[points.length - 1];
    const closed = points.length > 3 && key(ax, ay) === key(bx, by);
    if (closed) points.pop();
    lines.push({ points, closed });
  });
  return lines;
}

export interface ConstraintPath {
  xs: Float64Array;
  ys: Float64Array;
  /** cumulative arc length at each vertex */
  s: Float64Array;
  closed: boolean;
  length: number;
}

/** Arc-length bookkeeping for a polyline (a closed one gets its closing edge). */
export function constraintPath({ points, closed }: Polyline): ConstraintPath {
  const pts = closed ? [...points, points[0]] : points;
  const n = pts.length;
  const xs = new Float64Array(n);
  const ys = new Float64Array(n);
  const s = new Float64Array(n);
  pts.forEach(([x, y], i) => {
    xs[i] = x;
    ys[i] = y;
    if (i) s[i] = s[i - 1] + Math.hypot(x - xs[i - 1], y - ys[i - 1]);
  });
  return { xs, ys, s, closed, length: s[n - 1] };
}

/** The point at arc length `t` (wrapping round a closed curve, clamped on an open one). */
export function pointAt(path: ConstraintPath, t: number): [number, number] {
  const { xs, ys, s, length } = path;
  if (path.closed) t = ((t % length) + length) % length;
  else t = Math.max(0, Math.min(length, t));
  let lo = 0;
  let hi = s.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (s[mid] <= t) lo = mid;
    else hi = mid;
  }
  const seg = s[hi] - s[lo];
  const u = seg > 0 ? (t - s[lo]) / seg : 0;
  return [xs[lo] + u * (xs[hi] - xs[lo]), ys[lo] + u * (ys[hi] - ys[lo])];
}

/** Pull a point onto g = c with a couple of Newton steps along ∇g. */
export function projectOnto(g: Fn2, gx: Fn2, gy: Fn2, c: number, x: number, y: number, steps = 3): [number, number] {
  for (let k = 0; k < steps; k++) {
    const r = g(x, y) - c;
    const ax = gx(x, y);
    const ay = gy(x, y);
    const n2 = ax * ax + ay * ay;
    if (!(n2 > 1e-300) || !Number.isFinite(r)) break;
    x -= (r * ax) / n2;
    y -= (r * ay) / n2;
  }
  return [x, y];
}

/**
 * The Lagrange multiplier at a point, λ = ∇f·∇g / |∇g|² (the signed ratio
 * |∇f|/|∇g| when they are parallel), and the angle between the lines of the
 * two gradients, in [0, π/2]: zero exactly when ∇f ∥ ∇g.
 */
export function lagrangeAt(fx: number, fy: number, gx: number, gy: number): { lambda: number; angle: number } {
  const g2 = gx * gx + gy * gy;
  const dot = fx * gx + fy * gy;
  const nf = Math.hypot(fx, fy);
  const lambda = g2 > 0 ? dot / g2 : NaN;
  const angle = nf > 1e-12 && g2 > 0 ? Math.acos(Math.min(1, Math.abs(dot) / (nf * Math.sqrt(g2)))) : 0;
  return { lambda, angle };
}

export interface ConstrainedExtremum {
  s: number;
  x: number;
  y: number;
  value: number;
  kind: 'max' | 'min';
}

/**
 * Local maxima and minima of f along the path (interior ones only on an open
 * path), from `n` samples refined by golden-section search, with each point
 * pulled back onto the exact curve.
 */
export function extremaAlong(
  f: Fn2,
  path: ConstraintPath,
  project: (x: number, y: number) => [number, number] = (x, y) => [x, y],
  n = 720
): ConstrainedExtremum[] {
  const L = path.length;
  const F = (t: number) => {
    const [x, y] = project(...pointAt(path, t));
    return f(x, y);
  };
  const ts: number[] = [];
  const vs: number[] = [];
  for (let i = 0; i < n; i++) {
    const t = path.closed ? (L * i) / n : (L * i) / (n - 1);
    ts.push(t);
    vs.push(F(t));
  }
  const out: ConstrainedExtremum[] = [];
  const dt = path.closed ? L / n : L / (n - 1);
  for (let i = 0; i < n; i++) {
    if (!path.closed && (i === 0 || i === n - 1)) continue;
    const a = vs[(i - 1 + n) % n];
    const b = vs[i];
    const c = vs[(i + 1) % n];
    const isMax = b > a && b >= c;
    const isMin = b < a && b <= c;
    if (!isMax && !isMin) continue;
    // golden-section search on [t − dt, t + dt]
    const sgn = isMax ? -1 : 1;
    let lo = ts[i] - dt;
    let hi = ts[i] + dt;
    const g = (Math.sqrt(5) - 1) / 2;
    let p = hi - g * (hi - lo);
    let q = lo + g * (hi - lo);
    let fp = sgn * F(p);
    let fq = sgn * F(q);
    for (let k = 0; k < 60; k++) {
      if (fp < fq) {
        hi = q;
        q = p;
        fq = fp;
        p = hi - g * (hi - lo);
        fp = sgn * F(p);
      } else {
        lo = p;
        p = q;
        fp = fq;
        q = lo + g * (hi - lo);
        fq = sgn * F(q);
      }
    }
    let t = (lo + hi) / 2;
    if (path.closed) t = ((t % L) + L) % L;
    const [x, y] = project(...pointAt(path, t));
    out.push({ s: t, x, y, value: f(x, y), kind: isMax ? 'max' : 'min' });
  }
  return out;
}

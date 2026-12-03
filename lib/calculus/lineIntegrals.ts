import { gaussLegendre } from './numeric';
import type { Field2 } from './vectorFields';

/**
 * Line integrals of plane vector fields along parametrised paths
 * r(t), 0 ≤ t ≤ 1: the work ∫_C F · dr = ∫₀¹ F(r(t)) · r′(t) dt, the same
 * integral as a function of arc length (F · T ds), and the paths used in the
 * demos — cubic Béziers, segments, circles and spirals.
 */

export type P2 = [number, number];

export interface Path2 {
  /** position at t ∈ [0, 1] */
  r: (t: number) => P2;
  /** velocity dr/dt */
  dr: (t: number) => P2;
}

/** The cubic Bézier with control points a, b, c, d. */
export function bezierPath([a, b, c, d]: readonly [P2, P2, P2, P2]): Path2 {
  return {
    r: (t) => {
      const s = 1 - t;
      const k0 = s * s * s;
      const k1 = 3 * s * s * t;
      const k2 = 3 * s * t * t;
      const k3 = t * t * t;
      return [k0 * a[0] + k1 * b[0] + k2 * c[0] + k3 * d[0], k0 * a[1] + k1 * b[1] + k2 * c[1] + k3 * d[1]];
    },
    dr: (t) => {
      const s = 1 - t;
      const k0 = 3 * s * s;
      const k1 = 6 * s * t;
      const k2 = 3 * t * t;
      return [
        k0 * (b[0] - a[0]) + k1 * (c[0] - b[0]) + k2 * (d[0] - c[0]),
        k0 * (b[1] - a[1]) + k1 * (c[1] - b[1]) + k2 * (d[1] - c[1]),
      ];
    },
  };
}

/** The straight segment from a to b. */
export function segmentPath(a: P2, b: P2): Path2 {
  return {
    r: (t) => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])],
    dr: () => [b[0] - a[0], b[1] - a[1]],
  };
}

/** The circle of radius R about c, starting at angle a0 and turning `turns` times counterclockwise. */
export function circlePath(c: P2, R: number, a0 = 0, turns = 1): Path2 {
  const w = 2 * Math.PI * turns;
  return {
    r: (t) => [c[0] + R * Math.cos(a0 + w * t), c[1] + R * Math.sin(a0 + w * t)],
    dr: (t) => [-R * w * Math.sin(a0 + w * t), R * w * Math.cos(a0 + w * t)],
  };
}

/** The spiral r = r0 + (r1 − r0)t about the origin, turning `turns` times counterclockwise. */
export function spiralPath(r0: number, r1: number, turns: number, a0 = 0): Path2 {
  const w = 2 * Math.PI * turns;
  return {
    r: (t) => {
      const r = r0 + (r1 - r0) * t;
      return [r * Math.cos(a0 + w * t), r * Math.sin(a0 + w * t)];
    },
    dr: (t) => {
      const r = r0 + (r1 - r0) * t;
      const a = a0 + w * t;
      return [(r1 - r0) * Math.cos(a) - r * w * Math.sin(a), (r1 - r0) * Math.sin(a) + r * w * Math.cos(a)];
    },
  };
}

/** The same curve traversed backwards. */
export function reversePath(p: Path2): Path2 {
  return {
    r: (t) => p.r(1 - t),
    dr: (t) => {
      const [dx, dy] = p.dr(1 - t);
      return [-dx, -dy];
    },
  };
}

/** Composite Gauss–Legendre over [0, 1]: `panels` panels of `order` points. */
function integrate01(g: (t: number) => number, panels: number, order: number): number {
  const { nodes, weights } = gaussLegendre(order);
  const h = 1 / panels;
  let s = 0;
  for (let p = 0; p < panels; p++)
    for (let i = 0; i < order; i++) s += weights[i] * g(h * (p + (nodes[i] + 1) / 2));
  return (s * h) / 2;
}

/** ∫_C F · dr = ∫₀¹ (P x′ + Q y′) dt, by composite Gauss–Legendre (accurate for smooth fields and paths). */
export function lineIntegral(F: Field2, path: Path2, panels = 128, order = 8): number {
  return integrate01((t) => {
    const [x, y] = path.r(t);
    const [dx, dy] = path.dr(t);
    return F.P(x, y) * dx + F.Q(x, y) * dy;
  }, panels, order);
}

/** The length ∫₀¹ |r′(t)| dt. */
export function pathLength(path: Path2, panels = 64, order = 8): number {
  return integrate01((t) => {
    const [dx, dy] = path.dr(t);
    return Math.hypot(dx, dy);
  }, panels, order);
}

export interface WorkProfile {
  n: number;
  t: Float64Array;
  x: Float64Array;
  y: Float64Array;
  /** arc length from the start */
  s: Float64Array;
  /** unit tangent */
  tx: Float64Array;
  ty: Float64Array;
  /** the tangential component F · T */
  ft: Float64Array;
  /** the work done so far, ∫ F · T ds from the start */
  work: Float64Array;
}

/**
 * Sample a path at n + 1 equally spaced parameter values and accumulate arc
 * length and work with Simpson’s rule on each sub-interval (one extra
 * midpoint evaluation each), so the running total is accurate to O(1/n⁴).
 */
export function workProfile(F: Field2, path: Path2, n = 400): WorkProfile {
  const N = n + 1;
  const prof: WorkProfile = {
    n: N,
    t: new Float64Array(N),
    x: new Float64Array(N),
    y: new Float64Array(N),
    s: new Float64Array(N),
    tx: new Float64Array(N),
    ty: new Float64Array(N),
    ft: new Float64Array(N),
    work: new Float64Array(N),
  };
  const power = (t: number): [number, number] => {
    const [x, y] = path.r(t);
    const [dx, dy] = path.dr(t);
    const w = F.P(x, y) * dx + F.Q(x, y) * dy;
    return [Number.isFinite(w) ? w : 0, Math.hypot(dx, dy)];
  };
  let prev = power(0);
  for (let i = 0; i < N; i++) {
    const t = i / n;
    const [x, y] = path.r(t);
    const [dx, dy] = path.dr(t);
    const speed = Math.hypot(dx, dy);
    prof.t[i] = t;
    prof.x[i] = x;
    prof.y[i] = y;
    prof.tx[i] = speed > 1e-12 ? dx / speed : 0;
    prof.ty[i] = speed > 1e-12 ? dy / speed : 0;
    const ft = F.P(x, y) * prof.tx[i] + F.Q(x, y) * prof.ty[i];
    prof.ft[i] = Number.isFinite(ft) ? ft : 0;
    if (i > 0) {
      const mid = power(t - 0.5 / n);
      const cur = power(t);
      const h = 1 / n;
      prof.work[i] = prof.work[i - 1] + (h / 6) * (prev[0] + 4 * mid[0] + cur[0]);
      prof.s[i] = prof.s[i - 1] + (h / 6) * (prev[1] + 4 * mid[1] + cur[1]);
      prev = cur;
    }
  }
  return prof;
}

/** The winding number of a closed sampled curve about a point (by summing angle changes). */
export function windingNumber(xs: ArrayLike<number>, ys: ArrayLike<number>, px: number, py: number): number {
  let total = 0;
  const n = xs.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const a0 = Math.atan2(ys[i] - py, xs[i] - px);
    const a1 = Math.atan2(ys[j] - py, xs[j] - px);
    let d = a1 - a0;
    if (d > Math.PI) d -= 2 * Math.PI;
    if (d < -Math.PI) d += 2 * Math.PI;
    total += d;
  }
  return Math.round(total / (2 * Math.PI)) || 0;
}

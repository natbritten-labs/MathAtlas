/**
 * Norms of the plane. A norm is the same thing as its unit ball: any convex shape, symmetric about 0, with 0 inside.
 * Two kinds: the p-norms, and polygons given by their corners.
 */
export type Vec = readonly [number, number];
export interface PlaneNorm {
  /** Length of a vector. For p below 1 this is not a norm, and `convex` is false. */
  size: (v: Vec) => number;
  /** The dual length of a functional: the largest value of u·x over the unit ball. */
  dual: (u: Vec) => number;
  /** The unit ball's edge and the dual ball's edge, anticlockwise. */
  edge: Vec[];
  dualEdge: Vec[];
  convex: boolean;
  /** Corners if the ball is a polygon. */
  corners: Vec[] | null;
}
export const dot2 = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1];
const cross = (a: Vec, b: Vec) => a[0] * b[1] - a[1] * b[0];
export const plus = (a: Vec, b: Vec, k = 1): Vec => [a[0] + k * b[0], a[1] + k * b[1]];

/** The convex hull, anticlockwise, without points in the middle of a side. */
export function hull(points: readonly Vec[]): Vec[] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: Vec[]) => {
    const out: Vec[] = [];
    for (const q of list) {
      while (out.length > 1 && cross(plus(out[out.length - 1], out[out.length - 2], -1), plus(q, out[out.length - 1], -1)) <= 1e-12) out.pop();
      out.push(q);
    }
    return out.slice(0, -1);
  };
  return [...half(p), ...half(p.reverse())];
}
/** The norm whose ball is the hull of the given points and their opposites. Null if they lie along one line. */
export function polygonNorm(points: readonly Vec[]): PlaneNorm | null {
  const corners = hull(points.flatMap(([x, y]): Vec[] => [[x, y], [-x, -y]]));
  if (corners.length < 4) return null;
  // Each side lies on a line n·x = 1, and these n are the corners of the dual ball.
  const normals = corners.map((a, i): Vec => {
    const b = corners[(i + 1) % corners.length];
    const c = cross(a, b);
    return [(b[1] - a[1]) / c, (a[0] - b[0]) / c];
  });
  if (normals.some((n) => !n.every(Number.isFinite))) return null;
  const most = (list: Vec[]) => (v: Vec) => list.reduce((s, n) => Math.max(s, dot2(n, v)), 0);
  return { size: most(normals), dual: most(corners), edge: corners, dualEdge: normals, convex: true, corners };
}
function pLength(v: Vec, p: number): number {
  const [a, b] = [Math.abs(v[0]), Math.abs(v[1])];
  const m = Math.max(a, b);
  return m === 0 || p === Infinity ? m : m * ((a / m) ** p + (b / m) ** p) ** (1 / p);
}
const ring = (p: number, n = 240): Vec[] =>
  Array.from({ length: n }, (_, i) => {
    const t = (2 * Math.PI * i) / n;
    const v: Vec = [Math.cos(t), Math.sin(t)];
    const l = pLength(v, p);
    return [v[0] / l, v[1] / l];
  });
export function pNormOf(p: number): PlaneNorm {
  if (p === 1) return polygonNorm([[1, 0], [0, 1]])!;
  if (p === Infinity) return polygonNorm([[1, 1], [1, -1]])!;
  const q = p < 1 ? Infinity : p / (p - 1);
  return { size: (v) => pLength(v, p), dual: (u) => pLength(u, q), edge: ring(p), dualEdge: q === Infinity ? polygonNorm([[1, 1], [1, -1]])!.edge : ring(q), convex: p >= 1, corners: null };
}

/** Smallest value of a convex function on [a, b], and the stretch where it is taken. */
export function lowest(f: (t: number) => number, a: number, b: number): { value: number; from: number; to: number } {
  let [lo, hi] = [a, b];
  for (let i = 0; i < 120; i++) {
    const [u, v] = [lo + (hi - lo) / 3, hi - (hi - lo) / 3];
    if (f(u) <= f(v)) hi = v;
    else lo = u;
  }
  const at = (lo + hi) / 2;
  const value = f(at);
  const same = value + 1e-9 * (1 + Math.abs(value));
  const out = (end: number) => {
    let [inside, outside] = [at, end];
    if (f(end) <= same) return end;
    for (let i = 0; i < 60; i++) {
      const m = (inside + outside) / 2;
      if (f(m) <= same) inside = m;
      else outside = m;
    }
    return inside;
  };
  return { value, from: out(a), to: out(b) };
}
/** The points of a line nearest to x: one point, or a whole stretch when the ball has flat sides. */
export const nearestOnLine = (norm: PlaneNorm, x: Vec, base: Vec, direction: Vec) => lowest((t) => norm.size(plus(plus(base, direction, t), x, -1)), -40, 40);

/**
 * Every point on some shortest way from a to b: for a polygon the parallelogram built from the two corners
 * whose sector holds b − a, otherwise the straight segment alone.
 */
export function shortestRegion(norm: PlaneNorm, a: Vec, b: Vec): Vec[] {
  const d = plus(b, a, -1);
  if (!norm.corners || norm.size(d) < 1e-9) return [a, b];
  const c = norm.corners;
  for (let i = 0; i < c.length; i++) {
    const [u, v] = [c[i], c[(i + 1) % c.length]];
    const k = cross(u, v);
    const [s, t] = [cross(d, v) / k, cross(u, d) / k];
    if (s >= -1e-9 && t >= -1e-9) return s < 1e-6 || t < 1e-6 ? [a, b] : [a, plus(a, u, s), b, plus(a, v, t)];
  }
  return [a, b];
}
/** (‖x+y‖² + ‖x−y‖²) ⁄ (2‖x‖² + 2‖y‖²): 1 for every pair exactly when the length comes from an inner product. */
export function parallelogram(norm: PlaneNorm, x: Vec, y: Vec): number {
  const below = 2 * norm.size(x) ** 2 + 2 * norm.size(y) ** 2;
  return below > 0 ? (norm.size(plus(x, y)) ** 2 + norm.size(plus(x, y, -1)) ** 2) / below : 1;
}
/** The norm whose ball is the ellipse with one long axis: it does come from an inner product. */
export function ellipseNorm(stretch: number, turn: number): PlaneNorm {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const make = (k: number) => (v: Vec) => Math.hypot((c * v[0] + s * v[1]) / k, (c * v[1] - s * v[0]) * k);
  const [size, dual] = [make(stretch), make(1 / stretch)];
  const around = (f: (v: Vec) => number) => Array.from({ length: 240 }, (_, i): Vec => {
    const v: Vec = [Math.cos((Math.PI * i) / 120), Math.sin((Math.PI * i) / 120)];
    return [v[0] / f(v), v[1] / f(v)];
  });
  return { size, dual, edge: around(size), dualEdge: around(dual), convex: true, corners: null };
}

/** The matrix with the given columns, applied to a vector. */
export const apply2 = (a: Vec, b: Vec, v: Vec): Vec => [a[0] * v[0] + b[0] * v[1], a[1] * v[0] + b[1] * v[1]];
/** The largest stretch of a unit vector, and a unit vector that shows it. */
export function stretchOf(norm: PlaneNorm, a: Vec, b: Vec): { value: number; at: Vec } {
  let best = { value: 0, at: norm.edge[0] };
  const look = (v: Vec) => {
    const l = norm.size(v);
    const value = norm.size(apply2(a, b, v)) / l;
    if (value > best.value) best = { value, at: [v[0] / l, v[1] / l] };
  };
  norm.edge.forEach(look);
  if (norm.corners) return best;
  // Polish between neighbouring samples.
  let step = Math.PI / 120;
  for (let i = 0; i < 40; i++, step /= 2) {
    const t = Math.atan2(best.at[1], best.at[0]);
    look([Math.cos(t + step), Math.sin(t + step)]);
    look([Math.cos(t - step), Math.sin(t - step)]);
  }
  return best;
}

/**
 * Hahn–Banach by hand. On the line through u a functional has the value c at u, with |c| ≤ ‖u‖. At v it may take
 * any value in this interval if its norm is to stay at most 1.
 */
export function allowedAt(norm: PlaneNorm, u: Vec, c: number, v: Vec): { from: number; to: number } {
  const span = 60 * (1 + norm.size(v) / Math.max(1e-9, norm.size(u)));
  return {
    to: lowest((t) => norm.size(plus(v, u, t)) - t * c, -span, span).value,
    from: -lowest((t) => norm.size(plus(v, u, t)) + t * c, -span, span).value,
  };
}

/** The nearest points of two convex polygons, or null where they overlap. */
export function between(p: readonly Vec[], q: readonly Vec[]): { a: Vec; b: Vec; distance: number } | null {
  const inside = (x: Vec, poly: readonly Vec[]) => poly.every((c, i) => cross(plus(poly[(i + 1) % poly.length], c, -1), plus(x, c, -1)) >= -1e-12);
  if (p.some((x) => inside(x, q)) || q.some((x) => inside(x, p))) return null;
  let best: { a: Vec; b: Vec; distance: number } | null = null;
  const onSide = (x: Vec, a: Vec, b: Vec): Vec => {
    const d = plus(b, a, -1);
    return plus(a, d, Math.max(0, Math.min(1, dot2(plus(x, a, -1), d) / Math.max(1e-15, dot2(d, d)))));
  };
  const take = (a: Vec, b: Vec) => {
    const distance = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (!best || distance < best.distance) best = { a, b, distance };
  };
  const sides = (poly: readonly Vec[]) => poly.map((c, i) => [c, poly[(i + 1) % poly.length]] as const);
  for (const [a, b] of sides(p))
    for (const [c, d] of sides(q)) {
      // Crossing sides mean an overlap that no corner sees.
      const [s1, s2] = [cross(plus(b, a, -1), plus(c, a, -1)), cross(plus(b, a, -1), plus(d, a, -1))];
      const [s3, s4] = [cross(plus(d, c, -1), plus(a, c, -1)), cross(plus(d, c, -1), plus(b, c, -1))];
      if (s1 * s2 < 0 && s3 * s4 < 0) return null;
      take(a, onSide(a, c, d));
      take(onSide(c, a, b), c);
    }
  return best;
}

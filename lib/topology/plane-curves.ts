/**
 * Closed curves in the plane, stored as polygons (a list of vertices, the last joined back to the
 * first). Winding numbers, ray crossings, self-intersections and distances, all computed exactly
 * up to floating-point arithmetic, with no sampling of the curve.
 */

export type Pt = readonly [number, number];

const cross = (ax: number, ay: number, bx: number, by: number) => ax * by - ay * bx;

/**
 * The winding number of a closed polygon round a point, by signed crossings of the rightward
 * horizontal ray: an edge crossing the ray upwards counts +1, downwards −1. The half-open rule
 * (an endpoint on the ray counts as above it) makes a vertex on the ray count once, or not at all
 * if the curve only touches the ray there. Returns null if the point lies on the curve.
 */
export function windingNumber(poly: readonly Pt[], p: Pt, tol = 1e-12): number | null {
  const n = poly.length;
  if (n < 2) return 0;
  if (distanceToPolygon(poly, p) <= tol) return null;
  let w = 0;
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const ay = a[1] - p[1];
    const by = b[1] - p[1];
    const side = cross(a[0] - p[0], ay, b[0] - p[0], by);
    if (ay <= 0) {
      if (by > 0 && side > 0) w++;
    } else if (by <= 0 && side < 0) w--;
  }
  return w;
}

/**
 * The total angle the curve turns through as seen from p, divided by 2π: the "accumulated angle"
 * definition of the winding number. It is a whole number for a closed curve, up to rounding.
 */
export function angleWinding(poly: readonly Pt[], p: Pt): number {
  let total = 0;
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const ax = a[0] - p[0];
    const ay = a[1] - p[1];
    const bx = b[0] - p[0];
    const by = b[1] - p[1];
    total += Math.atan2(cross(ax, ay, bx, by), ax * bx + ay * by);
  }
  return total / (2 * Math.PI);
}

export interface RayCrossing {
  /** Where the ray meets the curve. */
  point: Pt;
  /** +1 if the curve crosses the ray anticlockwise round p, −1 if clockwise. */
  sign: 1 | -1;
  /** The edge it crosses. */
  edge: number;
  /** True if the ray passes exactly through a vertex here. */
  atVertex: boolean;
}

/**
 * Every crossing of the ray from p in direction `angle` with the polygon, sorted by distance from
 * p. Coordinates are rotated so the ray is the positive x-axis, and the half-open rule decides
 * vertices on the ray: a vertex counts as lying above the ray. So a curve that passes through the
 * ray at a vertex crosses once, and a curve that only touches it there crosses zero or two times.
 */
export function rayCrossings(poly: readonly Pt[], p: Pt, angle: number): RayCrossing[] {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const local = poly.map(([x, y]) => {
    const dx = x - p[0];
    const dy = y - p[1];
    const ly = -dx * s + dy * c;
    // A corner within rounding of the ray is treated as lying exactly on it.
    return [dx * c + dy * s, Math.abs(ly) <= 1e-12 * (Math.abs(dx) + Math.abs(dy)) ? 0 : ly] as const;
  });
  const out: (RayCrossing & { t: number })[] = [];
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = local[i];
    const b = local[(i + 1) % n];
    const aAbove = a[1] >= 0;
    const bAbove = b[1] >= 0;
    if (aAbove === bAbove) continue;
    const t = a[1] / (a[1] - b[1]);
    const x = a[0] + t * (b[0] - a[0]);
    if (x <= 0) continue;
    const onVertex = a[1] === 0 || b[1] === 0;
    const point: Pt = [p[0] + x * c, p[1] + x * s];
    out.push({ point, sign: bAbove ? 1 : -1, edge: i, atVertex: onVertex, t: x });
  }
  out.sort((u, v) => u.t - v.t);
  return out.map(({ point, sign, edge, atVertex }) => ({ point, sign, edge, atVertex }));
}

/** Distance from p to the segment ab. */
export function distanceToSegment(p: Pt, a: Pt, b: Pt): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  let t = len2 > 0 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}

/** Distance from p to a closed polygon (the curve, not the region inside it). */
export function distanceToPolygon(poly: readonly Pt[], p: Pt): number {
  let best = Infinity;
  const n = poly.length;
  for (let i = 0; i < n; i++) best = Math.min(best, distanceToSegment(p, poly[i], poly[(i + 1) % n]));
  return best;
}

/** Do the closed segments ab and cd meet? Exact orientation tests, collinear overlaps included. */
export function segmentsIntersect(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
  const o = (p: Pt, q: Pt, r: Pt) => Math.sign(cross(q[0] - p[0], q[1] - p[1], r[0] - p[0], r[1] - p[1]));
  const on = (p: Pt, q: Pt, r: Pt) =>
    Math.min(p[0], q[0]) <= r[0] && r[0] <= Math.max(p[0], q[0]) && Math.min(p[1], q[1]) <= r[1] && r[1] <= Math.max(p[1], q[1]);
  const o1 = o(a, b, c);
  const o2 = o(a, b, d);
  const o3 = o(c, d, a);
  const o4 = o(c, d, b);
  if (o1 !== o2 && o3 !== o4) return true;
  if (o1 === 0 && on(a, b, c)) return true;
  if (o2 === 0 && on(a, b, d)) return true;
  if (o3 === 0 && on(c, d, a)) return true;
  if (o4 === 0 && on(c, d, b)) return true;
  return false;
}

/** The point where segments ab and cd cross (assumes they do and are not parallel). */
export function segmentIntersectionPoint(a: Pt, b: Pt, c: Pt, d: Pt): Pt {
  const r0 = b[0] - a[0];
  const r1 = b[1] - a[1];
  const s0 = d[0] - c[0];
  const s1 = d[1] - c[1];
  const den = cross(r0, r1, s0, s1);
  if (den === 0) return [(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4];
  const t = cross(c[0] - a[0], c[1] - a[1], s0, s1) / den;
  return [a[0] + t * r0, a[1] + t * r1];
}

/**
 * Where a closed polygon meets itself: pairs of edges that are not neighbours and touch, and
 * neighbouring edges that fold back over each other. Empty exactly when the polygon is a simple
 * closed curve (a Jordan curve). Quadratic in the number of edges.
 */
export function selfIntersections(poly: readonly Pt[], limit = 200): { i: number; j: number; point: Pt }[] {
  const n = poly.length;
  const out: { i: number; j: number; point: Pt }[] = [];
  if (n < 3) return out;
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    for (let j = i + 1; j < n; j++) {
      const c = poly[j];
      const d = poly[(j + 1) % n];
      const adjacent = j === i + 1 || (i === 0 && j === n - 1);
      if (adjacent) {
        // Neighbours share a vertex; they only fail if they overlap along a stretch.
        const [shared, p, q] = j === i + 1 ? [b, a, d] : [a, b, c];
        const collinear = cross(p[0] - shared[0], p[1] - shared[1], q[0] - shared[0], q[1] - shared[1]) === 0;
        const sameWay = (p[0] - shared[0]) * (q[0] - shared[0]) + (p[1] - shared[1]) * (q[1] - shared[1]) > 0;
        if (collinear && sameWay) out.push({ i, j, point: shared });
      } else if (segmentsIntersect(a, b, c, d)) {
        out.push({ i, j, point: segmentIntersectionPoint(a, b, c, d) });
      }
      if (out.length >= limit) return out;
    }
  }
  return out;
}

/** Signed area by the shoelace formula: positive for an anticlockwise polygon. */
export function signedArea(poly: readonly Pt[]): number {
  let s = 0;
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    s += a[0] * b[1] - b[0] * a[1];
  }
  return s / 2;
}

/** Perimeter of a closed polygon. */
export function perimeter(poly: readonly Pt[]): number {
  let s = 0;
  const n = poly.length;
  for (let i = 0; i < n; i++) s += Math.hypot(poly[(i + 1) % n][0] - poly[i][0], poly[(i + 1) % n][1] - poly[i][1]);
  return s;
}

/**
 * Resample a hand-drawn stroke: drop points closer than `minStep` to the last kept point, and keep
 * at most `maxPoints` (evenly spread). Used to turn a pointer trace into a manageable polygon.
 */
export function thinStroke(stroke: readonly Pt[], minStep: number, maxPoints: number): Pt[] {
  const kept: Pt[] = [];
  for (const p of stroke) {
    if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue;
    const last = kept[kept.length - 1];
    if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) >= minStep) kept.push(p);
  }
  if (kept.length <= maxPoints) return kept;
  const out: Pt[] = [];
  for (let k = 0; k < maxPoints; k++) out.push(kept[Math.floor((k * kept.length) / maxPoints)]);
  return out;
}

/** Points evenly spaced by arc length along a closed polygon. */
export function resampleClosed(poly: readonly Pt[], count: number): Pt[] {
  const n = poly.length;
  if (n === 0 || count <= 0) return [];
  const total = perimeter(poly);
  if (total === 0) return Array.from({ length: count }, () => poly[0]);
  const out: Pt[] = [];
  let edge = 0;
  let edgeStart = 0;
  let edgeLen = Math.hypot(poly[1 % n][0] - poly[0][0], poly[1 % n][1] - poly[0][1]);
  for (let k = 0; k < count; k++) {
    const target = (k * total) / count;
    while (edgeStart + edgeLen < target && edge < n - 1) {
      edgeStart += edgeLen;
      edge++;
      const a = poly[edge];
      const b = poly[(edge + 1) % n];
      edgeLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
    }
    const a = poly[edge];
    const b = poly[(edge + 1) % n];
    const t = edgeLen > 0 ? Math.min(1, Math.max(0, (target - edgeStart) / edgeLen)) : 0;
    out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
  }
  return out;
}

/** A small seeded random generator (mulberry32), so samples can be redrawn reproducibly. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}


/**
 * Folds a path in the covering plane into the unit square, splitting every segment where it crosses
 * a tile edge so each piece lies in one tile and reappears on the opposite side after the seam.
 */
export function foldIntoSquare(path: readonly Pt[]): Pt[][] {
  const out: Pt[][] = [];
  for (let k = 0; k + 1 < path.length; k++) {
    const [p, q] = [path[k], path[k + 1]];
    const ts = [0, 1];
    for (const axis of [0, 1] as const) {
      const lo = Math.min(p[axis], q[axis]);
      const hi = Math.max(p[axis], q[axis]);
      for (let c = Math.ceil(lo); c <= hi; c++) if (hi > lo) ts.push((c - p[axis]) / (q[axis] - p[axis]));
    }
    ts.sort((x, y) => x - y);
    for (let i = 0; i + 1 < ts.length; i++) {
      const [t0, t1] = [ts[i], ts[i + 1]];
      if (t1 - t0 < 1e-12) continue;
      const at = (t: number): Pt => [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])];
      const mid = at((t0 + t1) / 2);
      const [fx, fy] = [Math.floor(mid[0]), Math.floor(mid[1])];
      out.push([at(t0), at(t1)].map(([x, y]) => [x - fx, y - fy] as Pt));
    }
  }
  return out;
}

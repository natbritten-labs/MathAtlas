/**
 * Outer billiards, played outside a convex table.
 *
 * From a point p outside the polygon K, sight along the line through p that
 * touches K at a single vertex v with K on its right, and jump to the point
 * just as far beyond: T(p) = 2v − p. Each step is a half-turn about a vertex,
 * so T is a piecewise isometry — a jigsaw of rotations — and orbits never
 * spread out the way inner-billiard orbits in a stadium do.
 *
 * Neumann asked in the 1950s whether an orbit can ever escape to infinity,
 * and Moser popularised the question in the 1970s. For a table with a smooth,
 * curved boundary the answer is no (Moser's twist theorem); for a lattice
 * polygon every orbit is periodic. In 2007 Richard Schwartz showed that for
 * the Penrose kite some orbits do escape. The kite's coordinates lie in
 * Z[√5] × Z, so this file also follows kite orbits exactly, with no rounding.
 */

import type { Vec } from './table';

/** Index of the vertex v with every other vertex on the right of the ray p → v, or −1 on a singular line. */
export function pivotIndex(poly: Vec[], p: Vec): number {
  for (let i = 0; i < poly.length; i++) {
    const vx = poly[i].x - p.x;
    const vy = poly[i].y - p.y;
    let ok = true;
    for (let j = 0; j < poly.length && ok; j++) {
      if (j === i) continue;
      const c = vx * (poly[j].y - p.y) - vy * (poly[j].x - p.x);
      if (c >= -1e-12) ok = false;
    }
    if (ok) return i;
  }
  return -1;
}

/** One outer billiard step, or null when p is inside K or on a singular line. */
export function outerStep(poly: Vec[], p: Vec): Vec | null {
  const i = pivotIndex(poly, p);
  if (i < 0) return null;
  return { x: 2 * poly[i].x - p.x, y: 2 * poly[i].y - p.y };
}

export function outerOrbit(poly: Vec[], p: Vec, steps: number): Vec[] {
  const out = [p];
  let q = p;
  for (let k = 0; k < steps; k++) {
    const next = outerStep(poly, q);
    if (!next) break;
    q = next;
    out.push(q);
  }
  return out;
}

/** Smallest k ≤ max with T^k(p) = p (to within tol), or 0. */
export function outerPeriod(poly: Vec[], p: Vec, max: number, tol = 1e-7): number {
  let q = p;
  for (let k = 1; k <= max; k++) {
    const next = outerStep(poly, q);
    if (!next) return 0;
    q = next;
    if (Math.abs(q.x - p.x) < tol && Math.abs(q.y - p.y) < tol) return k;
  }
  return 0;
}

export function regularPolygon(n: number, r = 1, rotation = Math.PI / 2): Vec[] {
  return Array.from({ length: n }, (_, i) => ({
    x: r * Math.cos(rotation + (2 * Math.PI * i) / n),
    y: r * Math.sin(rotation + (2 * Math.PI * i) / n),
  }));
}

// ---------------------------------------------------------------------------
// The Penrose kite, exactly
// ---------------------------------------------------------------------------

/** (m + q√5)/2, with integer m and q: the half-integers of Z[φ]. */
export interface Surd {
  m: number;
  q: number;
}

const SQRT5 = Math.sqrt(5);

const surdValue = (s: Surd) => (s.m + s.q * SQRT5) / 2;

/** Exact sign of (m + q√5)/2 (exact while m² and 5q² stay below 2⁵³). */
export function surdSign({ m, q }: Surd): number {
  if (m >= 0 && q >= 0) return m === 0 && q === 0 ? 0 : 1;
  if (m <= 0 && q <= 0) return -1;
  const mm = m * m;
  const qq = 5 * q * q;
  if (mm === qq) return 0;
  return m > 0 ? (mm > qq ? 1 : -1) : mm > qq ? -1 : 1;
}

/** A point (x, y) with x = (m + q√5)/2 and y an integer. */
export interface KitePoint {
  x: Surd;
  y: number;
}

/**
 * Schwartz's kite K(A) with vertices (−1, 0), (0, −1), (A, 0), (0, 1),
 * anticlockwise. The Penrose kite is A = √5 − 2 = φ⁻³.
 */
const PENROSE_A: Surd = { m: -4, q: 2 };

/**
 * Schwartz's point p = (φ⁻², −1) = ((3 − √5)/2, −1). He proved (2007, with a
 * computer-assisted argument) that its forward and backward orbits are both
 * defined and unbounded.
 */
export const SCHWARTZ_POINT: KitePoint = { x: { m: 3, q: -1 }, y: -1 };

export function kiteVertices(A: Surd = PENROSE_A): KitePoint[] {
  return [
    { x: { m: -2, q: 0 }, y: 0 },
    { x: { m: 0, q: 0 }, y: -1 },
    { x: A, y: 0 },
    { x: { m: 0, q: 0 }, y: 1 },
  ];
}

/** cross(v − p, w − p), exactly; y-coordinates are integers so no surd is ever squared. */
function kiteCross(p: KitePoint, v: KitePoint, w: KitePoint): Surd {
  const vy = v.y - p.y;
  const wy = w.y - p.y;
  const vx = { m: v.x.m - p.x.m, q: v.x.q - p.x.q };
  const wx = { m: w.x.m - p.x.m, q: w.x.q - p.x.q };
  return { m: vx.m * wy - vy * wx.m, q: vx.q * wy - vy * wx.q };
}

export function kiteStep(kite: KitePoint[], p: KitePoint): KitePoint | null {
  for (let i = 0; i < kite.length; i++) {
    let ok = true;
    for (let j = 0; j < kite.length && ok; j++) {
      if (j === i) continue;
      if (surdSign(kiteCross(p, kite[i], kite[j])) >= 0) ok = false;
    }
    if (ok)
      return {
        x: { m: 2 * kite[i].x.m - p.x.m, q: 2 * kite[i].x.q - p.x.q },
        y: 2 * kite[i].y - p.y,
      };
  }
  return null;
}

export function kiteToVec(p: KitePoint): Vec {
  return { x: surdValue(p.x), y: p.y };
}

/**
 * Follow a kite orbit exactly for `steps` steps. Returns sampled points (every
 * `stride`-th), the record distances from the origin and when they were set,
 * and whether the orbit came back to its start.
 */
export function kiteOrbit(
  start: KitePoint,
  steps: number,
  stride = 1,
  kite: KitePoint[] = kiteVertices()
): { points: Vec[]; records: { step: number; radius: number }[]; returnedAt: number } {
  const points: Vec[] = [kiteToVec(start)];
  const records: { step: number; radius: number }[] = [];
  let best = 0;
  let p = start;
  for (let k = 1; k <= steps; k++) {
    const next = kiteStep(kite, p);
    if (!next) break;
    p = next;
    const v = kiteToVec(p);
    if (k % stride === 0) points.push(v);
    const r = Math.max(Math.abs(v.x), Math.abs(v.y));
    if (r > best) {
      best = r;
      records.push({ step: k, radius: r });
    }
    if (p.y === start.y && p.x.m === start.x.m && p.x.q === start.x.q) return { points, records, returnedAt: k };
  }
  return { points, records, returnedAt: 0 };
}

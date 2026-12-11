/**
 * Convex needle sets and Pál's theorem.
 *
 * A convex region contains a unit segment in direction θ exactly when its longest chord in that
 * direction has length at least 1. For a convex polygon the shortest of these longest chords equals
 * the least width (the narrowest gap between two parallel supporting lines), which can be computed
 * exactly: the narrowest gap always has one supporting line flush with an edge. So "scale the shape
 * until every direction has a unit chord" means "scale it to least width 1", and Pál's theorem
 * (1921) says the area is then at least 1/√3, with equality only for the equilateral triangle.
 */
import { type Point, type Polygon, convexHull, longestChord, polygonArea } from './geometry';
import { DISC_AREA, PAL_AREA, palTriangle } from './needle';

export const REULEAUX_AREA = (Math.PI - Math.sqrt(3)) / 2;

/** The longest chord in each of `samples` directions spread over [0°, 180°). */
export function chordProfile(poly: Polygon, samples = 360): { angle: number; chord: number }[] {
  const n = Math.max(1, Math.min(4000, Math.floor(samples)));
  const hull = convexHull(poly);
  return Array.from({ length: n }, (_, i) => {
    const angle = (Math.PI * i) / n;
    return { angle, chord: hull.length >= 2 ? longestChord(hull, angle) : 0 };
  });
}

/**
 * The least width of a convex polygon, exactly, with the direction of the supporting edge. For a
 * segment or a point the width is 0.
 */
export function minWidth(poly: Polygon): { width: number; angle: number } {
  const h = convexHull(poly);
  if (h.length < 3) return { width: 0, angle: h.length === 2 ? Math.atan2(h[1][1] - h[0][1], h[1][0] - h[0][0]) : 0 };
  let best = Infinity;
  let bestAngle = 0;
  for (let i = 0, n = h.length; i < n; i++) {
    const [ax, ay] = h[i];
    const [bx, by] = h[(i + 1) % n];
    const len = Math.hypot(bx - ax, by - ay);
    if (len < 1e-15) continue;
    let far = 0;
    for (const [x, y] of h) far = Math.max(far, Math.abs((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / len);
    if (far < best) {
      best = far;
      bestAngle = Math.atan2(by - ay, bx - ax);
    }
  }
  return { width: Number.isFinite(best) ? best : 0, angle: bestAngle };
}

/**
 * The shortest longest chord over all directions, found numerically: a dense scan followed by a
 * golden-section refinement around the best sample. Used to check that it matches the least width.
 */
export function minLongestChord(poly: Polygon, samples = 720): { chord: number; angle: number } {
  const hull = convexHull(poly);
  if (hull.length < 3) return { chord: hull.length === 2 ? 0 : 0, angle: 0 };
  const n = Math.max(8, Math.min(20000, Math.floor(samples)));
  let bi = 0;
  let bv = Infinity;
  for (let i = 0; i < n; i++) {
    const v = longestChord(hull, (Math.PI * i) / n);
    if (v < bv) {
      bv = v;
      bi = i;
    }
  }
  let lo = (Math.PI * (bi - 1)) / n;
  let hi = (Math.PI * (bi + 1)) / n;
  const g = (Math.sqrt(5) - 1) / 2;
  for (let it = 0; it < 60; it++) {
    const c = hi - g * (hi - lo);
    const d = lo + g * (hi - lo);
    if (longestChord(hull, c) <= longestChord(hull, d)) hi = d;
    else lo = c;
  }
  const angle = (lo + hi) / 2;
  const v = longestChord(hull, angle);
  return v < bv ? { chord: v, angle } : { chord: bv, angle: (Math.PI * bi) / n };
}

export function centroid(poly: Polygon): Point {
  if (!poly.length) return [0, 0];
  let a = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0, n = poly.length; i < n; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % n];
    const cr = x1 * y2 - x2 * y1;
    a += cr;
    cx += (x1 + x2) * cr;
    cy += (y1 + y2) * cr;
  }
  if (Math.abs(a) < 1e-15) {
    const sx = poly.reduce((s, p) => s + p[0], 0) / poly.length;
    const sy = poly.reduce((s, p) => s + p[1], 0) / poly.length;
    return [sx, sy];
  }
  return [cx / (3 * a), cy / (3 * a)];
}

function scaleAbout(poly: Polygon, factor: number, [cx, cy]: Point): Point[] {
  return poly.map(([x, y]) => [cx + factor * (x - cx), cy + factor * (y - cy)] as Point);
}

/**
 * The polygon scaled about its centroid until its least width is 1, so that its shortest longest
 * chord is exactly 1: the smallest copy with a unit chord in every direction. Null for a degenerate
 * polygon.
 */
export function scaledToFit(poly: Polygon): Point[] | null {
  const hull = convexHull(poly);
  const { width } = minWidth(hull);
  if (hull.length < 3 || width < 1e-12) return null;
  return scaleAbout(hull, 1 / width, centroid(hull));
}

/** The area of the polygon once scaled to least width 1 (Infinity for a degenerate polygon). */
export function fitArea(poly: Polygon): number {
  const hull = convexHull(poly);
  const { width } = minWidth(hull);
  if (hull.length < 3 || width < 1e-12) return Infinity;
  return polygonArea(hull) / (width * width);
}

/** A regular n-gon with circumradius R, centred at the origin, with a vertex at angle `phase`. */
export function regularPolygon(n: number, R = 1, phase = Math.PI / 2): Point[] {
  const m = Math.max(3, Math.min(10000, Math.floor(n)));
  return Array.from({ length: m }, (_, i) => {
    const t = phase + (2 * Math.PI * i) / m;
    return [R * Math.cos(t), R * Math.sin(t)] as Point;
  });
}

/**
 * A Reuleaux triangle of width w as a convex polygon: each side is an arc of radius w centred at
 * the opposite corner, here traced with `perArc` chords. Its area tends to (π − √3)w²/2.
 */
export function reuleauxPolygon(w = 1, perArc = 120): Point[] {
  const m = Math.max(1, Math.min(5000, Math.floor(perArc)));
  const R = w / Math.sqrt(3);
  const corners = [0, 1, 2].map((i) => {
    const t = Math.PI / 2 + (2 * Math.PI * i) / 3;
    return [R * Math.cos(t), R * Math.sin(t)] as Point;
  });
  const pts: Point[] = [];
  for (let i = 0; i < 3; i++) {
    // The arc from corner i to corner i+1, centred at corner i+2.
    const c = corners[(i + 2) % 3];
    const a = corners[i];
    const b = corners[(i + 1) % 3];
    const t0 = Math.atan2(a[1] - c[1], a[0] - c[0]);
    let t1 = Math.atan2(b[1] - c[1], b[0] - c[0]);
    while (t1 < t0) t1 += 2 * Math.PI;
    for (let j = 0; j < m; j++) {
      const t = t0 + ((t1 - t0) * j) / m;
      pts.push([c[0] + w * Math.cos(t), c[1] + w * Math.sin(t)]);
    }
  }
  return pts;
}

export interface Shape {
  id: string;
  name: string;
  /** The shape as drawn, already scaled to least width 1. */
  polygon: Point[];
  /** Its area at least width 1, computed from the polygon. */
  area: number;
  /** The exact limiting value, where one is known. */
  exact?: number;
}

function fitted(id: string, name: string, poly: Polygon, exact?: number): Shape {
  const p = scaledToFit(poly) ?? [...poly];
  const c = centroid(p);
  return { id, name, polygon: p.map(([x, y]) => [x - c[0], y - c[1]] as Point), area: fitArea(poly), exact };
}

/**
 * The shapes compared in the ranking demo, each scaled to least width 1 and measured. `ngon` sets
 * the number of sides of the regular polygon, and `resolution` the number of chords used for
 * curved shapes.
 */
export function shapeCatalogue(ngon = 5, resolution = 360): Shape[] {
  const n = Math.max(3, Math.min(60, Math.floor(ngon)));
  const res = Math.max(12, Math.min(4000, Math.floor(resolution)));
  const square: Point[] = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ];
  return [
    fitted('disc', 'Disc', regularPolygon(res), DISC_AREA),
    fitted('square', 'Square', square, 1),
    fitted('reuleaux', 'Reuleaux triangle', reuleauxPolygon(1, Math.ceil(res / 3)), REULEAUX_AREA),
    fitted('ngon', `Regular ${n}-gon`, regularPolygon(n)),
    fitted('hexagon', 'Regular hexagon', regularPolygon(6), Math.sqrt(3) / 2),
    fitted('pal', 'Equilateral triangle', palTriangle(), PAL_AREA),
  ];
}

/** A small seeded generator (mulberry32) so searches can be repeated. */
export function seeded(seed: number): () => number {
  let a = (Math.floor(seed) >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The convex hull of `n` random points in the unit disc. */
export function randomConvex(rand: () => number, n = 8): Point[] {
  const m = Math.max(3, Math.min(64, Math.floor(n)));
  for (let attempt = 0; attempt < 20; attempt++) {
    const pts: Point[] = Array.from({ length: m }, () => {
      const r = Math.sqrt(rand());
      const t = 2 * Math.PI * rand();
      return [r * Math.cos(t), r * Math.sin(t)] as Point;
    });
    const h = convexHull(pts);
    if (h.length >= 3 && minWidth(h).width > 1e-6) return h;
  }
  return palTriangle();
}

/**
 * A random search for the convex polygon of least area at least width 1: start from random hulls
 * and improve each by moving one vertex at a time, keeping a move when the fitted area falls.
 * Pál's theorem says nothing can go below 1/√3; the search should creep down towards it.
 */
export class ConvexSearch {
  private rand: () => number;
  private current: Point[];
  private currentArea: number;
  private stall = 0;
  best: Point[];
  bestArea: number;
  tried = 0;
  restarts = 0;
  /** The best area after each batch of trials, for a convergence chart. */
  history: number[] = [];
  readonly vertices: number;

  constructor(seed = 1, vertices = 8) {
    this.rand = seeded(seed);
    this.vertices = Math.max(3, Math.min(24, Math.floor(vertices)));
    this.current = randomConvex(this.rand, this.vertices);
    this.currentArea = fitArea(this.current);
    this.best = this.current;
    this.bestArea = this.currentArea;
  }

  /** Run `count` trial moves. */
  run(count: number) {
    const n = Math.max(0, Math.min(1_000_000, Math.floor(count)));
    for (let i = 0; i < n; i++) {
      this.tried++;
      if (this.stall > 400) {
        this.restarts++;
        this.current = randomConvex(this.rand, this.vertices);
        this.currentArea = fitArea(this.current);
        this.stall = 0;
      }
      const j = Math.floor(this.rand() * this.current.length);
      const size = 0.15 * Math.exp(-this.stall / 120) + 0.002;
      const moved = this.current.map((p, idx) =>
        idx === j ? ([p[0] + size * (2 * this.rand() - 1), p[1] + size * (2 * this.rand() - 1)] as Point) : p
      );
      const hull = convexHull(moved);
      const a = fitArea(hull);
      if (a < this.currentArea) {
        this.current = hull.length >= 3 ? hull : this.current;
        this.currentArea = a;
        this.stall = 0;
        if (a < this.bestArea) {
          this.bestArea = a;
          this.best = hull;
        }
      } else this.stall++;
    }
    this.history.push(this.bestArea);
    if (this.history.length > 400) this.history.splice(0, this.history.length - 400);
  }

  get currentShape(): Point[] {
    return this.current;
  }
}

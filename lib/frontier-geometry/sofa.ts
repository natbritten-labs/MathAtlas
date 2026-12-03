/**
 * The moving sofa problem, in the sofa's frame of reference.
 *
 * Hold the sofa still and move the hallway instead. At rotation angle t the
 * hallway's inner corner sits at c(t) and its two arms point along
 *   d(t) = (cos t, sin t)        and   n(t) = (−sin t, cos t).
 * In the hallway's own coordinates u = d·(p − c), v = n·(p − c) the hallway is
 *   H = { u ≤ 1, v ≤ 1, max(u, v) ≥ 0 }
 * — two unit-width arms meeting at a right angle, with the inner quadrant
 * u < 0, v < 0 cut away. A sofa that survives the whole motion lies in every
 * H(t), starts inside the first arm (0 ≤ v ≤ 1 at t = 0) and ends inside the
 * second (0 ≤ u ≤ 1 at t = π/2). The largest such sofa for a given path is the
 * intersection of all of those regions, so a sofa is really a choice of path.
 *
 * Hammersley's path puts the inner corner on a semicircle of radius r,
 * c(t) = (r cos 2t, r sin 2t); by Thales the two inner walls then always pass
 * through (±r, 0). Its area is 2r + π/2 − πr²/2, largest at r = 2/π.
 */

export interface Point {
  x: number;
  y: number;
}

/** Inner-corner positions at evenly spaced angles t_i = iπ/(2N), i = 0..N. */
export type SofaPath = Point[];

export const HAMMERSLEY_RADIUS = 2 / Math.PI;
export const HAMMERSLEY_AREA = 2 / Math.PI + Math.PI / 2;
/** Gerver's sofa, proved optimal by Jineon Baek (2024). */
export const GERVER_AREA = 2.21953166887197;
/** Kallus and Romik's computer-assisted upper bound (2018). */
export const KALLUS_ROMIK_BOUND = 2.37;

export function hammersleyArea(r: number): number {
  return 2 * r + Math.PI / 2 - (Math.PI * r * r) / 2;
}

export function pathAngle(i: number, path: SofaPath): number {
  return (i * Math.PI) / 2 / (path.length - 1);
}

export function hammersleyPath(r: number, samples = 90): SofaPath {
  const path: SofaPath = [];
  for (let i = 0; i <= samples; i++) {
    const t = (i * Math.PI) / 2 / samples;
    path.push({ x: r * Math.cos(2 * t), y: r * Math.sin(2 * t) });
  }
  return path;
}

/** Hallway coordinates (u, v) of a sofa-frame point at angle t. */
export function toHallway(p: Point, c: Point, t: number): Point {
  const dx = p.x - c.x;
  const dy = p.y - c.y;
  const ct = Math.cos(t);
  const st = Math.sin(t);
  return { x: ct * dx + st * dy, y: -st * dx + ct * dy };
}

interface HalfPlane {
  a: number;
  b: number;
  c: number; // a·x + b·y ≤ c
}

/** Sutherland–Hodgman clip of a convex polygon by a half-plane. */
function clip(poly: Point[], h: HalfPlane): Point[] {
  const out: Point[] = [];
  const f = (p: Point) => h.a * p.x + h.b * p.y - h.c;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const fp = f(p);
    const fq = f(q);
    if (fp <= 0) out.push(p);
    if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) {
      const s = fp / (fp - fq);
      out.push({ x: p.x + s * (q.x - p.x), y: p.y + s * (q.y - p.y) });
    }
  }
  return out;
}

/**
 * The convex hull constraints: both outer walls at every angle, plus the start
 * and end arms. Everything except the inner corner's bite.
 */
function outerPolygon(path: SofaPath): Point[] {
  let poly: Point[] = [
    { x: -20, y: -20 },
    { x: 20, y: -20 },
    { x: 20, y: 20 },
    { x: -20, y: 20 },
  ];
  const N = path.length - 1;
  for (let i = 0; i <= N; i++) {
    const t = pathAngle(i, path);
    const ct = Math.cos(t);
    const st = Math.sin(t);
    const c = path[i];
    // u ≤ 1
    poly = clip(poly, { a: ct, b: st, c: 1 + ct * c.x + st * c.y });
    // v ≤ 1
    poly = clip(poly, { a: -st, b: ct, c: 1 - st * c.x + ct * c.y });
  }
  // start: v ≥ 0 at t = 0
  poly = clip(poly, { a: 0, b: -1, c: -path[0].y });
  // end: u ≥ 0 at t = π/2, where d = (0, 1)
  poly = clip(poly, { a: 0, b: -1, c: -path[N].y });
  return poly;
}

/** The interval of a horizontal line y = y0 inside a convex polygon, or null. */
function polygonSlice(poly: Point[], y0: number): [number, number] | null {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    if ((p.y - y0) * (q.y - y0) <= 0 && p.y !== q.y) {
      const x = p.x + ((y0 - p.y) / (q.y - p.y)) * (q.x - p.x);
      lo = Math.min(lo, x);
      hi = Math.max(hi, x);
    } else if (p.y === y0) {
      lo = Math.min(lo, p.x);
      hi = Math.max(hi, p.x);
    }
  }
  return lo <= hi ? [lo, hi] : null;
}

/**
 * The part of y = y0 that the inner corner at angle t sweeps: {u < 0, v < 0}.
 * Both u and v are linear in x along the line, so this is an interval.
 */
function biteSlice(c: Point, t: number, y0: number): [number, number] | null {
  const ct = Math.cos(t);
  const st = Math.sin(t);
  let lo = -Infinity;
  let hi = Infinity;
  // u(x) = ct·(x − cx) + st·(y0 − cy) < 0 ;  v(x) = −st·(x − cx) + ct·(y0 − cy) < 0
  const constraints: [number, number][] = [
    [ct, st * (y0 - c.y) - ct * c.x],
    [-st, ct * (y0 - c.y) + st * c.x],
  ];
  for (const [k, m] of constraints) {
    // k·x + m < 0
    if (Math.abs(k) < 1e-15) {
      if (m >= 0) return null;
    } else if (k > 0) hi = Math.min(hi, -m / k);
    else lo = Math.max(lo, -m / k);
  }
  return lo < hi ? [lo, hi] : null;
}

/** The sofa on one horizontal line: the outer interval minus every bite. */
function sofaSlice(path: SofaPath, outer: Point[], y0: number): [number, number][] {
  const base = polygonSlice(outer, y0);
  if (!base) return [];
  const bites: [number, number][] = [];
  for (let i = 0; i < path.length; i++) {
    const b = biteSlice(path[i], pathAngle(i, path), y0);
    if (b && b[1] > base[0] && b[0] < base[1]) bites.push(b);
  }
  bites.sort((p, q) => p[0] - q[0]);
  const out: [number, number][] = [];
  let x = base[0];
  for (const [lo, hi] of bites) {
    if (lo > x) out.push([x, Math.min(lo, base[1])]);
    x = Math.max(x, hi);
    if (x >= base[1]) break;
  }
  if (x < base[1]) out.push([x, base[1]]);
  return out.filter(([a, b]) => b > a);
}

export interface SofaShape {
  outer: Point[];
  yMin: number;
  yMax: number;
  rows: { y: number; intervals: [number, number][] }[];
  area: number;
}

/** The largest sofa a path can carry, sliced into `rows` horizontal strips. */
export function carveSofa(path: SofaPath, rows = 400): SofaShape {
  const outer = outerPolygon(path);
  const ys = outer.map((p) => p.y);
  const yMin = Math.min(...ys);
  const yMax = Math.max(...ys);
  const dy = (yMax - yMin) / rows;
  const out: SofaShape['rows'] = [];
  let area = 0;
  for (let j = 0; j < rows; j++) {
    const y = yMin + (j + 0.5) * dy;
    const intervals = sofaSlice(path, outer, y);
    for (const [a, b] of intervals) area += (b - a) * dy;
    out.push({ y, intervals });
  }
  return { outer, yMin, yMax, rows: out, area };
}

/**
 * Insert `factor − 1` linearly interpolated corner positions between each pair
 * of samples, so the hallway is checked at `factor` times as many angles.
 */
export function refinePath(path: SofaPath, factor: number): SofaPath {
  if (factor <= 1) return path;
  const out: SofaPath = [];
  for (let i = 0; i < path.length - 1; i++) {
    const p = path[i];
    const q = path[i + 1];
    for (let k = 0; k < factor; k++) {
      const s = k / factor;
      out.push({ x: p.x + s * (q.x - p.x), y: p.y + s * (q.y - p.y) });
    }
  }
  out.push(path[path.length - 1]);
  return out;
}

/**
 * Area of the sofa carried by a path. Checking the hallway at finitely many
 * angles leaves slivers between consecutive positions uncut, which inflates
 * the area by an amount proportional to the angle step; carving at two step
 * sizes and extrapolating (Richardson) removes that leading error. Hammersley's
 * sofa comes out within 10⁻⁴ of 2/π + π/2 at 60 samples.
 */
export function sofaArea(path: SofaPath, rows = 400): number {
  const coarse = carveSofa(path, rows).area;
  const fine = carveSofa(refinePath(path, 2), rows).area;
  return 2 * fine - coarse;
}

/**
 * One attempt to improve a path: push a smooth bump of the inner-corner track
 * in a random direction and keep it if the carved sofa grows. This is a crude
 * hill climb, not Gerver's or Kallus–Romik's method, but it rediscovers most of
 * the gap between Hammersley and Gerver on its own.
 */
export function improvePath(
  path: SofaPath,
  area: number,
  rand: () => number,
  scale: number,
  rows = 300
): { path: SofaPath; area: number; accepted: boolean } {
  const N = path.length - 1;
  const centre = rand() * N;
  const width = 2 + rand() * N * 0.25;
  const angle = rand() * 2 * Math.PI;
  const amount = scale * (0.3 + rand());
  const dx = Math.cos(angle) * amount;
  const dy = Math.sin(angle) * amount;
  const candidate = path.map((p, i) => {
    const w = Math.exp(-(((i - centre) / width) ** 2));
    return { x: p.x + dx * w, y: p.y + dy * w };
  });
  const a = sofaArea(candidate, rows);
  return a > area ? { path: candidate, area: a, accepted: true } : { path, area, accepted: false };
}

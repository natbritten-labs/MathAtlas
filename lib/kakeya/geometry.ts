/**
 * Plane geometry for the Kakeya demos: polygon areas, convex clipping, longest chords, and the
 * exact area of a union of convex polygons.
 *
 * The union area is computed by horizontal slabs. Slice a convex polygon at height y and you get
 * an interval whose ends move linearly in y until the slice passes a vertex. The total length L(y)
 * of a union of such intervals is therefore piecewise linear, with breaks only at vertex heights
 * and at heights where two edges cross. Between consecutive breaks the midpoint rule is exact, so
 * the area is a finite sum, correct to rounding error. No pixels are involved.
 */

export type Point = readonly [number, number];
export type Polygon = readonly Point[];

const EPS = 1e-12;

/** Signed area by the shoelace formula: positive for anticlockwise vertices. */
export function signedArea(poly: Polygon): number {
  let s = 0;
  for (let i = 0, n = poly.length; i < n; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % n];
    s += x1 * y2 - x2 * y1;
  }
  return s / 2;
}

export function polygonArea(poly: Polygon): number {
  return Math.abs(signedArea(poly));
}

/** Convex hull by the monotone chain, anticlockwise, without collinear points. */
export function convexHull(points: readonly Point[]): Point[] {
  const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (pts.length < 3) return pts;
  const cross = (o: Point, a: Point, b: Point) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: Point[] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= EPS) lower.pop();
    lower.push(p);
  }
  const upper: Point[] = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= EPS) upper.pop();
    upper.push(p);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

/** Whether a polygon (either orientation) is convex; degenerate polygons count as convex. */
export function isConvex(poly: Polygon): boolean {
  let sign = 0;
  for (let i = 0, n = poly.length; i < n; i++) {
    const [ax, ay] = poly[i];
    const [bx, by] = poly[(i + 1) % n];
    const [cx, cy] = poly[(i + 2) % n];
    const z = (bx - ax) * (cy - by) - (by - ay) * (cx - bx);
    if (Math.abs(z) < EPS) continue;
    if (sign === 0) sign = Math.sign(z);
    else if (Math.sign(z) !== sign) return false;
  }
  return true;
}

export function rotate([x, y]: Point, angle: number): Point {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [c * x - s * y, s * x + c * y];
}

export function translate(poly: Polygon, dx: number, dy: number): Point[] {
  return poly.map(([x, y]) => [x + dx, y + dy] as Point);
}

/**
 * Intersection of two convex polygons (Sutherland–Hodgman), as a convex polygon, possibly empty.
 * The clipping polygon is used anticlockwise whatever its input orientation.
 */
export function clipConvex(subject: Polygon, clip: Polygon): Point[] {
  const c = signedArea(clip) < 0 ? [...clip].reverse() : clip;
  let out: Point[] = [...subject];
  for (let i = 0, n = c.length; i < n && out.length; i++) {
    const [ax, ay] = c[i];
    const [bx, by] = c[(i + 1) % n];
    const side = ([x, y]: Point) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    const input = out;
    out = [];
    for (let j = 0, m = input.length; j < m; j++) {
      const p = input[j];
      const q = input[(j + 1) % m];
      const sp = side(p);
      const sq = side(q);
      if (sp >= 0) out.push(p);
      if ((sp >= 0) !== (sq >= 0)) {
        const t = sp / (sp - sq);
        out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
      }
    }
  }
  return out;
}

/** Area of the intersection of two convex polygons. */
export function intersectionArea(a: Polygon, b: Polygon): number {
  const p = clipConvex(a, b);
  return p.length < 3 ? 0 : polygonArea(p);
}

/**
 * The slice of a convex polygon by the horizontal line at height y, as [xmin, xmax], or null if
 * the line misses it.
 */
export function sliceConvex(poly: Polygon, y: number): [number, number] | null {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0, n = poly.length; i < n; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % n];
    if ((y1 <= y && y <= y2) || (y2 <= y && y <= y1)) {
      if (Math.abs(y2 - y1) < EPS) {
        lo = Math.min(lo, x1, x2);
        hi = Math.max(hi, x1, x2);
      } else {
        const x = x1 + ((y - y1) / (y2 - y1)) * (x2 - x1);
        lo = Math.min(lo, x);
        hi = Math.max(hi, x);
      }
    }
  }
  return lo <= hi ? [lo, hi] : null;
}

/**
 * The longest chord of a convex polygon in direction `angle` (radians from the x-axis). The chord
 * length along parallel lines is a concave piecewise-linear function of the offset, so its
 * maximum is attained on a line through a vertex: exact.
 */
export function longestChord(poly: Polygon, angle: number): number {
  const r = poly.map((p) => rotate(p, -angle));
  let best = 0;
  for (const [, y] of r) {
    const s = sliceConvex(r, y);
    if (s) best = Math.max(best, s[1] - s[0]);
  }
  return best;
}

/** The width of a convex polygon perpendicular to `angle`: the extent of its projection. */
export function widthAcross(poly: Polygon, angle: number): number {
  const nx = -Math.sin(angle);
  const ny = Math.cos(angle);
  let lo = Infinity;
  let hi = -Infinity;
  for (const [x, y] of poly) {
    const d = x * nx + y * ny;
    lo = Math.min(lo, d);
    hi = Math.max(hi, d);
  }
  return hi - lo;
}

/** Intersection point of segments pq and rs, or null (parallel segments count as missing). */
export function segmentIntersection(p: Point, q: Point, r: Point, s: Point): Point | null {
  const dx1 = q[0] - p[0];
  const dy1 = q[1] - p[1];
  const dx2 = s[0] - r[0];
  const dy2 = s[1] - r[1];
  const den = dx1 * dy2 - dy1 * dx2;
  if (Math.abs(den) < EPS) return null;
  const t = ((r[0] - p[0]) * dy2 - (r[1] - p[1]) * dx2) / den;
  const u = ((r[0] - p[0]) * dy1 - (r[1] - p[1]) * dx1) / den;
  if (t < -EPS || t > 1 + EPS || u < -EPS || u > 1 + EPS) return null;
  return [p[0] + t * dx1, p[1] + t * dy1];
}

/** A δ-tube: the rectangle of the given width around the segment from a to b. */
export function tubePolygon(a: Point, b: Point, width: number): Point[] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * (width / 2);
  const ny = (dx / len) * (width / 2);
  return [
    [a[0] + nx, a[1] + ny],
    [a[0] - nx, a[1] - ny],
    [b[0] - nx, b[1] - ny],
    [b[0] + nx, b[1] + ny],
  ];
}

interface PreparedPoly {
  pts: Polygon;
  ymin: number;
  ymax: number;
}

/** Total length of a union of intervals given as a flat [lo0, hi0, lo1, hi1, …] list. */
function unionLength(intervals: number[], count: number, order: number[]): number {
  for (let i = 0; i < count; i++) order[i] = i;
  const ord = order.slice(0, count).sort((a, b) => intervals[2 * a] - intervals[2 * b]);
  let total = 0;
  let curLo = -Infinity;
  let curHi = -Infinity;
  for (const i of ord) {
    const lo = intervals[2 * i];
    const hi = intervals[2 * i + 1];
    if (lo > curHi) {
      if (curHi > curLo) total += curHi - curLo;
      curLo = lo;
      curHi = hi;
    } else if (hi > curHi) curHi = hi;
  }
  if (curHi > curLo) total += curHi - curLo;
  return total;
}

/**
 * Exact area of a union of convex polygons, computed in resumable chunks so a large union never
 * freezes the page. Call `step(budgetMs)` until `done`; `area` then holds the result. The work is
 * the edge-crossing scan (to find the slab boundaries) followed by one interval merge per slab.
 */
export class UnionAreaJob {
  readonly polys: PreparedPoly[];
  private edges: [Point, Point][] = [];
  private ys: number[] = [];
  private phase: 'crossings' | 'slabs' | 'done' = 'crossings';
  private i = 0;
  private slabs: number[] = [];
  private intervals: number[];
  private order: number[];
  /** Area accumulated so far; final once `done`. */
  area = 0;
  /** Number of slabs, known once the crossing scan has finished. */
  slabCount = 0;

  constructor(polygons: readonly Polygon[]) {
    this.polys = polygons
      .filter((p) => p.length >= 3 && p.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y)))
      .map((pts) => {
        let ymin = Infinity;
        let ymax = -Infinity;
        for (const [, y] of pts) {
          ymin = Math.min(ymin, y);
          ymax = Math.max(ymax, y);
        }
        return { pts, ymin, ymax };
      });
    for (const p of this.polys) {
      for (let k = 0, n = p.pts.length; k < n; k++) {
        this.ys.push(p.pts[k][1]);
        this.edges.push([p.pts[k], p.pts[(k + 1) % n]]);
      }
    }
    this.intervals = new Array(2 * this.polys.length).fill(0);
    this.order = new Array(this.polys.length).fill(0);
    if (!this.polys.length) this.phase = 'done';
  }

  get done(): boolean {
    return this.phase === 'done';
  }

  /** Fraction of the work finished, for a progress readout. */
  get progress(): number {
    if (this.phase === 'done') return 1;
    if (this.phase === 'crossings') return 0.3 * (this.i / Math.max(1, this.edges.length));
    return 0.3 + 0.7 * (this.i / Math.max(1, this.slabCount));
  }

  /** Work for about `budgetMs` milliseconds. Returns true while there is more to do. */
  step(budgetMs = 12): boolean {
    const t0 = performance.now();
    const edges = this.edges;
    while (this.phase === 'crossings') {
      const [p, q] = edges[this.i];
      const pyLo = Math.min(p[1], q[1]);
      const pyHi = Math.max(p[1], q[1]);
      const pxLo = Math.min(p[0], q[0]);
      const pxHi = Math.max(p[0], q[0]);
      for (let j = this.i + 1; j < edges.length; j++) {
        const [r, s] = edges[j];
        if (Math.max(r[1], s[1]) < pyLo || Math.min(r[1], s[1]) > pyHi) continue;
        if (Math.max(r[0], s[0]) < pxLo || Math.min(r[0], s[0]) > pxHi) continue;
        const x = segmentIntersection(p, q, r, s);
        if (x) this.ys.push(x[1]);
      }
      this.i++;
      if (this.i >= edges.length) this.finishCrossings();
      if (performance.now() - t0 > budgetMs) return !this.done;
    }
    while (this.phase === 'slabs') {
      const end = Math.min(this.slabCount, this.i + 64);
      for (; this.i < end; this.i++) {
        const y0 = this.slabs[this.i];
        const y1 = this.slabs[this.i + 1];
        const ym = (y0 + y1) / 2;
        let count = 0;
        for (const p of this.polys) {
          if (ym <= p.ymin || ym >= p.ymax) continue;
          const s = sliceConvex(p.pts, ym);
          if (!s) continue;
          this.intervals[2 * count] = s[0];
          this.intervals[2 * count + 1] = s[1];
          count++;
        }
        if (count) this.area += (y1 - y0) * unionLength(this.intervals, count, this.order);
      }
      if (this.i >= this.slabCount) this.phase = 'done';
      if (performance.now() - t0 > budgetMs) break;
    }
    return !this.done;
  }

  private finishCrossings() {
    const ys = this.ys.filter(Number.isFinite).sort((a, b) => a - b);
    const span = ys.length ? Math.max(1, Math.abs(ys[0]), Math.abs(ys[ys.length - 1])) : 1;
    const tol = 1e-13 * span;
    const slabs: number[] = [];
    for (const y of ys) if (!slabs.length || y - slabs[slabs.length - 1] > tol) slabs.push(y);
    this.slabs = slabs;
    this.slabCount = Math.max(0, slabs.length - 1);
    this.ys = [];
    this.i = 0;
    this.phase = this.slabCount ? 'slabs' : 'done';
  }
}

/** Exact area of a union of convex polygons, computed in one go. */
export function unionArea(polygons: readonly Polygon[]): number {
  const job = new UnionAreaJob(polygons);
  while (job.step(1e9));
  return job.area;
}

/** Sum of the areas, counting overlaps as many times as they occur. */
export function totalArea(polygons: readonly Polygon[]): number {
  return polygons.reduce((s, p) => s + polygonArea(p), 0);
}

/**
 * Besicovitch sets built from Perron trees: sliding the slivers, covering every direction with two
 * rotated trees, and measuring the exact area against the depth of the tree.
 *
 * A Perron tree from lib/kakeya/perron.ts holds a unit segment in every direction of a 90° fan
 * (45° to 135° from the x-axis). A segment and its reverse are the same set, so two trees, the
 * second turned a quarter turn, hold a unit segment in every direction of the plane.
 */
import { type Point, type Polygon, UnionAreaJob, convexHull, polygonArea } from './geometry';
import { MAX_PERRON_DEPTH, bestBoundAlpha, perronOffsets, perronTriangles, segmentInDirection } from './perron';

/** Directions are angles from the positive x-axis, in radians. */
const QUARTER = Math.PI / 2;
const FAN_START = Math.PI / 4;

/** The deepest tree the Besicovitch demos build (2⁹ triangles per tree). */
const DEMO_MAX_DEPTH = 9;

export function clampDepth(k: number, max = DEMO_MAX_DEPTH): number {
  if (!Number.isFinite(k)) return 0;
  return Math.max(0, Math.min(Math.min(max, MAX_PERRON_DEPTH), Math.floor(k)));
}

export function clampAlpha(alpha: number): number {
  if (!Number.isFinite(alpha)) return 0.75;
  return Math.min(0.99, Math.max(0.5, alpha));
}

/** Rotate a point about a centre. */
export function rotateAbout([x, y]: Point, angle: number, [cx, cy]: Point): Point {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const dx = x - cx;
  const dy = y - cy;
  return [cx + c * dx - s * dy, cy + s * dx + c * dy];
}

function rotatePolygon(poly: Polygon, angle: number, centre: Point): Point[] {
  return poly.map((p) => rotateAbout(p, angle, centre));
}

/**
 * The tree part-way through its construction: each sliver has moved the fraction `t` of the way
 * from its place in the original triangle to its place in the finished tree. Sliding never
 * rotates, so every stage keeps a unit segment in every direction of the fan.
 */
export function slidTriangles(k: number, alpha: number, t: number, base = 2): Point[][] {
  const kk = clampDepth(k, MAX_PERRON_DEPTH);
  const tt = Number.isFinite(t) ? Math.max(0, Math.min(1, t)) : 1;
  const off = perronOffsets({ k: kk, alpha: clampAlpha(alpha) }, base);
  const m = off.length;
  const w = base / m;
  const apex = base / 2;
  return off.map((dx, i) => [
    [i * w + tt * dx, 0],
    [(i + 1) * w + tt * dx, 0],
    [apex + tt * dx, 1],
  ]);
}

/** The centre the second tree is turned about: the middle of the first tree's bounding box. */
function treeCentre(triangles: readonly Polygon[]): Point {
  let x0 = Infinity;
  let x1 = -Infinity;
  for (const t of triangles) for (const [x] of t) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
  }
  return Number.isFinite(x0) ? [(x0 + x1) / 2, 0.5] : [1, 0.5];
}

export interface TreeCover {
  /** The first tree, then the second, each as anticlockwise triangles. */
  copies: [Point[][], Point[][]];
  /** All triangles together. */
  triangles: Point[][];
  /** The angle each copy is turned through (0 and a quarter turn). */
  turns: [number, number];
  centre: Point;
  /** Where the second tree has been moved to after turning. */
  shift: Point;
}

/**
 * Two Perron trees, the second turned a quarter turn about the first tree's centre and then moved
 * by `shift`, so that between them they hold a unit segment in every direction.
 */
export function twoTreeCover(k: number, alpha: number, shift: Point = [0, 0]): TreeCover {
  const first = perronTriangles({ k: clampDepth(k, MAX_PERRON_DEPTH), alpha: clampAlpha(alpha) });
  const centre = treeCentre(first);
  const [sx, sy] = [Number.isFinite(shift[0]) ? shift[0] : 0, Number.isFinite(shift[1]) ? shift[1] : 0];
  const second = first.map((t) => rotatePolygon(t, QUARTER, centre).map(([x, y]) => [x + sx, y + sy] as Point));
  return { copies: [first, second], triangles: [...first, ...second], turns: [0, QUARTER], centre, shift: [sx, sy] };
}

/** An angle reduced to [45°, 225°), the range two trees cover; a segment's direction is mod 180°. */
export function reduceDirection(angle: number): number {
  if (!Number.isFinite(angle)) return FAN_START;
  let a = (angle - FAN_START) % Math.PI;
  if (a < 0) a += Math.PI;
  return FAN_START + a;
}

/**
 * The unit segment in direction `angle` held by a two-tree cover, with the index of the copy that
 * holds it. Every direction has one.
 */
export function coverSegment(cover: TreeCover, angle: number): { copy: 0 | 1; segment: [Point, Point] } | null {
  const a = reduceDirection(angle);
  if (a <= FAN_START + QUARTER + 1e-12) {
    const seg = segmentInDirection(cover.copies[0], Math.min(a, FAN_START + QUARTER));
    return seg ? { copy: 0, segment: seg } : null;
  }
  // Undo the second copy's shift and turn, find the segment in the first tree, and redo them.
  const local = Math.max(FAN_START, a - QUARTER);
  const seg = segmentInDirection(cover.copies[0], local);
  if (!seg) return null;
  const move = (p: Point): Point => {
    const [x, y] = rotateAbout(p, QUARTER, cover.centre);
    return [x + cover.shift[0], y + cover.shift[1]];
  };
  return { copy: 1, segment: [move(seg[0]), move(seg[1])] };
}

/** Whether a point lies in a convex polygon (anticlockwise), up to a small tolerance. */
export function insideConvex(poly: Polygon, [x, y]: Point, tol = 1e-9): boolean {
  for (let i = 0, n = poly.length; i < n; i++) {
    const [ax, ay] = poly[i];
    const [bx, by] = poly[(i + 1) % n];
    if ((bx - ax) * (y - ay) - (by - ay) * (x - ax) < -tol) return false;
  }
  return true;
}

/**
 * Check a set of directions against a collection of triangles: for each sampled direction, find a
 * triangle that contains a whole unit segment in that direction (both ends inside one convex
 * triangle means the whole segment is inside). Returns the number of directions covered.
 */
export function countCoveredDirections(cover: TreeCover, samples: number): number {
  const n = Math.max(1, Math.min(100_000, Math.floor(samples)));
  let covered = 0;
  for (let i = 0; i < n; i++) {
    const angle = FAN_START + (Math.PI * (i + 0.5)) / n;
    const hit = coverSegment(cover, angle);
    if (!hit) continue;
    const [p, q] = hit.segment;
    if (cover.copies[hit.copy].some((t) => insideConvex(t, p) && insideConvex(t, q))) covered++;
  }
  return covered;
}

/** Area of the convex hull of a set of polygons. */
export function hullArea(polys: readonly Polygon[]): number {
  const pts: Point[] = [];
  for (const p of polys) pts.push(...p);
  const h = convexHull(pts);
  return h.length < 3 ? 0 : polygonArea(h);
}

export interface SweepPoint {
  k: number;
  alpha: number;
  area: number;
}

/**
 * Exact areas of Perron trees for depths 0, 1, …, maxDepth, computed in resumable chunks. With
 * `optimise` set, each depth runs a golden-section search over α in [0.5, 0.98] for the smallest
 * exact area (a dozen exact unions per depth); otherwise α is fixed.
 */
export class PerronSweep {
  readonly maxDepth: number;
  readonly alpha: number;
  readonly optimise: boolean;
  readonly points: SweepPoint[] = [];
  private k = 0;
  private job: UnionAreaJob | null = null;
  private jobAlpha = 0;
  // Golden-section state for the current depth.
  private lo = 0.5;
  private hi = 0.98;
  private c = 0;
  private d = 0;
  private fc = NaN;
  private fd = NaN;
  private evals = 0;
  private best: SweepPoint | null = null;
  static readonly SEARCH_STEPS = 12;

  constructor(maxDepth: number, alpha: number, optimise = false) {
    this.maxDepth = clampDepth(maxDepth, optimise ? 8 : DEMO_MAX_DEPTH);
    this.alpha = clampAlpha(alpha);
    this.optimise = optimise;
    this.resetSearch();
  }

  get done(): boolean {
    return this.k > this.maxDepth;
  }

  /** Depths finished, as a fraction, for a progress readout. */
  get progress(): number {
    return Math.min(1, this.points.length / (this.maxDepth + 1));
  }

  private resetSearch() {
    const g = (Math.sqrt(5) - 1) / 2;
    this.lo = 0.5;
    this.hi = 0.98;
    this.c = this.hi - g * (this.hi - this.lo);
    this.d = this.lo + g * (this.hi - this.lo);
    this.fc = NaN;
    this.fd = NaN;
    this.evals = 0;
    this.best = null;
  }

  /** The α to evaluate next at the current depth, or null when the depth is finished. */
  private nextAlpha(): number | null {
    if (!this.optimise) return this.evals === 0 ? this.alpha : null;
    if (this.k <= 1) {
      // Depth 0 does not depend on α; depth 1 has area α² + 2(1 − α)², least at α = 2/3.
      return this.evals === 0 ? (this.k === 0 ? 0.75 : 2 / 3) : null;
    }
    if (Number.isNaN(this.fc)) return this.c;
    if (Number.isNaN(this.fd)) return this.d;
    if (this.evals >= PerronSweep.SEARCH_STEPS) return null;
    const g = (Math.sqrt(5) - 1) / 2;
    if (this.fc <= this.fd) {
      this.hi = this.d;
      this.d = this.c;
      this.fd = this.fc;
      this.c = this.hi - g * (this.hi - this.lo);
      this.fc = NaN;
      return this.c;
    }
    this.lo = this.c;
    this.c = this.d;
    this.fc = this.fd;
    this.d = this.lo + g * (this.hi - this.lo);
    this.fd = NaN;
    return this.d;
  }

  private record(alpha: number, area: number) {
    this.evals++;
    if (!this.best || area < this.best.area) this.best = { k: this.k, alpha, area };
    if (this.optimise && this.k > 1) {
      if (Number.isNaN(this.fc) && Math.abs(alpha - this.c) < 1e-15) this.fc = area;
      else this.fd = area;
    }
  }

  /** Work for about `budgetMs` milliseconds. Returns true while there is more to do. */
  step(budgetMs = 12): boolean {
    const t0 = performance.now();
    while (!this.done && performance.now() - t0 < budgetMs) {
      if (!this.job) {
        const a = this.nextAlpha();
        if (a === null) {
          if (this.best) this.points.push(this.best);
          this.k++;
          this.resetSearch();
          continue;
        }
        this.jobAlpha = a;
        this.job = new UnionAreaJob(perronTriangles({ k: this.k, alpha: a }));
      }
      this.job.step(Math.max(1, budgetMs - (performance.now() - t0)));
      if (this.job.done) {
        this.record(this.jobAlpha, this.job.area);
        this.job = null;
      }
    }
    return !this.done;
  }
}

/** The α the sweep and the tree demo start from at depth k: the minimiser of the textbook bound. */
export function defaultAlpha(k: number): number {
  return k <= 1 ? 2 / 3 : bestBoundAlpha(k);
}

/**
 * The same check for a single tree: of `samples` directions spread across its fan (45° to 135°),
 * how many have a unit segment lying wholly inside one of its triangles.
 */
export function countFanDirections(triangles: readonly Polygon[], samples: number): number {
  const n = Math.max(1, Math.min(100_000, Math.floor(samples)));
  let covered = 0;
  for (let i = 0; i < n; i++) {
    const angle = FAN_START + (QUARTER * (i + 0.5)) / n;
    const seg = segmentInDirection(triangles, angle);
    if (seg && triangles.some((t) => insideConvex(t, seg[0]) && insideConvex(t, seg[1]))) covered++;
  }
  return covered;
}

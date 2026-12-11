/**
 * Box-counting (Minkowski) dimension, computed exactly on polygonal sets.
 *
 * Cover the plane with a grid of δ × δ boxes and count the boxes N(δ) that meet the set. If N(δ)
 * grows like δ^(−s) as δ shrinks, the set has box-counting dimension s: the slope of log N(δ)
 * against log(1/δ).
 *
 * Every set here is a finite union of convex pieces: polygons, segments or single points. For one
 * convex piece, its intersection with a horizontal strip of boxes is convex, so its shadow on the
 * x-axis is an interval, and a box in that strip meets the piece exactly when its x-range overlaps
 * that interval. Counting is therefore exact: a merge of integer intervals row by row, no sampling.
 * A box meets a piece when they share interior or the piece lies in the box's half-open cell
 * [iδ, (i+1)δ) × [jδ, (j+1)δ), so boxes touching only along an edge do not count.
 */
import type { Point } from './geometry';
import { perronTriangles } from './perron';

/** A convex piece: a polygon (three or more points), a segment (two) or a point (one). */
export type Piece = readonly Point[];

interface Prepared {
  pts: Piece;
  ymin: number;
  ymax: number;
  /** Whether the piece has area (a polygon that is not flat). */
  solid: boolean;
}

function flatArea(pts: Piece): number {
  let s = 0;
  for (let i = 0, n = pts.length; i < n; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % n];
    s += x1 * y2 - x2 * y1;
  }
  return Math.abs(s) / 2;
}

function prepare(pieces: readonly Piece[]): Prepared[] {
  return pieces
    .filter((p) => p.length >= 1 && p.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y)))
    .map((pts) => {
      let ymin = Infinity;
      let ymax = -Infinity;
      for (const [, y] of pts) {
        ymin = Math.min(ymin, y);
        ymax = Math.max(ymax, y);
      }
      return { pts, ymin, ymax, solid: pts.length >= 3 && flatArea(pts) > 1e-18 };
    });
}

/** The x-range of a convex piece intersected with the strip y0 ≤ y ≤ y1, or null. */
function stripRange(pts: Piece, y0: number, y1: number): [number, number] | null {
  let lo = Infinity;
  let hi = -Infinity;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const [x, y] = pts[i];
    if (y >= y0 && y <= y1) {
      lo = Math.min(lo, x);
      hi = Math.max(hi, x);
    }
    if (n === 1) break;
    const [x2, y2] = pts[(i + 1) % n];
    if (y2 === y) continue;
    for (const yy of [y0, y1]) {
      if ((y - yy) * (y2 - yy) < 0) {
        const xx = x + ((yy - y) / (y2 - y)) * (x2 - x);
        lo = Math.min(lo, xx);
        hi = Math.max(hi, xx);
      }
    }
  }
  return lo <= hi ? [lo, hi] : null;
}

/**
 * Cell indices [first, last] met by an interval. For a solid piece the cells are open, so a cell
 * that only touches the interval at an end does not count; otherwise cells are half-open.
 */
function cellRange(a: number, b: number, delta: number, solid: boolean): [number, number] {
  const first = Math.floor(snap(a / delta));
  if (!solid || b <= a) return [first, Math.max(first, Math.floor(snap(b / delta)))];
  return [first, Math.max(first, Math.ceil(snap(b / delta)) - 1)];
}

/** Round a cell coordinate to the nearest whole number when it is within rounding error of it. */
function snap(t: number): number {
  const r = Math.round(t);
  return Math.abs(t - r) < 1e-9 * Math.max(1, Math.abs(t)) ? r : t;
}

/**
 * The number of δ-boxes of the grid with corners at multiples of δ that meet the union of the
 * pieces. Exact. The cost is about (rows spanned by each piece) summed over the pieces.
 */
export class BoxCounter {
  private prepared: Prepared[];
  /** Number of pieces actually used (non-finite ones are dropped). */
  readonly size: number;

  constructor(pieces: readonly Piece[]) {
    this.prepared = prepare(pieces);
    this.size = this.prepared.length;
  }

  /** Also lists the boxes as [column, row] when `boxes` is given (for drawing; keep δ coarse). */
  count(delta: number, boxes?: [number, number][]): number {
    if (!(delta > 0) || !Number.isFinite(delta) || !this.prepared.length) return 0;
    const rows = new Map<number, number[]>();
    for (const p of this.prepared) {
      const [r0, r1] = cellRange(p.ymin, p.ymax, delta, p.solid);
      for (let r = r0; r <= r1; r++) {
        const y0 = Math.max(p.ymin, r * delta);
        const y1 = Math.min(p.ymax, (r + 1) * delta);
        if (y0 > y1) continue;
        const range = stripRange(p.pts, y0, y1);
        if (!range) continue;
        const [c0, c1] = cellRange(range[0], range[1], delta, p.solid);
        let list = rows.get(r);
        if (!list) rows.set(r, (list = []));
        list.push(c0, c1);
      }
    }
    let total = 0;
    for (const [r, list] of rows) {
      const order = Array.from({ length: list.length / 2 }, (_, i) => i).sort((a, b) => list[2 * a] - list[2 * b]);
      let curLo = NaN;
      let curHi = NaN;
      const flush = () => {
        if (Number.isNaN(curLo)) return;
        total += curHi - curLo + 1;
        if (boxes) for (let c = curLo; c <= curHi; c++) boxes.push([c, r]);
      };
      for (const i of order) {
        const lo = list[2 * i];
        const hi = list[2 * i + 1];
        if (Number.isNaN(curLo) || lo > curHi + 1) {
          flush();
          curLo = lo;
          curHi = hi;
        } else if (hi > curHi) curHi = hi;
      }
      flush();
    }
    return total;
  }
}

/** Least-squares line y = a + b·x; returns the slope b, intercept a and r². */
export function fitLine(xs: readonly number[], ys: readonly number[]): { slope: number; intercept: number; r2: number } {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return { slope: NaN, intercept: NaN, r2: NaN };
  let sx = 0;
  let sy = 0;
  for (let i = 0; i < n; i++) {
    sx += xs[i];
    sy += ys[i];
  }
  const mx = sx / n;
  const my = sy / n;
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    sxx += (xs[i] - mx) ** 2;
    sxy += (xs[i] - mx) * (ys[i] - my);
    syy += (ys[i] - my) ** 2;
  }
  if (sxx < 1e-300) return { slope: NaN, intercept: NaN, r2: NaN };
  const slope = sxy / sxx;
  return { slope, intercept: my - slope * mx, r2: syy > 0 ? (sxy * sxy) / (sxx * syy) : 1 };
}

/** Scales δ = 2^(−j) for j from `from` to `to` (inclusive), in steps of `step`. */
export function dyadicScales(from: number, to: number, step = 0.5): number[] {
  const out: number[] = [];
  const s = Math.max(0.05, step);
  for (let j = from; j <= to + 1e-9; j += s) out.push(2 ** -j);
  return out;
}

interface ScalePoint {
  delta: number;
  count: number;
}

/** The slope of log N(δ) against log(1/δ) over the given measurements: the dimension estimate. */
export function dimensionEstimate(points: readonly ScalePoint[]): { slope: number; intercept: number; r2: number } {
  const good = points.filter((p) => p.count > 0 && p.delta > 0);
  return fitLine(
    good.map((p) => Math.log(1 / p.delta)),
    good.map((p) => Math.log(p.count))
  );
}

// ---------------------------------------------------------------------------------------------
// The sets. Each fits in the unit square [0, 1]² (the Perron tree is scaled to fit).

/** Cantor dust: the product of two middle-thirds Cantor sets, as 4^level squares. Dimension log 4/log 3. */
export function cantorDust(level: number): Piece[] {
  const L = Math.max(0, Math.min(8, Math.floor(level)));
  let intervals: [number, number][] = [[0, 1]];
  for (let i = 0; i < L; i++) {
    intervals = intervals.flatMap(([a, b]) => {
      const t = (b - a) / 3;
      return [
        [a, a + t],
        [b - t, b],
      ] as [number, number][];
    });
  }
  const out: Piece[] = [];
  for (const [x0, x1] of intervals)
    for (const [y0, y1] of intervals)
      out.push([
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ]);
  return out;
}

/** The Sierpinski triangle as 3^level filled triangles (right-angled, in the unit square). Dimension log 3/log 2. */
export function sierpinski(level: number): Piece[] {
  const L = Math.max(0, Math.min(10, Math.floor(level)));
  let tris: [number, number, number][] = [[0, 0, 1]]; // corner x, corner y, size
  for (let i = 0; i < L; i++) {
    tris = tris.flatMap(([x, y, s]) => {
      const h = s / 2;
      return [
        [x, y, h],
        [x + h, y, h],
        [x, y + h, h],
      ] as [number, number, number][];
    });
  }
  return tris.map(([x, y, s]) => [
    [x, y],
    [x + s, y],
    [x, y + s],
  ]);
}

/** The Koch curve from (0, 0.2) to (1, 0.2) as 4^level segments. Dimension log 4/log 3. */
export function kochCurve(level: number): Piece[] {
  const L = Math.max(0, Math.min(8, Math.floor(level)));
  let pts: Point[] = [
    [0, 0.2],
    [1, 0.2],
  ];
  const c = Math.cos(Math.PI / 3);
  const s = Math.sin(Math.PI / 3);
  for (let i = 0; i < L; i++) {
    const next: Point[] = [pts[0]];
    for (let j = 0; j + 1 < pts.length; j++) {
      const [ax, ay] = pts[j];
      const [bx, by] = pts[j + 1];
      const dx = (bx - ax) / 3;
      const dy = (by - ay) / 3;
      const p1: Point = [ax + dx, ay + dy];
      const p3: Point = [ax + 2 * dx, ay + 2 * dy];
      const p2: Point = [p1[0] + c * dx - s * dy, p1[1] + s * dx + c * dy];
      next.push(p1, p2, p3, [bx, by]);
    }
    pts = next;
  }
  const out: Piece[] = [];
  for (let j = 0; j + 1 < pts.length; j++) out.push([pts[j], pts[j + 1]]);
  return out;
}

/** A single segment across the square. Dimension 1. */
export function lineSegment(): Piece[] {
  return [
    [
      [0.05, 0.1],
      [0.95, 0.83],
    ],
  ];
}

/** The filled unit square. Dimension 2. */
export function filledSquare(): Piece[] {
  return [
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
  ];
}

/** `n` random points in the unit square (seeded). A finite set: dimension 0, though it looks 2 at coarse scales. */
export function randomPoints(n: number, seed = 7): Piece[] {
  const m = Math.max(1, Math.min(200_000, Math.floor(n)));
  let a = (Math.floor(seed) >>> 0) || 1;
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Array.from({ length: m }, () => [[rand(), rand()] as Point]);
}

/** A Perron tree of depth k scaled into the unit square (base 2, height 1 becomes width 1). */
export function perronRegion(k: number, alpha: number): Piece[] {
  const tris = perronTriangles({ k, alpha });
  let x0 = Infinity;
  let x1 = -Infinity;
  for (const t of tris) for (const [x] of t) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
  }
  const s = 1 / Math.max(1, x1 - x0);
  return tris.map((t) => t.map(([x, y]) => [(x - x0) * s, 0.5 - 0.5 * s + y * s] as Point));
}

interface SetInfo {
  id: string;
  name: string;
  /** The name as it reads mid-sentence, e.g. "the Koch curve". */
  phrase: string;
  /** The theoretical box-counting dimension, where known. */
  dimension: number | null;
  dimensionText: string;
}

export const SETS: SetInfo[] = [
  { id: 'cantor', phrase: 'the Cantor dust', name: 'Cantor dust', dimension: Math.log(4) / Math.log(3), dimensionText: 'log 4 / log 3' },
  { id: 'sierpinski', phrase: 'the Sierpinski triangle', name: 'Sierpinski triangle', dimension: Math.log(3) / Math.log(2), dimensionText: 'log 3 / log 2' },
  { id: 'koch', phrase: 'the Koch curve', name: 'Koch curve', dimension: Math.log(4) / Math.log(3), dimensionText: 'log 4 / log 3' },
  { id: 'segment', phrase: 'a segment', name: 'Segment', dimension: 1, dimensionText: '1' },
  { id: 'square', phrase: 'the filled square', name: 'Filled square', dimension: 2, dimensionText: '2' },
  { id: 'random', phrase: 'the random points', name: 'Random points', dimension: 0, dimensionText: '0 (a finite set)' },
  { id: 'perron', phrase: 'the Perron tree', name: 'Perron tree', dimension: 2, dimensionText: '2 (positive area)' },
];

/** The pieces for a set, at the resolution the demos use. */
export function setPieces(id: string, opts: { randomCount?: number; perronDepth?: number } = {}): Piece[] {
  switch (id) {
    case 'cantor':
      return cantorDust(7);
    case 'sierpinski':
      return sierpinski(9);
    case 'koch':
      return kochCurve(7);
    case 'segment':
      return lineSegment();
    case 'square':
      return filledSquare();
    case 'random':
      return randomPoints(opts.randomCount ?? 2000);
    case 'perron':
      return perronRegion(opts.perronDepth ?? 6, 0.8);
    default:
      return [];
  }
}

/** The finest scale at which a set's pieces still stand in for the set itself. */
export function finestScale(id: string): number {
  switch (id) {
    case 'cantor':
      return 3 ** -7;
    case 'sierpinski':
      return 2 ** -9;
    case 'koch':
      return 3 ** -7;
    default:
      return 2 ** -11;
  }
}

// ---------------------------------------------------------------------------------------------
// The set {1/n : n ≥ 1}: box dimension 1/2, Hausdorff dimension 0.

/**
 * The number of δ-cells [iδ, (i+1)δ) that contain one of 1, 1/2, …, 1/N. Exact, in O(√(1/δ)) steps:
 * from the first n at which consecutive points are less than δ apart, the points visit every cell
 * between 1/N and 1/n, so the rest is counted in one go.
 */
export function inverseSequenceBoxes(N: number, delta: number): number {
  const M = Math.max(1, Math.min(1e12, Math.floor(N)));
  if (!(delta > 0) || !Number.isFinite(delta)) return 0;
  let count = 0;
  let last = NaN;
  let n = 1;
  for (; n <= M; n++) {
    const cell = Math.floor(1 / n / delta);
    if (cell !== last) {
      count++;
      last = cell;
    }
    if (1 / n - 1 / (n + 1) < delta) break;
  }
  if (n >= M) return count;
  // Cells from that of 1/M up to the one below `last`, all hit.
  const lowest = Math.floor(1 / M / delta);
  return count + Math.max(0, last - lowest);
}

/**
 * The cheapest cover of {1, 1/2, …} found for the s-dimensional Hausdorff sum Σ (diam Uᵢ)^s: give
 * each of 1, 1/2, …, 1/(m−1) its own interval of length η and cover the tail [0, 1/m] by one
 * interval, minimising over m. As η → 0 the sum tends to 0 for every s > 0, which is why the
 * Hausdorff dimension is 0.
 */
export function hausdorffCoverSum(s: number, eta: number, mMax = 1e300): { sum: number; m: number } {
  if (!(s > 0) || !(eta > 0)) return { sum: s <= 0 ? Infinity : NaN, m: 1 };
  // f(m) = (m − 1)η^s + m^(−s) is convex in m; its minimum is near m* = (s/η^s)^(1/(1+s)).
  const es = eta ** s;
  const star = (s / es) ** (1 / (1 + s));
  let best = { sum: Infinity, m: 1 };
  for (const m0 of [1, Math.floor(star), Math.ceil(star)]) {
    const m = Math.max(1, Math.min(mMax, m0));
    const sum = (m - 1) * es + m ** -s;
    if (sum < best.sum) best = { sum, m };
  }
  return best;
}

/**
 * The area of the box cover, N(δ)·δ², for a δ-neighbourhood view: it stays near the area for a set
 * of positive area, falls like δ^(2−s) for a set of dimension s < 2, and falls slower than any
 * power of δ for a set of dimension 2 and area zero.
 */
export function coverArea(count: number, delta: number): number {
  return count * delta * delta;
}

/** Perron trees matched to scale δ: depth k with 2ᵏ slivers of width about δ (k at most 9). */
export function matchedPerronDepth(delta: number): number {
  if (!(delta > 0)) return 0;
  return Math.max(0, Math.min(9, Math.round(Math.log2(2 / delta))));
}

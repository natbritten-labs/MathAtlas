/**
 * δ-tubes in the plane, their overlap multiplicity, and the Kakeya maximal function.
 *
 * A family here is N unit segments thickened to width δ = 1/N, one per direction, with the
 * directions those of the N elementary triangles of a Perron tree (they fill the fan from 45° to
 * 135° and are at least 1/N apart). The same directions are placed three ways: at random, all
 * through one point (a bush), or packed into a Perron tree.
 *
 * Multiplicities and the maximal function are measured on a raster, at a stated resolution: a pixel
 * belongs to a tube when its centre does. The L² overlap ‖Σ χ_T‖₂² = Σ_{T,T'} |T ∩ T'| is also
 * computed exactly, pair by pair, with convex clipping.
 */
import { type Point, type Polygon, intersectionArea, rotate, sliceConvex, tubePolygon } from './geometry';
import { bestBoundAlpha, perronTriangles } from './perron';
import { rng } from './tubes3d';

export type PlanarFamily = 'random' | 'bush' | 'perron';

/** Depths allowed for a tube family: 2ᵏ tubes, from 4 to 512. */
export const MIN_TUBE_DEPTH = 2;
export const MAX_TUBE_DEPTH = 9;

interface PlanarTube {
  /** The unit segment at the tube's core. */
  a: Point;
  b: Point;
  /** Its direction, in radians from the positive x-axis, in (0, π). */
  angle: number;
}

export interface TubeFamily {
  kind: PlanarFamily;
  tubes: PlanarTube[];
  /** Tube width; also the least gap between directions. */
  delta: number;
  /** The tubes as rectangles. */
  polygons: Point[][];
}

const clampDepth = (k: number) => Math.max(MIN_TUBE_DEPTH, Math.min(MAX_TUBE_DEPTH, Math.floor(Number.isFinite(k) ? k : MIN_TUBE_DEPTH)));

/** The directions of the 2ᵏ elementary triangles of a Perron tree on the base [0, 2], apex height 1. */
export function fanDirections(k: number): number[] {
  const m = 2 ** clampDepth(k);
  const w = 2 / m;
  return Array.from({ length: m }, (_, i) => Math.atan2(1, 1 - (i + 0.5) * w));
}

/** The unit segment with the given midpoint and direction. */
function centred([mx, my]: Point, angle: number): [Point, Point] {
  const dx = 0.5 * Math.cos(angle);
  const dy = 0.5 * Math.sin(angle);
  return [
    [mx - dx, my - dy],
    [mx + dx, my + dy],
  ];
}

/**
 * A family of 2ᵏ δ-tubes with δ = 2⁻ᵏ in the fan directions.
 *  - random: midpoints uniform in [0, 2] × [0, 1];
 *  - bush: every midpoint at (1, 1/2);
 *  - perron: each tube runs from the apex of its triangle in a Perron tree (with the α that
 *    minimises the textbook bound) a unit distance down its own axis.
 */
export function planarFamily(kind: PlanarFamily, k: number, seed = 1): TubeFamily {
  const kk = clampDepth(k);
  const angles = fanDirections(kk);
  const delta = 1 / angles.length;
  const r = rng(seed);
  let tubes: PlanarTube[];
  if (kind === 'perron') {
    const tris = perronTriangles({ k: kk, alpha: bestBoundAlpha(kk) });
    tubes = tris.map(([, , apex], i) => {
      const t = angles[i];
      return { a: [apex[0] - Math.cos(t), apex[1] - Math.sin(t)], b: apex, angle: t };
    });
  } else {
    tubes = angles.map((t) => {
      const m: Point = kind === 'bush' ? [1, 0.5] : [2 * r(), r()];
      const [a, b] = centred(m, t);
      return { a, b, angle: t };
    });
  }
  return { kind, tubes, delta, polygons: tubes.map((t) => tubePolygon(t.a, t.b, delta)) };
}

/** Rotate a family of polygons by `angle` about the point c. */
function rotatePolygons(polys: readonly Polygon[], angle: number, c: Point): Point[][] {
  return polys.map((p) => p.map(([x, y]) => {
    const [u, v] = rotate([x - c[0], y - c[1]], angle);
    return [u + c[0], v + c[1]] as Point;
  }));
}

/** Bounding box [xmin, xmax, ymin, ymax] of some polygons, with a margin. */
export function boundingBox(polys: readonly Polygon[], margin = 0): [number, number, number, number] {
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const p of polys) {
    for (const [x, y] of p) {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (!(x1 >= x0)) return [0, 1, 0, 1];
  return [x0 - margin, x1 + margin, y0 - margin, y1 + margin];
}

/** A grid of square pixels of side h, with lower-left corner (x0, y0), holding counts. */
interface Raster {
  nx: number;
  ny: number;
  x0: number;
  y0: number;
  h: number;
  counts: Uint16Array;
}

/** The most pixels a raster may have. */
const MAX_RASTER_PIXELS = 4_000_000;

/**
 * An empty raster covering the box with pixels of side about h (enlarged if needed to stay
 * under MAX_RASTER_PIXELS).
 */
export function makeRaster([x0, x1, y0, y1]: [number, number, number, number], h: number): Raster {
  const w = Math.max(1e-6, x1 - x0);
  const ht = Math.max(1e-6, y1 - y0);
  let side = Math.max(1e-6, Number.isFinite(h) ? h : 0.01);
  if ((w / side) * (ht / side) > MAX_RASTER_PIXELS) side = Math.sqrt((w * ht) / MAX_RASTER_PIXELS);
  const nx = Math.max(1, Math.ceil(w / side));
  const ny = Math.max(1, Math.ceil(ht / side));
  return { nx, ny, x0, y0, h: side, counts: new Uint16Array(nx * ny) };
}

/** Add one to every pixel whose centre lies in the convex polygon. */
function addPolygon(r: Raster, poly: Polygon) {
  let ymin = Infinity;
  let ymax = -Infinity;
  for (const [, y] of poly) {
    ymin = Math.min(ymin, y);
    ymax = Math.max(ymax, y);
  }
  const j0 = Math.max(0, Math.ceil((ymin - r.y0) / r.h - 0.5));
  const j1 = Math.min(r.ny - 1, Math.floor((ymax - r.y0) / r.h - 0.5));
  for (let j = j0; j <= j1; j++) {
    const s = sliceConvex(poly, r.y0 + (j + 0.5) * r.h);
    if (!s) continue;
    const i0 = Math.max(0, Math.ceil((s[0] - r.x0) / r.h - 0.5));
    const i1 = Math.min(r.nx - 1, Math.floor((s[1] - r.x0) / r.h - 0.5));
    const row = j * r.nx;
    for (let i = i0; i <= i1; i++) if (r.counts[row + i] < 65535) r.counts[row + i]++;
  }
}

/** A raster of the multiplicity of a family of convex polygons. */
export function rasterize(polys: readonly Polygon[], h: number, margin = 0.02): Raster {
  const r = makeRaster(boundingBox(polys, margin), h);
  for (const p of polys) addPolygon(r, p);
  return r;
}

export interface MultiplicityStats {
  /** Pixels covered at least once. */
  covered: number;
  /** Covered area, covered × h². */
  unionArea: number;
  /** Σ counts × h², the sum of the tube areas as the raster sees them. */
  sumArea: number;
  /** Σ counts² × h², the raster's value of ‖Σ χ_T‖₂². */
  l2Squared: number;
  maxMultiplicity: number;
  /** histogram[m] = number of pixels covered exactly m times, for m ≥ 1 (histogram[0] = 0). */
  histogram: number[];
}

export function multiplicityStats(r: Raster): MultiplicityStats {
  const histogram: number[] = [0];
  let covered = 0;
  let sum = 0;
  let sq = 0;
  let max = 0;
  const c = r.counts;
  for (let i = 0; i < c.length; i++) {
    const m = c[i];
    if (!m) continue;
    covered++;
    sum += m;
    sq += m * m;
    if (m > max) max = m;
    while (histogram.length <= m) histogram.push(0);
    histogram[m]++;
  }
  const a = r.h * r.h;
  return { covered, unionArea: covered * a, sumArea: sum * a, l2Squared: sq * a, maxMultiplicity: max, histogram };
}

/**
 * The raster shrunk to outW × outH cells, each holding the largest count among the pixels it
 * covers (so a thin tube stays visible). Row 0 is the top row.
 */
export function downsampleMax(r: Raster, outW: number, outH: number): { w: number; h: number; values: Uint16Array } {
  const w = Math.max(1, Math.min(r.nx, Math.floor(outW)));
  const h = Math.max(1, Math.min(r.ny, Math.floor(outH)));
  const values = new Uint16Array(w * h);
  for (let j = 0; j < r.ny; j++) {
    const oj = h - 1 - Math.min(h - 1, Math.floor((j * h) / r.ny));
    const row = j * r.nx;
    for (let i = 0; i < r.nx; i++) {
      const m = r.counts[row + i];
      if (!m) continue;
      const o = oj * w + Math.min(w - 1, Math.floor((i * w) / r.nx));
      if (m > values[o]) values[o] = m;
    }
  }
  return { w, h, values };
}

/* ------------------------------------------------------------------------------------------ */
/* The L² overlap, exactly                                                                     */
/* ------------------------------------------------------------------------------------------ */

/**
 * Córdoba's bound for ‖Σ χ_T‖₂² = Σ_{T,T'} |T ∩ T'|: two δ-strips at angle θ meet in a
 * parallelogram of area δ²/sin θ, and T ∩ T' also lies inside T, of area δ. So
 * ‖Σ χ_T‖₂² ≤ Σ_T |T| + Σ_{T ≠ T'} min(δ, δ²/|sin θ|). It depends only on the directions.
 */
export function cordobaBound(angles: readonly number[], delta: number): number {
  let s = angles.length * delta;
  for (let i = 0; i < angles.length; i++) {
    for (let j = i + 1; j < angles.length; j++) {
      const sn = Math.abs(Math.sin(angles[i] - angles[j]));
      s += 2 * (sn > delta ? (delta * delta) / sn : delta);
    }
  }
  return s;
}

/** Exact ‖Σ χ_T‖₂² for polygons, computed in resumable chunks (pairs with disjoint boxes skipped). */
export class OverlapJob {
  private readonly polys: readonly Polygon[];
  private readonly boxes: [number, number, number, number][];
  private i = 0;
  private j = 1;
  /** Σ_{T,T'} |T ∩ T'|, including T = T'; final once `done`. */
  value = 0;
  done = false;

  constructor(polys: readonly Polygon[]) {
    this.polys = polys;
    this.boxes = polys.map((p) => boundingBox([p]));
    for (const p of polys) this.value += intersectionArea(p, p);
    this.done = polys.length < 2;
  }

  get progress(): number {
    const n = this.polys.length;
    if (this.done || n < 2) return 1;
    // Pairs (i, j) with j > i done so far, over n(n − 1)/2.
    const before = this.i * n - (this.i * (this.i + 1)) / 2;
    return Math.min(1, (before + (this.j - this.i - 1)) / ((n * (n - 1)) / 2));
  }

  step(budgetMs = 10): boolean {
    const t0 = performance.now();
    const n = this.polys.length;
    while (!this.done) {
      for (let c = 0; c < 256 && !this.done; c++) {
        const A = this.boxes[this.i];
        const B = this.boxes[this.j];
        if (A[0] <= B[1] && B[0] <= A[1] && A[2] <= B[3] && B[2] <= A[3]) {
          this.value += 2 * intersectionArea(this.polys[this.i], this.polys[this.j]);
        }
        this.j++;
        if (this.j >= n) {
          this.i++;
          this.j = this.i + 1;
          if (this.i >= n - 1) this.done = true;
        }
      }
      if (performance.now() - t0 > budgetMs) break;
    }
    return !this.done;
  }
}

/** Exact ‖Σ χ_T‖₂² in one go. */
export function overlapL2Squared(polys: readonly Polygon[]): number {
  const job = new OverlapJob(polys);
  while (job.step(1e9));
  return job.value;
}

/* ------------------------------------------------------------------------------------------ */
/* The Kakeya maximal function                                                                 */
/* ------------------------------------------------------------------------------------------ */

export type TestSet = 'disc' | 'perron' | 'bundle' | 'blobs';

/**
 * The set whose indicator f is fed to the maximal function, as convex polygons, for tube width
 * δ = 2⁻ᵏ:
 *  - disc: the disc of diameter 1 centred at (1, 1/2) (as a 256-gon), the union of a full bush;
 *  - perron: two Perron tube families at depth k, the second turned by 90° about (1, 1/2), so
 *    that between them they hold a δ-tube in every direction;
 *  - bundle: eight parallel vertical δ-tubes, 2δ apart;
 *  - blobs: twelve small discs placed at random.
 */
export function testSetPolygons(set: TestSet, k: number, seed = 3): Point[][] {
  const kk = clampDepth(k);
  const delta = 2 ** -kk;
  const circle = (cx: number, cy: number, rad: number, sides = 96): Point[] =>
    Array.from({ length: sides }, (_, i) => [cx + rad * Math.cos((2 * Math.PI * i) / sides), cy + rad * Math.sin((2 * Math.PI * i) / sides)] as Point);
  if (set === 'disc') return [circle(1, 0.5, 0.5, 256)];
  if (set === 'bundle') {
    return Array.from({ length: 8 }, (_, i) => {
      const x = 1 + (i - 3.5) * 2 * delta;
      return tubePolygon([x, 0], [x, 1], delta);
    });
  }
  if (set === 'blobs') {
    const r = rng(seed);
    return Array.from({ length: 12 }, () => circle(0.1 + 1.8 * r(), 0.1 + 0.8 * r(), 0.05 + 0.05 * r()));
  }
  const fam = planarFamily('perron', kk).polygons;
  const c = centreOf(fam);
  const moved = fam.map((p) => p.map(([x, y]) => [x - c[0] + 1, y - c[1] + 0.5] as Point));
  return [...moved, ...rotatePolygons(moved, Math.PI / 2, [1, 0.5])];
}

function centreOf(polys: readonly Polygon[]): Point {
  const [x0, x1, y0, y1] = boundingBox(polys);
  return [(x0 + x1) / 2, (y0 + y1) / 2];
}

/** A set given by its pixels: their centres, and the area of one pixel. */
interface PixelSet {
  xs: Float64Array;
  ys: Float64Array;
  pixelArea: number;
  /** ‖f‖₁ = ‖f‖₂² = the set's area as the raster sees it. */
  area: number;
}

/** The pixels of a union of convex polygons at resolution h. */
export function pixelSet(polys: readonly Polygon[], h: number): PixelSet {
  const r = rasterize(polys, h, 0.01);
  let n = 0;
  for (let i = 0; i < r.counts.length; i++) if (r.counts[i]) n++;
  const xs = new Float64Array(n);
  const ys = new Float64Array(n);
  let c = 0;
  for (let j = 0; j < r.ny; j++) {
    for (let i = 0; i < r.nx; i++) {
      if (!r.counts[j * r.nx + i]) continue;
      xs[c] = r.x0 + (i + 0.5) * r.h;
      ys[c] = r.y0 + (j + 0.5) * r.h;
      c++;
    }
  }
  const pixelArea = r.h * r.h;
  return { xs, ys, pixelArea, area: n * pixelArea };
}

/** Bins along each tube: the tube's length is split into this many cells. */
const ALONG_BINS = 40;

/**
 * f*_δ(e) for f the indicator of a pixel set: the largest average of f over a δ-tube (a 1 × δ
 * rectangle) in direction e. Pixels are binned in the tube's own coordinates, along e in cells of
 * length 1/40 and across e in cells of width δ/2; a tube is a window of 40 × 2 cells, and the
 * supremum is taken over all window positions. The result is capped at 1, which binning can
 * otherwise overshoot slightly.
 */
export function maximalAt(set: PixelSet, angle: number, delta: number): number {
  return maximalTube(set, angle, delta).value;
}

/** f*_δ(e) together with the centre of a tube that attains it (null for an empty set). */
export function maximalTube(set: PixelSet, angle: number, delta: number): { value: number; centre: Point | null } {
  const n = set.xs.length;
  if (!n || !(delta > 0)) return { value: 0, centre: null };
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const du = 1 / ALONG_BINS;
  const dv = delta / 2;
  let umin = Infinity;
  let umax = -Infinity;
  let vmin = Infinity;
  let vmax = -Infinity;
  const us = new Float64Array(n);
  const vs = new Float64Array(n);
  for (let p = 0; p < n; p++) {
    const u = set.xs[p] * c + set.ys[p] * s;
    const v = -set.xs[p] * s + set.ys[p] * c;
    us[p] = u;
    vs[p] = v;
    if (u < umin) umin = u;
    if (u > umax) umax = u;
    if (v < vmin) vmin = v;
    if (v > vmax) vmax = v;
  }
  const nu = Math.floor((umax - umin) / du) + 1;
  const nv = Math.floor((vmax - vmin) / dv) + 1;
  if (nu * nv > 8_000_000) return { value: Number.NaN, centre: null };
  const grid = new Float64Array(nu * nv);
  for (let p = 0; p < n; p++) {
    const iu = Math.min(nu - 1, Math.floor((us[p] - umin) / du));
    const iv = Math.min(nv - 1, Math.floor((vs[p] - vmin) / dv));
    grid[iv * nu + iu] += 1;
  }
  let best = 0;
  let bestU = 0;
  let bestV = 0;
  const row = new Float64Array(nu);
  for (let iv = 0; iv < nv; iv++) {
    // Two neighbouring rows across the tube make its width δ.
    for (let iu = 0; iu < nu; iu++) row[iu] = grid[iv * nu + iu] + (iv + 1 < nv ? grid[(iv + 1) * nu + iu] : 0);
    let w = 0;
    for (let iu = 0; iu < nu; iu++) {
      w += row[iu];
      if (iu >= ALONG_BINS) w -= row[iu - ALONG_BINS];
      if (w > best) {
        best = w;
        bestU = iu;
        bestV = iv;
      }
    }
  }
  // The window ending at cell bestU spans [bestU − 39, bestU] along and [bestV, bestV + 1] across.
  const uc = umin + (bestU + 1 - ALONG_BINS / 2) * du;
  const vc = vmin + (bestV + 1) * dv;
  return { value: Math.min(1, (best * set.pixelArea) / delta), centre: [uc * c - vc * s, uc * s + vc * c] };
}

/** The directions at which the maximal function is sampled: M equally spaced angles in [0, π). */
export function sampleAngles(M: number): number[] {
  const m = Math.max(1, Math.floor(M));
  return Array.from({ length: m }, (_, i) => (Math.PI * (i + 0.5)) / m);
}

/**
 * ‖f*‖ over directions, with directions weighted equally (the average over [0, π)), for the
 * values sampled at equally spaced angles: (mean of values^p)^(1/p).
 */
export function directionNorm(values: readonly number[], p = 2): number {
  const v = values.filter(Number.isFinite);
  if (!v.length) return Number.NaN;
  return (v.reduce((s, x) => s + Math.abs(x) ** p, 0) / v.length) ** (1 / p);
}

/** Córdoba's growth rate for the plane: √log(1/δ). */
export function cordobaRate(delta: number): number {
  return delta > 0 && delta < 1 ? Math.sqrt(Math.log(1 / delta)) : Number.NaN;
}

/** f*_δ sampled at many directions, one direction per chunk of work. */
export class MaximalJob {
  readonly angles: number[];
  readonly values: number[] = [];
  constructor(
    readonly set: PixelSet,
    readonly delta: number,
    directions = 90
  ) {
    this.angles = sampleAngles(directions);
  }

  get done(): boolean {
    return this.values.length >= this.angles.length;
  }

  step(budgetMs = 10): boolean {
    const t0 = performance.now();
    while (!this.done) {
      this.values.push(maximalAt(this.set, this.angles[this.values.length], this.delta));
      if (performance.now() - t0 > budgetMs) break;
    }
    return !this.done;
  }
}

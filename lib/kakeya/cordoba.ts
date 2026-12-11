/**
 * δ-tubes in the plane and Córdoba's L² argument.
 *
 * Two δ-tubes (rectangles of length 1 and width δ) whose directions differ by θ meet in at most
 * about δ²/sin θ: a small parallelogram. Take N ≈ 1/δ tubes in evenly spaced directions. By
 * Cauchy–Schwarz applied to the sum of their indicator functions,
 *
 *   |T₁ ∪ … ∪ T_N| ≥ (Σ|Tᵢ|)² / Σᵢⱼ |Tᵢ ∩ Tⱼ|,
 *
 * and the angle bound makes the denominator at most about δ·log(1/δ) while the numerator is about
 * 1. So however the tubes are arranged, their union has area at least about 1/log(1/δ). Everything
 * here is computed exactly from the polygons.
 */
import { type Point, type Polygon, intersectionArea, polygonArea, tubePolygon } from './geometry';
import { type TreeCover, coverSegment, defaultAlpha, twoTreeCover } from './besicovitch';

/** The most tubes the demos use (δ ≥ 1/128), which keeps the exact union to a second or two. */
export const MAX_TUBES = 128;

export function clampTubes(n: number): number {
  if (!Number.isFinite(n)) return 8;
  return Math.max(2, Math.min(MAX_TUBES, Math.round(n)));
}

/** Two tubes of length `length` and width δ, both centred at the origin, at angle θ to each other. */
export function crossingTubes(theta: number, delta: number, length = 1): [Point[], Point[]] {
  const h = length / 2;
  const a = tubePolygon([-h, 0], [h, 0], delta);
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const b = tubePolygon([-h * c, -h * s], [h * c, h * s], delta);
  return [a, b];
}

/** The exact area where two crossing tubes overlap. */
export function crossingArea(theta: number, delta: number, length = 1): number {
  const [a, b] = crossingTubes(theta, delta, length);
  return intersectionArea(a, b);
}

/**
 * The area of the parallelogram where two infinitely long strips of width δ cross at angle θ:
 * δ²/sin θ. Tubes of finite length meet in at most this, and at most δ·length.
 */
export function stripCrossing(theta: number, delta: number): number {
  const s = Math.abs(Math.sin(theta));
  return s < 1e-15 ? Infinity : (delta * delta) / s;
}

export type Arrangement = 'random' | 'bush' | 'compressed';

export interface TubeFamily {
  delta: number;
  /** Each tube's central unit segment. */
  axes: [Point, Point][];
  tubes: Point[][];
  directions: number[];
  /** For the compressed arrangement, the Perron trees the positions come from. */
  cover?: TreeCover;
}

/** N evenly spaced directions in [0°, 180°), offset by half a step so none is exactly vertical. */
export function evenDirections(n: number): number[] {
  const m = clampTubes(n);
  return Array.from({ length: m }, (_, i) => (Math.PI * (i + 0.5)) / m);
}

function rng(seed: number): () => number {
  let a = (Math.floor(seed) >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The Perron depth used to compress n tubes: about n/2 slivers in each of the two trees. */
export function compressionDepth(n: number): number {
  return Math.max(1, Math.min(9, Math.round(Math.log2(clampTubes(n) / 2))));
}

/**
 * N tubes of width δ = 1/N (or the δ given), one in each of N evenly spaced directions:
 *  - random: centres scattered over the unit square;
 *  - bush: every tube centred at the same point;
 *  - compressed: each tube around the unit segment in its direction inside two Perron trees, so
 *    they pile up as much as the construction allows.
 */
export function tubeFamily(kind: Arrangement, n: number, delta?: number, seed = 3): TubeFamily {
  const m = clampTubes(n);
  const d = delta !== undefined && delta > 0 && Number.isFinite(delta) ? delta : 1 / m;
  const directions = evenDirections(m);
  const axes: [Point, Point][] = [];
  let cover: TreeCover | undefined;
  if (kind === 'compressed') {
    const k = compressionDepth(m);
    cover = twoTreeCover(k, defaultAlpha(k));
    for (const a of directions) {
      const hit = coverSegment(cover, a);
      if (hit) axes.push(hit.segment);
    }
  } else {
    const rand = rng(seed);
    for (const a of directions) {
      const [cx, cy] = kind === 'bush' ? [0.5, 0.5] : [rand(), rand()];
      const dx = Math.cos(a) / 2;
      const dy = Math.sin(a) / 2;
      axes.push([
        [cx - dx, cy - dy],
        [cx + dx, cy + dy],
      ]);
    }
  }
  return { delta: d, axes, tubes: axes.map(([p, q]) => tubePolygon(p, q, d)), directions, cover };
}

function bbox(p: Polygon): [number, number, number, number] {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [x, y] of p) {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  return [x0, y0, x1, y1];
}

interface OverlapSums {
  /** Σ|Tᵢ|. */
  total: number;
  /** Σᵢⱼ |Tᵢ ∩ Tⱼ| over all ordered pairs, i = j included. */
  pairSum: number;
  /** (Σ|Tᵢ|)² / Σᵢⱼ |Tᵢ ∩ Tⱼ|: the Cauchy–Schwarz lower bound for the union. */
  bound: number;
  /** Σ over ordered pairs i ≠ j of min(δ·length, δ²/sin θᵢⱼ): the angle estimate for the off-diagonal part. */
  angleEstimate: number;
  /**
   * (Σ|Tᵢ|)² / (Σ|Tᵢ| + angle estimate): a lower bound for the union that holds wherever the tubes
   * are placed, since each overlap is at most its angle estimate. NaN without directions.
   */
  anyPlacement: number;
}

/** Exact pairwise overlaps of convex tubes, and the Cauchy–Schwarz bound. O(N²) clips. */
export function overlapSums(tubes: readonly Polygon[], directions?: readonly number[], delta?: number): OverlapSums {
  const boxes = tubes.map(bbox);
  const areas = tubes.map(polygonArea);
  const total = areas.reduce((s, a) => s + a, 0);
  let off = 0;
  for (let i = 0; i < tubes.length; i++) {
    const [ax0, ay0, ax1, ay1] = boxes[i];
    for (let j = i + 1; j < tubes.length; j++) {
      const [bx0, by0, bx1, by1] = boxes[j];
      if (bx0 > ax1 || bx1 < ax0 || by0 > ay1 || by1 < ay0) continue;
      off += intersectionArea(tubes[i], tubes[j]);
    }
  }
  const pairSum = total + 2 * off;
  let angleEstimate = NaN;
  if (directions && delta && directions.length === tubes.length) {
    angleEstimate = 0;
    for (let i = 0; i < directions.length; i++)
      for (let j = 0; j < directions.length; j++) {
        if (i === j) continue;
        angleEstimate += Math.min(delta, stripCrossing(directions[i] - directions[j], delta));
      }
  }
  const anyPlacement = Number.isFinite(angleEstimate) && total + angleEstimate > 0 ? (total * total) / (total + angleEstimate) : NaN;
  return { total, pairSum, bound: pairSum > 0 ? (total * total) / pairSum : 0, angleEstimate, anyPlacement };
}

/** 1/log(1/δ), the rate Córdoba's argument gives for the union. */
export function logRate(delta: number): number {
  if (!(delta > 0) || delta >= 1) return NaN;
  return 1 / Math.log(1 / delta);
}

/** The numbers of tubes used for the shrinking-δ sweep (δ = 1/N). */
export const SWEEP_COUNTS = [4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 128];

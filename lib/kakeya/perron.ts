/**
 * The Perron tree, in Schoenberg's form.
 *
 * Start with a triangle T of height 1 whose base lies on the x-axis. Cut the base into 2ᵏ equal
 * pieces and join each to the apex: 2ᵏ thin "elementary" triangles. Each one contains a segment of
 * length at least 1 from the apex to every point of its base, so between them they contain a unit
 * segment in every direction of the fan spanned by T. Now slide them sideways, never rotating:
 * every direction survives, but the triangles overlap more and more.
 *
 * The sliding is done in k rounds. In each round, neighbouring groups are pushed together so that
 * their "hearts" (a scaled copy of the group's original outline) form the two halves of a larger
 * triangle, and then the right half is pushed further left by 2(1 − α) of the combined base. The
 * two halves then overlap in a heart scaled by α, plus two small sprouts. After k rounds the heart
 * has shrunk by αᵏ and the sprouts are what remains.
 */
import { type Point, type Polygon, polygonArea } from './geometry';

export interface PerronOptions {
  /** Number of rounds; the tree has 2ᵏ triangles. */
  k: number;
  /** The overlap factor, strictly between 1/2 and 1. */
  alpha: number;
  /** Width of the base of the original triangle (height is always 1). */
  base?: number;
  /** x-coordinate of the apex, measured from the left end of the base. Defaults to the midpoint. */
  apex?: number;
}

/** The largest k the demos allow: 2¹⁰ triangles. */
export const MAX_PERRON_DEPTH = 10;

/** The horizontal shift of each elementary triangle in the finished tree. */
export function perronOffsets({ k, alpha }: PerronOptions, base = 2): number[] {
  const kk = Math.max(0, Math.min(MAX_PERRON_DEPTH, Math.floor(k)));
  const a = Math.min(0.999999, Math.max(0.5, alpha));
  const m = 2 ** kk;
  const w = base / m;
  const off = new Array<number>(m).fill(0);
  // Combine groups of size `size` pairwise; `shift[g]` is the heart's shift for group g.
  let shift = new Array<number>(m).fill(0);
  let scale = 1;
  for (let size = 1; size < m; size *= 2) {
    const groupWidth = size * w;
    const next: number[] = [];
    for (let g = 0; g < m / size; g += 2) {
      const t1 = shift[g];
      const t2 = shift[g + 1];
      // Butt the second heart against the first, then overlap them by the factor α.
      const d = t1 + scale * groupWidth - groupWidth - t2;
      const delta = 2 * scale * groupWidth * (1 - a);
      const move = d - delta;
      for (let j = (g + 1) * size; j < (g + 2) * size; j++) off[j] += move;
      next.push(t1);
    }
    shift = next;
    scale *= a;
  }
  return off;
}

/** The 2ᵏ translated triangles of the Perron tree, each listed anticlockwise. */
export function perronTriangles(opts: PerronOptions): Point[][] {
  const base = opts.base ?? 2;
  const apex = opts.apex ?? base / 2;
  const kk = Math.max(0, Math.min(MAX_PERRON_DEPTH, Math.floor(opts.k)));
  const m = 2 ** kk;
  const w = base / m;
  const off = perronOffsets(opts, base);
  return off.map((dx, i) => [
    [i * w + dx, 0],
    [(i + 1) * w + dx, 0],
    [apex + dx, 1],
  ]);
}

/** The elementary triangles before any sliding (the original triangle, cut into slivers). */
export function elementaryTriangles(k: number, base = 2, apex = base / 2): Point[][] {
  const m = 2 ** Math.max(0, Math.min(MAX_PERRON_DEPTH, Math.floor(k)));
  const w = base / m;
  return Array.from({ length: m }, (_, i) => [
    [i * w, 0],
    [(i + 1) * w, 0],
    [apex, 1],
  ]);
}

/** Area of the original triangle. */
export function triangleArea(base = 2): number {
  return base / 2;
}

/**
 * The textbook upper bound for the area after k rounds, as a multiple of the original triangle's
 * area: α²ᵏ for the shrunken heart plus 2(1 − α) for all the sprouts.
 */
export function perronBound(k: number, alpha: number): number {
  return alpha ** (2 * k) + 2 * (1 - alpha);
}

/**
 * The α that minimises the bound α²ᵏ + 2(1 − α): setting the derivative to zero gives
 * α^(2k−1) = 1/k.
 */
export function bestBoundAlpha(k: number): number {
  if (k <= 1) return 0.5;
  return Math.max(0.5, Math.min(0.999, (1 / k) ** (1 / (2 * k - 1))));
}

/**
 * The range of directions (angles from the positive x-axis, in radians) covered by the segments
 * from the apex to the base: the fan of the original triangle.
 */
export function fanAngles(base = 2, apex = base / 2): [number, number] {
  // From the apex (apex, 1) down to (x, 0): the direction of the segment pointing up is (apex − x, 1).
  const a0 = Math.atan2(1, apex); // up from the left end
  const a1 = Math.atan2(1, apex - base); // up from the right end
  return [a0, a1];
}

/**
 * The unit segment in direction `angle` that a tree contains: it runs from the apex of the
 * triangle whose fan holds that direction, towards the base. Returns null outside the fan.
 */
export function segmentInDirection(triangles: readonly Polygon[], angle: number): [Point, Point] | null {
  for (const t of triangles) {
    const [[lx], [rx], [ax, ay]] = t;
    const aRight = Math.atan2(ay, ax - rx);
    const aLeft = Math.atan2(ay, ax - lx);
    if (angle >= aLeft - 1e-12 && angle <= aRight + 1e-12) {
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      return [
        [ax - dx, ay - dy],
        [ax, ay],
      ];
    }
  }
  return null;
}

/** Sum of the triangle areas, which never changes as they slide. */
export function piecesArea(triangles: readonly Polygon[]): number {
  return triangles.reduce((s, t) => s + polygonArea(t), 0);
}

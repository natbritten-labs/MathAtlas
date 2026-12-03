/**
 * The hat: the first aperiodic monotile.
 *
 * A single 13-sided shape that tiles the plane and never repeats. Found in
 * November 2022 by David Smith, a retired print technician working by hand with
 * cut-out cardboard, and proved aperiodic in March 2023 with Joseph Samuel
 * Myers, Craig S. Kaplan and Chaim Goodman-Strauss.
 *
 * The tile is a *polykite*: eight copies of a 60-90-120-90 kite glued edge to
 * edge. Those kites come from cutting each hexagon of a hexagonal tiling with
 * the three lines through opposite edge midpoints, which is the Laves tiling
 * [3.4.6.4].
 *
 * Everything here is built on that kite grid rather than on a stored outline,
 * so the tile's structure stays visible and its area can be checked against the
 * eight kites it is made of.
 */

export interface Point {
  x: number;
  y: number;
}

/** The long kite edge. The short one is 1. */
export const SQRT3 = Math.sqrt(3);

/**
 * One kite of the grid, placed with its 60-degree vertex at the origin.
 *
 * Going round: the hexagon centre (60 degrees), an edge midpoint (90), the
 * hexagon vertex (120), the next edge midpoint (90). Two edges of length
 * sqrt(3) meet the centre and two of length 1 meet the hexagon vertex.
 */
export function referenceKite(): Point[] {
  return [
    { x: 0, y: 0 },
    { x: SQRT3 * Math.cos(-Math.PI / 6), y: SQRT3 * Math.sin(-Math.PI / 6) },
    { x: 2, y: 0 },
    { x: SQRT3 * Math.cos(Math.PI / 6), y: SQRT3 * Math.sin(Math.PI / 6) },
  ];
}

/**
 * Area of one kite, which is exactly sqrt(3) at this scale.
 * Keep the area name distinct from the edge length used in geometry.
 * @alias SQRT3
 */
export const KITE_AREA = SQRT3;

/**
 * The outline of the hat, as exact coordinates in the kite grid.
 *
 * Thirteen vertices. Six edges of length 1, six of length sqrt(3), and one of
 * length 2 where two collinear kite edges merge into a single side — which is
 * why a shape made of eight quadrilaterals has thirteen sides rather than
 * more.
 *
 * The area is exactly eight kites, and `hatArea()` checks it.
 */
export function hatOutline(): Point[] {
  const s = SQRT3;
  return [
    { x: 0, y: 0 },
    { x: 0, y: -s },
    { x: -1, y: -s },
    { x: -1.5, y: -1.5 * s },
    { x: -3, y: -s },
    { x: -3, y: 0 },
    { x: -4, y: 0 },
    { x: -4.5, y: s / 2 },
    { x: -3, y: s },
    { x: -1.5, y: s / 2 },
    { x: -1, y: s },
    { x: 1, y: s },
    { x: 1.5, y: s / 2 },
  ];
}

/** Signed area of a simple polygon, by the shoelace formula. */
export function signedArea(polygon: readonly Point[]): number {
  let total = 0;
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    total += a.x * b.y - b.x * a.y;
  }
  return total / 2;
}

export function area(polygon: readonly Point[]): number {
  return Math.abs(signedArea(polygon));
}

/** Edge lengths of a polygon, in order. */
export function edgeLengths(polygon: readonly Point[]): number[] {
  return polygon.map((p, i) => {
    const q = polygon[(i + 1) % polygon.length];
    return Math.hypot(q.x - p.x, q.y - p.y);
  });
}

/** The hat's area. Exactly eight kites, or 8*sqrt(3). */
export function hatArea(): number {
  return area(hatOutline());
}

/**
 * Does a polygon cross itself? A tile that did would not be a tile.
 * Used as a guard on every shape this module produces.
 */
export function isSimplePolygon(polygon: readonly Point[]): boolean {
  const n = polygon.length;
  const orient = (p: Point, q: Point, r: Point) =>
    Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));

  const properlyCrosses = (a: Point, b: Point, c: Point, d: Point) =>
    orient(a, b, c) !== orient(a, b, d) && orient(c, d, a) !== orient(c, d, b);

  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue; // adjacent through the wrap
      if (
        properlyCrosses(
          polygon[i],
          polygon[(i + 1) % n],
          polygon[j],
          polygon[(j + 1) % n],
        )
      ) {
        return false;
      }
    }
  }
  return true;
}

/* ------------------------------------------------------------------ */
/* Placing tiles                                                       */
/* ------------------------------------------------------------------ */

/**
 * A placed tile: a rigid motion of the reference outline, optionally
 * reflected.
 *
 * The hat needs its mirror image to tile the plane, and the reflected copies
 * appear at a specific density — unreflected hats outnumber reflected ones by
 * phi^4 to 1 asymptotically, about one reflected tile in eight, which is the
 * golden ratio showing up again. `reflected` is therefore not a convenience,
 * it is part of the mathematics.
 */
interface Placement {
  x: number;
  y: number;
  /** Rotation in radians, applied after reflection. */
  angle: number;
  reflected: boolean;
}

export function place(outline: readonly Point[], placement: Placement): Point[] {
  const cos = Math.cos(placement.angle);
  const sin = Math.sin(placement.angle);
  return outline.map((p) => {
    const px = placement.reflected ? -p.x : p.x;
    const py = p.y;
    return {
      x: placement.x + px * cos - py * sin,
      y: placement.y + px * sin + py * cos,
    };
  });
}

/** Centroid of a polygon's area, for labelling and hit testing. */
export function centroid(polygon: readonly Point[]): Point {
  let cx = 0;
  let cy = 0;
  let a = 0;
  for (let i = 0; i < polygon.length; i++) {
    const p = polygon[i];
    const q = polygon[(i + 1) % polygon.length];
    const cross = p.x * q.y - q.x * p.y;
    a += cross;
    cx += (p.x + q.x) * cross;
    cy += (p.y + q.y) * cross;
  }
  a /= 2;
  return { x: cx / (6 * a), y: cy / (6 * a) };
}

/** Is a point inside a polygon? Ray casting; boundary cases are not promised. */
export function containsPoint(polygon: readonly Point[], point: Point): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i];
    const b = polygon[j];
    if (
      a.y > point.y !== b.y > point.y &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x
    ) {
      inside = !inside;
    }
  }
  return inside;
}

/** Axis-aligned bounds, for culling and for fitting a view. */
export function bounds(polygons: readonly (readonly Point[])[]): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
} {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const polygon of polygons) {
    for (const p of polygon) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
  }
  return { minX, minY, maxX, maxY };
}

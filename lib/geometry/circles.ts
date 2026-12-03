/**
 * Circles: the bookkeeping behind the "Circles" lesson.
 *
 *  - Inscribed angles: which arc a point P is on, and the angle the
 *    inscribed angle theorem predicts for ∠APB from the central angle ∠AOB.
 *  - Interior angles of a quadrilateral (for cyclic quadrilaterals), taking
 *    reflex corners into account, or null when it crosses itself.
 *  - Power of a point: where a line through P meets a circle, and the product
 *    of the two distances, measured along the line.
 *  - The radius of an arc from its chord and height.
 *  - Archimedes' doubling recursion for the perimeters of regular polygons
 *    round a circle of diameter 1, and the direct perimeters it should match.
 *
 * Angles are in radians; lengths in whatever unit the points use. Functions
 * that can fail return null rather than NaN.
 */
import {
  type Circle,
  type Vec,
  EPS,
  add,
  angleAt,
  cross,
  dist,
  intersectLineCircle,
  isSimplePolygon,
  orientedAngle,
  perimeter,
  polar,
  regularPolygon,
  side,
  signedArea2,
  sub,
  unit,
} from './core';

/* ------------------------------------------------------------------ */
/* Inscribed angles                                                    */
/* ------------------------------------------------------------------ */

export type ArcSide = 'major' | 'minor' | 'semicircle';

/**
 * Which arc cut off by the chord AB the point P lies on: the major arc is on
 * the same side of AB as the centre. 'semicircle' when AB is a diameter.
 * Null when A and B coincide or P coincides with A or B (no angle there).
 */
export function arcSide(A: Vec, B: Vec, P: Vec, centre: Vec, tol = 1e-9): ArcSide | null {
  const chord = dist(A, B);
  if (chord < tol || dist(P, A) < tol || dist(P, B) < tol) return null;
  // Distance of the centre from the chord's line, relative to the chord.
  if (Math.abs(cross(sub(B, A), sub(centre, A))) / chord < tol * Math.max(1, chord)) return 'semicircle';
  const sp = side(P, A, B);
  if (sp === 0) return null;
  return sp === side(centre, A, B) ? 'major' : 'minor';
}

/**
 * The angle ∠APB predicted by the inscribed angle theorem from the central
 * angle ∠AOB (the one of at most 180°): half of it when P is on the major
 * arc, 180° minus half of it on the minor arc, 90° on a semicircle.
 */
export function predictedInscribedAngle(A: Vec, B: Vec, P: Vec, centre: Vec): number | null {
  const where = arcSide(A, B, P, centre);
  if (where === null) return null;
  if (where === 'semicircle') return Math.PI / 2;
  const central = angleAt(A, centre, B);
  return where === 'major' ? central / 2 : Math.PI - central / 2;
}

/* ------------------------------------------------------------------ */
/* Quadrilaterals                                                      */
/* ------------------------------------------------------------------ */

/**
 * The interior angles of a simple polygon, in order, each in (0, 2π), so a
 * reflex corner counts as more than 180°. Null when the polygon crosses
 * itself, has a repeated corner or has no area.
 */
export function interiorAngles(points: readonly Vec[]): number[] | null {
  const n = points.length;
  if (n < 3) return null;
  for (let i = 0; i < n; i++) if (dist(points[i], points[(i + 1) % n]) < EPS) return null;
  if (!isSimplePolygon(points)) return null;
  let area2 = 0;
  for (let i = 1; i + 1 < n; i++) area2 += signedArea2(points[0], points[i], points[i + 1]);
  if (Math.abs(area2) < EPS) return null;
  const orientation = Math.sign(area2);
  return points.map((p, i) => {
    const prev = points[(i - 1 + n) % n];
    const next = points[(i + 1) % n];
    // The turn at p, positive in the direction the polygon winds.
    const turn = orientation * orientedAngle(sub(p, prev), sub(next, p));
    return Math.PI - turn;
  });
}

/** Sums of opposite interior angles of quadrilateral ABCD, [∠A + ∠C, ∠B + ∠D], or null if it crosses itself. */
export function oppositeAngleSums(quad: readonly [Vec, Vec, Vec, Vec]): [number, number] | null {
  const a = interiorAngles(quad);
  if (!a) return null;
  return [a[0] + a[2], a[1] + a[3]];
}

/** The point of the circle nearest p (p itself if it is the centre: no direction to project along). */
export function projectOntoCircle(p: Vec, circle: Circle): Vec {
  const u = unit(sub(p, circle.c));
  return u ? add(circle.c, { x: u.x * circle.r, y: u.y * circle.r }) : { ...p };
}

/* ------------------------------------------------------------------ */
/* Power of a point                                                    */
/* ------------------------------------------------------------------ */

export interface Secant {
  /** The nearer meeting point to P (or the touching point of a tangent). */
  near: Vec;
  /** The farther meeting point (the same as `near` for a tangent). */
  far: Vec;
  nearDistance: number;
  farDistance: number;
  /** nearDistance × farDistance, measured along the line. */
  product: number;
  tangent: boolean;
}

/**
 * Where the line through P and Q meets the circle, nearer point first, and
 * the product of the distances from P. Null when the line misses the circle
 * or P and Q coincide. Two meeting points closer than `touch` count as one (a
 * tangent).
 */
export function secantThrough(P: Vec, Q: Vec, circle: Circle, touch = 1e-7): Secant | null {
  if (dist(P, Q) < EPS) return null;
  const hits = intersectLineCircle(P, Q, circle);
  if (hits.length === 0) return null;
  let [near, far] = hits.length === 1 ? [hits[0], hits[0]] : [hits[0], hits[1]];
  if (dist(P, far) < dist(P, near)) [near, far] = [far, near];
  const tangent = dist(near, far) < touch * Math.max(1, circle.r);
  if (tangent) {
    const mid = { x: (near.x + far.x) / 2, y: (near.y + far.y) / 2 };
    near = mid;
    far = mid;
  }
  const nearDistance = dist(P, near);
  const farDistance = dist(P, far);
  return { near, far, nearDistance, farDistance, product: nearDistance * farDistance, tangent };
}

/* ------------------------------------------------------------------ */
/* Arches and broken plates                                            */
/* ------------------------------------------------------------------ */

/**
 * Radius of the circle through the ends of a chord of length c whose arc
 * rises a height h above its midpoint: r = (c²/4 + h²) / 2h. Valid for any
 * h > 0, including arcs of more than a semicircle (h > r). Null otherwise.
 */
export function archRadius(c: number, h: number): number | null {
  if (!(c > 0) || !(h > 0) || !Number.isFinite(c) || !Number.isFinite(h)) return null;
  return (c * c / 4 + h * h) / (2 * h);
}

/* ------------------------------------------------------------------ */
/* Archimedes and π                                                    */
/* ------------------------------------------------------------------ */

export interface PolygonBounds {
  n: number;
  /** Perimeter of the regular n-gon inscribed in a circle of diameter 1. */
  lower: number;
  /** Perimeter of the regular n-gon circumscribed about it. */
  upper: number;
}

/**
 * Perimeters of the inscribed and circumscribed regular n-gons of a circle
 * of diameter 1, measured from the polygons' corners. The circumscribed
 * polygon's corners are at distance r / cos(π/n) from the centre.
 */
export function polygonBounds(n: number): PolygonBounds | null {
  if (!Number.isInteger(n) || n < 3) return null;
  const r = 0.5;
  const origin = { x: 0, y: 0 };
  return {
    n,
    lower: perimeter(regularPolygon(n, origin, r)),
    upper: perimeter(regularPolygon(n, origin, r / Math.cos(Math.PI / n))),
  };
}

/**
 * Archimedes' recursion, starting from hexagons round a circle of diameter
 * 1 (inscribed perimeter 3, circumscribed 2√3). Doubling the number of
 * sides, the new circumscribed perimeter is the harmonic mean of the old
 * two, and the new inscribed perimeter the geometric mean of the old
 * inscribed and the new circumscribed:
 *   U' = 2uU / (u + U),   u' = √(u U').
 * Returns `doublings + 1` rows: n = 6, 12, 24, …
 */
export function archimedes(doublings: number): PolygonBounds[] {
  const rows: PolygonBounds[] = [];
  let n = 6;
  let lower = 3;
  let upper = 2 * Math.sqrt(3);
  rows.push({ n, lower, upper });
  for (let k = 0; k < Math.max(0, Math.floor(doublings)); k++) {
    upper = (2 * lower * upper) / (lower + upper);
    lower = Math.sqrt(lower * upper);
    n *= 2;
    rows.push({ n, lower, upper });
  }
  return rows;
}

/** Archimedes' published bounds, 3 10/71 < π < 3 1/7, from the 96-gons. */
export const ARCHIMEDES_LOWER = 3 + 10 / 71;
export const ARCHIMEDES_UPPER = 3 + 1 / 7;

/**
 * How many decimals two bounds share when both are cut off (not rounded):
 * since lower < π < upper, those decimals are certainly π's. At most 15.
 */
export function sharedDecimals(lower: number, upper: number): number {
  if (!Number.isFinite(lower) || !Number.isFinite(upper) || lower > upper) return 0;
  let d = 0;
  while (d < 15) {
    const f = 10 ** (d + 1);
    if (Math.floor(lower * f) !== Math.floor(upper * f)) break;
    d++;
  }
  return d;
}

/* ------------------------------------------------------------------ */
/* Rolling a wheel                                                     */
/* ------------------------------------------------------------------ */

/**
 * A wheel of diameter d rolling without slipping along the x axis, having
 * rolled a distance s: its centre, its rotation (clockwise, radians) and
 * where the point of the rim that started at the bottom has got to (a cycloid).
 */
export function rollingWheel(d: number, s: number): { centre: Vec; turned: number; marker: Vec } {
  const r = d / 2;
  const turned = r > 0 ? s / r : 0;
  const centre = { x: s, y: r };
  // The marker starts straight below the centre and turns clockwise with the wheel.
  const marker = add(centre, polar(r, -Math.PI / 2 - turned));
  return { centre, turned, marker };
}

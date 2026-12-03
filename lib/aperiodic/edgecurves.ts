/**
 * How curving an edge can forbid a tile's mirror image.
 *
 * ## These are not the spectre's curves
 *
 * "A chiral aperiodic monotile" replaces the straight edges of Tile(1, 1) with
 * curves chosen so that a copy and its mirror image cannot both appear in a
 * tiling. Deriving those particular curves is not something this module does —
 * see the note at the top of `spectre.ts`. What is here is a curve of our own,
 * built to illustrate the *mechanism* and nothing else. Nothing in this file
 * claims that the resulting shape tiles the plane, aperiodically or at all.
 *
 * ## The mechanism, which is exact
 *
 * A tile's edge has to serve two masters. Two copies of the tile meet along it
 * from opposite sides, so one walks the edge from P to Q and the other from Q to
 * P — which means the curve, as a set of points, must be unchanged when you
 * reverse it. The cheapest way to get that is a curve with half-turn symmetry
 * about the edge's midpoint: an S.
 *
 * That same S is what rules out the mirror. Reflecting a tile reflects its edge
 * curves, and the reflection of an S about the edge's own line is the S bulging
 * the other way. It is still reversal-symmetric, so reflected tiles fit happily
 * against other reflected tiles — but it does not coincide with the unreflected
 * S, so a reflected tile can never sit against an unreflected one.
 *
 * Both statements are computed rather than asserted: `matchesReversed` and
 * `matchesMirror` sample the curve and compare, and the tests check that the
 * first is true and the second false for every edge of the tile.
 *
 * ## And the area does not move
 *
 * The two lobes of an S are congruent and on opposite sides, so replacing a
 * straight edge with one adds exactly as much area as it removes. The curved
 * tile has the same area as the straight one, which `curvedArea` confirms
 * against `familyArea`.
 */

import type { Point } from './hat';

/**
 * How far the control points sit from the straight edge, as a fraction of its
 * length. The curve itself strays about 0.29 times this far.
 *
 * Big enough to see, small enough that neighbouring edges of the tile do not
 * run into one another.
 */
export const BULGE = 0.14;

/** Where along the edge the two control points sit. */
const CONTROL_AT = 0.32;

/**
 * The cubic Bezier replacing the straight edge from `from` to `to`.
 *
 * Control points are placed symmetrically about the midpoint and pushed to
 * opposite sides, which is what gives the curve its half-turn symmetry.
 * `side` flips the S over, and is how a mirrored tile's edges are produced.
 */
export function edgeCurve(from: Point, to: Point, side = 1): [Point, Point, Point, Point] {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  if (length === 0) return [from, from, to, to];
  // Normal to the edge, scaled to the control-point offset.
  const nx = (-dy / length) * BULGE * length * side;
  const ny = (dx / length) * BULGE * length * side;
  return [
    from,
    { x: from.x + dx * CONTROL_AT + nx, y: from.y + dy * CONTROL_AT + ny },
    { x: from.x + dx * (1 - CONTROL_AT) - nx, y: from.y + dy * (1 - CONTROL_AT) - ny },
    to,
  ];
}

/** A point on a cubic Bezier. */
function bezierAt(
  curve: readonly [Point, Point, Point, Point],
  t: number,
): Point {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return {
    x: a * curve[0].x + b * curve[1].x + c * curve[2].x + d * curve[3].x,
    y: a * curve[0].y + b * curve[1].y + c * curve[2].y + d * curve[3].y,
  };
}

export function sampleCurve(
  curve: readonly [Point, Point, Point, Point],
  samples = 64,
): Point[] {
  return Array.from({ length: samples + 1 }, (_, i) => bezierAt(curve, i / samples));
}

function maxSeparation(a: readonly Point[], b: readonly Point[]): number {
  let worst = 0;
  for (let i = 0; i < a.length; i++) {
    worst = Math.max(worst, Math.hypot(a[i].x - b[i].x, a[i].y - b[i].y));
  }
  return worst;
}

/**
 * Does the curve from P to Q trace the same points as the curve from Q to P?
 *
 * True for this S, and it has to be, or two copies of the tile could not meet
 * along the edge at all.
 */
export function matchesReversed(from: Point, to: Point, tolerance = 1e-9): boolean {
  const forward = sampleCurve(edgeCurve(from, to));
  const backward = sampleCurve(edgeCurve(to, from)).reverse();
  return maxSeparation(forward, backward) < tolerance;
}

/**
 * Does the curve coincide with its own reflection in the edge's line?
 *
 * False, and that is the whole point: a mirrored tile presents the reflected
 * curve, which does not fit against the unreflected one.
 */
export function matchesMirror(from: Point, to: Point, tolerance = 1e-9): boolean {
  const forward = sampleCurve(edgeCurve(from, to, 1));
  const mirrored = sampleCurve(edgeCurve(from, to, -1));
  return maxSeparation(forward, mirrored) < tolerance;
}

/** How far apart the curve and its mirror get, at their widest. */
export function mirrorSeparation(from: Point, to: Point): number {
  return maxSeparation(
    sampleCurve(edgeCurve(from, to, 1)),
    sampleCurve(edgeCurve(from, to, -1)),
  );
}

/** Every edge of a polygon, curved. `side` mirrors the whole tile's decoration. */
export function curvedOutline(
  polygon: readonly Point[],
  side = 1,
): [Point, Point, Point, Point][] {
  return polygon.map((p, i) => edgeCurve(p, polygon[(i + 1) % polygon.length], side));
}

/** An SVG path through the curved outline. y is negated, as everywhere else. */
export function curvedPathD(curves: readonly (readonly [Point, Point, Point, Point])[]): string {
  if (curves.length === 0) return '';
  const parts = [`M${curves[0][0].x.toFixed(4)},${(-curves[0][0].y).toFixed(4)}`];
  for (const [, c1, c2, end] of curves) {
    parts.push(
      `C${c1.x.toFixed(4)},${(-c1.y).toFixed(4)} ${c2.x.toFixed(4)},${(-c2.y).toFixed(4)} ${end.x.toFixed(4)},${(-end.y).toFixed(4)}`,
    );
  }
  parts.push('Z');
  return parts.join(' ');
}

/**
 * Area enclosed by the curved outline, by the shoelace formula on a dense
 * sampling. Equal to the straight-edged polygon's area, because each S adds as
 * much as it takes.
 */
export function curvedArea(polygon: readonly Point[], samples = 256): number {
  const points: Point[] = [];
  for (const curve of curvedOutline(polygon)) {
    for (let i = 0; i < samples; i++) points.push(bezierAt(curve, i / samples));
  }
  let total = 0;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const q = points[(i + 1) % points.length];
    total += p.x * q.y - q.x * p.y;
  }
  return Math.abs(total) / 2;
}

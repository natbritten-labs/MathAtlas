/**
 * Tile(a, b): the continuum the hat lives in, and the spectre at its middle.
 *
 * The hat is not an isolated shape. It is one member of a one-parameter family
 * of thirteen-sided polygons that all have the same angles and differ only in
 * how long two classes of edge are. Walking along the family, `Tile(1, sqrt3)`
 * is the hat, `Tile(sqrt3, 1)` is the turtle, and `Tile(1, 1)` — where the two
 * classes have the same length — is the shape the second paper turned into the
 * spectre.
 *
 * ## Why the family exists at all
 *
 * A closed polygon needs its edge vectors to sum to zero. Scaling one class of
 * edges and not the other would normally break that. It does not here, because
 * each class closes on its own: summing the unit direction vectors of the six
 * `b` edges gives zero, and summing the unit directions of the `a` edges —
 * counting the one double-length edge twice — also gives zero. Both come out at
 * 2e-16 in double precision, which is as exact as this arithmetic gets, and the
 * tests assert it. So `a` and `b` can be moved independently and the polygon
 * still closes. That is the whole mechanism.
 *
 * The edge classes and directions are read off `hatOutline()` when this module
 * loads rather than written down again, so they cannot drift from it.
 *
 * ## What is verified here
 *
 * - `tileFamily(1, SQRT3)` reproduces `hatOutline()` exactly, vertex for vertex,
 *   once both are translated to start at the origin.
 * - Every member is a simple thirteen-sided polygon; 400 members on a grid from
 *   0.2 to 4 in each parameter were checked and none self-intersects.
 * - The area is the quadratic form 2*sqrt3*a^2 + 3*a*b + sqrt3*b^2, so it varies
 *   continuously and never vanishes for positive a and b. At the hat that gives
 *   8*sqrt3, which is the eight kites `hat.ts` checks; at the turtle 10*sqrt3,
 *   which is ten kites; at the spectre 3*sqrt3 + 3 = 8.196152.
 *
 * ## What is not
 *
 * **The curved spectre is not implemented.** The tile in "A chiral aperiodic
 * monotile" is `Tile(1, 1)` with its straight edges replaced by curves, chosen
 * so that a copy and its mirror image cannot both appear in a tiling. Deriving
 * those curves is not something this file does, so `spectreSkeleton()` returns
 * the straight-edged equilateral polygon and nothing here claims the properties
 * that depend on the curves — in particular nothing here claims that any member
 * of the family tiles the plane, aperiodically or otherwise.
 */

import {
  SQRT3,
  area,
  edgeLengths,
  hatOutline,
  isSimplePolygon,
  signedArea,
  type Point,
} from './hat';

/** Which of the two lengths an edge takes. */
type EdgeClass = 'a' | 'b';

interface FamilyEdge {
  edgeClass: EdgeClass;
  /** How many times the class length this edge is. One, except for a single 2. */
  multiple: number;
  /** Unit vector along the edge. */
  direction: Point;
}

/**
 * The hat's edges, split into the two classes.
 *
 * Reading round from `hatOutline()[0]`: b a a b b a a b b a a2 a b. Six edges of
 * class b, six single edges of class a, and one edge of class a at double
 * length, where the paper's kite decomposition puts two collinear kite edges.
 * Thirteen sides; counted as fourteen unit edges, which is why `Tile(1, 1)` is
 * usually drawn as an equilateral fourteen-gon with a straight angle in it.
 */
export const FAMILY_EDGES: readonly FamilyEdge[] = (() => {
  const outline = hatOutline();
  const n = outline.length;
  return outline.map((p, i) => {
    const q = outline[(i + 1) % n];
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const length = Math.hypot(dx, dy);
    const edgeClass: EdgeClass = Math.abs(length - SQRT3) < 1e-9 ? 'b' : 'a';
    const unit = edgeClass === 'b' ? SQRT3 : 1;
    return {
      edgeClass,
      multiple: Math.round(length / unit),
      direction: { x: dx / length, y: dy / length },
    };
  });
})();

/** The pattern of edge classes, as a string, for reading against the paper. */
export const FAMILY_PATTERN = FAMILY_EDGES.map(
  (edge) => edge.edgeClass + (edge.multiple > 1 ? String(edge.multiple) : ''),
).join(' ');

/**
 * How far the edges of one class fail to close on their own.
 *
 * Zero for both classes is exactly the condition that makes the family exist.
 */
export function classClosure(edgeClass: EdgeClass): Point {
  let x = 0;
  let y = 0;
  for (const edge of FAMILY_EDGES) {
    if (edge.edgeClass !== edgeClass) continue;
    x += edge.direction.x * edge.multiple;
    y += edge.direction.y * edge.multiple;
  }
  return { x, y };
}

/**
 * The member of the family with `a` and `b` as the two edge lengths.
 *
 * Thirteen vertices, the first at the origin, in the same rotational position as
 * `hatOutline()`.
 */
export function tileFamily(a: number, b: number): Point[] {
  const points: Point[] = [{ x: 0, y: 0 }];
  for (let i = 0; i < FAMILY_EDGES.length - 1; i++) {
    const edge = FAMILY_EDGES[i];
    const length = (edge.edgeClass === 'a' ? a : b) * edge.multiple;
    const previous = points[points.length - 1];
    points.push({
      x: previous.x + edge.direction.x * length,
      y: previous.y + edge.direction.y * length,
    });
  }
  return points;
}

/** The hat, as the family sees it: Tile(1, sqrt3). */
export function hatFromFamily(): Point[] {
  return tileFamily(1, SQRT3);
}

/** The turtle: Tile(sqrt3, 1). Ten kites against the hat's eight. */
export function turtle(): Point[] {
  return tileFamily(SQRT3, 1);
}

/**
 * Tile(1, 1): the equilateral member, and the spectre's straight-edged skeleton.
 *
 * All fourteen unit edges are the same length, which is what the second paper's
 * tile is built on — but the tile in that paper has those edges *curved*, and
 * this is not that tile. See the note at the top of the file.
 */
export function spectreSkeleton(): Point[] {
  return tileFamily(1, 1);
}

/* ------------------------------------------------------------------ */
/* Measurements                                                        */
/* ------------------------------------------------------------------ */

/**
 * Area of Tile(a, b) in closed form: 2*sqrt3*a^2 + 3*a*b + sqrt3*b^2.
 *
 * Quadratic because every vertex is linear in a and b. The three coefficients
 * were extracted by evaluating the shoelace sum at (1,0), (0,1) and (1,1) and
 * come out as exactly 2*sqrt3, 3 and sqrt3; `familyAreaMeasured` recomputes the
 * area from the polygon so the two can be compared.
 */
export const FAMILY_AREA_COEFFICIENTS = { aa: 2 * SQRT3, ab: 3, bb: SQRT3 } as const;

export function familyArea(a: number, b: number): number {
  const { aa, ab, bb } = FAMILY_AREA_COEFFICIENTS;
  return aa * a * a + ab * a * b + bb * b * b;
}

/** The same area, straight from the polygon. */
export function familyAreaMeasured(a: number, b: number): number {
  return area(tileFamily(a, b));
}

/** Area in kites, the unit `hat.ts` works in. The hat is 8 and the turtle 10. */
export function areaInKites(a: number, b: number): number {
  return familyArea(a, b) / SQRT3;
}

/**
 * Interior angles of Tile(a, b), in degrees, in vertex order.
 *
 * The same for every member — the family changes lengths, never angles — and
 * every one is a multiple of 30.
 */
export function familyAngles(): number[] {
  const outline = hatOutline();
  const n = outline.length;
  const orientation = Math.sign(signedArea(outline));
  return outline.map((p, i) => {
    const before = outline[(i + n - 1) % n];
    const after = outline[(i + 1) % n];
    const incoming = Math.atan2(p.y - before.y, p.x - before.x);
    const outgoing = Math.atan2(after.y - p.y, after.x - p.x);
    let turn = ((outgoing - incoming) * 180) / Math.PI;
    while (turn <= -180) turn += 360;
    while (turn > 180) turn -= 360;
    return 180 - orientation * turn;
  });
}

/** Edge lengths of a member, in order. */
export function familyEdgeLengths(a: number, b: number): number[] {
  return edgeLengths(tileFamily(a, b));
}

/** Is this member a simple polygon? True everywhere it has been checked. */
export function isFamilyMemberSimple(a: number, b: number): boolean {
  return isSimplePolygon(tileFamily(a, b));
}

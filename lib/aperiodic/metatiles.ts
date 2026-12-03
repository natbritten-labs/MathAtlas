/**
 * The four HTPF metatiles, transcribed from the LaTeX source of
 * "An aperiodic monotile" (Smith, Myers, Kaplan, Goodman-Strauss, 2023).
 *
 * Every coordinate here comes from `00_macros.tex`, which defines
 *
 *   \vcoords{a}{b} = sqrt(0.75)*(a,0) + 0.5*(0,a) + (0,b)
 *
 * — that is, the point a*e1 + b*e2 with e1 = (sqrt(3)/2, 1/2) and e2 = (0, 1).
 * Those are two unit vectors 60 degrees apart, so the metatiles live on a
 * triangular lattice and every vertex of every tile is an *integer* point in
 * that basis. Rotation by 60 degrees is the integer matrix [[0,-1],[1,1]], so
 * placing, rotating and substituting tiles never leaves the integer lattice and
 * never needs a floating-point comparison. Cartesian coordinates are computed
 * only at draw time.
 *
 * The outlines below are the sequences of long segments in the \Ttile, \Htile,
 * \Ptile and \Ftile macros. Those macros also emit short \draw and \fill
 * commands which are edge *decorations* marking matching-rule signs, not part
 * of the outline; they are excluded here. Some outlines contain collinear
 * vertices (H has (1,-1), (4,-1), (5,-1) in a row) because the paper splits one
 * geometric side into several labelled edges, and those splits carry the
 * matching rules — so they are kept.
 */

import type { Point } from './hat';

export type Metatile = 'H' | 'T' | 'P' | 'F';

export const METATILES: readonly Metatile[] = ['H', 'T', 'P', 'F'] as const;

/** A point of the triangular lattice, as integer coefficients of e1 and e2. */
export type VPoint = readonly [a: number, b: number];

/** e1 of the paper's vertex coordinate system; e2 is the unit vector (0, 1). */
const E1: Point = { x: Math.sqrt(3) / 2, y: 0.5 };

export function toCartesian([a, b]: VPoint): Point {
  return { x: a * E1.x, y: a * E1.y + b };
}

/* ------------------------------------------------------------------ */
/* Outlines                                                            */
/* ------------------------------------------------------------------ */

/**
 * The four metatile outlines, counterclockwise, in lattice coordinates.
 *
 * T is a triangle of side 3. H, P and F are the "hat cluster" shapes; H is the
 * only one that ever contains a reflected hat, which is why it is the only tile
 * whose A and B edges carry the opposite sign to everyone else's.
 */
export const METATILE_OUTLINES: Record<Metatile, readonly VPoint[]> = {
  T: [
    [0, 0],
    [3, 0],
    [0, 3],
  ],
  H: [
    [0, 0],
    [1, -1],
    [4, -1],
    [5, -1],
    [5, 0],
    [2, 3],
    [1, 4],
    [0, 4],
    [0, 1],
  ],
  P: [
    [0, 0],
    [1, -1],
    [2, -2],
    [3, -2],
    [6, -2],
    [5, -1],
    [4, 0],
    [3, 0],
  ],
  F: [
    [0, 0],
    [1, -1],
    [2, -2],
    [3, -2],
    [4, -2],
    [5, -2],
    [5, -1],
    [4, 0],
    [3, 0],
  ],
};

/**
 * The matching-rule class of each edge, read from the colour each \draw uses:
 * A is red, B is blue, X is green, F is pink, L is grey.
 *
 * `METATILE_EDGE_LABELS[t][i]` labels the edge from vertex `i` to vertex `i+1`.
 * These are not decoration: the sequence is what identifies which corner of a
 * supertile corresponds to which vertex of the metatile it stands in for, and
 * `CORNER_SHIFT` below is derived from exactly that.
 */
export type EdgeLabel = 'A' | 'B' | 'X' | 'F' | 'L';

export const METATILE_EDGE_LABELS: Record<Metatile, readonly EdgeLabel[]> = {
  T: ['A', 'A', 'B'],
  H: ['X', 'B', 'X', 'X', 'B', 'X', 'X', 'A', 'X'],
  P: ['L', 'X', 'X', 'A', 'L', 'X', 'X', 'B'],
  F: ['L', 'X', 'X', 'L', 'X', 'F', 'F', 'X', 'B'],
};

/**
 * Halves of a bisected P or F tile.
 *
 * The proof cuts every P and F in two and hands the pieces to different
 * supertiles, so a supertile owns whole H and T tiles but only halves of P and
 * F. The macros \Pplus/\Pminus/\Fplus/\Fminus in `00_macros.tex` draw those
 * halves, and each half's outline turns out to be a *subsequence of the whole
 * tile's outline*: the cut runs corner to corner. That is what makes the halves
 * cheap to represent — a half is not a separate shape, it is a whole tile plus
 * a note about which of its corners are kept.
 */
export type Half = 'full' | 'upper' | 'lower';

export const HALF_CORNERS: Record<Metatile, Record<'upper' | 'lower', readonly number[]>> = {
  // P+ = (0,0),(1,-1),(5,-1),(4,0),(3,0); P- placed at (1,-1) = (1,-1)..(5,-1)
  P: { upper: [0, 1, 5, 6, 7], lower: [1, 2, 3, 4, 5] },
  // F+ has the same outline as P+; F- placed at (1,-1) covers F's vertices 1..6
  F: { upper: [0, 1, 6, 7, 8], lower: [1, 2, 3, 4, 5, 6] },
  // H and T are never bisected.
  H: { upper: [], lower: [] },
  T: { upper: [], lower: [] },
};

/** Corner indices a piece occupies within its whole tile. */
export function halfCornerIndices(type: Metatile, half: Half): readonly number[] {
  if (half === 'full') return METATILE_OUTLINES[type].map((_, i) => i);
  return HALF_CORNERS[type][half];
}

/* ------------------------------------------------------------------ */
/* Rigid motions on the lattice                                        */
/* ------------------------------------------------------------------ */

/** Rotation in sixths of a turn. The paper only ever uses multiples of 60. */
export type Rotation = 0 | 1 | 2 | 3 | 4 | 5;

/**
 * Rotation by 60k degrees, as an integer matrix in the (e1, e2) basis.
 *
 * e1 rotated by 60 degrees is e2, and e2 rotated by 60 degrees is e2 - e1, so
 * the generator is [[0,-1],[1,1]] — determinant 1, integer entries. Every
 * symmetry the substitution uses is a power of it, which is why the whole
 * construction stays exact.
 */
export const ROTATIONS: readonly (readonly [number, number, number, number])[] = (() => {
  const out: [number, number, number, number][] = [];
  let m: [number, number, number, number] = [1, 0, 0, 1];
  for (let i = 0; i < 6; i++) {
    out.push(m);
    // multiply by [[0,-1],[1,1]] on the left
    m = [-m[2], -m[3], m[0] + m[2], m[1] + m[3]];
  }
  return out;
})();

export function rotateV(rotation: Rotation, [a, b]: VPoint): VPoint {
  const m = ROTATIONS[rotation];
  return [m[0] * a + m[1] * b, m[2] * a + m[3] * b];
}

/**
 * A tile placed in the plane: a type, a rotation, and an integer translation.
 *
 * Deliberately flat and small. A generation-7 patch is hundreds of thousands of
 * these, and they only become polygons when something draws them.
 */
export interface PlacedMetatile {
  type: Metatile;
  rotation: Rotation;
  a: number;
  b: number;
  /** Which part of the tile this supertile owns; purely bookkeeping. */
  half?: Half;
}

/** Place a list of lattice points by a rigid motion. */
export function placePoints(
  points: readonly VPoint[],
  rotation: Rotation,
  a: number,
  b: number,
): VPoint[] {
  return points.map((p) => {
    const q = rotateV(rotation, p);
    return [q[0] + a, q[1] + b] as VPoint;
  });
}

/** The lattice outline of a placed metatile. */
export function metatileOutline(tile: PlacedMetatile): VPoint[] {
  return placePoints(METATILE_OUTLINES[tile.type], tile.rotation, tile.a, tile.b);
}

/** The Cartesian polygon of a placed metatile, for drawing. */
export function metatilePolygon(tile: PlacedMetatile): Point[] {
  return metatileOutline(tile).map(toCartesian);
}

/* ------------------------------------------------------------------ */
/* Exact areas                                                         */
/* ------------------------------------------------------------------ */

/**
 * Twice the shoelace area in lattice units, which is an integer: it counts the
 * unit lattice triangles the polygon covers.
 *
 * Every metatile edge runs along one of the lattice directions, so every
 * metatile is an exact union of unit triangles and this count is the tile's
 * area with no rounding anywhere.
 */
export function latticeArea2(polygon: readonly VPoint[]): number {
  let total = 0;
  for (let i = 0; i < polygon.length; i++) {
    const p = polygon[i];
    const q = polygon[(i + 1) % polygon.length];
    total += p[0] * q[1] - q[0] * p[1];
  }
  return Math.abs(total);
}

/** Area of one unit lattice triangle in Cartesian units. */
export const UNIT_TRIANGLE_AREA = Math.sqrt(3) / 4;

/** Area of a metatile in Cartesian units. */
export function metatileArea(type: Metatile): number {
  return latticeArea2(METATILE_OUTLINES[type]) * UNIT_TRIANGLE_AREA;
}

/**
 * Areas in unit triangles: H 33, T 9, P 16, F 15.
 *
 * These are the level-0 areas and, notably, they are *not* proportional to the
 * substitution matrix's area eigenvector — see `substitution.ts`. The paper's
 * supertiles are combinatorially equivalent to the metatiles, not similar to
 * them, so the shapes change from one generation to the next and only converge
 * on the eigenvector in the limit.
 */
export const METATILE_TRIANGLE_AREA: Record<Metatile, number> = {
  H: latticeArea2(METATILE_OUTLINES.H),
  T: latticeArea2(METATILE_OUTLINES.T),
  P: latticeArea2(METATILE_OUTLINES.P),
  F: latticeArea2(METATILE_OUTLINES.F),
};

/* ------------------------------------------------------------------ */
/* Exact decomposition into lattice triangles                          */
/* ------------------------------------------------------------------ */

/**
 * The unit triangles a lattice polygon covers, as integer keys.
 *
 * The lattice cell (a, b) splits into triangle 0 = {(a,b),(a+1,b),(a,b+1)} and
 * triangle 1 = {(a+1,b),(a,b+1),(a+1,b+1)}. A triangle's centroid has thirds
 * for coordinates, so it can never sit on a tile boundary and the point-in-
 * polygon test is exact integer arithmetic once everything is scaled by three.
 *
 * This is what makes the substitution checkable rather than plausible: two
 * tiles overlap exactly when they claim a triangle in common, and a patch has a
 * gap exactly when an unclaimed triangle is enclosed. No tolerances.
 */
export function unitTriangles(polygon: readonly VPoint[]): number[] {
  let minA = Infinity;
  let maxA = -Infinity;
  let minB = Infinity;
  let maxB = -Infinity;
  for (const [a, b] of polygon) {
    if (a < minA) minA = a;
    if (a > maxA) maxA = a;
    if (b < minB) minB = b;
    if (b > maxB) maxB = b;
  }
  const out: number[] = [];
  for (let a = minA - 1; a <= maxA; a++) {
    for (let b = minB - 1; b <= maxB; b++) {
      for (let t = 0; t < 2; t++) {
        const cx = 3 * a + 1 + t;
        const cy = 3 * b + 1 + t;
        if (containsScaledPoint(polygon, cx, cy)) out.push(triangleKey(a, b, t));
      }
    }
  }
  return out;
}

/** Pack (a, b, t) into one integer. Coordinates stay well inside +/- 2^20. */
export function triangleKey(a: number, b: number, t: number): number {
  return ((a + 0x80000) * 0x100000 + (b + 0x80000)) * 2 + t;
}

/**
 * Is the point (x/3, y/3) strictly inside the lattice polygon? Exact integers.
 */
function containsScaledPoint(polygon: readonly VPoint[], x: number, y: number): boolean {
  let inside = false;
  const n = polygon.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const ax = polygon[i][0] * 3;
    const ay = polygon[i][1] * 3;
    const bx = polygon[j][0] * 3;
    const by = polygon[j][1] * 3;
    if (ay > y !== by > y) {
      const den = by - ay;
      const num = (bx - ax) * (y - ay);
      const lhs = (x - ax) * den;
      if (den > 0 ? lhs < num : lhs > num) inside = !inside;
    }
  }
  return inside;
}

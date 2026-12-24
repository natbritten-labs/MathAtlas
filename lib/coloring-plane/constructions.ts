import { induced, type PlaneGraph } from './graph';
import { add, EIGHTH_TURN, HALF_SPINDLE_TURN, keyOf, merge, minkowskiSum, ORIGIN, point, power, QUARTER_TURN, rotate, rotateAbout, SIXTH, SPINDLE_TURN, trim, type Point } from './points';
import { ONE, Surd, ZERO } from './surd';

const EAST = point(ONE, ZERO);
/** The six unit steps of the triangular lattice. */
export const HEX_STEPS: readonly Point[] = Array.from({ length: 6 }, (_, i) => rotate(EAST, power(SIXTH, i)));

/** Two unit triangles sharing an edge: tip, two shared corners, far tip. */
export const DIAMOND: readonly Point[] = [ORIGIN, rotate(EAST, point(Surd.root(3, 1, 2), Surd.of(-1, 2))), rotate(EAST, point(Surd.root(3, 1, 2), Surd.of(1, 2))), point(Surd.root(3), ZERO)];

/** William and Leo Moser's spindle, 1961: seven points, eleven edges. The tip is 0; the far tips are 3 and 6. */
export const spindlePoints = (): Point[] => merge(DIAMOND, DIAMOND.map((p) => rotate(p, SPINDLE_TURN)));

/**
 * Golomb's graph: ten points, eighteen edges. A unit hexagon with its center, and an equilateral triangle with
 * corners 1/√3 from the center, turned so that each corner is exactly one from a corner of the hexagon.
 */
export function golombPoints(): Point[] {
  // The corner (1/√3)(cos t, sin t) is one unit from (1, 0) when cos t = √3/6.
  const corner = point(Surd.of(1, 6), Surd.root(11, 1, 6));
  return [ORIGIN, ...HEX_STEPS, ...[0, 2, 4].map((i) => rotate(corner, power(SIXTH, i)))];
}

/** de Grey's H: a unit hexagon and its center. The center is 0. */
export const pointsH = (): Point[] => [ORIGIN, ...HEX_STEPS];

/** de Grey's J: thirteen copies of H, centered at the origin and at distances 1 and √3. */
export function pointsJ(): Point[] {
  const centers = [ORIGIN, ...HEX_STEPS, ...HEX_STEPS.map((p, i) => add(p, HEX_STEPS[(i + 1) % 6]))];
  return minkowskiSum(centers, pointsH());
}

/** de Grey's K: two copies of J, turned so that points two from the center are one apart. */
export const pointsK = (): Point[] => merge(pointsJ(), pointsJ().map((p) => rotate(p, QUARTER_TURN)));

/** The corner of K that both halves of L share. */
export const HINGE: Point = point(Surd.of(-2), ZERO);

/** de Grey's L: two copies of K, turned about a point two from the center so that the opposite points are one apart. */
export const pointsL = (): Point[] => merge(pointsK(), pointsK().map((p) => rotateAbout(p, HINGE, EIGHTH_TURN)));

/** The thirty unit steps of de Grey's V: the hexagon's, turned by −2 to 2 half-spindle angles. */
export const vectorsV = (): Point[] => [-2, -1, 0, 1, 2].flatMap((j) => HEX_STEPS.map((p) => rotate(p, power(HALF_SPINDLE_TURN, j))));

/** de Grey's W: sums of two of those steps that land within √3 of the origin. */
export const pointsW = (): Point[] => trim(minkowskiSum(vectorsV(), vectorsV()), Surd.of(3));

/** de Grey's M: W, and W moved to each corner of the unit hexagon. The hexagon H sits in the middle, at indices 0 to 6. */
export const pointsM = (): Point[] => merge(pointsH(), minkowskiSum(pointsH(), pointsW()));

/** Every copy of H in a point set: indices of the center and then the six corners in order. */
export function hexagonsIn(points: readonly Point[], directions: readonly Point[] = [EAST]): number[][] {
  const index = new Map(points.map((p, i) => [keyOf(p), i]));
  const out: number[][] = [];
  points.forEach((p, i) => {
    for (const d of directions) {
      const ring = HEX_STEPS.map((_, k) => index.get(keyOf(add(p, rotate(d, power(SIXTH, k))))));
      if (ring.every((r) => r !== undefined)) out.push([i, ...(ring as number[])]);
    }
  });
  return out;
}

/** The four orientations in which L contains hexagons. */
export const L_DIRECTIONS: readonly Point[] = [EAST, QUARTER_TURN, EIGHTH_TURN, rotate(QUARTER_TURN, EIGHTH_TURN)];

/** The two sets of alternate corners of a hexagon: each is a triangle of side √3. */
export const triplesOf = (hexagon: readonly number[]): [number, number, number][] => [
  [hexagon[1], hexagon[3], hexagon[5]],
  [hexagon[2], hexagon[4], hexagon[6]],
];

/** de Grey's 1,581-vertex graph, from the list of points in section 5.1 of his paper (arXiv:1804.02385v3). */
export function pointsG(): Point[] {
  const s = (a: number, b: number, c: number, d: number, den: number): Surd =>
    // (a + b√3 + c√11 + d√33) / den
    Surd.of(a, den).plus(Surd.root(3, b, den)).plus(Surd.root(11, c, den)).plus(Surd.root(33, d, den));
  const X = (a: number, d: number, den: number): Surd => s(a, 0, 0, d, den);
  const Y = (b: number, c: number, den: number): Surd => s(0, b, c, 0, den);
  const S: Point[] = [
    [X(0, 0, 1), Y(0, 0, 1)], [X(1, 0, 3), Y(0, 0, 1)], [X(1, 0, 1), Y(0, 0, 1)], [X(2, 0, 1), Y(0, 0, 1)],
    [X(-3, 1, 6), Y(0, 0, 1)], [X(1, 0, 2), Y(1, 0, 6)], [X(1, 0, 1), Y(1, 0, 3)], [X(3, 0, 2), Y(1, 0, 2)],
    [X(7, 0, 6), Y(0, 1, 6)], [X(1, 0, 6), Y(2, -1, 6)], [X(5, 0, 6), Y(2, -1, 6)],
    [X(2, 0, 3), Y(-1, 1, 6)], [X(2, 0, 3), Y(3, -1, 6)], [X(0, 1, 6), Y(1, 0, 6)],
    [X(3, 1, 6), Y(1, 0, 3)], [X(1, 1, 6), Y(3, -1, 6)], [X(-1, 1, 6), Y(3, -1, 6)],
    [X(1, 1, 6), Y(-1, 1, 6)], [X(-1, 1, 6), Y(-1, 1, 6)], [X(-2, 1, 6), Y(2, -1, 6)], [X(-4, 1, 6), Y(2, -1, 6)],
    [X(13, 1, 12), Y(-1, 1, 12)], [X(11, 1, 12), Y(1, 1, 12)], [X(9, 1, 12), Y(-1, 1, 4)], [X(9, 1, 12), Y(3, 1, 12)],
    [X(7, 1, 12), Y(1, 1, 12)], [X(7, 1, 12), Y(3, -1, 12)], [X(5, 1, 12), Y(5, -1, 12)], [X(5, 1, 12), Y(-1, 1, 12)],
    [X(3, 1, 12), Y(-5, 3, 12)], [X(3, 1, 12), Y(1, 1, 12)], [X(3, 1, 12), Y(3, -1, 12)], [X(1, 1, 12), Y(-1, 1, 12)],
    [X(-1, 1, 12), Y(3, -1, 12)], [X(-3, 1, 12), Y(-1, 1, 12)],
    [X(15, -1, 12), Y(-1, 1, 4)], [X(15, -1, 12), Y(7, -3, 12)], [X(13, -1, 12), Y(3, -1, 12)], [X(11, -1, 12), Y(-1, 1, 12)],
  ].map(([x, y]) => point(x, y));
  const mirrored = S.map((p) => point(p.x, p.y.negate()));
  const Sa = merge(...HEX_STEPS.map((_, i) => [...S, ...mirrored].map((p) => rotate(p, power(SIXTH, i)))));
  const drop = new Set([keyOf(point(Surd.of(1, 3), ZERO)), keyOf(point(Surd.of(-1, 3), ZERO))]);
  const Yset = merge(Sa, Sa.map((p) => rotate(p, QUARTER_TURN))).filter((p) => !drop.has(keyOf(p)));
  // Turning by 90° ± arcsin(1/8) instead of ± arcsin(1/8) only turns the whole picture, so use the difference.
  return merge(Yset, Yset.map((p) => rotateAbout(p, HINGE, EIGHTH_TURN)));
}

/** The points of a graph within a disc about the origin. */
export function withinDisc(g: PlaneGraph, radius: number): PlaneGraph {
  return induced(g, Array.from({ length: g.n }, (_, i) => i).filter((i) => Math.hypot(g.xs[i], g.ys[i]) <= radius + 1e-9));
}

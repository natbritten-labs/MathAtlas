/** The named graphs that the pages ask the solver about, built the same way in the page, the worker and the tests. */
import { golombPoints, hexagonsIn, L_DIRECTIONS, pointsH, pointsJ, pointsK, pointsL, pointsM, spindlePoints, triplesOf } from './constructions';
import { unitDistanceGraph, type PlaneGraph } from './graph';
import type { ColoringProblem } from './solver';

export type GraphName = 'spindle' | 'golomb' | 'H' | 'J' | 'K' | 'L' | 'M';
const POINTS = { spindle: spindlePoints, golomb: golombPoints, H: pointsH, J: pointsJ, K: pointsK, L: pointsL, M: pointsM };
const built = new Map<GraphName, PlaneGraph>();

export function namedGraph(name: GraphName): PlaneGraph {
  let g = built.get(name);
  if (!g) built.set(name, (g = unitDistanceGraph(POINTS[name]())));
  return g;
}

/** Hexagons of J, K or L that a color could fill three corners of. */
export function hexagonsOf(name: 'J' | 'K' | 'L'): number[][] {
  return hexagonsIn(POINTS[name](), L_DIRECTIONS);
}

/** "Color this graph with four colors, and never give three alternate corners of a hexagon the same color." */
export const noTripleProblem = (name: 'J' | 'K' | 'L'): ColoringProblem => {
  const g = namedGraph(name);
  return { n: g.n, edges: g.edges, k: 4, notAllEqual: hexagonsOf(name).flatMap(triplesOf) };
};

/** The ways to four-color a hexagon and its center that have three alternate corners alike, up to symmetry. Center first. */
export const TRIPLE_COLORINGS: readonly { colors: number[]; name: string }[] = [
  { name: 'three alike, the others all one color', colors: [0, 1, 2, 1, 2, 1, 2] },
  { name: 'three alike, the others two and one', colors: [0, 1, 2, 1, 2, 1, 3] },
];

/** "Color M with four colors when its middle hexagon is colored like this." */
export const middleProblem = (colors: readonly number[]): ColoringProblem => {
  const g = namedGraph('M');
  return { n: g.n, edges: g.edges, k: 4, fixed: colors.map((c, i) => [i, c] as [number, number]) };
};

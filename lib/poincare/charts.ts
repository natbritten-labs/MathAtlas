/**
 * Manifolds up close, for the Poincaré Conjecture "Manifolds" lesson.
 *
 * 1. Flat worlds made from a unit square with its edges glued: the plane (nothing glued), the
 *    cylinder (left and right edges glued, top and bottom are walls), the torus (both pairs glued
 *    straight), the Klein bottle (left and right edges glued with a flip, top and bottom straight) and
 *    the projective plane (both pairs glued with a flip). A walker is followed in the "unwrapped"
 *    plane, the universal-cover picture, where it always walks in a straight line; the square cell
 *    (i, j) of that plane is a copy of the world, mirrored when an odd number of flips separate it
 *    from the home cell. Reducing an unwrapped position to the square gives where the walker really
 *    is, which way it faces, and whether it is mirrored.
 * 2. Charts on the unit sphere: stereographic maps from the north and the south pole, the transition
 *    map between them (inversion, z ↦ 1/z̄), and the six hemisphere charts.
 * 3. A local test for "is this a manifold here": the degree of a point in a graph (2 inside a curve,
 *    1 at an end, 3 or more at a branch point) and the link of a vertex in a triangulated surface-like
 *    complex (a circle inside a surface, a path at its edge, anything else is not a manifold there).
 */

export type V2 = readonly [number, number];
export type V3 = readonly [number, number, number];

// ---------------------------------------------------------------------------------------------
// Flat worlds
// ---------------------------------------------------------------------------------------------

export type FlatWorld = 'plane' | 'cylinder' | 'torus' | 'klein' | 'projective';

/** Whether walking off the left or right edge comes back (x) and the top or bottom edge (y). */
const WRAPS: Record<FlatWorld, { x: boolean; y: boolean }> = {
  plane: { x: false, y: false },
  cylinder: { x: true, y: false },
  torus: { x: true, y: true },
  klein: { x: true, y: true },
  projective: { x: true, y: true },
};

/** Crossing a vertical edge flips y (flipOnX); crossing a horizontal edge flips x (flipOnY). */
const FLIPS: Record<FlatWorld, { flipOnX: boolean; flipOnY: boolean }> = {
  plane: { flipOnX: false, flipOnY: false },
  cylinder: { flipOnX: false, flipOnY: false },
  torus: { flipOnX: false, flipOnY: false },
  klein: { flipOnX: true, flipOnY: false },
  projective: { flipOnX: true, flipOnY: true },
};

const odd = (n: number) => Math.abs(n % 2) === 1;

/** The copy of the world in cell (i, j): does it have x reversed, y reversed, and is it mirrored? */
export function cellFlips(world: FlatWorld, i: number, j: number): { flipX: boolean; flipY: boolean; mirrored: boolean } {
  const f = FLIPS[world];
  const flipY = f.flipOnX && odd(i);
  const flipX = f.flipOnY && odd(j);
  return { flipX, flipY, mirrored: flipX !== flipY };
}

/** Is there a copy of the world in cell (i, j) of the unwrapped plane? */
export function hasCell(world: FlatWorld, i: number, j: number): boolean {
  const w = WRAPS[world];
  return (w.x || i === 0) && (w.y || j === 0);
}

/** Where the point p of the square appears in the copy in cell (i, j). */
export function imageInCell(world: FlatWorld, i: number, j: number, p: V2): V2 {
  const { flipX, flipY } = cellFlips(world, i, j);
  return [i + (flipX ? 1 - p[0] : p[0]), j + (flipY ? 1 - p[1] : p[1])];
}

export interface TileState {
  /** Position in the world's square, [0, 1) in each wrapped direction. */
  p: V2;
  /** Heading in the square. */
  h: V2;
  /** The cell of the unwrapped plane the point was in. */
  cell: V2;
  /** True when the walker arrives here mirror-reversed. */
  mirrored: boolean;
}

/**
 * Reduce an unwrapped position P and heading H to the world's square: the real position, heading,
 * and handedness. Applying it again to the result changes nothing.
 */
export function wrap(world: FlatWorld, P: V2, H: V2 = [1, 0]): TileState {
  const w = WRAPS[world];
  const i = w.x ? Math.floor(P[0]) : 0;
  const j = w.y ? Math.floor(P[1]) : 0;
  const { flipX, flipY, mirrored } = cellFlips(world, i, j);
  let x = P[0] - i;
  let y = P[1] - j;
  if (flipX) x = 1 - x;
  if (flipY) y = 1 - y;
  // 1 − x can round to exactly 1 for tiny x: keep wrapped coordinates in [0, 1).
  if (w.x && x >= 1) x = 0;
  if (w.y && y >= 1) y = 0;
  return { p: [x, y], h: [flipX ? -H[0] : H[0], flipY ? -H[1] : H[1]], cell: [i, j], mirrored };
}

/** The copy of the square point q nearest to the unwrapped point P, and the cell it is in. */
export function nearestImage(world: FlatWorld, P: V2, q: V2): { point: V2; cell: V2; distance: number } {
  const w = WRAPS[world];
  const ci = w.x ? Math.floor(P[0]) : 0;
  const cj = w.y ? Math.floor(P[1]) : 0;
  let best: { point: V2; cell: V2; distance: number } = { point: q, cell: [0, 0], distance: Infinity };
  for (let di = -1; di <= 1; di++) {
    for (let dj = -1; dj <= 1; dj++) {
      const i = ci + di;
      const j = cj + dj;
      if (!hasCell(world, i, j)) continue;
      const point = imageInCell(world, i, j, q);
      const distance = Math.hypot(point[0] - P[0], point[1] - P[1]);
      if (distance < best.distance) best = { point, cell: [i, j], distance };
    }
  }
  return best;
}

/** Distance in the world between two points of the square: the shortest way, across glued edges if that is shorter. */
export function worldDistance(world: FlatWorld, p: V2, q: V2): number {
  return nearestImage(world, p, q).distance;
}

/** How many edges of the square a straight walk from P0 to P1 (unwrapped) crosses. */
export function edgeCrossings(world: FlatWorld, P0: V2, P1: V2): number {
  const w = WRAPS[world];
  let n = 0;
  if (w.x) n += Math.abs(Math.floor(P1[0]) - Math.floor(P0[0]));
  if (w.y) n += Math.abs(Math.floor(P1[1]) - Math.floor(P0[1]));
  return n;
}

/**
 * Walk a distance d from the unwrapped point P along the unit heading H. Walls (the cylinder's top
 * and bottom) stop the walker, which then slides along them. Returns the new unwrapped point.
 */
export function walkUnwrapped(world: FlatWorld, P: V2, H: V2, d: number): V2 {
  const step = Number.isFinite(d) ? d : 0;
  const x = P[0] + H[0] * step;
  let y = P[1] + H[1] * step;
  if (world === 'cylinder') y = Math.max(0, Math.min(1, y));
  return [x, y];
}

// ---------------------------------------------------------------------------------------------
// Charts on the sphere
// ---------------------------------------------------------------------------------------------

const POLE_EPS = 1e-9;

export function normalise3(p: V3): V3 | null {
  const n = Math.hypot(p[0], p[1], p[2]);
  if (!(n > 1e-12) || !Number.isFinite(n)) return null;
  return [p[0] / n, p[1] / n, p[2] / n];
}

/** The point at latitude lat and longitude lon (radians) on the unit sphere, z up. */
export function fromLatLon(lat: number, lon: number): V3 {
  return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
}

/** Latitude and longitude (radians) of a point on the unit sphere. */
export function latLon(p: V3): { lat: number; lon: number } {
  return { lat: Math.asin(Math.max(-1, Math.min(1, p[2]))), lon: Math.atan2(p[1], p[0]) };
}

/** The north map: stereographic projection from the north pole (0, 0, 1) onto the plane z = 0. Null at the north pole. */
export function northChart(p: V3): V2 | null {
  const d = 1 - p[2];
  if (d < POLE_EPS) return null;
  return [p[0] / d, p[1] / d];
}

/** The south map: stereographic projection from the south pole. Null at the south pole. */
export function southChart(p: V3): V2 | null {
  const d = 1 + p[2];
  if (d < POLE_EPS) return null;
  return [p[0] / d, p[1] / d];
}

/** The point of the sphere the north map sends to (u, v). */
export function northInverse(u: V2): V3 {
  const r2 = u[0] * u[0] + u[1] * u[1];
  return [(2 * u[0]) / (1 + r2), (2 * u[1]) / (1 + r2), (r2 - 1) / (r2 + 1)];
}

/** The point of the sphere the south map sends to (u, v). */
export function southInverse(u: V2): V3 {
  const r2 = u[0] * u[0] + u[1] * u[1];
  return [(2 * u[0]) / (1 + r2), (2 * u[1]) / (1 + r2), (1 - r2) / (1 + r2)];
}

/**
 * The transition map from north-map coordinates to south-map coordinates on the overlap (every point
 * but the two poles): u ↦ u/|u|², which is z ↦ 1/z̄ for z = u + iv. It is its own inverse. Null at 0.
 */
export function northToSouth(u: V2): V2 | null {
  const r2 = u[0] * u[0] + u[1] * u[1];
  if (!(r2 > 1e-18) || !Number.isFinite(r2)) return null;
  return [u[0] / r2, u[1] / r2];
}

/** How much the north map magnifies lengths at p (stereographic projection is conformal): 1/(1 − z). Null at the pole. */
export function northStretch(p: V3): number | null {
  const d = 1 - p[2];
  return d < POLE_EPS ? null : 1 / d;
}

/** How much the south map magnifies lengths at p: 1/(1 + z). Null at the pole. */
export function southStretch(p: V3): number | null {
  const d = 1 + p[2];
  return d < POLE_EPS ? null : 1 / d;
}

/**
 * If each map is drawn out to radius R, the north map shows the sphere up to height z = c and the
 * south map down to z = −c, with c = (R² − 1)/(R² + 1). Both show the band of latitudes within
 * `overlapDeg` of the equator when R > 1; when R < 1 they miss a band of half-width `gapDeg`; at
 * R = 1 they meet exactly on the equator with no room to spare.
 */
export function mapCoverage(R: number): { c: number; covers: boolean; overlapDeg: number; gapDeg: number } {
  const r = Number.isFinite(R) && R > 0 ? R : 0;
  const c = (r * r - 1) / (r * r + 1);
  const deg = (Math.asin(Math.abs(c)) * 180) / Math.PI;
  return { c, covers: c > 1e-12, overlapDeg: c > 0 ? deg : 0, gapDeg: c < 0 ? deg : 0 };
}

/** Is p on the north map drawn out to radius R? */
export function onNorthMap(p: V3, R: number): boolean {
  const u = northChart(p);
  return u !== null && Math.hypot(u[0], u[1]) <= R;
}

/** Is p on the south map drawn out to radius R? */
export function onSouthMap(p: V3, R: number): boolean {
  const u = southChart(p);
  return u !== null && Math.hypot(u[0], u[1]) <= R;
}

export interface Hemisphere {
  /** Which coordinate is kept positive (sign 1) or negative (sign −1). */
  axis: 0 | 1 | 2;
  sign: 1 | -1;
  name: string;
}

/** The six open hemispheres x > 0, x < 0, y > 0, y < 0, z > 0, z < 0. */
export const HEMISPHERES: readonly Hemisphere[] = [
  { axis: 0, sign: 1, name: 'x > 0' },
  { axis: 0, sign: -1, name: 'x < 0' },
  { axis: 1, sign: 1, name: 'y > 0' },
  { axis: 1, sign: -1, name: 'y < 0' },
  { axis: 2, sign: 1, name: 'z > 0 (north)' },
  { axis: 2, sign: -1, name: 'z < 0 (south)' },
];

/** The two coordinates a hemisphere chart keeps. */
export function chartAxes(h: Hemisphere): [number, number] {
  return ([[1, 2], [0, 2], [0, 1]] as [number, number][])[h.axis];
}

const inHemisphere = (h: Hemisphere, p: V3): boolean => h.sign * p[h.axis] > 1e-12;

/** A hemisphere chart: forget the kept-sign coordinate, landing in the open unit disc. Null outside the hemisphere. */
export function toHemisphereChart(h: Hemisphere, p: V3): V2 | null {
  if (!inHemisphere(h, p)) return null;
  const [a, b] = chartAxes(h);
  return [p[a], p[b]];
}

/** The inverse of a hemisphere chart. Null outside the open unit disc. */
export function fromHemisphereChart(h: Hemisphere, u: V2): V3 | null {
  const r2 = u[0] * u[0] + u[1] * u[1];
  if (!(r2 < 1)) return null;
  const out = [0, 0, 0];
  const [a, b] = chartAxes(h);
  out[a] = u[0];
  out[b] = u[1];
  out[h.axis] = h.sign * Math.sqrt(1 - r2);
  return [out[0], out[1], out[2]];
}

/** Indices into HEMISPHERES of the charts that contain p (one, two or three of them). */
export function hemispheresContaining(p: V3): number[] {
  return HEMISPHERES.map((h, k) => (inHemisphere(h, p) ? k : -1)).filter((k) => k >= 0);
}

// ---------------------------------------------------------------------------------------------
// Is it a manifold here?
// ---------------------------------------------------------------------------------------------

/** A graph: vertices 0 … n − 1 and edges between them (an edge from a vertex to itself is a loop). */
export interface Graph {
  vertices: number;
  edges: readonly (readonly [number, number])[];
}

/** The degree of a vertex: how many edge ends meet there (a loop counts twice). */
export function vertexDegree(g: Graph, v: number): number {
  let d = 0;
  for (const [a, b] of g.edges) {
    if (a === v) d++;
    if (b === v) d++;
  }
  return d;
}

type LocalKind = 'interior' | 'boundary' | 'singular' | 'isolated';

export interface LocalVerdict {
  kind: LocalKind;
  /** The dimension of the manifold here, or null where it is not a manifold. */
  dimension: number | null;
}

/**
 * The local verdict at a point of a graph where `degree` edge ends meet (an interior point of an
 * edge has degree 2): a small circle round the point meets the graph in `degree` points.
 */
export function verdictFromDegree(degree: number): LocalVerdict {
  if (degree === 0) return { kind: 'isolated', dimension: 0 };
  if (degree === 1) return { kind: 'boundary', dimension: 1 };
  if (degree === 2) return { kind: 'interior', dimension: 1 };
  return { kind: 'singular', dimension: null };
}

/** A triangulated 2-complex: vertices 0 … n − 1 and triangles. */
export interface Complex2 {
  vertices: number;
  triangles: readonly (readonly [number, number, number])[];
}

/** How many triangles contain the edge ab: 2 inside a surface, 1 on its edge, 3 or more where sheets meet. */
export function edgeDegree(c: Complex2, a: number, b: number): number {
  return c.triangles.filter((t) => t.includes(a) && t.includes(b)).length;
}

export interface LinkShape {
  /** Circles and paths the link breaks into. */
  circles: number;
  paths: number;
  /** True when some vertex of the link has three or more link edges (sheets meeting along an edge). */
  branched: boolean;
}

/**
 * The link of vertex v: the edges opposite v in the triangles round it, a picture of what a small
 * sphere round v cuts out of the complex. Returns how it breaks into circles and paths.
 */
export function vertexLink(c: Complex2, v: number): LinkShape {
  const edges: [number, number][] = [];
  for (const t of c.triangles) {
    if (!t.includes(v)) continue;
    const others = t.filter((x) => x !== v);
    if (others.length === 2) edges.push([others[0], others[1]]);
  }
  const adj = new Map<number, number[]>();
  for (const [a, b] of edges) {
    adj.set(a, [...(adj.get(a) ?? []), b]);
    adj.set(b, [...(adj.get(b) ?? []), a]);
  }
  const branched = [...adj.values()].some((list) => list.length > 2);
  const seen = new Set<number>();
  let circles = 0;
  let paths = 0;
  for (const start of adj.keys()) {
    if (seen.has(start)) continue;
    const stack = [start];
    let ends = 0;
    seen.add(start);
    while (stack.length) {
      const x = stack.pop() as number;
      const nb = adj.get(x) ?? [];
      if (nb.length === 1) ends++;
      for (const y of nb) {
        if (!seen.has(y)) {
          seen.add(y);
          stack.push(y);
        }
      }
    }
    if (ends === 0) circles++;
    else paths++;
  }
  return { circles, paths, branched };
}

/** The local verdict at a vertex of a 2-complex, from its link. */
export function verdictFromLink(link: LinkShape): LocalVerdict {
  if (link.branched) return { kind: 'singular', dimension: null };
  if (link.circles === 1 && link.paths === 0) return { kind: 'interior', dimension: 2 };
  if (link.circles === 0 && link.paths === 1) return { kind: 'boundary', dimension: 2 };
  if (link.circles === 0 && link.paths === 0) return { kind: 'isolated', dimension: 0 };
  return { kind: 'singular', dimension: null };
}

/**
 * The local verdict at a point inside an edge lying in k triangles: a small sphere round it meets the
 * complex in k arcs joining the same two points, a circle exactly when k = 2.
 */
export function verdictFromEdgeDegree(k: number): LocalVerdict {
  if (k === 2) return { kind: 'interior', dimension: 2 };
  if (k === 1) return { kind: 'boundary', dimension: 2 };
  return { kind: 'singular', dimension: null };
}

export interface WholeVerdict {
  /** Every point has a neighbourhood like ℝⁿ or a half-space. */
  manifold: boolean;
  /** Some points are edge (boundary) points. */
  boundary: boolean;
  /** Vertices where it fails to be a manifold. */
  badVertices: number[];
}

/** Check every vertex of a graph (points inside edges are always fine). */
export function graphVerdict(g: Graph): WholeVerdict {
  const bad: number[] = [];
  let boundary = false;
  for (let v = 0; v < g.vertices; v++) {
    const k = verdictFromDegree(vertexDegree(g, v)).kind;
    if (k === 'singular') bad.push(v);
    if (k === 'boundary') boundary = true;
  }
  return { manifold: bad.length === 0, boundary, badVertices: bad };
}

/** Check every vertex and edge of a 2-complex (points inside triangles are always fine). */
export function complexVerdict(c: Complex2): WholeVerdict {
  const bad: number[] = [];
  let boundary = false;
  for (let v = 0; v < c.vertices; v++) {
    const k = verdictFromLink(vertexLink(c, v)).kind;
    if (k === 'singular') bad.push(v);
    if (k === 'boundary') boundary = true;
  }
  let edgesOk = true;
  for (const [a, b, d] of c.triangles) {
    for (const [x, y] of [
      [a, b],
      [b, d],
      [a, d],
    ]) {
      const k = verdictFromEdgeDegree(edgeDegree(c, x, y)).kind;
      if (k === 'singular') edgesOk = false;
      if (k === 'boundary') boundary = true;
    }
  }
  return { manifold: bad.length === 0 && edgesOk, boundary, badVertices: bad };
}

/** V − E + F of a 2-complex. */
export function eulerCharacteristic(c: Complex2): number {
  const edges = new Set<string>();
  for (const [a, b, d] of c.triangles) {
    for (const [x, y] of [
      [a, b],
      [b, d],
      [a, d],
    ]) {
      edges.add(x < y ? `${x}-${y}` : `${y}-${x}`);
    }
  }
  return c.vertices - edges.size + c.triangles.length;
}

/** The graphs and complexes of the "Is it a manifold?" gallery. */
export const GRAPHS = {
  /** A circle as a triangle of three edges. */
  circle: { vertices: 3, edges: [[0, 1], [1, 2], [2, 0]] } as Graph,
  /** A segment: two ends. */
  segment: { vertices: 2, edges: [[0, 1]] } as Graph,
  /** The figure eight: two loops through vertex 0, each split by a middle vertex. */
  figureEight: { vertices: 3, edges: [[0, 1], [1, 0], [0, 2], [2, 0]] } as Graph,
  /** The letter T: a junction 0 with three arms ending at 1, 2, 3. */
  letterT: { vertices: 4, edges: [[0, 1], [0, 2], [0, 3]] } as Graph,
};

/** The boundary of an octahedron (a sphere), vertices 0 top, 1–4 round the middle, 5 bottom. Offset shifts the labels. */
function octahedron(offset = 0): [number, number, number][] {
  const tris: [number, number, number][] = [];
  for (let k = 0; k < 4; k++) {
    const a = 1 + k;
    const b = 1 + ((k + 1) % 4);
    tris.push([0, a, b], [5, b, a]);
  }
  return tris.map((t) => t.map((x) => x + offset) as [number, number, number]);
}

/** The seven-vertex torus (Möbius 1861, Császár 1949): triangles {i, i+1, i+3} and {i, i+2, i+3} mod 7. */
function sevenVertexTorus(): [number, number, number][] {
  const tris: [number, number, number][] = [];
  for (let i = 0; i < 7; i++) {
    tris.push([i, (i + 1) % 7, (i + 3) % 7], [i, (i + 2) % 7, (i + 3) % 7]);
  }
  return tris;
}

/** A closed cone: apex 0 over a hexagon 1–6, with the base filled in from its centre 7. */
function closedCone(): [number, number, number][] {
  const tris: [number, number, number][] = [];
  for (let k = 0; k < 6; k++) {
    const a = 1 + k;
    const b = 1 + ((k + 1) % 6);
    tris.push([0, a, b], [7, b, a]);
  }
  return tris;
}

export const COMPLEXES = {
  sphere: { vertices: 6, triangles: octahedron() } as Complex2,
  torus: { vertices: 7, triangles: sevenVertexTorus() } as Complex2,
  cone: { vertices: 8, triangles: closedCone() } as Complex2,
  /** Two octahedra touching at one vertex: the second one's top is the first one's bottom (vertex 5). */
  touchingSpheres: {
    vertices: 11,
    triangles: [...octahedron(), ...octahedron(5)],
  } as Complex2,
};

/** In COMPLEXES.touchingSpheres, the vertex where the two spheres touch. */
export const TOUCH_VERTEX = 5;
/** In COMPLEXES.cone, the apex. */
export const CONE_APEX = 0;

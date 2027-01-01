/**
 * Equal discs growing round points in the plane, and the exact record of how their union changes shape.
 *
 * By the nerve theorem the union of the discs of radius r has the same shape (homotopy type) as the Čech complex, and as the alpha complex:
 * the part of the Delaunay triangulation whose corners, edges and triangles have come in by radius r. In the plane that complex is small, and
 * both of its records follow from merging sets: pieces by taking edges from short to long, and holes by taking them from long to short,
 * when the open regions between the edges are what merges.
 */
import { Delaunay } from 'd3';

export type Place = readonly [number, number];

interface Edge {
  a: number;
  b: number;
  /** The radius at which this edge comes in */
  at: number;
  /** The triangles on its two sides, or OUTSIDE */
  sides: [number, number];
}
interface Triangle {
  corners: [number, number, number];
  /** Its three neighbours, or OUTSIDE, across the edges from corner 0 to 1, 1 to 2, and 2 to 0 */
  beside: [number, number, number];
  /** The radius at which the three discs cover it, which is that of the circle through its corners */
  at: number;
  middle: Place;
}
/** A pool of open water with discs all round it */
export interface Pool {
  birth: number;
  death: number;
  /** The triangle in which the last of it closes, and the spot: the place in the pool that is furthest from every point */
  last: number;
  spot: Place;
}
export interface Garden {
  points: readonly Place[];
  edges: Edge[];
  triangles: Triangle[];
  /** The radii at which two pieces join into one, smallest first. One piece never ends. */
  joins: number[];
  /** Longest-lived first */
  pools: Pool[];
}

export const OUTSIDE = -1;
const FILLED = -2;

function sets(n: number) {
  const up = Int32Array.from({ length: n }, (_, i) => i);
  const root = (i: number) => {
    while (up[i] !== i) i = up[i] = up[up[i]];
    return i;
  };
  return { root, join: (from: number, to: number) => { up[from] = to; } };
}

/** The circle through three places, or null if they lie on a line */
function circleThrough([ax, ay]: Place, [bx, by]: Place, [cx, cy]: Place): { middle: Place; radius: number } | null {
  const [px, py, qx, qy] = [bx - ax, by - ay, cx - ax, cy - ay];
  const d = 2 * (px * qy - py * qx);
  const [p, q] = [px * px + py * py, qx * qx + qy * qy];
  const [x, y] = [(qy * p - py * q) / d, (px * q - qx * p) / d];
  return Number.isFinite(x) && Number.isFinite(y) ? { middle: [ax + x, ay + y], radius: Math.hypot(x, y) } : null;
}

export function growGarden(points: readonly Place[]): Garden {
  const edges: Edge[] = [];
  const triangles: Triangle[] = [];
  const length = (a: number, b: number) => Math.hypot(points[a][0] - points[b][0], points[a][1] - points[b][1]);

  // Two buds in one place are one piece from the start
  const first = new Map<string, number>();
  const own: number[] = [];
  points.forEach((p, i) => {
    const key = `${p[0]},${p[1]}`;
    const twin = first.get(key);
    if (twin === undefined) { first.set(key, i); own.push(i); } else edges.push({ a: twin, b: i, at: 0, sides: [OUTSIDE, OUTSIDE] });
  });

  const net = own.length > 2 ? Delaunay.from(own.map((i) => points[i] as [number, number])) : null;
  const inLine = !net || (net as Delaunay<Delaunay.Point> & { collinear?: Int32Array }).collinear !== undefined;
  if (inLine) {
    // On a line there are no triangles: each point has an edge to the next
    own.sort((i, j) => points[i][0] - points[j][0] || points[i][1] - points[j][1]);
    for (let k = 1; k < own.length; k++) edges.push({ a: own[k - 1], b: own[k], at: length(own[k - 1], own[k]) / 2, sides: [OUTSIDE, OUTSIDE] });
  } else {
    const { triangles: corner, halfedges: across } = net;
    for (let t = 0; t < corner.length; t += 3) {
      const v = [own[corner[t]], own[corner[t + 1]], own[corner[t + 2]]] as [number, number, number];
      const circle = circleThrough(points[v[0]], points[v[1]], points[v[2]]);
      const beside = [0, 1, 2].map((k) => (across[t + k] < 0 ? OUTSIDE : Math.floor(across[t + k] / 3))) as Triangle['beside'];
      triangles.push({ corners: v, beside, at: circle?.radius ?? Infinity, middle: circle?.middle ?? points[v[0]] });
    }
    /** Does the corner facing this side lie inside the smallest circle through the side's ends? */
    const crowded = (side: number, a: number, b: number) => {
      const t = Math.floor(side / 3);
      const [p, q, s] = [points[a], points[b], points[triangles[t].corners[(side + 2) % 3]]];
      return (p[0] - s[0]) * (q[0] - s[0]) + (p[1] - s[1]) * (q[1] - s[1]) < 0;
    };
    for (let e = 0; e < corner.length; e++) {
      const twin = across[e];
      if (twin > e) continue;
      const t = Math.floor(e / 3);
      const [a, b] = [triangles[t].corners[e % 3], triangles[t].corners[(e + 1) % 3]];
      const u = twin < 0 ? OUTSIDE : Math.floor(twin / 3);
      const least = Math.min(triangles[t].at, u === OUTSIDE ? Infinity : triangles[u].at);
      // An edge comes in when its two discs touch, unless a third disc already covers that spot
      const late = crowded(e, a, b) || (twin >= 0 && crowded(twin, a, b));
      edges.push({ a, b, at: late ? least : Math.min(least, length(a, b) / 2), sides: [t, u] });
    }
  }
  edges.sort((e, f) => e.at - f.at);

  const pieces = sets(points.length);
  const joins: number[] = [];
  for (const { a, b, at } of edges) {
    const [p, q] = [pieces.root(a), pieces.root(b)];
    if (p === q) continue;
    pieces.join(p, q);
    joins.push(at);
  }

  // Backwards, the pools open at their last spots and run into each other. The one that closes sooner ends there, by the elder rule.
  const outside = triangles.length;
  const regions = sets(outside + 1);
  const death = (region: number) => (region === outside ? Infinity : triangles[region].at);
  const pools: Pool[] = [];
  for (let k = edges.length - 1; k >= 0; k--) {
    const [p, q] = edges[k].sides.map((s) => regions.root(s === OUTSIDE ? outside : s));
    if (p === q) continue;
    const [gone, stays] = death(p) < death(q) ? [p, q] : [q, p];
    regions.join(gone, stays);
    // Rounding can part two numbers that are equal
    if (death(gone) - edges[k].at > 1e-9 * death(gone)) pools.push({ birth: edges[k].at, death: death(gone), last: gone, spot: triangles[gone].middle });
  }
  pools.sort((p, q) => q.death - q.birth - (p.death - p.birth));
  return { points, edges, triangles, joins, pools };
}

/** How many pieces and how many pools there are when the discs have radius r */
export function countAt(garden: Garden, r: number): { rafts: number; pools: number } {
  return {
    rafts: garden.points.length - garden.joins.filter((at) => at <= r).length,
    pools: garden.pools.filter((p) => p.birth <= r && r < p.death).length,
  };
}

/** For each triangle the pool it belongs to at radius r, as a place in `garden.pools`, or OUTSIDE, or FILLED */
export function poolsAt(garden: Garden, r: number, out = new Int32Array(garden.triangles.length)): Int32Array {
  const { triangles, pools } = garden;
  const open = sets(triangles.length + 1);
  const outside = triangles.length;
  const death = (region: number) => (region === outside ? Infinity : triangles[region].at);
  for (const { at, sides } of garden.edges) {
    if (at <= r) continue;
    const [p, q] = sides.map((s) => open.root(s === OUTSIDE ? outside : s));
    if (p !== q) { if (death(p) < death(q)) open.join(p, q); else open.join(q, p); }
  }
  const named = new Map(pools.map((p, i) => [p.last, i]));
  for (let t = 0; t < triangles.length; t++) {
    const top = open.root(t);
    out[t] = triangles[t].at <= r ? FILLED : top === outside ? OUTSIDE : named.get(top) ?? OUTSIDE;
  }
  return out;
}

/** The triangle that holds a place, or OUTSIDE */
export function triangleAt(garden: Garden, x: number, y: number): number {
  const { points, triangles } = garden;
  return triangles.findIndex(({ corners }) => {
    const side = [0, 1, 2].map((k) => {
      const [a, b] = [points[corners[k]], points[corners[(k + 1) % 3]]];
      return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
    });
    return side.every((s) => s >= 0) || side.every((s) => s <= 0);
  });
}

/** The pieces at radius r: for each point, the number of points in its piece */
export function raftSizes(garden: Garden, r: number): number[] {
  const pieces = sets(garden.points.length);
  for (const { a, b, at } of garden.edges) if (at <= r) pieces.join(pieces.root(a), pieces.root(b));
  const size = new Map<number, number>();
  garden.points.forEach((_, i) => size.set(pieces.root(i), (size.get(pieces.root(i)) ?? 0) + 1));
  return garden.points.map((_, i) => size.get(pieces.root(i))!);
}

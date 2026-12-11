/**
 * Homotopies in the plane, computed.
 *
 *  - The straight-line homotopy H(t, s) = (1 − s)γ₀(t) + sγ₁(t) between two paths, and whether it
 *    hits a puncture (it does exactly when the puncture lies on one of the segments γ₀(t)γ₁(t)).
 *  - Whether two paths with the same ends are homotopic in the plane minus a point at all: exactly
 *    when the loop γ₀ followed by γ₁ backwards has winding number 0 round the point.
 *  - The kernel of a polygon (the points it is star-shaped about), by clipping half-planes.
 *  - Graphs: a spanning tree, the number of independent loops E − V + 1, and the deformation that
 *    shrinks the tree to its root, which turns a connected graph into a bouquet of circles.
 */
import { type Pt, angleWinding, distanceToSegment, signedArea } from './plane-curves';

export const lerp = (a: Pt, b: Pt, s: number): Pt => [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s];

/** A quadratic Bézier path from a to b pulled towards c, sampled at n + 1 points. */
export function bezierPath(a: Pt, c: Pt, b: Pt, n = 96): Pt[] {
  return Array.from({ length: n + 1 }, (_, k) => {
    const t = k / n;
    const u = 1 - t;
    return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]] as Pt;
  });
}

/** A cubic Bézier path from a to b with handles c1 and c2, sampled at n + 1 points. */
export function cubicPath(a: Pt, c1: Pt, c2: Pt, b: Pt, n = 120): Pt[] {
  return Array.from({ length: n + 1 }, (_, k) => {
    const t = k / n;
    const u = 1 - t;
    const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
    return [w[0] * a[0] + w[1] * c1[0] + w[2] * c2[0] + w[3] * b[0], w[0] * a[1] + w[1] * c1[1] + w[2] * c2[1] + w[3] * b[1]] as Pt;
  });
}

export interface StraightLineCheck {
  /** Smallest distance from the puncture to any of the segments γ₀(t)γ₁(t). */
  clearance: number;
  /** The sample t where that happens, and the s along the segment closest to the puncture. */
  t: number;
  s: number;
  hits: boolean;
}

/** Does the straight-line homotopy between two sampled paths (same number of samples) hit p? */
export function straightLineCheck(g0: readonly Pt[], g1: readonly Pt[], p: Pt, tol: number): StraightLineCheck {
  let best = Infinity;
  let bestK = 0;
  let bestS = 0;
  const n = Math.min(g0.length, g1.length);
  for (let k = 0; k < n; k++) {
    const a = g0[k];
    const b = g1[k];
    const d = distanceToSegment(p, a, b);
    if (d < best) {
      best = d;
      bestK = k;
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len2 = dx * dx + dy * dy;
      bestS = len2 > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2)) : 0;
    }
    // Between samples the segment sweeps a quadrilateral; test it too so a thin miss is not reported.
    if (k + 1 < n) {
      const quad: Pt[] = [g0[k], g0[k + 1], g1[k + 1], g1[k]];
      const w = angleWinding(quad, p);
      if (Math.abs(w) > 0.5 && best > 0) {
        best = 0;
        bestK = k;
        bestS = 0.5;
      }
    }
  }
  return { clearance: best, t: n > 1 ? bestK / (n - 1) : 0, s: bestS, hits: best <= tol };
}

/** Winding number round p of the loop γ₀ then γ₁ backwards (null if p lies on it). */
export function loopWinding(g0: readonly Pt[], g1: readonly Pt[], p: Pt, tol = 1e-6): number | null {
  const loop = [...g0, ...g1.slice(0, -1).reverse().slice(0, -1)];
  for (let k = 0; k < loop.length; k++) if (distanceToSegment(p, loop[k], loop[(k + 1) % loop.length]) <= tol) return null;
  return Math.round(angleWinding(loop, p)) || 0;
}

/**
 * The kernel of a simple polygon: the points from which every point of the polygon is visible.
 * It is the intersection of the inner half-planes of the edges (Sutherland–Hodgman clipping).
 */
export function kernel(poly: readonly Pt[]): Pt[] {
  const ccw = signedArea(poly) > 0 ? poly.slice() : poly.slice().reverse();
  const big = 10;
  let region: Pt[] = [
    [-big, -big],
    [big, -big],
    [big, big],
    [-big, big],
  ];
  const n = ccw.length;
  for (let i = 0; i < n && region.length; i++) {
    const a = ccw[i];
    const b = ccw[(i + 1) % n];
    const inside = (p: Pt) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= -1e-12;
    const next: Pt[] = [];
    for (let k = 0; k < region.length; k++) {
      const p = region[k];
      const q = region[(k + 1) % region.length];
      const pin = inside(p);
      const qin = inside(q);
      if (pin) next.push(p);
      if (pin !== qin) {
        // Intersection of segment pq with the line ab.
        const d1 = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
        const d2 = (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]);
        const t = d1 / (d1 - d2);
        next.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    }
    region = next;
  }
  // Drop repeated corners and corners on a straight run, left by clipping.
  const out: Pt[] = [];
  for (const p of region) if (!out.length || Math.hypot(p[0] - out[out.length - 1][0], p[1] - out[out.length - 1][1]) > 1e-9) out.push(p);
  while (out.length > 1 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) <= 1e-9) out.pop();
  return out.filter((p, i) => {
    const a = out[(i - 1 + out.length) % out.length];
    const b = out[(i + 1) % out.length];
    return Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) > 1e-12;
  });
}

/** Is the point inside the polygon (even–odd rule)? */
export function insidePolygon(poly: readonly Pt[], p: Pt): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

/**
 * Does the segment from a to b stay inside the polygon (touching the boundary allowed)? A segment
 * leaves a simple polygon exactly when it crosses an edge transversally at an interior point of
 * both, or when it lies outside altogether.
 */
export function segmentInside(poly: readonly Pt[], a: Pt, b: Pt): boolean {
  const o = (p: Pt, q: Pt, r: Pt) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const c = poly[i];
    const d = poly[(i + 1) % n];
    const o1 = o(a, b, c);
    const o2 = o(a, b, d);
    const o3 = o(c, d, a);
    const o4 = o(c, d, b);
    if (o1 * o2 < 0 && o3 * o4 < 0) return false;
  }
  const m = lerp(a, b, 0.5);
  if (insidePolygon(poly, m)) return true;
  // The midpoint may sit on the boundary.
  for (let i = 0; i < n; i++) if (distanceToSegment(m, poly[i], poly[(i + 1) % n]) < 1e-9) return true;
  return false;
}

// ── Graphs ────────────────────────────────────────────────────────────────────────────────────

export interface Graph {
  pts: Pt[];
  edges: [number, number][];
}

/** Number of connected pieces. */
function pieces(g: Graph): number {
  const parent = g.pts.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  for (const [a, b] of g.edges) parent[find(a)] = find(b);
  return new Set(g.pts.map((_, i) => find(i))).size;
}

/** Independent loops of a graph: E − V + (number of pieces). */
export const cycleRank = (g: Graph) => g.edges.length - g.pts.length + pieces(g);

export interface TreeData {
  root: number;
  /** Parent of each vertex in a breadth-first spanning tree (root: −1; unreached: −2). */
  parent: number[];
  /** Distance from the root along the tree. */
  depth: number[];
  /** Indices of edges in the tree, and of the rest. */
  treeEdges: number[];
  extraEdges: number[];
}

export function spanningTree(g: Graph, root = 0): TreeData {
  const n = g.pts.length;
  const parent = new Array<number>(n).fill(-2);
  const depth = new Array<number>(n).fill(0);
  const adj: { to: number; e: number }[][] = g.pts.map(() => []);
  g.edges.forEach(([a, b], e) => {
    adj[a].push({ to: b, e });
    adj[b].push({ to: a, e });
  });
  const inTree = new Set<number>();
  parent[root] = -1;
  const queue = [root];
  for (let h = 0; h < queue.length; h++) {
    const v = queue[h];
    for (const { to, e } of adj[v]) {
      if (parent[to] !== -2) continue;
      parent[to] = v;
      depth[to] = depth[v] + Math.hypot(g.pts[to][0] - g.pts[v][0], g.pts[to][1] - g.pts[v][1]);
      inTree.add(e);
      queue.push(to);
    }
  }
  const treeEdges = [...inTree];
  const extraEdges = g.edges.map((_, e) => e).filter((e) => !inTree.has(e));
  return { root, parent, depth, treeEdges, extraEdges };
}

/** The point at distance d from the root along the tree path to vertex v (or v's own position). */
function alongPath(g: Graph, tree: TreeData, v: number, d: number): Pt {
  // Walk up from v until the ancestor is at depth ≤ d.
  let child = v;
  let up = tree.parent[v];
  if (up === -2) return g.pts[v];
  if (d >= tree.depth[v]) return g.pts[v];
  while (up >= 0 && tree.depth[up] > d) {
    child = up;
    up = tree.parent[up];
  }
  if (up < 0) return g.pts[tree.root];
  const span = tree.depth[child] - tree.depth[up];
  return lerp(g.pts[up], g.pts[child], span > 0 ? (d - tree.depth[up]) / span : 0);
}

/**
 * The deformation that pulls the spanning tree into its root: at time s, the point at distance d
 * from the root (measured along the tree) moves to the point at distance (1 − s)d on its own path.
 * Returns the image of a point at fraction λ along tree edge e (from parent to child).
 */
export function shrinkTreePoint(g: Graph, tree: TreeData, e: number, lambda: number, s: number): Pt {
  let [a, b] = g.edges[e];
  if (tree.parent[b] !== a) [a, b] = [b, a];
  const d = tree.depth[a] + lambda * (tree.depth[b] - tree.depth[a]);
  return alongPath(g, tree, b, (1 - s) * d);
}

/** The image of a vertex at time s. */
export const shrinkVertex = (g: Graph, tree: TreeData, v: number, s: number): Pt => (tree.parent[v] === -2 ? g.pts[v] : alongPath(g, tree, v, (1 - s) * tree.depth[v]));

// ── Shapes ────────────────────────────────────────────────────────────────────────────────────

const ring = (cx: number, cy: number, r: number, n: number, from = 0): Pt[] => Array.from({ length: n }, (_, k) => [cx + r * Math.cos(from + (2 * Math.PI * k) / n), cy + r * Math.sin(from + (2 * Math.PI * k) / n)] as Pt);

/** A cycle through the given points. */
function cycleGraph(pts: Pt[]): Graph {
  return { pts, edges: pts.map((_, i) => [i, (i + 1) % pts.length] as [number, number]) };
}

/** Join graphs, merging vertices closer than 1e-6. */
function union(...gs: Graph[]): Graph {
  const pts: Pt[] = [];
  const edges: [number, number][] = [];
  const idx = (p: Pt) => {
    const k = pts.findIndex((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-6);
    if (k >= 0) return k;
    pts.push(p);
    return pts.length - 1;
  };
  for (const g of gs) for (const [a, b] of g.edges) edges.push([idx(g.pts[a]), idx(g.pts[b])]);
  return { pts, edges };
}
const path = (pts: Pt[]): Graph => ({ pts, edges: pts.slice(1).map((_, i) => [i, i + 1] as [number, number]) });

/** Shapes drawn as graphs in [−1, 1]², y up. */
export const GRAPH_SHAPES: { id: string; label: string; g: Graph }[] = [
  { id: 'circle', label: 'Circle', g: cycleGraph(ring(0, 0, 0.7, 16)) },
  { id: 'annulus', label: 'Annulus', g: cycleGraph(ring(0, 0, 0.62, 16)) },
  { id: 'P', label: 'Letter P', g: union(path([[-0.35, -0.85], [-0.35, 0], [-0.35, 0.8]]), path([[-0.35, 0.8], [0.15, 0.8], [0.45, 0.55], [0.45, 0.25], [0.15, 0], [-0.35, 0]])) },
  { id: 'A', label: 'Letter A', g: union(path([[-0.6, -0.85], [-0.3, 0], [0, 0.85], [0.3, 0], [0.6, -0.85]]), path([[-0.3, 0], [0.3, 0]])) },
  { id: 'O', label: 'Letter O', g: cycleGraph(ring(0, 0, 0.7, 14).map(([x, y]) => [x * 0.75, y] as Pt)) },
  { id: 'B', label: 'Letter B', g: union(path([[-0.4, -0.85], [-0.4, 0], [-0.4, 0.85]]), path([[-0.4, 0.85], [0.2, 0.85], [0.4, 0.6], [0.4, 0.25], [0.2, 0], [-0.4, 0]]), path([[-0.4, 0], [0.25, 0], [0.5, -0.25], [0.5, -0.6], [0.25, -0.85], [-0.4, -0.85]])) },
  { id: 'theta', label: 'Theta graph', g: union(cycleGraph(ring(0, 0, 0.7, 16)), path([[-0.7, 0], [0, 0], [0.7, 0]])) },
  { id: 'eight', label: 'Figure eight', g: union(cycleGraph(ring(0, 0.4, 0.4, 12, -Math.PI / 2)), cycleGraph(ring(0, -0.4, 0.4, 12, Math.PI / 2))) },
  { id: 'handcuff', label: 'Handcuffs', g: union(cycleGraph(ring(-0.5, 0, 0.35, 12, 0)), cycleGraph(ring(0.5, 0, 0.35, 12, Math.PI)), path([[-0.15, 0], [0.15, 0]])) },
  { id: 'T', label: 'Letter T', g: union(path([[-0.7, 0.75], [0, 0.75], [0.7, 0.75]]), path([[0, 0.75], [0, -0.85]])) },
];

/** Regions for the contraction demo, as polygons in [−1, 1]². */
export const STAR: Pt[] = Array.from({ length: 10 }, (_, k) => {
  // A regular pentagram: the inner radius puts each edge on a line through two tips, so the kernel is the inner pentagon.
  const r = k % 2 === 0 ? 0.85 : (0.85 * Math.cos((2 * Math.PI) / 5)) / Math.cos(Math.PI / 5);
  const a = Math.PI / 2 + (Math.PI * k) / 5;
  return [r * Math.cos(a), r * Math.sin(a)] as Pt;
});

export const DISC: Pt[] = ring(0, 0, 0.8, 64);

/** A crescent: contractible, but not star-shaped about any point. */
export const CRESCENT: Pt[] = [
  ...Array.from({ length: 33 }, (_, k) => {
    const a = -0.8 * Math.PI + (1.6 * Math.PI * k) / 32;
    return [0.85 * Math.cos(a) - 0.1, 0.85 * Math.sin(a)] as Pt;
  }),
  ...Array.from({ length: 33 }, (_, k) => {
    const a = 0.72 * Math.PI - (1.44 * Math.PI * k) / 32;
    return [0.55 * Math.cos(a) + 0.12, 0.55 * Math.sin(a)] as Pt;
  }),
];

/** A tree grown at random from a root, reproducibly from the seed. */
export function randomTree(seed: number, leaves: number): Graph {
  let a = seed >>> 0;
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const g: Graph = { pts: [[0, -0.75]], edges: [] };
  const heading: number[] = [Math.PI / 2];
  for (let k = 0; k < leaves; k++) growBranch(g, heading, rand);
  return g;
}

/** Add one branch to a tree, away from its parent's direction and inside the frame. */
export function growBranch(g: Graph, heading: number[], rand: () => number) {
  for (let attempt = 0; attempt < 20; attempt++) {
    const from = Math.floor(rand() * g.pts.length);
    const dir = heading[from] + (rand() - 0.5) * 1.6;
    const len = 0.22 + 0.12 * rand();
    const p: Pt = [g.pts[from][0] + len * Math.cos(dir), g.pts[from][1] + len * Math.sin(dir)];
    if (Math.abs(p[0]) > 0.92 || Math.abs(p[1]) > 0.92) continue;
    if (g.pts.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.12)) continue;
    g.pts.push(p);
    heading.push(dir);
    g.edges.push([from, g.pts.length - 1]);
    return true;
  }
  return false;
}

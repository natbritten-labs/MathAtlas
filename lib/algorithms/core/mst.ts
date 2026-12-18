/**
 * Minimum spanning trees: Kruskal's algorithm (edges in order of weight, skipping any that would
 * close a cycle, which a small union–find detects), Prim's algorithm (grow one tree from a start
 * node), Borůvka's rounds, the cut property, and clustering by cutting the longest tree edges.
 */
import type { Edge } from './graph';
import { MinHeap } from './paths';
import { seededRng } from './random';

export interface Point {
  x: number;
  y: number;
}

/** n random points in the unit square, kept at least `gap` apart where possible. */
export function randomPoints(n: number, seed: number, gap = 0.08): Point[] {
  const rng = seededRng(seed);
  const pts: Point[] = [];
  for (let tries = 0; pts.length < n && tries < n * 200; tries++) {
    const p = { x: 0.05 + 0.9 * rng(), y: 0.05 + 0.9 * rng() };
    if (pts.every((q) => Math.hypot(p.x - q.x, p.y - q.y) >= gap) || tries > n * 100) pts.push(p);
  }
  return pts;
}

/** Disjoint sets with union by size and path halving. */
export class DisjointSets {
  private parent: number[];
  private size: number[];
  constructor(n: number) {
    this.parent = Array.from({ length: n }, (_, i) => i);
    this.size = new Array<number>(n).fill(1);
  }
  find(x: number): number {
    while (this.parent[x] !== x) {
      this.parent[x] = this.parent[this.parent[x]];
      x = this.parent[x];
    }
    return x;
  }
  union(a: number, b: number): boolean {
    let ra = this.find(a);
    let rb = this.find(b);
    if (ra === rb) return false;
    if (this.size[ra] < this.size[rb]) [ra, rb] = [rb, ra];
    this.parent[rb] = ra;
    this.size[ra] += this.size[rb];
    return true;
  }
}

const dist = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.y - q.y);

/**
 * A sparse connected graph on the points: each point joined to its k nearest neighbours, plus the
 * shortest edges needed to join up any separate pieces. Weights are distances × 100, rounded.
 */
export function neighbourGraph(points: readonly Point[], k = 4): Edge[] {
  const n = points.length;
  const key = (u: number, v: number) => (u < v ? u * n + v : v * n + u);
  const seen = new Set<number>();
  const edges: Edge[] = [];
  const add = (u: number, v: number) => {
    const kk = key(u, v);
    if (u === v || seen.has(kk)) return;
    seen.add(kk);
    edges.push({ u: Math.min(u, v), v: Math.max(u, v), w: Math.max(1, Math.round(100 * dist(points[u], points[v]))) });
  };
  for (let u = 0; u < n; u++) {
    const order = Array.from({ length: n }, (_, v) => v)
      .filter((v) => v !== u)
      .sort((a, b) => dist(points[u], points[a]) - dist(points[u], points[b]));
    for (const v of order.slice(0, k)) add(u, v);
  }
  // Join components with the shortest edge between them until one remains.
  for (;;) {
    const ds = new DisjointSets(n);
    for (const e of edges) ds.union(e.u, e.v);
    let best: [number, number] | null = null;
    let bestD = Infinity;
    for (let u = 0; u < n; u++)
      for (let v = u + 1; v < n; v++) {
        if (ds.find(u) === ds.find(v)) continue;
        const d = dist(points[u], points[v]);
        if (d < bestD) {
          bestD = d;
          best = [u, v];
        }
      }
    if (!best) break;
    add(best[0], best[1]);
  }
  return edges;
}

export interface MstStep {
  /** Index of the edge considered. */
  edge: number;
  accepted: boolean;
}

export interface MstRun {
  steps: MstStep[];
  /** Indices of the tree edges, in the order chosen. */
  tree: number[];
  weight: number;
}

/** Kruskal (1956): every edge in order of weight (ties by index); keep it unless it closes a cycle. */
export function kruskal(n: number, edges: readonly Edge[]): MstRun {
  const order = edges.map((_, i) => i).sort((a, b) => edges[a].w - edges[b].w || a - b);
  const ds = new DisjointSets(n);
  const steps: MstStep[] = [];
  const tree: number[] = [];
  let weight = 0;
  for (const i of order) {
    if (tree.length === n - 1) break;
    const ok = ds.union(edges[i].u, edges[i].v);
    steps.push({ edge: i, accepted: ok });
    if (ok) {
      tree.push(i);
      weight += edges[i].w;
    }
  }
  return { steps, tree, weight };
}

/**
 * Prim (1957; Jarník 1930): grow a tree from `start`, always adding the lightest edge leaving it.
 * Steps record each edge taken off the heap; rejected ones lead back into the tree.
 */
export function prim(n: number, edges: readonly Edge[], start = 0): MstRun {
  const adj: { to: number; edge: number }[][] = Array.from({ length: n }, () => []);
  edges.forEach((e, k) => {
    adj[e.u].push({ to: e.v, edge: k });
    adj[e.v].push({ to: e.u, edge: k });
  });
  const inTree = new Array<boolean>(n).fill(false);
  const heap = new MinHeap();
  const steps: MstStep[] = [];
  const tree: number[] = [];
  let weight = 0;
  const addNode = (u: number) => {
    inTree[u] = true;
    for (const { to, edge } of adj[u]) if (!inTree[to]) heap.push(edges[edge].w * (edges.length + 1) + edge, edge);
  };
  if (n === 0) return { steps, tree, weight };
  addNode(start);
  while (heap.size && tree.length < n - 1) {
    const [, k] = heap.pop()!;
    const e = edges[k];
    const fresh = inTree[e.u] ? (inTree[e.v] ? -1 : e.v) : e.u;
    steps.push({ edge: k, accepted: fresh >= 0 });
    if (fresh < 0) continue;
    tree.push(k);
    weight += e.w;
    addNode(fresh);
  }
  return { steps, tree, weight };
}

/** Borůvka (1926): in each round every component takes its lightest outgoing edge. Returns the edges each round added. */
export function boruvka(n: number, edges: readonly Edge[]): { rounds: number[][]; weight: number } {
  const ds = new DisjointSets(n);
  const rounds: number[][] = [];
  let weight = 0;
  let components = n;
  while (components > 1) {
    const cheapest = new Map<number, number>();
    edges.forEach((e, k) => {
      const a = ds.find(e.u);
      const b = ds.find(e.v);
      if (a === b) return;
      for (const c of [a, b]) {
        const cur = cheapest.get(c);
        if (cur === undefined || e.w < edges[cur].w || (e.w === edges[cur].w && k < cur)) cheapest.set(c, k);
      }
    });
    if (!cheapest.size) break;
    const added: number[] = [];
    for (const k of new Set(cheapest.values())) {
      if (ds.union(edges[k].u, edges[k].v)) {
        added.push(k);
        weight += edges[k].w;
        components--;
      }
    }
    rounds.push(added);
  }
  return { rounds, weight };
}

/** The lightest edge with exactly one end in `side` (ties by index), or −1 if none crosses. */
export function lightestCrossing(edges: readonly Edge[], side: ReadonlySet<number>): number {
  let best = -1;
  edges.forEach((e, k) => {
    if (side.has(e.u) === side.has(e.v)) return;
    if (best < 0 || e.w < edges[best].w) best = k;
  });
  return best;
}

/** Cluster label of each node after deleting the (clusters − 1) heaviest tree edges. */
export function mstClusters(n: number, edges: readonly Edge[], clusters: number): { label: number[]; cut: number[] } {
  const { tree } = kruskal(n, edges);
  const byWeight = tree.slice().sort((a, b) => edges[b].w - edges[a].w || a - b);
  const cut = byWeight.slice(0, Math.max(0, Math.min(tree.length, clusters - 1)));
  const cutSet = new Set(cut);
  const ds = new DisjointSets(n);
  for (const k of tree) if (!cutSet.has(k)) ds.union(edges[k].u, edges[k].v);
  const roots = new Map<number, number>();
  const label = Array.from({ length: n }, (_, i) => {
    const r = ds.find(i);
    if (!roots.has(r)) roots.set(r, roots.size);
    return roots.get(r)!;
  });
  return { label, cut };
}

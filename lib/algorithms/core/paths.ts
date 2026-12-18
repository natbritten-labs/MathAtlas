/**
 * Shortest paths. Dijkstra's algorithm with a binary heap, on a graph or on a grid of terrain costs;
 * A* on the grid with a chosen heuristic and weight; Bellman–Ford with its rounds and negative-cycle
 * check; and Floyd–Warshall's all-pairs table, which the tests use to check the others.
 */
import { adjacency, gridNeighbours, type Edge, type Grid } from './graph';

/** A binary min-heap of (key, value) pairs. */
export class MinHeap {
  private keys: number[] = [];
  private vals: number[] = [];
  pushes = 0;
  pops = 0;
  get size() {
    return this.keys.length;
  }
  push(key: number, val: number) {
    this.pushes++;
    const k = this.keys;
    const v = this.vals;
    k.push(key);
    v.push(val);
    let i = k.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (k[p] <= key) break;
      k[i] = k[p];
      v[i] = v[p];
      i = p;
    }
    k[i] = key;
    v[i] = val;
  }
  pop(): [number, number] | undefined {
    const k = this.keys;
    const v = this.vals;
    if (!k.length) return undefined;
    this.pops++;
    const top: [number, number] = [k[0], v[0]];
    const lastK = k.pop()!;
    const lastV = v.pop()!;
    if (k.length) {
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        if (l >= k.length) break;
        const c = l + 1 < k.length && k[l + 1] < k[l] ? l + 1 : l;
        if (k[c] >= lastK) break;
        k[i] = k[c];
        v[i] = v[c];
        i = c;
      }
      k[i] = lastK;
      v[i] = lastV;
    }
    return top;
  }
}

export interface DijkstraResult {
  dist: number[];
  parent: number[];
  /** Nodes in the order they were settled (removed from the heap for good). */
  settled: number[];
  /** Number of edge relaxations that lowered a distance. */
  improvements: number;
}

/** Dijkstra's algorithm from `source` (lazy deletion: stale heap entries are skipped). */
export function dijkstra(n: number, edges: readonly Edge[], source: number, directed = false): DijkstraResult {
  const adj = adjacency(n, edges, directed);
  const dist = new Array<number>(n).fill(Infinity);
  const parent = new Array<number>(n).fill(-1);
  const done = new Array<boolean>(n).fill(false);
  const settled: number[] = [];
  let improvements = 0;
  const heap = new MinHeap();
  dist[source] = 0;
  heap.push(0, source);
  while (heap.size) {
    const [d, u] = heap.pop()!;
    if (done[u] || d > dist[u]) continue;
    done[u] = true;
    settled.push(u);
    for (const { to, w } of adj[u]) {
      // Dijkstra never revisits a settled node; that is exactly what goes wrong with negative edges.
      if (done[to]) continue;
      if (d + w < dist[to]) {
        dist[to] = d + w;
        parent[to] = u;
        improvements++;
        heap.push(dist[to], to);
      }
    }
  }
  return { dist, parent, settled, improvements };
}

export interface DijkstraStep {
  /** The node settled at this step. */
  settle: number;
  /** Tentative distances after relaxing its edges. */
  dist: number[];
  parent: number[];
  /** Edges (indices into the input) that lowered a distance at this step. */
  improved: number[];
  /** Live heap entries after the step, cheapest first (stale entries left out). */
  queue: [number, number][];
}

/** Dijkstra's algorithm one settled node at a time, for replaying it. */
export function dijkstraSteps(n: number, edges: readonly Edge[], source: number, directed = false): DijkstraStep[] {
  const adj = adjacency(n, edges, directed);
  const dist = new Array<number>(n).fill(Infinity);
  const parent = new Array<number>(n).fill(-1);
  const done = new Array<boolean>(n).fill(false);
  const heap = new MinHeap();
  const steps: DijkstraStep[] = [];
  dist[source] = 0;
  heap.push(0, source);
  while (heap.size) {
    const [d, u] = heap.pop()!;
    if (done[u] || d > dist[u]) continue;
    done[u] = true;
    const improved: number[] = [];
    for (const { to, w, edge } of adj[u]) {
      if (done[to] || d + w >= dist[to]) continue;
      dist[to] = d + w;
      parent[to] = u;
      improved.push(edge);
      heap.push(dist[to], to);
    }
    const queue: [number, number][] = [];
    for (let v = 0; v < n; v++) if (!done[v] && dist[v] < Infinity) queue.push([dist[v], v]);
    queue.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    steps.push({ settle: u, dist: dist.slice(), parent: parent.slice(), improved, queue });
  }
  return steps;
}

export type Heuristic = 'none' | 'manhattan' | 'euclidean';

export interface GridPathResult {
  /** Cells in the order they were expanded. */
  expanded: number[];
  /** Cost of the path found (Infinity if none). */
  cost: number;
  path: number[];
  /** g-value (cost so far) of every cell reached. */
  g: number[];
  heapPushes: number;
}

/**
 * Best-first search on a grid where entering a cell costs its terrain value. With heuristic 'none'
 * this is Dijkstra's algorithm; otherwise A* with f = g + weight·h, where h is the distance to the
 * goal times the cheapest terrain cost (admissible when weight ≤ 1).
 */
export function gridPath(g: Grid, start: number, goal: number, heuristic: Heuristic, weight = 1): GridPathResult {
  const N = g.w * g.h;
  const cost = new Array<number>(N).fill(Infinity);
  const parent = new Array<number>(N).fill(-1);
  const closed = new Array<boolean>(N).fill(false);
  const expanded: number[] = [];
  const heap = new MinHeap();
  const minCost = g.cost.reduce((m, c) => (c > 0 && c < m ? c : m), Infinity);
  const gx = goal % g.w;
  const gy = Math.floor(goal / g.w);
  const h = (i: number) => {
    if (heuristic === 'none') return 0;
    const dx = Math.abs((i % g.w) - gx);
    const dy = Math.abs(Math.floor(i / g.w) - gy);
    return weight * minCost * (heuristic === 'manhattan' ? dx + dy : Math.hypot(dx, dy));
  };
  const empty = { expanded, cost: Infinity, path: [], g: cost, heapPushes: 0 };
  if (start < 0 || start >= N || goal < 0 || goal >= N || g.cost[start] === 0 || g.cost[goal] === 0) return empty;
  cost[start] = 0;
  heap.push(h(start), start);
  while (heap.size) {
    const [, u] = heap.pop()!;
    if (closed[u]) continue;
    closed[u] = true;
    expanded.push(u);
    if (u === goal) break;
    for (const v of gridNeighbours(g, u)) {
      if (closed[v]) continue;
      const nc = cost[u] + g.cost[v];
      if (nc < cost[v]) {
        cost[v] = nc;
        parent[v] = u;
        // A tiny tie-break toward larger g keeps the search heading for the goal on open ground.
        heap.push(nc + h(v) - nc * 1e-9, v);
      }
    }
  }
  if (!closed[goal]) return { ...empty, heapPushes: heap.pushes };
  const path = [goal];
  for (let c = goal; c !== start; ) {
    c = parent[c];
    path.push(c);
  }
  return { expanded, cost: cost[goal], path: path.reverse(), g: cost, heapPushes: heap.pushes };
}

export interface BellmanFordResult {
  /** Distances after each round (round 0 is the start). */
  rounds: number[][];
  dist: number[];
  parent: number[];
  /** A cycle of negative total weight reachable from the source, if any. */
  negativeCycle: number[] | null;
  relaxations: number;
}

/**
 * Bellman–Ford: relax every edge, n − 1 times (stopping early once a round changes nothing). If a
 * further round still improves something, a negative cycle is reachable.
 */
export function bellmanFord(n: number, edges: readonly Edge[], source: number, directed = true): BellmanFordResult {
  const arcs = directed ? edges.slice() : edges.flatMap((e) => [e, { u: e.v, v: e.u, w: e.w }]);
  const dist = new Array<number>(n).fill(Infinity);
  const parent = new Array<number>(n).fill(-1);
  dist[source] = 0;
  const rounds = [dist.slice()];
  let relaxations = 0;
  for (let r = 1; r < n; r++) {
    let changed = false;
    for (const { u, v, w } of arcs) {
      relaxations++;
      if (dist[u] + w < dist[v]) {
        dist[v] = dist[u] + w;
        parent[v] = u;
        changed = true;
      }
    }
    rounds.push(dist.slice());
    if (!changed) break;
  }
  let negativeCycle: number[] | null = null;
  for (const { u, v, w } of arcs) {
    if (dist[u] + w < dist[v]) {
      // Walk back n steps to be sure of standing on the cycle, then collect it.
      parent[v] = u;
      let c = v;
      for (let k = 0; k < n && parent[c] >= 0; k++) c = parent[c];
      const cycle = [c];
      for (let x = parent[c]; x >= 0 && x !== c && cycle.length <= n; x = parent[x]) cycle.push(x);
      negativeCycle = cycle.reverse();
      break;
    }
  }
  return { rounds, dist, parent, negativeCycle, relaxations };
}

/** Floyd–Warshall all-pairs distances; `after[k]` is the table using only nodes < k as stopovers. */
export function floydWarshall(n: number, edges: readonly Edge[], directed = true): { dist: number[][]; after: number[][][] } {
  const d = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
  for (const { u, v, w } of edges) {
    d[u][v] = Math.min(d[u][v], w);
    if (!directed) d[v][u] = Math.min(d[v][u], w);
  }
  const after = [d.map((row) => row.slice())];
  for (let k = 0; k < n; k++) {
    for (let i = 0; i < n; i++) {
      if (d[i][k] === Infinity) continue;
      for (let j = 0; j < n; j++) if (d[i][k] + d[k][j] < d[i][j]) d[i][j] = d[i][k] + d[k][j];
    }
    after.push(d.map((row) => row.slice()));
  }
  return { dist: d, after };
}

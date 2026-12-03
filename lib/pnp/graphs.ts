/**
 * Small graphs and exhaustive solvers for the classic NP problems on them.
 * Everything here is brute force on purpose: these are the reference answers
 * that verifiers, reductions and approximation algorithms are checked against.
 */

export interface Graph {
  n: number;
  /** Edges as pairs [u, v] with u < v, no repeats. */
  edges: Array<[number, number]>;
}

export type Rng = () => number;

export function makeGraph(n: number, edges: Array<[number, number]>): Graph {
  const seen = new Set<string>();
  const out: Array<[number, number]> = [];
  for (const [a, b] of edges) {
    if (a === b) continue;
    const u = Math.min(a, b);
    const v = Math.max(a, b);
    const key = `${u},${v}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push([u, v]);
  }
  return { n, edges: out };
}

/** Adjacency as bitmasks: bit v of adj[u] is set when u and v are joined. Needs n ≤ 30. */
export function adjacencyMasks(g: Graph): number[] {
  const adj = new Array<number>(g.n).fill(0);
  for (const [u, v] of g.edges) {
    adj[u] |= 1 << v;
    adj[v] |= 1 << u;
  }
  return adj;
}

export function hasEdge(g: Graph, u: number, v: number): boolean {
  return g.edges.some(([a, b]) => (a === u && b === v) || (a === v && b === u));
}

export function degrees(g: Graph): number[] {
  const d = new Array<number>(g.n).fill(0);
  for (const [u, v] of g.edges) {
    d[u]++;
    d[v]++;
  }
  return d;
}

/** Erdős–Rényi random graph: each pair joined independently with probability p. */
export function randomGraph(n: number, p: number, rng: Rng): Graph {
  const edges: Array<[number, number]> = [];
  for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) if (rng() < p) edges.push([u, v]);
  return { n, edges };
}

function complement(g: Graph): Graph {
  const adj = adjacencyMasks(g);
  const edges: Array<[number, number]> = [];
  for (let u = 0; u < g.n; u++) for (let v = u + 1; v < g.n; v++) if (!(adj[u] & (1 << v))) edges.push([u, v]);
  return { n: g.n, edges };
}

export function randomPermutation(n: number, rng: Rng): number[] {
  const p = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  return p;
}

/** Relabel vertex v as perm[v]. */
export function permuteGraph(g: Graph, perm: readonly number[]): Graph {
  return makeGraph(g.n, g.edges.map(([u, v]) => [perm[u], perm[v]]));
}

function popcount(x: number): number {
  let c = 0;
  while (x) {
    x &= x - 1;
    c++;
  }
  return c;
}

function bits(mask: number): number[] {
  const out: number[] = [];
  for (let i = 0; mask >> i; i++) if (mask & (1 << i)) out.push(i);
  return out;
}

// ---------------------------------------------------------------------------
// Verifiers: polynomial-time checks of a proposed certificate
// ---------------------------------------------------------------------------

export function isClique(g: Graph, vertices: readonly number[]): boolean {
  const adj = adjacencyMasks(g);
  return vertices.every((u, i) => vertices.every((v, j) => i >= j || (adj[u] & (1 << v)) !== 0));
}

export function isIndependentSet(g: Graph, vertices: readonly number[]): boolean {
  const adj = adjacencyMasks(g);
  return vertices.every((u, i) => vertices.every((v, j) => i >= j || (adj[u] & (1 << v)) === 0));
}

export function isVertexCover(g: Graph, vertices: readonly number[]): boolean {
  const set = new Set(vertices);
  return g.edges.every(([u, v]) => set.has(u) || set.has(v));
}

/** A proper colouring gives joined vertices different colours. */
export function isProperColouring(g: Graph, colours: readonly number[]): boolean {
  return colours.length === g.n && g.edges.every(([u, v]) => colours[u] !== colours[v]);
}

/** A Hamiltonian path visits every vertex exactly once along edges. */
export function isHamiltonianPath(g: Graph, path: readonly number[]): boolean {
  if (path.length !== g.n || new Set(path).size !== g.n) return false;
  const adj = adjacencyMasks(g);
  for (let i = 0; i + 1 < path.length; i++) if (!(adj[path[i]] & (1 << path[i + 1]))) return false;
  return true;
}

export function isHamiltonianCycle(g: Graph, cycle: readonly number[]): boolean {
  if (!isHamiltonianPath(g, cycle)) return false;
  return g.n > 2 && hasEdge(g, cycle[cycle.length - 1], cycle[0]);
}

/** perm maps vertices of g to vertices of h, and carries edges exactly onto edges. */
export function isIsomorphism(g: Graph, h: Graph, perm: readonly number[]): boolean {
  if (g.n !== h.n || g.edges.length !== h.edges.length || new Set(perm).size !== g.n) return false;
  const adj = adjacencyMasks(h);
  return g.edges.every(([u, v]) => (adj[perm[u]] & (1 << perm[v])) !== 0);
}

// ---------------------------------------------------------------------------
// Exhaustive solvers (exponential time)
// ---------------------------------------------------------------------------

/** A largest clique, by branching on vertices with pruning. */
export function maxClique(g: Graph): number[] {
  const adj = adjacencyMasks(g);
  let best = 0;
  const grow = (current: number, candidates: number) => {
    if (popcount(current) > popcount(best)) best = current;
    if (popcount(current) + popcount(candidates) <= popcount(best)) return;
    let rest = candidates;
    while (rest) {
      const v = 31 - Math.clz32(rest & -rest);
      rest &= ~(1 << v);
      grow(current | (1 << v), rest & adj[v]);
    }
  };
  grow(0, g.n >= 31 ? -1 : (1 << g.n) - 1);
  return bits(best);
}

export function maxIndependentSet(g: Graph): number[] {
  return maxClique(complement(g));
}

/** A smallest vertex cover: the complement of a largest independent set. */
export function minVertexCover(g: Graph): number[] {
  const independent = new Set(maxIndependentSet(g));
  return Array.from({ length: g.n }, (_, i) => i).filter((v) => !independent.has(v));
}

/** A proper colouring with k colours, or null if none exists (backtracking). */
export function findColouring(g: Graph, k: number): number[] | null {
  const adj = adjacencyMasks(g);
  const colours = new Array<number>(g.n).fill(-1);
  const place = (v: number): boolean => {
    if (v === g.n) return true;
    // Symmetry breaking: vertex v may use at most one colour not seen so far.
    const limit = Math.min(k, Math.max(-1, ...colours.slice(0, v)) + 2);
    for (let c = 0; c < limit; c++) {
      let ok = true;
      for (let u = 0; u < v; u++) if (adj[v] & (1 << u) && colours[u] === c) ok = false;
      if (!ok) continue;
      colours[v] = c;
      if (place(v + 1)) return true;
    }
    colours[v] = -1;
    return false;
  };
  return place(0) ? colours : null;
}

export function chromaticNumber(g: Graph): number {
  for (let k = 1; ; k++) if (findColouring(g, k)) return k;
}

/** A Hamiltonian path, or null, by dynamic programming over subsets (Held–Karp style). */
export function findHamiltonianPath(g: Graph, cycle = false): number[] | null {
  const n = g.n;
  if (n === 0) return [];
  const adj = adjacencyMasks(g);
  const full = (1 << n) - 1;
  // reach[mask] = set of end vertices of paths visiting exactly `mask` (starting anywhere, or at 0 for cycles).
  const reach = new Int32Array(1 << n);
  if (cycle) reach[1] = 1;
  else for (let v = 0; v < n; v++) reach[1 << v] = 1 << v;
  for (let mask = 1; mask <= full; mask++) {
    let ends = reach[mask];
    while (ends) {
      const v = 31 - Math.clz32(ends & -ends);
      ends &= ~(1 << v);
      let nexts = adj[v] & ~mask;
      while (nexts) {
        const w = 31 - Math.clz32(nexts & -nexts);
        nexts &= ~(1 << w);
        reach[mask | (1 << w)] |= 1 << w;
      }
    }
  }
  let ends = reach[full];
  if (cycle) ends &= adj[0];
  if (!ends) return null;
  // Walk back.
  const path: number[] = [];
  let mask = full;
  let v = 31 - Math.clz32(ends & -ends);
  for (;;) {
    path.push(v);
    const prevMask = mask & ~(1 << v);
    if (prevMask === 0) break;
    const candidates = reach[prevMask] & adj[v];
    mask = prevMask;
    v = 31 - Math.clz32(candidates & -candidates);
  }
  return path.reverse();
}

/** An isomorphism from g to h as a vertex map, or null, by backtracking with degree pruning. */
export function findIsomorphism(g: Graph, h: Graph): number[] | null {
  if (g.n !== h.n || g.edges.length !== h.edges.length) return null;
  const dg = degrees(g);
  const dh = degrees(h);
  if ([...dg].sort().join() !== [...dh].sort().join()) return null;
  const ag = adjacencyMasks(g);
  const ah = adjacencyMasks(h);
  const map = new Array<number>(g.n).fill(-1);
  let used = 0;
  const place = (u: number): boolean => {
    if (u === g.n) return true;
    for (let v = 0; v < h.n; v++) {
      if (used & (1 << v) || dg[u] !== dh[v]) continue;
      let ok = true;
      for (let w = 0; w < u && ok; w++) {
        if (((ag[u] >> w) & 1) !== ((ah[v] >> map[w]) & 1)) ok = false;
      }
      if (!ok) continue;
      map[u] = v;
      used |= 1 << v;
      if (place(u + 1)) return true;
      used &= ~(1 << v);
      map[u] = -1;
    }
    return false;
  };
  return place(0) ? map : null;
}

/** The Petersen graph: 10 vertices, 15 edges, 3-regular, chromatic number 3, no Hamiltonian cycle. */
export const PETERSEN: Graph = makeGraph(10, [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 0],
  [0, 5], [1, 6], [2, 7], [3, 8], [4, 9],
  [5, 7], [7, 9], [9, 6], [6, 8], [8, 5],
]);

export function cycleGraph(n: number): Graph {
  return makeGraph(n, Array.from({ length: n }, (_, i) => [i, (i + 1) % n] as [number, number]));
}

export function completeGraph(n: number): Graph {
  const edges: Array<[number, number]> = [];
  for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) edges.push([u, v]);
  return { n, edges };
}

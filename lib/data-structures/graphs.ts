/**
 * Three ways to store a graph and what each costs: an adjacency matrix (n² bits or bytes, an edge
 * test in one look, a neighbour scan in n), adjacency lists (space for n + 2m entries, an edge
 * test by scanning a list, a neighbour scan in the degree) and the compressed sparse row form (the
 * lists packed end to end in two flat arrays). Breadth-first search is instrumented to count the
 * entries it reads in each form. Also the word-adjacency graph of a text: words are vertices, and
 * two words are joined if one ever directly follows the other.
 */
import { seededRng } from '@/lib/algorithms/core/random';

export interface Graph {
  n: number;
  /** Undirected edges, each once with u < v. */
  edges: [number, number][];
}

export type Representation = 'matrix' | 'lists' | 'csr';

/** Bytes used, with 4-byte integers and pointers and an 8-byte list header per vertex for lists. */
export function memoryBytes(rep: Representation, n: number, m: number, matrixBits = false): number {
  if (rep === 'matrix') return matrixBits ? Math.ceil((n * n) / 8) : n * n;
  if (rep === 'lists') return n * 8 + 2 * m * 4;
  return (n + 1) * 4 + 2 * m * 4;
}

/** The edge density at which a bit matrix and adjacency lists use the same memory: n²/8 = 8n + 8m. */
export function breakEvenEdges(n: number): number {
  return Math.max(0, (n * n) / 8 - 8 * n) / 8;
}

export function adjacencyLists(g: Graph): number[][] {
  const adj: number[][] = Array.from({ length: g.n }, () => []);
  for (const [u, v] of g.edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  return adj;
}

export function adjacencyMatrix(g: Graph): Uint8Array {
  const a = new Uint8Array(g.n * g.n);
  for (const [u, v] of g.edges) {
    a[u * g.n + v] = 1;
    a[v * g.n + u] = 1;
  }
  return a;
}

export function csr(g: Graph): { offsets: Int32Array; targets: Int32Array } {
  const adj = adjacencyLists(g);
  const offsets = new Int32Array(g.n + 1);
  for (let u = 0; u < g.n; u++) offsets[u + 1] = offsets[u] + adj[u].length;
  const targets = new Int32Array(offsets[g.n]);
  for (let u = 0; u < g.n; u++) targets.set(adj[u], offsets[u]);
  return { offsets, targets };
}

/** A random graph with each of the n(n − 1)/2 possible edges present with probability p (Erdős–Rényi G(n, p)). */
export function randomGraph(n: number, p: number, seed: number): Graph {
  const N = Math.max(1, Math.min(3000, Math.floor(n)));
  const rng = seededRng(seed);
  const edges: [number, number][] = [];
  const P = Math.max(0, Math.min(1, p));
  if (P > 0) {
    // Skip ahead geometrically between edges so sparse graphs cost O(n + m), not O(n²).
    const total = (N * (N - 1)) / 2;
    const logq = Math.log(1 - P);
    let idx = -1;
    for (;;) {
      idx += P >= 1 ? 1 : 1 + Math.floor(Math.log(1 - rng()) / logq);
      if (idx >= total) break;
      // Unrank idx into the pair (u, v) with u < v, row by row.
      let u = Math.floor((2 * N - 1 - Math.sqrt((2 * N - 1) ** 2 - 8 * idx)) / 2);
      while (u > 0 && rowStart(u, N) > idx) u--;
      while (rowStart(u + 1, N) <= idx) u++;
      edges.push([u, u + 1 + (idx - rowStart(u, N))]);
    }
  }
  return { n: N, edges };
}

const rowStart = (u: number, n: number) => u * n - (u * (u + 1)) / 2;

/** Is u adjacent to v, and how many entries were read to find out? */
export function hasEdgeCost(rep: Representation, g: { adj: number[][]; matrix?: Uint8Array; n: number }, u: number, v: number): { has: boolean; reads: number } {
  if (rep === 'matrix') return { has: !!g.matrix?.[u * g.n + v], reads: 1 };
  const list = g.adj[u];
  for (let i = 0; i < list.length; i++) if (list[i] === v) return { has: true, reads: i + 1 };
  return { has: false, reads: Math.max(1, list.length) };
}

/** Breadth-first search from s, counting entries read: n per vertex for the matrix, the degree for lists. */
export function bfsCost(rep: Representation, g: Graph, s: number): { order: number[]; dist: number[]; reads: number } {
  const n = g.n;
  const dist = new Array<number>(n).fill(-1);
  const order: number[] = [];
  let reads = 0;
  const adj = rep === 'matrix' ? null : adjacencyLists(g);
  const mat = rep === 'matrix' ? adjacencyMatrix(g) : null;
  const queue = [s];
  dist[s] = 0;
  for (let qi = 0; qi < queue.length; qi++) {
    const u = queue[qi];
    order.push(u);
    if (mat) {
      for (let v = 0; v < n; v++) {
        reads++;
        if (mat[u * n + v] && dist[v] < 0) {
          dist[v] = dist[u] + 1;
          queue.push(v);
        }
      }
    } else {
      for (const v of adj![u]) {
        reads++;
        if (dist[v] < 0) {
          dist[v] = dist[u] + 1;
          queue.push(v);
        }
      }
    }
  }
  return { order, dist, reads };
}

/** The word-adjacency graph of a sequence of words: vertices are distinct words, joined when adjacent in the text. */
export function wordGraph(words: readonly string[]): { graph: Graph; labels: string[] } {
  const id = new Map<string, number>();
  const labels: string[] = [];
  const idOf = (w: string) => {
    let i = id.get(w);
    if (i === undefined) {
      i = labels.length;
      id.set(w, i);
      labels.push(w);
    }
    return i;
  };
  const seen = new Set<number>();
  const edges: [number, number][] = [];
  for (let i = 0; i + 1 < words.length; i++) {
    const a = idOf(words[i]);
    const b = idOf(words[i + 1]);
    if (a === b) continue;
    const u = Math.min(a, b);
    const v = Math.max(a, b);
    const key = u * 1_000_003 + v;
    if (!seen.has(key)) {
      seen.add(key);
      edges.push([u, v]);
    }
  }
  return { graph: { n: labels.length, edges }, labels };
}

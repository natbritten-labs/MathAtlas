/**
 * Counting one set in two ways. The handshake lemma counts (vertex, edge-end) pairs by vertices
 * and by edges; Pascal's identity counts lattice paths by their last step; the row sum of
 * Pascal's triangle counts subsets by size and by yes/no choices for each element.
 */
import { seededRandom } from '@/lib/topology/plane-curves';

export type Edge = readonly [number, number];

/** Degree of each of n vertices. Loops are not allowed; repeated edges are ignored. */
export function degrees(n: number, edges: readonly Edge[]): number[] {
  const deg = new Array<number>(n).fill(0);
  for (const [a, b] of edges) {
    if (a === b || a < 0 || b < 0 || a >= n || b >= n) continue;
    deg[a]++;
    deg[b]++;
  }
  return deg;
}

const key = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

/** Add the edge ab if absent, remove it if present. */
export function toggleEdge(edges: readonly Edge[], a: number, b: number): Edge[] {
  if (a === b) return [...edges];
  const k = key(a, b);
  return edges.some(([x, y]) => key(x, y) === k) ? edges.filter(([x, y]) => key(x, y) !== k) : [...edges, [Math.min(a, b), Math.max(a, b)] as const];
}

/** Drop vertices ≥ n and the edges that used them. */
export function restrictEdges(edges: readonly Edge[], n: number): Edge[] {
  return edges.filter(([a, b]) => a < n && b < n);
}

/** A seeded random graph on n vertices, each edge present with probability p. */
export function randomGraph(n: number, p: number, seed: number): Edge[] {
  const rand = seededRandom(seed);
  const out: Edge[] = [];
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (rand() < p) out.push([a, b]);
  return out;
}

export function completeGraph(n: number): Edge[] {
  const out: Edge[] = [];
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) out.push([a, b]);
  return out;
}

const ZERO = BigInt(0);
const ONE = BigInt(1);

/** The binomial coefficient C(n, k), exactly. */
export function binomial(n: number, k: number): bigint {
  if (k < 0 || k > n || n < 0) return ZERO;
  const m = Math.min(k, n - k);
  let r = ONE;
  for (let i = 1; i <= m; i++) r = (r * BigInt(n - m + i)) / BigInt(i);
  return r;
}

/**
 * The index-th lattice path (0-based, lexicographic with R before U) of n steps with exactly k
 * up-steps, as a string of 'R' and 'U'. The index is reduced modulo C(n, k).
 */
export function pathAt(n: number, k: number, index: bigint): string {
  const total = binomial(n, k);
  if (total === ZERO) return '';
  let i = ((index % total) + total) % total;
  let ups = k;
  let out = '';
  for (let step = 0; step < n; step++) {
    const left = n - step - 1;
    // Paths that take R here: the rest must hold all remaining ups.
    const withR = binomial(left, ups);
    if (i < withR) out += 'R';
    else {
      i -= withR;
      out += 'U';
      ups--;
    }
  }
  return out;
}

/** The position of a path among those with the same length and number of up-steps. */
export function pathIndex(path: string): bigint {
  let ups = [...path].filter((c) => c === 'U').length;
  let i = ZERO;
  for (let step = 0; step < path.length; step++) {
    const left = path.length - step - 1;
    if (path[step] === 'U') {
      i += binomial(left, ups);
      ups--;
    }
  }
  return i;
}

/** The subset of {1, …, n} a path encodes: the steps that go up. */
export function subsetOfPath(path: string): number[] {
  const out: number[] = [];
  for (let i = 0; i < path.length; i++) if (path[i] === 'U') out.push(i + 1);
  return out;
}

/** A path of n steps whose up-steps are the elements of a subset of {1, …, n}. */
export function pathOfSubset(n: number, subset: readonly number[]): string {
  const s = new Set(subset);
  return Array.from({ length: n }, (_, i) => (s.has(i + 1) ? 'U' : 'R')).join('');
}

/** Every path of n steps with k ups, while there are at most `cap` of them; otherwise null. */
export function allPaths(n: number, k: number, cap = 5000): string[] | null {
  const total = binomial(n, k);
  if (total > BigInt(cap)) return null;
  return Array.from({ length: Number(total) }, (_, i) => pathAt(n, k, BigInt(i)));
}

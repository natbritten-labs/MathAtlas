import { makeGraph, neighbours, type Edge, type Graph } from './graph';

/** The code of a labelled tree (Prüfer, 1918): take off the smallest leaf and write down its neighbour, until two vertices are left. */
export function pruferCode(tree: Graph): { code: number[]; leaves: number[] } {
  const adj = neighbours(tree).map((l) => new Set(l));
  const code: number[] = [];
  const leaves: number[] = [];
  for (let k = 0; k < tree.n - 2; k++) {
    const leaf = adj.findIndex((s) => s.size === 1);
    const [w] = adj[leaf];
    adj[leaf].clear();
    adj[w].delete(leaf);
    leaves.push(leaf);
    code.push(w);
  }
  return { code, leaves };
}

/** The tree that a code belongs to. Every list of n − 2 numbers below n is the code of exactly one tree. */
export function treeFromCode(code: readonly number[]): Graph {
  const n = code.length + 2;
  const left = new Array<number>(n).fill(1);
  for (const v of code) left[v]++;
  const pairs: number[][] = [];
  for (const v of code) {
    const leaf = left.indexOf(1);
    pairs.push([leaf, v]);
    left[leaf]--;
    left[v]--;
  }
  const last = left.flatMap((d, v) => (d === 1 ? [v] : []));
  pairs.push(last);
  return makeGraph(n, pairs);
}

/** A determinant of whole numbers without rounding, by Bareiss's elimination. */
export function determinant(rows: readonly (readonly bigint[])[]): bigint {
  const A = rows.map((r) => [...r]);
  const n = A.length;
  const [zero, one] = [BigInt(0), BigInt(1)];
  let sign = one;
  let prev = one;
  for (let k = 0; k < n - 1; k++) {
    if (A[k][k] === zero) {
      const s = A.findIndex((r, i) => i > k && r[k] !== zero);
      if (s < 0) return zero;
      [A[k], A[s]] = [A[s], A[k]];
      sign = -sign;
    }
    for (let i = k + 1; i < n; i++) for (let j = k + 1; j < n; j++) A[i][j] = (A[i][j] * A[k][k] - A[i][k] * A[k][j]) / prev;
    prev = A[k][k];
  }
  return n ? sign * A[n - 1][n - 1] : one;
}

export function laplacian({ n, edges }: Graph): number[][] {
  const L = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (const [a, b] of edges) {
    L[a][a]++;
    L[b][b]++;
    L[a][b]--;
    L[b][a]--;
  }
  return L;
}

/** The number of spanning trees (Kirchhoff, 1847): cross out one row and column of the Laplacian and take the determinant. */
export function countSpanningTrees(g: Graph, crossedOut = 0): bigint {
  if (g.n === 0) return BigInt(0);
  return determinant(laplacian(g).filter((_, i) => i !== crossedOut).map((r) => r.filter((_, j) => j !== crossedOut).map(BigInt)));
}

/**
 * A spanning tree with every one equally likely (Wilson, 1996): walk at random from a vertex until the tree
 * is met, rubbing out loops on the way, and add the walk. Returns the edges in the order they join.
 */
export function wilson(adj: readonly (readonly number[])[], root: number, rand: () => number): Edge[] {
  const n = adj.length;
  const inTree = new Uint8Array(n);
  const next = new Int32Array(n).fill(-1);
  inTree[root] = 1;
  const edges: Edge[] = [];
  for (let s = 0; s < n; s++) {
    if (inTree[s] || !adj[s].length) continue;
    for (let v = s; !inTree[v]; v = next[v]) next[v] = adj[v][Math.min(adj[v].length - 1, Math.floor(rand() * adj[v].length))];
    for (let v = s; !inTree[v]; v = next[v]) {
      inTree[v] = 1;
      edges.push([v, next[v]]);
    }
  }
  return edges;
}

/** All spanning trees of a small graph, as lists of edges, stopping at a limit. */
export function listSpanningTrees(g: Graph, limit = 500): number[][] {
  const out: number[][] = [];
  const go = (k: number, chosen: number[], root: number[]) => {
    if (out.length >= limit) return;
    if (chosen.length === g.n - 1) {
      out.push(chosen);
      return;
    }
    if (g.edges.length - k < g.n - 1 - chosen.length) return;
    const [a, b] = g.edges[k];
    if (root[a] !== root[b]) go(k + 1, [...chosen, k], root.map((r) => (r === root[b] ? root[a] : r)));
    go(k + 1, chosen, root);
  };
  if (g.n > 0) go(0, [], Array.from({ length: g.n }, (_, i) => i));
  return out;
}

/** The one way between two cells of a tree. */
export function wayThrough(adj: readonly (readonly number[])[], from: number, to: number): number[] {
  const back = new Int32Array(adj.length).fill(-1);
  back[to] = to;
  const queue = [to];
  for (let i = 0; i < queue.length && back[from] < 0; i++) {
    for (const w of adj[queue[i]]) {
      if (back[w] >= 0) continue;
      back[w] = queue[i];
      queue.push(w);
    }
  }
  if (back[from] < 0) return [];
  const way = [from];
  while (way[way.length - 1] !== to) way.push(back[way[way.length - 1]]);
  return way;
}

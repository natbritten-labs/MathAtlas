/** Simple graphs: no loops, no double edges. Vertices are 0 … n − 1, and each edge lists its smaller end first. */

export type Edge = readonly [number, number];

export interface Graph {
  n: number;
  edges: readonly Edge[];
}

/** A point of a drawing, x to the right and y down, both between −1 and 1. */
export type Pt = readonly [number, number];

/** A graph from any list of pairs, with loops, repeats and ends that do not exist left out. */
export function makeGraph(n: number, pairs: Iterable<readonly number[]>): Graph {
  const seen = new Set<number>();
  const edges: Edge[] = [];
  for (const [p, q] of pairs) {
    if (p === q || !(p >= 0 && q >= 0 && p < n && q < n)) continue;
    const [a, b] = p < q ? [p, q] : [q, p];
    if (seen.has(a * n + b)) continue;
    seen.add(a * n + b);
    edges.push([a, b]);
  }
  return { n, edges };
}

export function neighbours({ n, edges }: Graph): number[][] {
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b] of edges) {
    adj[a].push(b);
    adj[b].push(a);
  }
  return adj;
}

export function degrees({ n, edges }: Graph): number[] {
  const d = new Array<number>(n).fill(0);
  for (const [a, b] of edges) {
    d[a]++;
    d[b]++;
  }
  return d;
}

/** One 32-bit word of neighbours per vertex, for graphs of at most 30 vertices. */
export function masks({ n, edges }: Graph): number[] {
  if (n > 30) throw new Error('masks: at most 30 vertices');
  const m = new Array<number>(n).fill(0);
  for (const [a, b] of edges) {
    m[a] |= 1 << b;
    m[b] |= 1 << a;
  }
  return m;
}

export function bits(x: number): number {
  let c = 0;
  for (; x; x &= x - 1) c++;
  return c;
}

export const indexOfEdge = ({ edges }: Graph, a: number, b: number) => edges.findIndex(([p, q]) => (p === a && q === b) || (p === b && q === a));
export const withEdge = (g: Graph, a: number, b: number) => makeGraph(g.n, [...g.edges, [a, b]]);
export const withoutEdge = (g: Graph, k: number): Graph => ({ n: g.n, edges: g.edges.filter((_, i) => i !== k) });
/** Delete a vertex. Later vertices move down one place. */
export const withoutVertex = (g: Graph, v: number): Graph =>
  makeGraph(g.n - 1, g.edges.filter((e) => !e.includes(v)).map(([a, b]) => [a > v ? a - 1 : a, b > v ? b - 1 : b]));

/** The part of a graph on some of its vertices, renumbered in the order given. */
export function induced(g: Graph, keep: readonly number[]): Graph {
  const at = new Map(keep.map((v, i) => [v, i]));
  return makeGraph(keep.length, g.edges.flatMap(([a, b]) => (at.has(a) && at.has(b) ? [[at.get(a)!, at.get(b)!]] : [])));
}

/** Steps from a set of sources to every vertex, −1 where there is no path. */
export function distances(adj: readonly (readonly number[])[], sources: readonly number[]): Int32Array {
  const d = new Int32Array(adj.length).fill(-1);
  const queue = [...sources];
  for (const s of queue) d[s] = 0;
  for (let i = 0; i < queue.length; i++) {
    for (const w of adj[queue[i]]) {
      if (d[w] < 0) {
        d[w] = d[queue[i]] + 1;
        queue.push(w);
      }
    }
  }
  return d;
}

/** The component each vertex belongs to, numbered from 0 in order of first appearance. */
export function components(g: Graph): { of: Int32Array; count: number; sizes: number[] } {
  const adj = neighbours(g);
  const of = new Int32Array(g.n).fill(-1);
  const sizes: number[] = [];
  for (let s = 0; s < g.n; s++) {
    if (of[s] >= 0) continue;
    const stack = [s];
    of[s] = sizes.length;
    let size = 0;
    while (stack.length) {
      const v = stack.pop()!;
      size++;
      for (const w of adj[v]) {
        if (of[w] < 0) {
          of[w] = sizes.length;
          stack.push(w);
        }
      }
    }
    sizes.push(size);
  }
  return { of, count: sizes.length, sizes };
}

export const isConnected = (g: Graph) => g.n > 0 && components(g).count === 1;

/** Two sides with no edge inside either, or an odd cycle that rules them out. */
export function twoSides(g: Graph): { side: number[] } | { oddCycle: number[] } {
  const adj = neighbours(g);
  const side = new Array<number>(g.n).fill(-1);
  const parent = new Array<number>(g.n).fill(-1);
  for (let s = 0; s < g.n; s++) {
    if (side[s] >= 0) continue;
    side[s] = 0;
    const queue = [s];
    for (let i = 0; i < queue.length; i++) {
      const v = queue[i];
      for (const w of adj[v]) {
        if (side[w] < 0) {
          side[w] = 1 - side[v];
          parent[w] = v;
          queue.push(w);
        } else if (side[w] === side[v]) {
          // Follow both ends back to where their paths meet.
          const up = [v];
          while (parent[up[up.length - 1]] >= 0) up.push(parent[up[up.length - 1]]);
          const other = [w];
          while (!up.includes(other[other.length - 1])) other.push(parent[other[other.length - 1]]);
          const meet = other.pop()!;
          return { oddCycle: [...up.slice(0, up.indexOf(meet) + 1), ...other.reverse()] };
        }
      }
    }
  }
  return { side };
}

/** The length of a shortest cycle, or Infinity in a forest. */
export function girth(g: Graph): number {
  const adj = neighbours(g);
  let best = Infinity;
  for (let s = 0; s < g.n; s++) {
    const d = new Int32Array(g.n).fill(-1);
    const from = new Int32Array(g.n).fill(-1);
    const queue = [s];
    d[s] = 0;
    for (let i = 0; i < queue.length; i++) {
      const v = queue[i];
      for (const w of adj[v]) {
        if (d[w] < 0) {
          d[w] = d[v] + 1;
          from[w] = v;
          queue.push(w);
        } else if (from[v] !== w) best = Math.min(best, d[v] + d[w] + 1);
      }
    }
  }
  return best;
}

/** The greatest distance between two vertices, or Infinity when some pair is not joined. */
export function diameter(g: Graph): number {
  const adj = neighbours(g);
  let most = 0;
  for (let s = 0; s < g.n; s++) {
    for (const d of distances(adj, [s])) {
      if (d < 0) return Infinity;
      if (d > most) most = d;
    }
  }
  return most;
}

/**
 * Edges packed as text: vertices apart by commas, the later neighbours of each apart by spaces as steps
 * from the one before in base 36, and any numbers that belong to the edge after colons.
 */
export function unpackEdges(text: string): { n: number; edges: Edge[]; values: number[][] } {
  const edges: Edge[] = [];
  const values: number[][] = [];
  const rows = text.split(',');
  rows.forEach((row, a) => {
    let b = a;
    if (!row) return;
    for (const item of row.split(' ')) {
      const [step, ...rest] = item.split(':').map((s) => parseInt(s, 36));
      b += step;
      edges.push([a, b]);
      values.push(rest);
    }
  });
  return { n: rows.length, edges, values };
}

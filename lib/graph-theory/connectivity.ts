import { bits, components, degrees, masks, neighbours, type Graph } from './graph';
import { separate } from './flow';

/** Edges and vertices whose loss breaks a component in two, by one depth-first walk (Tarjan; Hopcroft). */
export function weakPoints(g: Graph): { bridges: number[]; cutVertices: number[] } {
  const inc: [number, number][][] = Array.from({ length: g.n }, () => []);
  g.edges.forEach(([a, b], k) => {
    inc[a].push([b, k]);
    inc[b].push([a, k]);
  });
  const order = new Int32Array(g.n).fill(-1);
  const low = new Int32Array(g.n);
  const bridges: number[] = [];
  const cut = new Set<number>();
  let clock = 0;
  for (let root = 0; root < g.n; root++) {
    if (order[root] >= 0) continue;
    // Kept on a list instead of the call stack, so long paths are safe.
    const stack: { v: number; via: number; i: number }[] = [{ v: root, via: -1, i: 0 }];
    order[root] = low[root] = clock++;
    let kids = 0;
    while (stack.length) {
      const top = stack[stack.length - 1];
      if (top.i < inc[top.v].length) {
        const [w, k] = inc[top.v][top.i++];
        if (k === top.via) continue;
        if (order[w] >= 0) low[top.v] = Math.min(low[top.v], order[w]);
        else {
          order[w] = low[w] = clock++;
          stack.push({ v: w, via: k, i: 0 });
        }
        continue;
      }
      stack.pop();
      const up = stack[stack.length - 1];
      if (!up) break;
      low[up.v] = Math.min(low[up.v], low[top.v]);
      if (low[top.v] > order[up.v]) bridges.push(top.via);
      if (up.v === root) kids++;
      else if (low[top.v] >= order[up.v]) cut.add(up.v);
    }
    if (kids > 1) cut.add(root);
  }
  return { bridges: bridges.sort((a, b) => a - b), cutVertices: [...cut].sort((a, b) => a - b) };
}

/** The fewest edges whose loss disconnects the graph, with one such set. */
export function edgeConnectivity(g: Graph): { count: number; edges: number[] } {
  if (g.n < 2 || components(g).count > 1) return { count: 0, edges: [] };
  let best = { count: Infinity, edges: [] as number[] };
  for (let t = 1; t < g.n; t++) {
    const s = separate(g, 0, t, 'edges');
    if (s.count < best.count) best = s;
  }
  return { count: best.count, edges: best.edges };
}

/** The fewest vertices whose loss disconnects the graph; a complete graph has none, and counts n − 1 by custom. */
export function vertexConnectivity(g: Graph): { count: number; vertices: number[] } {
  if (g.n < 2 || components(g).count > 1) return { count: 0, vertices: [] };
  const adj = neighbours(g).map((l) => new Set(l));
  let best = { count: g.n - 1, vertices: [] as number[] };
  for (let s = 0; s < g.n; s++) {
    // One of the first κ + 1 vertices lies outside any smallest cut, so later sources add nothing.
    if (s > best.count) break;
    for (let t = 0; t < g.n; t++) {
      if (t === s || adj[s].has(t)) continue;
      const cut = separate(g, s, t, 'vertices');
      if (cut.count < best.count) best = { count: cut.count, vertices: cut.vertices };
    }
  }
  return best;
}

/** Whether a list of degrees belongs to some simple graph (Erdős and Gallai, 1960), and if not, what rules it out. */
export function graphical(list: readonly number[]): { ok: true } | { ok: false; why: 'odd' } | { ok: false; why: 'crowded'; k: number; need: number; room: number } {
  const d = [...list].sort((a, b) => b - a);
  if (d.reduce((s, v) => s + v, 0) % 2) return { ok: false, why: 'odd' };
  for (let k = 1; k <= d.length; k++) {
    const need = d.slice(0, k).reduce((s, v) => s + v, 0);
    const room = k * (k - 1) + d.slice(k).reduce((s, v) => s + Math.min(v, k), 0);
    if (need > room) return { ok: false, why: 'crowded', k, need, room };
  }
  return { ok: true };
}

/** A graph with these degrees, by Havel and Hakimi: join the neediest vertex to the next neediest, again and again. */
export function havelHakimi(list: readonly number[]): [number, number][] | null {
  const left = [...list];
  const edges: [number, number][] = [];
  for (;;) {
    const order = left.map((_, i) => i).sort((a, b) => left[b] - left[a] || a - b);
    const v = order[0];
    if (v === undefined || left[v] === 0) return edges;
    const need = left[v];
    left[v] = 0;
    for (const w of order.slice(1, need + 1)) {
      if (left[w] <= 0) return null;
      left[w]--;
      edges.push([v, w]);
    }
    if (order.length - 1 < need) return null;
  }
}

/** The greatest set of vertices all joined to one another, for at most 30 vertices. */
export function maxClique(g: Graph): number[] {
  const adj = masks(g);
  let best = 0;
  const grow = (chosen: number, candidates: number) => {
    if (!candidates) {
      if (bits(chosen) > bits(best)) best = chosen;
      return;
    }
    if (bits(chosen) + bits(candidates) <= bits(best)) return;
    const v = 31 - Math.clz32(candidates & -candidates);
    grow(chosen | (1 << v), candidates & adj[v]);
    grow(chosen, candidates & ~(1 << v));
  };
  grow(0, g.n ? (g.n === 30 ? 0x3fffffff : (1 << g.n) - 1) : 0);
  return Array.from({ length: g.n }, (_, i) => i).filter((i) => (best >> i) & 1);
}

/** How many triangles stand on each vertex, and the share of its pairs of neighbours that are joined. */
export function clustering(g: Graph): { local: number[]; average: number; triangles: number } {
  const adj = neighbours(g);
  const deg = degrees(g);
  const on = new Int32Array(g.n);
  const mark = new Int32Array(g.n).fill(-1);
  for (let v = 0; v < g.n; v++) {
    for (const w of adj[v]) mark[w] = v;
    for (const w of adj[v]) for (const x of adj[w]) if (x > w && mark[x] === v) on[v]++;
  }
  const local = deg.map((d, v) => (d > 1 ? (2 * on[v]) / (d * (d - 1)) : 0));
  return { local, average: g.n ? local.reduce((s, c) => s + c, 0) / g.n : 0, triangles: on.reduce((s, c) => s + c, 0) / 3 };
}

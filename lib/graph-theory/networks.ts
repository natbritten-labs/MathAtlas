import { distances, neighbours, type Edge, type Graph } from './graph';
import { cheapest, roadMap } from './routes';

/** Measures for real networks. */

/**
 * How many shortest routes between other vertices pass through each vertex and each edge, with ties shared
 * out (Freeman, 1977, by Brandes's method of 2001). Each pair counts once. Give lengths for weighted edges, and
 * sources to count only half of each route that begins at one of them.
 */
export function betweenness(g: Graph, lengths?: ArrayLike<number>, sources?: readonly number[]): { vertex: Float64Array; edge: Float64Array } {
  const { n, edges } = g;
  const map = roadMap(n, edges);
  const vertex = new Float64Array(n);
  const edge = new Float64Array(edges.length);
  const paths = new Float64Array(n);
  const share = new Float64Array(n);
  const ones = lengths ?? new Uint8Array(edges.length).fill(1);
  for (const s of sources ?? vertex.keys()) {
    let dist: ArrayLike<number>;
    let order: number[];
    if (lengths) {
      const { cost } = cheapest(map, lengths, s);
      dist = cost;
      order = [...cost.keys()].filter((v) => cost[v] < Infinity).sort((a, b) => cost[a] - cost[b]);
    } else {
      const d = new Int32Array(n).fill(-1);
      order = [s];
      d[s] = 0;
      for (let i = 0; i < order.length; i++) {
        const v = order[i];
        for (let e = map.first[v]; e < map.first[v + 1]; e++) {
          if (d[map.to[e]] < 0) {
            d[map.to[e]] = d[v] + 1;
            order.push(map.to[e]);
          }
        }
      }
      dist = d;
    }
    paths.fill(0);
    share.fill(0);
    paths[s] = 1;
    for (const v of order) {
      for (let e = map.first[v]; e < map.first[v + 1]; e++) if (dist[map.to[e]] > dist[v] && Math.abs(dist[v] + ones[map.link[e]] - dist[map.to[e]]) < 1e-9) paths[map.to[e]] += paths[v];
    }
    for (let i = order.length - 1; i > 0; i--) {
      const w = order[i];
      for (let e = map.first[w]; e < map.first[w + 1]; e++) {
        const v = map.to[e];
        if (!(dist[v] < dist[w]) || Math.abs(dist[v] + ones[map.link[e]] - dist[w]) >= 1e-9) continue;
        const c = (paths[v] / paths[w]) * (1 + share[w]);
        share[v] += c;
        edge[map.link[e]] += c / 2;
      }
      vertex[w] += share[w] / 2;
    }
  }
  return { vertex, edge };
}

/** The mean number of steps between two vertices that are connected, from some or all starting points. */
export function meanDistance(g: Graph, sources?: readonly number[]): number {
  const adj = neighbours(g);
  let [sum, pairs] = [0, 0];
  for (const s of sources ?? adj.keys()) {
    for (const d of distances(adj, [s])) {
      if (d <= 0) continue;
      sum += d;
      pairs++;
    }
  }
  return pairs ? sum / pairs : 0;
}

/** The size of the largest piece as vertices are taken away in the given order: entry k is after k have gone. */
export function attack(g: Graph, order: readonly number[]): number[] {
  const adj = neighbours(g);
  const gone = new Uint8Array(g.n);
  for (const v of order) gone[v] = 1;
  const root = Int32Array.from({ length: g.n }, (_, i) => i);
  const size = new Int32Array(g.n).fill(1);
  const find = (v: number) => {
    while (root[v] !== v) v = root[v] = root[root[v]];
    return v;
  };
  let largest = 0;
  // Run the film backwards: put vertices back one at a time and let the pieces merge.
  const add = (v: number) => {
    gone[v] = 0;
    largest = Math.max(largest, 1);
    for (const w of adj[v]) {
      if (gone[w]) continue;
      const [a, b] = [find(v), find(w)];
      if (a === b) continue;
      root[a] = b;
      size[b] += size[a];
      largest = Math.max(largest, size[b]);
    }
  };
  const start = [...gone.keys()].filter((v) => !gone[v]);
  gone.fill(1);
  for (const v of start) add(v);
  const out = [largest];
  for (let i = order.length - 1; i >= 0; i--) {
    add(order[i]);
    out.push(largest);
  }
  return out.reverse();
}

/** The order of an attack that always takes the vertex with the most links still standing. */
export function byLinksLeft(g: Graph, count = g.n): number[] {
  const adj = neighbours(g);
  const left = adj.map((l) => l.length);
  const order: number[] = [];
  for (let k = 0; k < Math.min(count, g.n); k++) {
    let v = -1;
    for (let w = 0; w < g.n; w++) if (left[w] >= 0 && (v < 0 || left[w] > left[v])) v = w;
    order.push(v);
    left[v] = -1;
    for (const w of adj[v]) if (left[w] >= 0) left[w]--;
  }
  return order;
}

/** How much more a grouping keeps links inside groups than chance would (Newman and Girvan, 2004). */
export function modularity(n: number, edges: readonly Edge[], group: ArrayLike<number>, weight?: ArrayLike<number>): number {
  const total = new Map<number, number>();
  let [inside, m] = [0, 0];
  edges.forEach(([a, b], k) => {
    const w = weight ? weight[k] : 1;
    m += w;
    if (group[a] === group[b]) inside += w;
    total.set(group[a], (total.get(group[a]) ?? 0) + w);
    total.set(group[b], (total.get(group[b]) ?? 0) + w);
  });
  if (!m) return 0;
  return inside / m - [...total.values()].reduce((s, d) => s + (d / (2 * m)) ** 2, 0);
}

/**
 * Groups with many links inside, by the method of Blondel and others (Louvain, 2008): move vertices one at a
 * time to the neighbouring group that raises the modularity most, then treat groups as vertices and repeat.
 * A good grouping, not always the best one.
 */
export function communities(n: number, edges: readonly Edge[], rand: () => number, weight?: ArrayLike<number>): number[] {
  let group = Array.from({ length: n }, (_, i) => i);
  let links = edges.map(([a, b], k) => [a, b, weight ? weight[k] : 1]);
  let size = n;
  for (;;) {
    const adj: Map<number, number>[] = Array.from({ length: size }, () => new Map());
    const deg = new Float64Array(size);
    let m = 0;
    for (const [a, b, w] of links) {
      m += w;
      deg[a] += w;
      deg[b] += w;
      if (a === b) continue;
      adj[a].set(b, (adj[a].get(b) ?? 0) + w);
      adj[b].set(a, (adj[b].get(a) ?? 0) + w);
    }
    if (!m) return group;
    const at = Array.from({ length: size }, (_, i) => i);
    const sum = deg.slice();
    const order = [...at];
    for (let i = size - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    let changed = false;
    for (let moved = true, round = 0; moved && round < 50; round++) {
      moved = false;
      for (const v of order) {
        const to = new Map<number, number>();
        for (const [w, c] of adj[v]) to.set(at[w], (to.get(at[w]) ?? 0) + c);
        const home = at[v];
        sum[home] -= deg[v];
        let best = home;
        let gain = (to.get(home) ?? 0) - (sum[home] * deg[v]) / (2 * m);
        for (const [c, w] of to) {
          const g = w - (sum[c] * deg[v]) / (2 * m);
          if (g > gain + 1e-12) [gain, best] = [g, c];
        }
        sum[best] += deg[v];
        if (best !== home) {
          at[v] = best;
          moved = changed = true;
        }
      }
    }
    const names = new Map([...new Set(at)].map((c, i) => [c, i]));
    group = group.map((v) => names.get(at[v])!);
    if (!changed) break;
    const merged = new Map<number, number>();
    for (const [a, b, w] of links) {
      const [x, y] = [names.get(at[a])!, names.get(at[b])!].sort((p, q) => p - q);
      merged.set(x * names.size + y, (merged.get(x * names.size + y) ?? 0) + w);
    }
    size = names.size;
    links = [...merged].map(([k, w]) => [Math.floor(k / size), k % size, w]);
  }
  // Largest group first.
  const count = new Map<number, number>();
  for (const c of group) count.set(c, (count.get(c) ?? 0) + 1);
  const rank = new Map([...count].sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(([c], i) => [c, i]));
  return group.map((c) => rank.get(c)!);
}

/** The same numbers of links for everyone, joined at random: pairs of edges swap ends many times over. */
export function shuffled(edges: readonly Edge[], rand: () => number, rounds = 10): Edge[] {
  const out = edges.map(([a, b]): [number, number] => [a, b]);
  const key = (a: number, b: number) => (a < b ? `${a} ${b}` : `${b} ${a}`);
  const has = new Set(out.map(([a, b]) => key(a, b)));
  for (let k = 0; k < rounds * out.length; k++) {
    const [i, j] = [Math.floor(rand() * out.length), Math.floor(rand() * out.length)];
    const [a, b] = out[i];
    const [c, d] = rand() < 0.5 ? out[j] : [out[j][1], out[j][0]];
    if (a === d || c === b || a === c || b === d || has.has(key(a, d)) || has.has(key(c, b))) continue;
    has.delete(key(a, b));
    has.delete(key(c, d));
    has.add(key(a, d));
    has.add(key(c, b));
    [out[i], out[j]] = [[a, d], [c, b]];
  }
  return out;
}

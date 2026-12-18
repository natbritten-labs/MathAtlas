import { describe, expect, it } from 'vitest';
import { emptyGrid, findCycle, gridComponents, makeMaze, percolates, randomSites, searchGrid, searchSnapshot, topologicalSort, type Edge, type Grid } from '@/lib/algorithms/core/graph';
import { bellmanFord, dijkstra, dijkstraSteps, floydWarshall, gridPath, MinHeap } from '@/lib/algorithms/core/paths';
import { boruvka, kruskal, lightestCrossing, mstClusters, neighbourGraph, prim, randomPoints } from '@/lib/algorithms/core/mst';
import { seededRng } from '@/lib/algorithms/core/random';

function randomGraph(n: number, m: number, seed: number, minW = 1, maxW = 20): Edge[] {
  const rng = seededRng(seed);
  return Array.from({ length: m }, () => {
    const u = Math.floor(rng() * n);
    let v = Math.floor(rng() * (n - 1));
    if (v >= u) v++;
    return { u, v, w: minW + Math.floor(rng() * (maxW - minW + 1)) };
  });
}

function gridEdges(g: Grid): Edge[] {
  const edges: Edge[] = [];
  for (let i = 0; i < g.cost.length; i++) {
    if (!g.cost[i]) continue;
    const x = i % g.w;
    if (x + 1 < g.w && g.cost[i + 1]) edges.push({ u: i, v: i + 1, w: g.cost[i + 1] }, { u: i + 1, v: i, w: g.cost[i] });
    if (i + g.w < g.cost.length && g.cost[i + g.w]) edges.push({ u: i, v: i + g.w, w: g.cost[i + g.w] }, { u: i + g.w, v: i, w: g.cost[i] });
  }
  return edges;
}

describe('grid search', () => {
  it('BFS finds shortest paths on mazes with loops; DFS finds a path that is no shorter', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const g = makeMaze(8, 6, seed, 0.15);
      const start = g.w + 1;
      const goal = g.w * (g.h - 1) - 2;
      const bfs = searchGrid(g, start, goal, 'bfs');
      const dfs = searchGrid(g, start, goal, 'dfs');
      const fw = gridPath(g, start, goal, 'none');
      expect(bfs.path.length - 1).toBe(fw.cost);
      expect(dfs.path.length).toBeGreaterThanOrEqual(bfs.path.length);
      for (const p of [bfs.path, dfs.path]) for (let k = 1; k < p.length; k++) expect([1, g.w]).toContain(Math.abs(p[k] - p[k - 1]));
    }
  });

  it('a perfect maze has exactly one path between any two cells', () => {
    const g = makeMaze(10, 7, 3);
    const open = g.cost.filter((c) => c > 0).length;
    // A tree on the open cells has open − 1 edges.
    expect(gridEdges(g).length / 2).toBe(open - 1);
    expect(gridComponents(g).sizes).toEqual([open]);
  });

  it('snapshots split cells into visited and frontier', () => {
    const g = emptyGrid(5, 5);
    const t = searchGrid(g, 12, -1, 'bfs');
    expect(t.order).toHaveLength(25);
    const s = searchSnapshot(t, 1);
    expect([...s.visited]).toEqual([12]);
    expect([...s.frontier].sort((a, b) => a - b)).toEqual([7, 11, 13, 17]);
    expect(searchGrid({ ...g, cost: g.cost.map((c, i) => (i === 0 ? 0 : c)) }, 0, 3, 'bfs').order).toEqual([]);
  });

  it('labels components and detects percolation', () => {
    const full = randomSites(20, 20, 1, 1);
    expect(gridComponents(full).sizes).toEqual([400]);
    expect(percolates(full, gridComponents(full).label)).toBe(true);
    const none = randomSites(20, 20, 0, 1);
    expect(gridComponents(none).sizes).toEqual([]);
    expect(percolates(none, gridComponents(none).label)).toBe(false);
    const g = randomSites(30, 30, 0.5, 9);
    const { label, sizes } = gridComponents(g);
    expect(sizes.reduce((s, v) => s + v, 0)).toBe(g.cost.filter((c) => c > 0).length);
    expect(label.every((l, i) => (g.cost[i] ? l >= 0 : l === -1))).toBe(true);
  });
});

describe('topological sort', () => {
  it('orders every edge forwards, or reports the cycle', () => {
    const rng = seededRng(11);
    for (let t = 0; t < 30; t++) {
      const n = 8;
      const edges: { u: number; v: number }[] = [];
      for (let k = 0; k < 12; k++) {
        const u = Math.floor(rng() * n);
        const v = Math.floor(rng() * n);
        if (u !== v) edges.push({ u, v });
      }
      const { order, stuck } = topologicalSort(n, edges);
      const cycle = findCycle(n, edges);
      if (cycle) {
        expect(stuck.length).toBeGreaterThan(0);
        for (let k = 0; k < cycle.length; k++) expect(edges.some((e) => e.u === cycle[k] && e.v === cycle[(k + 1) % cycle.length])).toBe(true);
      } else {
        expect(stuck).toEqual([]);
        const pos = new Map(order.map((v, i) => [v, i]));
        for (const e of edges) expect(pos.get(e.u)!).toBeLessThan(pos.get(e.v)!);
      }
    }
  });
});

describe('shortest paths', () => {
  it('Dijkstra and Bellman–Ford agree with Floyd–Warshall on random graphs', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const n = 12;
      const edges = randomGraph(n, 30, seed);
      const fw = floydWarshall(n, edges, true).dist;
      for (const s of [0, 5]) {
        expect(dijkstra(n, edges, s, true).dist).toEqual(fw[s]);
        expect(bellmanFord(n, edges, s, true).dist).toEqual(fw[s]);
        const steps = dijkstraSteps(n, edges, s, true);
        expect(steps.map((st) => st.settle)).toEqual(dijkstra(n, edges, s, true).settled);
        expect(steps[steps.length - 1].dist).toEqual(fw[s]);
        // Settled distances never decrease: the invariant behind the proof.
        for (let k = 1; k < steps.length; k++) expect(fw[s][steps[k].settle]).toBeGreaterThanOrEqual(fw[s][steps[k - 1].settle]);
      }
    }
  });

  it('Bellman–Ford handles negative edges that fool Dijkstra, and finds negative cycles', () => {
    const edges: Edge[] = [
      { u: 0, v: 1, w: 2 },
      { u: 0, v: 2, w: 5 },
      { u: 2, v: 1, w: -4 },
    ];
    expect(dijkstra(3, edges, 0, true).dist[1]).toBe(2);
    expect(bellmanFord(3, edges, 0).dist[1]).toBe(1);
    expect(bellmanFord(3, edges, 0).negativeCycle).toBeNull();
    const cyc = [...edges, { u: 1, v: 2, w: 1 }];
    const bf = bellmanFord(3, cyc, 0);
    expect(bf.negativeCycle).not.toBeNull();
    expect(new Set(bf.negativeCycle)).toEqual(new Set([1, 2]));
    for (let seed = 1; seed <= 20; seed++) {
      const n = 9;
      const neg = randomGraph(n, 20, seed, -3, 10);
      const fw = floydWarshall(n, neg, true).dist;
      const hasNegCycle = fw.some((row, i) => row[i] < 0);
      const r = bellmanFord(n, neg, 0);
      if (!hasNegCycle) expect(r.dist).toEqual(fw[0]);
      else if (r.negativeCycle) {
        const c = r.negativeCycle;
        let total = 0;
        for (let k = 0; k < c.length; k++) total += Math.min(...neg.filter((e) => e.u === c[k] && e.v === c[(k + 1) % c.length]).map((e) => e.w));
        expect(total).toBeLessThan(0);
      }
    }
  });

  it('A* with an admissible heuristic finds optimal paths and expands no more than Dijkstra', () => {
    const rng = seededRng(4);
    for (let t = 0; t < 15; t++) {
      const g: Grid = { w: 16, h: 12, cost: Array.from({ length: 192 }, () => [1, 1, 1, 3, 8, 0][Math.floor(rng() * 6)]) };
      g.cost[0] = 1;
      g.cost[191] = 1;
      const d = gridPath(g, 0, 191, 'none');
      const fw = floydWarshall(192, gridEdges(g), true).dist[0][191];
      expect(d.cost).toBe(fw);
      for (const h of ['manhattan', 'euclidean'] as const) {
        const a = gridPath(g, 0, 191, h, 1);
        expect(a.cost).toBe(fw);
        expect(a.expanded.length).toBeLessThanOrEqual(d.expanded.length);
        // Weighted A* trades optimality for speed, but never by more than its weight.
        const weighted = gridPath(g, 0, 191, h, 3);
        expect(weighted.cost).toBeGreaterThanOrEqual(fw);
        expect(weighted.cost).toBeLessThanOrEqual(3 * fw);
      }
    }
  });

  it('the heap pops in key order', () => {
    const h = new MinHeap();
    const rng = seededRng(8);
    const keys = Array.from({ length: 200 }, () => rng());
    keys.forEach((k, i) => h.push(k, i));
    const out: number[] = [];
    while (h.size) out.push(h.pop()![0]);
    expect(out).toEqual(keys.slice().sort((a, b) => a - b));
    expect(h.pop()).toBeUndefined();
  });
});

describe('minimum spanning trees', () => {
  it('Kruskal, Prim and Borůvka find trees of equal weight', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const pts = randomPoints(18, seed);
      const edges = neighbourGraph(pts, 3);
      const k = kruskal(pts.length, edges);
      const p = prim(pts.length, edges, seed % pts.length);
      expect(k.tree).toHaveLength(pts.length - 1);
      expect(p.tree).toHaveLength(pts.length - 1);
      expect(p.weight).toBe(k.weight);
      expect(boruvka(pts.length, edges).weight).toBe(k.weight);
    }
  });

  it('every lightest crossing edge is in the tree (cut property, distinct weights)', () => {
    const rng = seededRng(6);
    const n = 10;
    const edges: Edge[] = [];
    let w = 1;
    for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) if (rng() < 0.6 || v === u + 1) edges.push({ u, v, w: w++ });
    const shuffledW = edges.map((e) => e.w).sort(() => rng() - 0.5);
    edges.forEach((e, i) => (e.w = shuffledW[i]));
    const tree = new Set(kruskal(n, edges).tree);
    for (let mask = 1; mask < (1 << n) - 1; mask += 7) {
      const side = new Set<number>();
      for (let i = 0; i < n; i++) if (mask & (1 << i)) side.add(i);
      const e = lightestCrossing(edges, side);
      expect(tree.has(e)).toBe(true);
    }
    expect(lightestCrossing(edges, new Set())).toBe(-1);
  });

  it('clusters by cutting the heaviest tree edges', () => {
    const pts = randomPoints(20, 3);
    const edges = neighbourGraph(pts);
    for (let k = 1; k <= 5; k++) expect(new Set(mstClusters(pts.length, edges, k).label).size).toBe(k);
  });
});

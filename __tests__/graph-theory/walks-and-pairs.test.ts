import { describe, expect, it } from 'vitest';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { bits, components, degrees, makeGraph, neighbours, withoutEdge, type Graph, type Pt } from '@/lib/graph-theory/graph';
import { clustering, edgeConnectivity, graphical, havelHakimi, maxClique, vertexConnectivity, weakPoints } from '@/lib/graph-theory/connectivity';
import { Dinic, maxFlow, separate, type Network } from '@/lib/graph-theory/flow';
import { countSpanningTrees, listSpanningTrees, pruferCode, treeFromCode, wayThrough, wilson } from '@/lib/graph-theory/trees';
import { cheapest, eulerWalk, inspection, linkDegrees, roadMap, routeTo, type Link } from '@/lib/graph-theory/routes';
import { completePath, hamiltonCycle, improveOnce, knightMoves, localSearch, lowerBound, nearestNeighbour, shortestTour, tourLength } from '@/lib/graph-theory/tours';
import { berge, countTilings, kasteleyn, matchSides, maxMatching } from '@/lib/graph-theory/matching';
import * as P from '@/lib/graph-theory/presets';

const random = (n: number, m: number, rand: () => number) => makeGraph(n, Array.from({ length: m }, () => [Math.floor(rand() * n), Math.floor(rand() * n)]));
const samples = (count: number, seed: number, n: number, m: number): Graph[] => {
  const rand = makeRandom(seed);
  return Array.from({ length: count }, () => random(2 + Math.floor(rand() * (n - 1)), 1 + Math.floor(rand() * m), rand));
};

describe('weak points and connectivity', () => {
  it('finds bridges and cut vertices by deleting each in turn', () => {
    for (const g of samples(120, 3, 10, 16)) {
      const { bridges, cutVertices } = weakPoints(g);
      const c = components(g).count;
      expect(bridges).toEqual(g.edges.map((_, i) => i).filter((i) => components(withoutEdge(g, i)).count > c));
      // Deleting a vertex leaves it as a component of its own here.
      const adj = neighbours(g);
      expect(cutVertices).toEqual(adj.flatMap((l, v) => (l.length && components(makeGraph(g.n, g.edges.filter((e) => !e.includes(v)))).count > c + 1 ? [v] : [])));
    }
  });
  it('agrees with trying every set of vertices and edges', () => {
    for (const g of samples(50, 8, 7, 14)) {
      if (components(g).count > 1) {
        expect([vertexConnectivity(g).count, edgeConnectivity(g).count]).toEqual([0, 0]);
        continue;
      }
      let kappa = g.n - 1;
      for (let s = 0; s < 1 << g.n; s++) {
        const keep = [...Array(g.n).keys()].filter((v) => !((s >> v) & 1));
        if (keep.length < 2 || bits(s) >= kappa) continue;
        const h = makeGraph(g.n, g.edges.filter(([a, b]) => keep.includes(a) && keep.includes(b)));
        if (components(h).count - bits(s) > 1) kappa = bits(s);
      }
      let lambda = Infinity;
      for (let s = 1; s < (1 << g.n) - 1; s++) lambda = Math.min(lambda, g.edges.filter(([a, b]) => ((s >> a) & 1) !== ((s >> b) & 1)).length);
      expect(vertexConnectivity(g).count).toBe(kappa);
      const e = edgeConnectivity(g);
      expect(e.count).toBe(lambda);
      expect(e.edges).toHaveLength(lambda);
    }
    expect([P.petersen(), P.hypercube(4), P.complete(6)].map((d) => vertexConnectivity(d.graph).count)).toEqual([3, 4, 5]);
  });
  it('gives as many separate routes as the cut has members', () => {
    for (const g of samples(60, 4, 9, 20)) {
      for (const by of ['edges', 'vertices'] as const) {
        const { count, routes, edges, vertices } = separate(g, 0, 1, by);
        expect(routes).toHaveLength(count);
        const used = routes.flatMap((r) => (by === 'edges' ? r.slice(1).map((v, i) => [r[i], v].sort().join()) : r.slice(1, -1).map(String)));
        expect(new Set(used).size).toBe(used.length);
        for (const r of routes) r.slice(1).forEach((v, i) => expect(g.edges.some((e) => e.includes(v) && e.includes(r[i]))).toBe(true));
        expect(edges.length + vertices.length).toBe(count);
        const left = makeGraph(g.n, g.edges.filter((e, i) => !edges.includes(i) && !e.some((v) => vertices.includes(v))));
        const { of } = components(left);
        expect(of[0]).not.toBe(of[1]);
      }
    }
  });
  it('knows which lists of degrees belong to a graph', () => {
    const rand = makeRandom(9);
    for (let k = 0; k < 300; k++) {
      const n = 2 + Math.floor(rand() * 7);
      const list = Array.from({ length: n }, () => Math.floor(rand() * n));
      const edges = havelHakimi(list);
      expect(graphical(list).ok).toBe(edges !== null);
      if (edges) expect(degrees(makeGraph(n, edges))).toEqual(list);
    }
  });
  it('finds cliques and triangles', () => {
    expect(maxClique(P.complete(7).graph)).toHaveLength(7);
    expect(maxClique(P.petersen().graph)).toHaveLength(2);
    expect(maxClique(P.octahedron().graph)).toHaveLength(3);
    expect(clustering(P.complete(5).graph)).toMatchObject({ average: 1, triangles: 10 });
    expect(clustering(P.icosahedron().graph).triangles).toBe(20);
  });
});

describe('flow', () => {
  it('equals the least cut over all cuts, and Dinic agrees with Edmonds and Karp', () => {
    const rand = makeRandom(12);
    for (let k = 0; k < 80; k++) {
      const n = 3 + Math.floor(rand() * 5);
      const pipes = Array.from({ length: 3 * n }, () => ({ from: Math.floor(rand() * n), to: Math.floor(rand() * n), capacity: Math.floor(rand() * 9) })).filter((p) => p.from !== p.to);
      const net: Network = { n, pipes, source: 0, sink: n - 1 };
      const { flow, value, cut } = maxFlow(net);
      let least = Infinity;
      for (let s = 1; s < 1 << (n - 1); s += 2) least = Math.min(least, pipes.reduce((c, p) => c + ((s >> p.from) & 1 && !((s >> p.to) & 1) ? p.capacity : 0), 0));
      expect(value).toBe(least);
      expect(cut.reduce((s, i) => s + pipes[i].capacity, 0)).toBe(least);
      for (let v = 1; v < n - 1; v++) expect(pipes.reduce((s, p, i) => s + (p.to === v ? flow[i] : 0) - (p.from === v ? flow[i] : 0), 0)).toBe(0);
      const fast = new Dinic(n, pipes.length);
      for (const p of pipes) fast.link(p.from, p.to, p.capacity);
      expect(fast.run(0, n - 1)).toBe(least);
      const side = fast.sourceSide(0);
      expect(pipes.reduce((c, p) => c + (side[p.from] && !side[p.to] ? p.capacity : 0), 0)).toBe(least);
    }
  });
});

describe('trees', () => {
  it('match their codes one to one, n^(n−2) of them', () => {
    const seen = new Set<string>();
    for (let k = 0; k < 6 ** 4; k++) {
      const code = [k % 6, Math.floor(k / 6) % 6, Math.floor(k / 36) % 6, Math.floor(k / 216)];
      const tree = treeFromCode(code);
      expect(components(tree).count).toBe(1);
      expect(pruferCode(tree).code).toEqual(code);
      seen.add([...tree.edges].map(String).sort().join('|'));
    }
    expect(seen.size).toBe(1296);
  });
  it('are counted by Kirchhoff’s determinant, whichever row is crossed out', () => {
    expect(countSpanningTrees(P.complete(8).graph)).toBe(BigInt(8 ** 6));
    expect(countSpanningTrees(P.petersen().graph)).toBe(BigInt(2000));
    expect(countSpanningTrees(P.bipartite(3, 4).graph)).toBe(BigInt(3 ** 3 * 4 ** 2));
    expect(countSpanningTrees(P.hypercube(3).graph)).toBe(BigInt(384));
    for (const g of samples(60, 6, 7, 10)) {
      const n = BigInt(listSpanningTrees(g, 1e6).length);
      for (let r = 0; r < g.n; r++) expect(countSpanningTrees(g, r)).toBe(n);
    }
  });
  it('drawn by Wilson’s walks are all equally likely', () => {
    const g = P.wheel(5).graph;
    const adj = neighbours(g);
    const rand = makeRandom(2);
    const tally = new Map<string, number>();
    const trees = Number(countSpanningTrees(g));
    for (let k = 0; k < 200 * trees; k++) {
      const key = wilson(adj, 0, rand).map(([a, b]) => (a < b ? `${a}${b}` : `${b}${a}`)).sort().join();
      tally.set(key, (tally.get(key) ?? 0) + 1);
    }
    expect(tally.size).toBe(trees);
    const chi2 = [...tally.values()].reduce((s, c) => s + (c - 200) ** 2 / 200, 0);
    expect(chi2).toBeLessThan(trees - 1 + 4 * Math.sqrt(2 * trees));
    expect(wayThrough(neighbours(P.path(6).graph), 1, 4)).toEqual([1, 2, 3, 4]);
  });
});

describe('routes', () => {
  const seven: Link[] = [[0, 2], [0, 2], [1, 2], [1, 2], [0, 3], [1, 3], [2, 3]];
  it('cannot cross every bridge of Königsberg once, but could with two bridges gone', () => {
    expect(linkDegrees(4, seven)).toEqual([3, 3, 5, 3]);
    expect(eulerWalk(4, seven)).toBeNull();
    const today: Link[] = [[0, 2], [1, 2], [0, 3], [1, 3], [2, 3]];
    expect(linkDegrees(4, today)).toEqual([2, 2, 3, 3]);
    expect(eulerWalk(4, today)!.links).toHaveLength(5);
  });
  it('walks every link once exactly when at most two places are odd', () => {
    for (const g of samples(150, 10, 7, 9)) {
      const odd = degrees(g).filter((d) => d % 2).length;
      const busy = degrees(g).filter((d) => d).length;
      const whole = components(g).count === g.n - busy + (busy ? 1 : 0);
      const walk = eulerWalk(g.n, g.edges);
      expect(walk !== null).toBe(odd <= 2 && whole);
      if (!walk) continue;
      expect([...walk.links].sort((a, b) => a - b)).toEqual(g.edges.map((_, i) => i));
      walk.links.forEach((k, i) => expect([...g.edges[k]].sort()).toEqual([walk.places[i], walk.places[i + 1]].sort()));
    }
  });
  it('finds cheapest routes as Floyd and Warshall do', () => {
    const rand = makeRandom(7);
    for (const g of samples(40, 11, 12, 24)) {
      const cost = g.edges.map(() => Math.floor(rand() * 20));
      const D = Array.from({ length: g.n }, (_, i) => Array.from({ length: g.n }, (_, j) => (i === j ? 0 : Infinity)));
      g.edges.forEach(([a, b], k) => (D[a][b] = D[b][a] = Math.min(D[a][b], cost[k])));
      for (let k = 0; k < g.n; k++) for (let i = 0; i < g.n; i++) for (let j = 0; j < g.n; j++) D[i][j] = Math.min(D[i][j], D[i][k] + D[k][j]);
      const found = cheapest(roadMap(g.n, g.edges), cost, 0);
      expect([...found.cost]).toEqual(D[0]);
      for (let v = 0; v < g.n; v++) {
        const route = routeTo(g.edges, found, v);
        if (route) expect(route.reduce((s, k) => s + cost[k], 0)).toBe(D[0][v]);
        else expect(D[0][v]).toBe(Infinity);
      }
    }
  });
  it('repeats just enough streets to make every corner even', () => {
    for (const g of samples(60, 13, 8, 14)) {
      const plan = inspection(g.n, g.edges, g.edges.map((_, i) => 1 + (i % 3)));
      if (!plan) continue;
      const walked = [...g.edges, ...plan.twice.map((k) => g.edges[k])];
      expect(linkDegrees(g.n, walked).every((d) => d % 2 === 0)).toBe(true);
      expect(eulerWalk(g.n, walked)).not.toBeNull();
      // No street needs a third walk.
      expect(new Set(plan.twice).size).toBe(plan.twice.length);
    }
    // The least set of edges that evens out a 3 × 3 grid of corners has 4 edges.
    expect(inspection(9, P.grid(3, 3).graph.edges, new Array(12).fill(1))!.extra).toBe(4);
  });
});

describe('tours', () => {
  it('bound, best and found tours come in the right order', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const rand = makeRandom(seed);
      const pts = Array.from({ length: 5 + (seed % 6) }, (): Pt => [rand(), rand()]);
      const best = tourLength(pts, shortestTour(pts));
      expect([...shortestTour(pts)].sort((a, b) => a - b)).toEqual([...pts.keys()]);
      const found = localSearch(pts, rand);
      expect([...found].sort((a, b) => a - b)).toEqual([...pts.keys()]);
      expect(tourLength(pts, found)).toBeGreaterThanOrEqual(best - 1e-9);
      expect(tourLength(pts, found)).toBeLessThan(1.02 * best);
      const { bound } = lowerBound(pts);
      expect(bound).toBeLessThanOrEqual(best + 1e-9);
      expect(bound).toBeGreaterThan(0.9 * best);
    }
  });
  it('each improvement shortens the tour', () => {
    const rand = makeRandom(3);
    const pts = Array.from({ length: 40 }, (): Pt => [rand(), rand()]);
    let tour = [...pts.keys()];
    for (let next = improveOnce(pts, tour); next; next = improveOnce(pts, tour)) {
      expect(tourLength(pts, next)).toBeLessThan(tourLength(pts, tour));
      expect(new Set(next).size).toBe(40);
      tour = next;
    }
    expect(tourLength(pts, tour)).toBeLessThan(tourLength(pts, nearestNeighbour(pts)) * 1.05);
  });
  it('knights tour boards that have a tour, and not those that do not', () => {
    const full = completePath(knightMoves(8, 8), [0]);
    expect(typeof full === 'object' && new Set(full.path).size).toBe(64);
    const closed = completePath(knightMoves(6, 6), [0], { closed: true });
    expect(typeof closed).toBe('object');
    expect(completePath(knightMoves(4, 4), [0])).toBe('none');
    // On five by five, tours start only from squares of the commoner colour.
    expect(completePath(knightMoves(5, 5), [1], { limit: 3e6 })).toBe('none');
    expect(typeof completePath(knightMoves(5, 5), [0])).toBe('object');
  });
  it('Hamilton: the dodecahedron has a round trip, the Petersen graph has none', () => {
    expect(typeof hamiltonCycle(P.dodecahedron().graph)).toBe('object');
    expect(hamiltonCycle(P.petersen().graph)).toBe('none');
    expect(typeof completePath(neighbours(P.petersen().graph), [0])).toBe('object');
    expect(hamiltonCycle(P.bipartite(3, 4).graph)).toBe('none');
  });
});

describe('pairings', () => {
  const brute = (edges: readonly (readonly number[])[]): number => {
    if (!edges.length) return 0;
    const [[a, b], ...rest] = edges;
    return Math.max(brute(rest), 1 + brute(rest.filter((e) => !e.includes(a) && !e.includes(b))));
  };
  it('are as large as they can be, with a reason when some stay single', () => {
    for (const g of [...samples(150, 14, 9, 13), P.petersen().graph, P.cycle(7).graph, P.star(6).graph]) {
      const { mate, size } = maxMatching(g);
      expect(size).toBe(brute(g.edges));
      mate.forEach((m, v) => m >= 0 && expect(mate[m] === v && g.edges.some((e) => e.includes(v) && e.includes(m))).toBe(true));
      const why = berge(g);
      expect(why.short).toBe(g.n - 2 * size);
    }
  });
  it('between two sides, someone is left out exactly when a group knows too few', () => {
    const rand = makeRandom(4);
    for (let k = 0; k < 200; k++) {
      const [a, b] = [1 + Math.floor(rand() * 6), 1 + Math.floor(rand() * 6)];
      const knows = Array.from({ length: a }, () => [...Array(b).keys()].filter(() => rand() < 0.35));
      const { size, stuck } = matchSides(knows, b);
      expect(size).toBe(brute(knows.flatMap((l, i) => l.map((j) => [i, a + j]))));
      expect(stuck === null).toBe(size === a);
      if (stuck) {
        expect(new Set(stuck.left.flatMap((v) => knows[v]))).toEqual(new Set(stuck.right));
        expect(stuck.left.length).toBeGreaterThan(stuck.right.length);
      }
    }
  });
  it('dominoes: the chessboard has 12,988,816 coverings, and none with opposite corners gone', () => {
    expect(countTilings(8, new Array(64).fill(true))).toBe(BigInt(12988816));
    for (const [w, h] of [[8, 8], [2, 7], [5, 6], [3, 3], [6, 4]]) expect(kasteleyn(w, h)).toBe(countTilings(w, new Array(w * h).fill(true)));
    const cut = new Array(64).fill(true);
    cut[0] = cut[63] = false;
    expect(countTilings(8, cut)).toBe(BigInt(0));
    cut[63] = true;
    cut[7] = false;
    expect(countTilings(8, cut) > BigInt(0)).toBe(true);
  });
});

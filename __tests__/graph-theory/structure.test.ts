import { describe, expect, it } from 'vitest';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { bits, degrees, makeGraph, neighbours, withoutEdge, type Graph } from '@/lib/graph-theory/graph';
import { chromatic, chromaticPolynomial, clashes, coloursUsed, colourWith, countFinishes, evaluate, greedy, sudokuGraph } from '@/lib/graph-theory/coloring';
import { completeGenus, fewestHandles, genus, heawood, sevenCountries, sevenOnTorus, sevenRound, torusCrossings } from '@/lib/graph-theory/surfaces';
import { isomorphism, pairsTellApart, refine, sameTally, symmetries } from '@/lib/graph-theory/same';
import { contract, findMinor, pursuit, territory, treeOfBags, treewidth } from '@/lib/graph-theory/minors';
import { ForceLayout } from '@/lib/graph-theory/layout';
import { isPlanar } from '@/lib/graph-theory/planarity';
import * as P from '@/lib/graph-theory/presets';

const random = (n: number, m: number, rand: () => number) => makeGraph(n, Array.from({ length: m }, () => [Math.floor(rand() * n), Math.floor(rand() * n)]));
const samples = (count: number, seed: number, n: number, m: number): Graph[] => {
  const rand = makeRandom(seed);
  return Array.from({ length: count }, () => random(2 + Math.floor(rand() * (n - 1)), 1 + Math.floor(rand() * m), rand));
};
const rename = (g: Graph, rand: () => number) => {
  const to = [...Array(g.n).keys()];
  for (let i = g.n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [to[i], to[j]] = [to[j], to[i]];
  }
  return makeGraph(g.n, g.edges.map(([a, b]) => [to[a], to[b]]));
};

describe('colouring', () => {
  it('is exact: the chromatic number is the first k at which the polynomial is not zero', () => {
    for (const g of [...samples(60, 1, 8, 18), P.petersen().graph, P.moserSpindle().graph, P.cycle(7).graph]) {
      const { low, high, colour } = chromatic(g);
      expect(low).toBe(high);
      expect(clashes(g, colour)).toEqual([]);
      expect(coloursUsed(colour)).toBe(high);
      const poly = chromaticPolynomial(g);
      expect(evaluate(poly, high)).toBeGreaterThan(0);
      expect(evaluate(poly, high - 1)).toBe(0);
    }
  });
  it('the Grötzsch graph has no triangle and needs four colours; one more step needs five', () => {
    const g = P.grotzsch();
    expect([g.graph.n, g.graph.edges.length]).toEqual([11, 20]);
    expect(chromatic(g.graph)).toMatchObject({ low: 4, high: 4 });
    expect(chromatic(g.graph).clique).toHaveLength(2);
    expect(chromatic(P.mycielski(g).graph)).toMatchObject({ low: 5, high: 5 });
  });
  it('the polynomial obeys deletion and contraction, and the known formulas', () => {
    for (const g of samples(30, 5, 7, 12)) {
      if (!g.edges.length) continue;
      const [a, b] = g.edges[0];
      const p = chromaticPolynomial(g);
      const q = chromaticPolynomial(withoutEdge(g, 0));
      const r = chromaticPolynomial(contract(g, a, b));
      for (let k = 0; k <= 6; k++) expect(evaluate(p, k)).toBe(evaluate(q, k) - evaluate(r, k));
    }
    expect(evaluate(chromaticPolynomial(P.petersen().graph), 3)).toBe(120);
    expect(evaluate(chromaticPolynomial(P.cycle(6).graph), 4)).toBe(3 ** 6 + 3);
    expect(evaluate(chromaticPolynomial(P.path(9).graph), 3)).toBe(3 * 2 ** 8);
  });
  it('greedy can use half as many colours as vertices where two are enough', () => {
    const crown = makeGraph(12, Array.from({ length: 36 }, (_, k) => [Math.floor(k / 6), 6 + (k % 6)]).filter(([a, b]) => b - a !== 6));
    expect(coloursUsed(greedy(crown, [0, 6, 1, 7, 2, 8, 3, 9, 4, 10, 5, 11]))).toBe(6);
    expect(coloursUsed(greedy(crown, [...Array(12).keys()]))).toBe(2);
  });
  it('sudoku is a colouring with nine colours', () => {
    const adj = sudokuGraph();
    expect(adj.reduce((s, l) => s + l.length, 0) / 2).toBe(810);
    const puzzle = '530070000600195000098000060800060003400803001700020006060000280000419005000080079';
    const fixed = [...puzzle].map((c) => Number(c) - 1);
    const done = colourWith(adj, 9, fixed);
    expect(typeof done === 'object' && done.colour.map((c) => c + 1).join('')).toBe('534678912672195348198342567859761423426853791713924856961537284287419635345286179');
    expect(countFinishes(adj, 9, fixed)).toBe(1);
    expect(countFinishes(adj, 9, fixed.map((c, i) => (i < 40 ? -1 : c)), 5)).toBe(5);
    expect(colourWith(adj, 9, fixed.map((c, i) => (i === 2 ? 4 : c)))).toBe('none');
  });
});

describe('surfaces', () => {
  it('draws seven mutual neighbours on a torus with no crossing', () => {
    const { at, edges } = sevenOnTorus();
    expect(new Set(edges.map((e) => [e.a, e.b].sort().join())).size).toBe(21);
    expect(torusCrossings(at, edges)).toEqual([]);
    // Going straight across instead crosses.
    expect(torusCrossings(at, edges.map((e) => ({ ...e, turns: [0, 0] as const }))).length).toBeGreaterThan(5);
    const seen = new Set<string>();
    const N = 210;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const c = sevenCountries(i / N, j / N);
      for (const d of [sevenCountries(((i + 1) % N) / N, j / N), sevenCountries(i / N, ((j + 1) % N) / N)]) if (c !== d) seen.add([c, d].sort().join());
    }
    expect(seen.size).toBe(21);
  });
  it('counts crossings of lines that wind round', () => {
    // A (1, 0) loop meets a (p, q) loop q times.
    const at = [[0.1, 0.5], [0.3, 0.123]] as const;
    for (const [p, q] of [[0, 1], [2, 3], [5, 2]]) expect(torusCrossings(at, [{ a: 0, b: 0, turns: [1, 0] }, { a: 1, b: 1, turns: [p, q] }])).toHaveLength(q);
  });
  it('finds the handles that complete graphs need', () => {
    const rand = makeRandom(3);
    for (const n of [4, 5, 6]) expect(fewestHandles(P.complete(n).graph, rand).genus).toBe(completeGenus(n));
    expect(completeGenus(7)).toBe(1);
    expect(genus(sevenRound()).genus).toBe(1);
    expect(genus(sevenRound()).faces.map((f) => f.length)).toEqual(new Array(14).fill(3));
    expect(fewestHandles(P.bipartite(3, 3).graph, rand).genus).toBe(1);
    expect(fewestHandles(P.hypercube(3).graph, rand).genus).toBe(0);
    expect([0, 1, 2, 3].map(heawood)).toEqual([4, 7, 8, 9]);
    expect(genus(neighbours(P.path(4).graph))).toMatchObject({ genus: 0 });
    expect(genus([[], [2], [1]]).genus).toBe(0);
  });
});

describe('sameness', () => {
  const rooks = P.circulant(1, []).graph && makeGraph(16, Array.from({ length: 256 }, (_, k) => [Math.floor(k / 16), k % 16]).filter(([a, b]) => a < b && (a >> 2 === b >> 2 || (a & 3) === (b & 3))));
  const shrikhande = makeGraph(16, Array.from({ length: 256 }, (_, k) => [Math.floor(k / 16), k % 16]).filter(([a, b]) => {
    const d = [((a >> 2) - (b >> 2) + 4) % 4, ((a & 3) - (b & 3) + 4) % 4].join('');
    return ['01', '03', '10', '30', '11', '33'].includes(d);
  }));
  it('finds a renaming exactly when there is one', () => {
    const rand = makeRandom(6);
    for (const g of samples(60, 7, 9, 16)) {
      const h = rename(g, rand);
      const map = isomorphism(g, h)!;
      expect(new Set(map).size).toBe(g.n);
      for (const [a, b] of g.edges) expect(h.edges.some((e) => e.includes(map[a]) && e.includes(map[b]))).toBe(true);
    }
    const two = makeGraph(6, [[0, 1], [1, 2], [0, 2], [3, 4], [4, 5], [3, 5]]);
    expect(isomorphism(P.cycle(6).graph, two)).toBeNull();
    const last = refine([P.cycle(6).graph, two]).at(-1)!;
    expect(sameTally(last[0], last[1])).toBe(true);
    expect(pairsTellApart(P.cycle(6).graph, two)).toBe(true);
  });
  it('two strongly regular graphs fool even the test on pairs', () => {
    expect([new Set(degrees(rooks)), new Set(degrees(shrikhande))]).toEqual([new Set([6]), new Set([6])]);
    expect(pairsTellApart(rooks, shrikhande)).toBe(false);
    expect(isomorphism(rooks, shrikhande)).toBeNull();
  });
  it.each([
    ['Petersen', P.petersen().graph, 120],
    ['cube', P.hypercube(3).graph, 48],
    ['K5', P.complete(5).graph, 120],
    ['K3,3', P.bipartite(3, 3).graph, 72],
    ['heptagon', P.cycle(7).graph, 14],
    ['icosahedron', P.icosahedron().graph, 120],
    ['Heawood', P.lcf([5, -5], 7).graph, 336],
    ['path', P.path(5).graph, 2],
    ['Frucht, with no symmetry', P.lcf([-5, -2, -4, 2, 5, -2, 2, 5, -2, -5, 4, 2], 1).graph, 1],
  ])('%s has the right number of symmetries', (_n, g, order) => {
    const s = symmetries(g);
    expect(s.order).toBe(BigInt(order));
    for (const map of s.generators) for (const [a, b] of g.edges) expect(g.edges.some((e) => e.includes(map[a]) && e.includes(map[b]))).toBe(true);
  });
});

describe('minors and width', () => {
  it('Wagner: a graph is planar exactly when neither K5 nor K3,3 is a minor', () => {
    let not = 0;
    for (const g of [...samples(40, 21, 8, 44), P.petersen().graph]) {
      const has = findMinor(g, P.complete(5).graph) ?? findMinor(g, P.bipartite(3, 3).graph);
      expect(has === null).toBe(isPlanar(g));
      if (has) not++;
    }
    expect(not).toBeGreaterThan(4);
    const sets = findMinor(P.petersen().graph, P.complete(5).graph)!;
    expect(new Set(sets.flat()).size).toBe(sets.flat().length);
    expect(findMinor(P.petersen().graph, P.complete(6).graph)).toBeNull();
  });
  it('treewidth: known values, and bags that really are a decomposition of that width', () => {
    const width = (g: Graph) => treewidth(g).width;
    expect([P.path(8), P.cycle(8), P.complete(6), P.grid(3, 3), P.grid(4, 4), P.petersen(), P.bipartite(3, 5), P.hypercube(3)].map((d) => width(d.graph))).toEqual([1, 2, 5, 3, 4, 4, 3, 3]);
    for (const g of samples(60, 8, 10, 18)) {
      const t = treewidth(g);
      const { bags, links } = treeOfBags(g, t.order);
      expect(Math.max(...bags.map((b) => b.length)) - 1).toBe(t.width);
      expect(links).toHaveLength(bags.length - 1);
      for (const [a, b] of g.edges) expect(bags.some((s) => s.includes(a) && s.includes(b))).toBe(true);
      const tree = makeGraph(bags.length, links);
      for (let v = 0; v < g.n; v++) {
        const holds = bags.flatMap((b, i) => (b.includes(v) ? [i] : []));
        expect(holds.length).toBeGreaterThan(0);
        // The bags that hold a vertex are connected: a tree on k bags has k − 1 links inside.
        expect(tree.edges.filter(([a, b]) => holds.includes(a) && holds.includes(b))).toHaveLength(holds.length - 1);
      }
      expect(t.width <= 1).toBe(findMinor(g, P.complete(3).graph) === null);
    }
  });
  it('the robber escapes for ever exactly when the cops do not outnumber the treewidth', () => {
    for (const g of [P.path(6).graph, P.cycle(6).graph, P.grid(3, 3).graph, P.complete(5).graph, P.petersen().graph, ...samples(12, 17, 8, 14)]) {
      const w = treewidth(g).width;
      const all = (1 << g.n) - 1;
      for (let cops = 1; cops <= Math.min(5, g.n); cops++) {
        const game = pursuit(g, cops);
        let free = false;
        const adj = neighbours(g).map((l) => l.reduce((s, v) => s | (1 << v), 0));
        for (let v = 0; v < g.n; v++) free ||= game.safe(0, territory(adj, v, 0));
        expect(free).toBe(cops <= w);
      }
      expect(bits(all)).toBe(g.n);
    }
  });
});

describe('layout with landmarks', () => {
  it('unfolds a crumpled sheet from any start', () => {
    const s = 24;
    const edges = Array.from({ length: s * s }, (_, i): [number, number][] => [...(i % s < s - 1 ? [[i, i + 1] as [number, number]] : []), ...(i + s < s * s ? [[i, i + s] as [number, number]] : [])]).flat();
    for (const seed of [1, 2, 3]) {
      const l = new ForceLayout(s * s, edges, makeRandom(seed), undefined, 24);
      for (let k = 0; k < 200; k++) l.step();
      const pairs = Array.from({ length: s * s }, (_, v) => [Math.hypot(v % s, Math.floor(v / s)), Math.hypot(l.x[v] - l.x[0], l.y[v] - l.y[0])]);
      const m = [0, 1].map((k) => pairs.reduce((q, p) => q + p[k], 0) / pairs.length);
      const c = (a: number, b: number) => pairs.reduce((q, p) => q + (p[a] - m[a]) * (p[b] - m[b]), 0);
      expect(c(0, 1) / Math.sqrt(c(0, 0) * c(1, 1))).toBeGreaterThan(0.97);
    }
  });
  it('stays finite with pieces, single vertices and one vertex', () => {
    for (const [n, e] of [[1, []], [6, [[0, 1], [2, 3]]], [40, []]] as [number, [number, number][]][]) {
      const l = new ForceLayout(n, e, makeRandom(2), undefined, 24);
      for (let k = 0; k < 80; k++) l.step();
      expect([...l.x, ...l.y].every(Number.isFinite)).toBe(true);
    }
  });
});

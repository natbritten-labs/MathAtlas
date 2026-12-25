import { describe, expect, it } from 'vitest';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { components, degrees, diameter, girth, makeGraph, type Graph, type Pt } from '@/lib/graph-theory/graph';
import { coins, crossings, facesOfDrawing, flatDrawing, isPlanar, kuratowski, randomPlanar } from '@/lib/graph-theory/planarity';
import * as P from '@/lib/graph-theory/presets';

const random = (n: number, m: number, rand: () => number) => makeGraph(n, Array.from({ length: m }, () => [Math.floor(rand() * n), Math.floor(rand() * n)]));

/** Smooths out vertices of degree two, leaving the graph that a subdivision came from. */
function smooth(g: Graph, edges: number[]): Graph {
  let list = edges.map((i) => [...g.edges[i]]);
  for (;;) {
    const d = degrees({ n: g.n, edges: list as never });
    const v = d.indexOf(2);
    if (v < 0) break;
    const [e, f] = list.filter((x) => x.includes(v));
    list = [...list.filter((x) => !x.includes(v)), [e.find((w) => w !== v)!, f.find((w) => w !== v)!]];
  }
  const names = [...new Set(list.flat())];
  return makeGraph(names.length, list.map((e) => e.map((v) => names.indexOf(v))));
}

describe('famous graphs', () => {
  it.each([
    ['Petersen', P.petersen(), 10, 15, 3, 5, 2, false],
    ['dodecahedron', P.dodecahedron(), 20, 30, 3, 5, 5, true],
    ['icosahedron', P.icosahedron(), 12, 30, 5, 3, 3, true],
    ['octahedron', P.octahedron(), 6, 12, 4, 3, 2, true],
    ['cube', P.hypercube(3), 8, 12, 3, 4, 3, true],
    ['tesseract', P.hypercube(4), 16, 32, 4, 4, 4, false],
    ['Heawood', P.lcf([5, -5], 7), 14, 21, 3, 6, 3, false],
    ['K5', P.complete(5), 5, 10, 4, 3, 1, false],
    ['K3,3', P.bipartite(3, 3), 6, 9, 3, 4, 2, false],
  ] as const)('%s has the right size, degree, girth, diameter and planarity', (_n, { graph, at }, n, m, d, gi, di, planar) => {
    expect([graph.n, graph.edges.length, at.length]).toEqual([n, m, n]);
    expect(new Set(degrees(graph))).toEqual(new Set([d]));
    expect(girth(graph)).toBe(gi);
    expect(diameter(graph)).toBe(di);
    expect(isPlanar(graph)).toBe(planar);
  });
  it('draws the flat ones without crossings', () => {
    for (const d of [P.dodecahedron(), P.icosahedron(), P.octahedron(), P.hypercube(3), P.wheel(8), P.grid(5, 4), P.moserSpindle()]) expect(crossings(d.graph, d.at)).toEqual([]);
  });
});

describe('planarity', () => {
  it('agrees with a drawing or a Kuratowski subgraph on random graphs', () => {
    const rand = makeRandom(5);
    let flat = 0;
    for (let k = 0; k < 160; k++) {
      const n = 5 + Math.floor(rand() * 8);
      const g = random(n, Math.floor(n * (1 + 2 * rand())), rand);
      const culprit = kuratowski(g);
      if (culprit) {
        const core = smooth(g, culprit.edges);
        expect([core.n, core.edges.length]).toEqual(culprit.kind === 'K5' ? [5, 10] : [6, 9]);
        if (culprit.kind === 'K3,3') expect(girth(core)).toBe(4);
      } else {
        flat++;
        expect(crossings(g, flatDrawing(g)!)).toEqual([]);
      }
    }
    expect(flat).toBeGreaterThan(30);
    expect(flat).toBeLessThan(140);
  });
  it('untangles random planar graphs with room between the vertices, and Euler’s formula holds', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const n = 6 + (seed % 15);
      const g = randomPlanar(n, Math.round(1.8 * n), makeRandom(seed));
      const at = flatDrawing(g)!;
      expect(crossings(g, at)).toEqual([]);
      const faces = facesOfDrawing(g, at);
      expect(faces.filter((f) => f.outer)).toHaveLength(1);
      expect(g.n - g.edges.length + faces.length).toBe(2);
      expect(faces.reduce((s, f) => s + f.walk.length, 0)).toBe(2 * g.edges.length);
      let near = Infinity;
      for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) near = Math.min(near, Math.hypot(at[i][0] - at[j][0], at[i][1] - at[j][1]));
      expect(near).toBeGreaterThan(0.05);
    }
  });
  it('copes with the smallest graphs, trees and separate pieces', () => {
    for (let n = 0; n < 5; n++) expect(isPlanar(P.complete(n).graph)).toBe(true);
    expect(flatDrawing(makeGraph(0, []))).toEqual([]);
    const forest = makeGraph(9, [[0, 1], [1, 2], [1, 3], [4, 5], [6, 7]]);
    expect(crossings(forest, flatDrawing(forest)!)).toEqual([]);
    expect(components(forest).count).toBe(4);
  });
});

describe('coins', () => {
  it('touch exactly along the edges and never overlap', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const g = randomPlanar(5 + seed, Math.round(2.1 * (5 + seed)), makeRandom(seed));
      const c = coins(g)!;
      const gap = (i: number, j: number) => Math.hypot(c.at[i][0] - c.at[j][0], c.at[i][1] - c.at[j][1]) - c.r[i] - c.r[j];
      for (const [a, b] of g.edges) expect(Math.abs(gap(a, b))).toBeLessThan(1e-6);
      for (let i = 0; i < c.at.length; i++) for (let j = 0; j < i; j++) expect(gap(i, j)).toBeGreaterThan(-1e-6);
    }
    expect(coins(P.complete(5).graph)).toBeNull();
  });
});

describe('crossings', () => {
  it('counts a proper crossing, a touch and an overlap, but not a shared end', () => {
    const g = makeGraph(4, [[0, 1], [2, 3]]);
    const at = (...p: Pt[]) => p;
    expect(crossings(g, at([-1, 0], [1, 0], [0, -1], [0, 1]))).toHaveLength(1);
    expect(crossings(g, at([-1, 0], [1, 0], [0, 0], [0, 1]))).toHaveLength(1);
    expect(crossings(g, at([-1, 0], [1, 0], [0, 0.1], [0, 1]))).toHaveLength(0);
    expect(crossings(P.path(3).graph, at([0, 0], [1, 0], [0.5, 0]))).toHaveLength(1);
  });
});

import { describe, expect, it } from 'vitest';
import { honeycomb, randomSheet } from '@/components/GraphTheory/Planar/TouchingCoins';
import { regions, spanning } from '@/components/GraphTheory/Planar/EulerFormulaDemo';
import { chance, lineUp } from '@/components/GraphTheory/Planar/KuratowskiTheorem';
import { tangle } from '@/components/GraphTheory/Planar/PlanarityTester';
import { canDrawing, crossDrawing, hillNumber, zarankiewicz } from '@/lib/graph-theory/crossing';
import { components, makeGraph, type Graph } from '@/lib/graph-theory/graph';
import { intoDisc, slide, type Coin } from '@/lib/graph-theory/packing';
import { coins, crossings, faceOutside, facesOfDrawing, flatDrawing, isPlanar, kuratowski, randomPlanar } from '@/lib/graph-theory/planarity';
import * as P from '@/lib/graph-theory/presets';
import { makeRandom } from '@/lib/quantum-mechanics/random';

describe('few crossings', () => {
  it('draws complete graphs on a can with Hill’s number of crossings', () => {
    for (let n = 4; n <= 16; n++) {
      const can = canDrawing(n);
      expect(can.edges).toHaveLength((n * (n - 1)) / 2);
      expect(can.meet).toHaveLength(hillNumber(n));
    }
    expect([5, 6, 7, 8, 9, 10, 12].map(hillNumber)).toEqual([1, 3, 9, 18, 36, 60, 150]);
  });
  it('draws houses and wells with Zarankiewicz’s number', () => {
    for (let a = 2; a <= 9; a++) for (let b = 2; b <= 9; b++) {
      const d = crossDrawing(a, b);
      expect(crossings(d.graph, d.at)).toHaveLength(zarankiewicz(a, b));
    }
  });
});

describe('coins in a disc', () => {
  const check = (g: Graph, list: readonly Coin[], slack: number) => {
    const real = list.filter((c) => c.r > 0);
    for (const [a, b] of g.edges) expect(Math.abs(Math.hypot(list[a].x - list[b].x, list[a].y - list[b].y) - list[a].r - list[b].r)).toBeLessThan(slack);
    for (const c of real) expect(Math.hypot(c.x, c.y) + c.r).toBeLessThan(1 + slack);
    real.forEach((c, i) => real.slice(0, i).forEach((d) => expect(Math.hypot(c.x - d.x, c.y - d.y) - c.r - d.r).toBeGreaterThan(-slack)));
  };
  it('touch along the edges, stay inside, and go on doing so when pushed', () => {
    for (const g of [honeycomb(60).graph, randomSheet(50, 3).graph, P.icosahedron().graph, P.dodecahedron().graph, P.grid(6, 5).graph]) {
      const list = intoDisc(coins(g)!);
      check(g, list, 1e-5);
      check(g, slide(list, [0.2, -0.1], [-0.3, 0.4]), 1e-5);
    }
  });
  it('comes back when pushed there and back', () => {
    const list = intoDisc(coins(P.icosahedron().graph)!);
    const back = slide(slide(list, [0.1, 0.2], [0.5, -0.3]), [0.5, -0.3], [0.1, 0.2]);
    list.forEach((c, i) => expect(Math.hypot(c.x - back[i].x, c.y - back[i].y) + Math.abs(c.r - back[i].r)).toBeLessThan(1e-9));
  });
});

describe('faces', () => {
  it('can each be put outside, and there are as many as before', () => {
    for (const d of [P.dodecahedron(), P.icosahedron(), P.hypercube(3), P.grid(5, 4)]) {
      const walks = facesOfDrawing(d.graph, d.at).map((f) => f.walk);
      walks.forEach((_, f) => {
        const at = faceOutside(d.graph, walks, f);
        if (!at) return expect(d.graph.n).toBe(20);
        expect(crossings(d.graph, at)).toEqual([]);
        expect(regions(d.graph, at).count).toBe(walks.length);
      });
    }
  });
  it('satisfies the formula, with one more for each further piece', () => {
    for (let seed = 1; seed < 20; seed++) {
      const g = randomPlanar(12, 18, makeRandom(seed));
      const less = makeGraph(12, g.edges.filter((_, i) => i % 3));
      const r = regions(less, flatDrawing(g)!);
      expect(less.n - less.edges.length + r.count).toBe(1 + r.pieces);
      expect(spanning(less).size).toBe(12 - components(less).count);
    }
  });
});

describe('tangles and culprits', () => {
  it('deals tangles that can be undone and are not undone already', () => {
    for (let n = 6; n <= 30; n += 4) for (let seed = 1; seed < 6; seed++) {
      const d = tangle(n, seed);
      expect(isPlanar(d.graph)).toBe(true);
      expect(crossings(d.graph, d.at).length).toBeGreaterThan(0);
    }
  });
  it('finds routes between the corners that meet nowhere else', () => {
    for (const g of [P.petersen().graph, P.hypercube(4).graph, P.lcf([5, -5], 7).graph, ...[1, 2, 3, 4, 5, 6].map((s) => chance(s).graph)]) {
      const found = kuratowski(g)!;
      const { ways, sides, at } = lineUp(g, found);
      expect(ways).toHaveLength(found.kind === 'K5' ? 10 : 9);
      const between = ways.flatMap((w) => w.slice(1, -1));
      expect(new Set(between).size).toBe(between.length);
      if (found.kind === 'K3,3') for (const w of ways) expect(sides[0].includes(w[0])).not.toBe(sides[0].includes(w[w.length - 1]));
      expect(new Set(at.map((p) => p.map((v) => v.toFixed(3)).join())).size).toBe(g.n);
    }
  });
});

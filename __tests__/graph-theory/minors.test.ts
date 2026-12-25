import { describe, expect, it } from 'vitest';
import { nextBag, plan } from '@/components/GraphTheory/Minors/CopsAndRobber';
import { shrink } from '@/components/GraphTheory/Minors/MakeAMinor';
import { lay, takeOut } from '@/components/GraphTheory/Minors/TreeOfBags';
import { bits, isConnected, withoutVertex } from '@/lib/graph-theory/graph';
import { findInside, findMinor, pursuit, treeOfBags, treewidth } from '@/lib/graph-theory/minors';
import * as P from '@/lib/graph-theory/presets';

describe('shrinking', () => {
  it('turns the Petersen graph into five vertices, all joined, by the hint', () => {
    const { graph, at } = P.petersen();
    const five = P.complete(5).graph;
    const sets = findMinor(graph, five)!;
    let s = { graph, at: at as readonly P.Drawn['at'][number][], from: at.map((_, i) => [i]) };
    for (;;) {
      const k = s.graph.edges.findIndex(([a, b]) => sets.some((t) => [...s.from[a], ...s.from[b]].every((v) => t.includes(v))));
      if (k < 0) break;
      s = shrink(s, k);
      expect(s.at).toHaveLength(s.graph.n);
      expect(s.from.flat().sort((a, b) => a - b)).toEqual(at.map((_, i) => i));
    }
    expect(findInside(s.graph, five)).not.toBeNull();
  });
  it('answers as the text says for every beginning and goal', () => {
    const goals = [P.complete(4), P.complete(5), P.bipartite(3, 3)].map((d) => d.graph);
    const can = (d: P.Drawn['graph']) => goals.map((h) => !!findMinor(d, h));
    expect(can(P.petersen().graph)).toEqual([true, true, true]);
    expect(can(P.hypercube(3).graph)).toEqual([true, false, false]);
    expect(can(P.petersenLike(5, 1).graph)).toEqual([true, false, false]);
    expect(can(P.circulant(8, [1, 4]).graph)).toEqual([true, false, true]);
    expect(can(withoutVertex(P.icosahedron().graph, 0))).toEqual([true, false, false]);
  });
});

describe('cops and robber', () => {
  const NAMES = ['tree', 'ring', 'streets', 'cube', 'petersen'] as const;
  it('needs the numbers of cops that the text gives', () => expect(NAMES.map((n) => plan(n).width + 1)).toEqual([2, 3, 4, 4, 5]));
  it.each(NAMES)('the helper catches the best robber on %s with just enough cops', (name) => {
    const world = plan(name);
    const cops = world.width + 1;
    const game = pursuit(world.graph, cops);
    let [watched, area, aim] = [0, (1 << world.graph.n) - 1, 0];
    for (let move = 0; area; move++) {
      expect(move).toBeLessThan(80);
      if ((watched & world.bags[aim]) === world.bags[aim]) aim = nextBag(world, aim, area);
      const [off, on] = [watched & ~world.bags[aim], world.bags[aim] & ~watched];
      const next = watched ^ (1 << (31 - Math.clz32(off || on)));
      expect(bits(next)).toBeLessThanOrEqual(cops);
      const after = game.flee(area, watched, next).sort((a, b) => bits(b) - bits(a))[0] ?? 0;
      // The robber's ground never grows.
      expect(after & ~area).toBe(0);
      [watched, area] = [next, after];
    }
  });
});

describe('bags', () => {
  it('hold every edge, and the bags of a vertex hang together', () => {
    for (const d of [P.grid(4, 4), P.grid(7, 2), P.petersen(), P.hypercube(3)]) {
      const { width, order } = treewidth(d.graph);
      expect(Math.max(...takeOut(d.graph, order).sizes)).toBe(width);
      const { bags, links } = treeOfBags(d.graph, order);
      expect(Math.max(...bags.map((b) => b.length))).toBe(width + 1);
      expect(links).toHaveLength(bags.length - 1);
      for (const [a, b] of d.graph.edges) expect(bags.some((s) => s.includes(a) && s.includes(b))).toBe(true);
      for (let v = 0; v < d.graph.n; v++) {
        const own = bags.flatMap((s, i) => (s.includes(v) ? [i] : []));
        expect(isConnected({ n: own.length, edges: links.flatMap(([a, b]) => (own.includes(a) && own.includes(b) ? [[own.indexOf(a), own.indexOf(b)] as const] : [])) })).toBe(true);
      }
      expect(new Set(lay(bags.length, links).map(String)).size).toBe(bags.length);
    }
  });
});

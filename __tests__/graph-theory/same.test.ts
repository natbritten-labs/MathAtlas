import { describe, expect, it } from 'vitest';
import { PAIRS as MATCH, chancePair, difference } from '@/components/GraphTheory/Same/DragToMatch';
import { PAIRS, rook, shrikhande } from '@/components/GraphTheory/Same/SpreadingColours';
import { rigidShare } from '@/components/GraphTheory/Same/Symmetries';
import * as P from '@/lib/graph-theory/presets';
import { degrees, neighbours } from '@/lib/graph-theory/graph';
import { isomorphism, pairsTellApart, refine, sameTally, symmetries } from '@/lib/graph-theory/same';

describe('pairs to match by hand', () => {
  it('are the same or not as the lesson says, with a reason when not', () => {
    const same = Object.fromEntries(Object.entries(MATCH).map(([k, p]) => [k, !!isomorphism(p.make().first.graph, p.make().second.graph)]));
    expect(same).toEqual({ petersen: true, cube: true, prism: false, ladder: false });
    const why = (k: string) => difference(MATCH[k].make().first.graph, MATCH[k].make().second.graph);
    expect(why('prism')).toBe('One has 0 triangles and the other 2.');
    expect(why('ladder')).toMatch(/cycles with four edges/);
    for (let s = 1; s < 20; s++) {
      const p = chancePair(s);
      expect(isomorphism(p.first.graph, p.second.graph)).not.toBeNull();
    }
  });
});

describe('spreading colours', () => {
  it('tells the trees apart, and none of the other pairs', () => {
    const told = Object.fromEntries(Object.entries(PAIRS).map(([k, { a, b }]) => [k, !sameTally(...(refine([a.graph, b.graph]).at(-1) as [number[], number[]]))]));
    expect(told).toEqual({ trees: true, rings: false, carbon: false, sixteen: false });
    expect(Object.values(PAIRS).map(({ a, b }) => pairsTellApart(a.graph, b.graph))).toEqual([true, true, true, false]);
    for (const { a, b } of Object.values(PAIRS)) {
      expect(degrees(a.graph).sort()).toEqual(degrees(b.graph).sort());
      expect(isomorphism(a.graph, b.graph)).toBeNull();
      for (const d of [a, b]) expect(new Set(d.at.map(String)).size).toBe(d.graph.n);
    }
  });
  it('ends with two graphs in which any two vertices have two neighbours in common', () => {
    for (const g of [rook(), shrikhande()]) {
      const adj = neighbours(g);
      for (let a = 0; a < 16; a++) for (let b = 0; b < a; b++) expect(adj[a].filter((v) => adj[b].includes(v))).toHaveLength(2);
    }
  });
});

describe('symmetries', () => {
  it('are as many as is known', () => {
    const count = (d: P.Drawn, pins: number[] = []) => Number(symmetries(d.graph, pins).order);
    expect(count(P.petersen())).toBe(120);
    expect(count(P.petersen(), [0])).toBe(12);
    expect(count(P.hypercube(3))).toBe(48);
    expect(count(P.dodecahedron())).toBe(120);
    expect(count(P.bipartite(3, 3))).toBe(72);
    expect(count(P.lcf([-5, -2, -4, 2, 5, -2, 2, 5, -2, -5, 4, 2], 1))).toBe(1);
  });
  it('are rare in random graphs once these have a dozen vertices', () => {
    expect(rigidShare(5, 100)).toBe(0);
    expect(rigidShare(12, 100)).toBeGreaterThan(0.85);
  });
});

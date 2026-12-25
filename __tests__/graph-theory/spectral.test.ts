import { describe, expect, it } from 'vitest';
import { pull } from '@/components/GraphTheory/Spectral/DrawnByVibrations';
import { strike } from '@/components/GraphTheory/Spectral/HearTheGraph';
import { components, degrees, girth, makeGraph, withoutEdge } from '@/lib/graph-theory/graph';
import * as P from '@/lib/graph-theory/presets';
import { gnp } from '@/lib/graph-theory/random';
import { isomorphism } from '@/lib/graph-theory/same';
import { eigen, exactResistance, resistance } from '@/lib/graph-theory/spectral';
import { countSpanningTrees, laplacian, listSpanningTrees } from '@/lib/graph-theory/trees';
import { makeRandom } from '@/lib/quantum-mechanics/random';

const spectrum = (g: P.Drawn['graph']) => eigen(laplacian(g)).values;

describe('the spectrum lesson', () => {
  it('has soundalikes with the same notes that are not the same graph', () => {
    const [a, b] = P.soundalikes().map((d) => d.graph);
    spectrum(a).forEach((v, k) => expect(v).toBeCloseTo(spectrum(b)[k], 9));
    expect(isomorphism(a, b)).toBeNull();
    expect([girth(a), girth(b)]).toEqual([4, 3]);
  });

  it('finds no such pair of connected graphs with five vertices or fewer', () => {
    for (let n = 2; n <= 5; n++) {
      const pairs = P.complete(n).graph.edges;
      const seen = new Map<string, P.Drawn['graph']>();
      for (let m = 0; m < 1 << pairs.length; m++) {
        const g = makeGraph(n, pairs.filter((_, i) => (m >> i) & 1));
        if (components(g).count > 1) continue;
        const key = spectrum(g).map((v) => (Math.abs(v) < 1e-9 ? 0 : v).toFixed(5)).join();
        const old = seen.get(key);
        if (old) expect(isomorphism(old, g)).not.toBeNull();
        else seen.set(key, g);
      }
    }
  });

  it('has one silent note for each piece', () => {
    const rand = makeRandom(4);
    for (let k = 0; k < 40; k++) {
      const g = makeGraph(12, gnp(12, 0.13, rand));
      expect(spectrum(g).filter((v) => Math.abs(v) < 1e-8).length).toBe(components(g).count);
    }
  });

  it('strikes notes that stay within the range of a loudspeaker', () => {
    const s = strike(spectrum(P.hypercube(3).graph), new Array(8).fill(1));
    expect(Math.max(...Array.from(s, Math.abs))).toBeGreaterThan(0.2);
    expect(Math.max(...Array.from(s, Math.abs))).toBeLessThanOrEqual(1);
    expect(Math.max(...Array.from(strike([0, 0], [1, 1]), Math.abs))).toBe(0);
  });

  it('draws a regular football and a regular dodecahedron', () => {
    const ball = P.football();
    expect(ball.edges.length).toBe(90);
    expect(new Set(degrees(ball))).toEqual(new Set([3]));
    expect(girth(ball)).toBe(5);
    for (const [g, kinds] of [[ball, 2], [P.dodecahedron().graph, 1]] as const) {
      const { values, vectors } = eigen(laplacian(g));
      expect(values[1]).toBeCloseTo(values[3], 9);
      const at = vectors[0].map((_, v) => [vectors[1][v], vectors[2][v], vectors[3][v]]);
      const radii = at.map((p) => Math.hypot(...p));
      expect(Math.max(...radii) - Math.min(...radii)).toBeLessThan(1e-9);
      const lengths = new Set(g.edges.map(([a, b]) => Math.hypot(...at[a].map((x, i) => x - at[b][i])).toFixed(6)));
      expect(lengths.size).toBe(kinds);
      expect(pull(g, at)).toBeCloseTo(values[1] + values[2] + values[3], 9);
    }
  });

  it('gives resistances exactly, and they are shares of spanning trees', () => {
    const cube = P.hypercube(3).graph;
    expect([[0, 7], [0, 1], [0, 3]].map(([s, t]) => exactResistance(cube, s, t)!.join('/'))).toEqual(['5/6', '7/12', '3/4']);
    for (const g of [cube, P.wheel(6).graph, P.bipartite(3, 3).graph]) {
      const trees = listSpanningTrees(g, 2000);
      let sum = 0;
      g.edges.forEach(([a, b], k) => {
        const [p, q] = exactResistance(g, a, b)!.map(Number);
        expect(p / q).toBeCloseTo(resistance(g, a, b), 9);
        if (trees.length < 2000) expect(p / q).toBeCloseTo(trees.filter((t) => t.includes(k)).length / Number(countSpanningTrees(g)), 9);
        sum += p / q;
      });
      expect(sum).toBeCloseTo(g.n - 1, 9);
    }
  });

  it('never has a cut wire lower the resistance, and copes with pieces', () => {
    const rand = makeRandom(8);
    for (let i = 0; i < 30; i++) {
      const g = makeGraph(8, gnp(8, 0.4, rand));
      const r = resistance(g, 0, 1);
      g.edges.forEach((_, k) => expect(resistance(withoutEdge(g, k), 0, 1)).toBeGreaterThanOrEqual(r - 1e-9));
    }
    const two = makeGraph(5, [[0, 1], [1, 2], [3, 4]]);
    expect(exactResistance(two, 0, 3)).toBeNull();
    expect(exactResistance(two, 0, 2)!.join('/')).toBe('2/1');
  });

  it('takes twenty steps on average from a corner of the cube to the opposite one and back', () => {
    const rand = makeRandom(2);
    let steps = 0;
    for (let k = 0; k < 20000; k++) for (const goal of [7, 0]) for (let v = 7 - goal; v !== goal; steps++) v ^= 1 << Math.floor(3 * rand());
    expect(Math.abs(steps / 20000 - 20)).toBeLessThan(0.4);
  });
});

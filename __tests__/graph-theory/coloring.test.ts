import { describe, expect, it } from 'vitest';
import { byChance, queens } from '@/components/GraphTheory/Coloring/ChromaticNumberExplorer';
import { firstColourings, merge } from '@/components/GraphTheory/Coloring/CountingColorings';
import { busiest, crown, overlaps, programme } from '@/components/GraphTheory/Coloring/GreedyColoringDemo';
import { dig } from '@/components/GraphTheory/Coloring/SudokuGraph';
import { chromatic, chromaticPolynomial, clashes, coloursUsed, countFinishes, evaluate, greedy, sudokuGraph } from '@/lib/graph-theory/coloring';
import { withoutEdge } from '@/lib/graph-theory/graph';
import * as P from '@/lib/graph-theory/presets';

describe('the graphs to colour', () => {
  it('need the numbers of colours that the text gives', () => {
    const need = (d: P.Drawn) => {
      const c = chromatic(d.graph);
      expect(c.low).toBe(c.high);
      expect(clashes(d.graph, c.colour)).toEqual([]);
      return c.high;
    };
    expect([P.moserSpindle(), P.petersen(), P.grotzsch(), P.wheel(8), queens(5)].map(need)).toEqual([4, 3, 4, 4, 5]);
    expect(chromatic(P.grotzsch().graph).clique).toHaveLength(2);
    for (let s = 1; s < 12; s++) need(byChance(s));
  });
});

describe('first come, first served', () => {
  it('uses two colours row by row and one for each pair when led astray', () => {
    for (let k = 3; k <= 8; k++) {
      const { graph } = crown(k);
      expect(coloursUsed(greedy(graph, [...Array(2 * k).keys()]))).toBe(2);
      expect(coloursUsed(greedy(graph, Array.from({ length: 2 * k }, (_, i) => (i % 2 ? k : 0) + Math.floor(i / 2))))).toBe(k);
    }
  });
  it('needs no more rooms than the busiest moment when talks go by starting time', () => {
    for (let s = 1; s < 60; s++) {
      const talks = programme(s);
      const g = overlaps(talks);
      const order = talks.map((_, i) => i).sort((a, b) => talks[a].from - talks[b].from);
      expect(coloursUsed(greedy(g, order))).toBe(busiest(talks));
      expect(chromatic(g).high).toBe(busiest(talks));
    }
  });
});

describe('counting', () => {
  it('agrees with listing, and with taking an edge away or shrinking it', () => {
    for (const g of [P.cycle(4).graph, P.octahedron().graph, P.wheel(6).graph, P.path(5).graph]) {
      const p = chromaticPolynomial(g);
      for (let k = 1; k <= 4; k++) expect(firstColourings(g, k, 1e5)).toHaveLength(evaluate(p, k));
      g.edges.forEach((_, e) => {
        const [less, one] = [chromaticPolynomial(withoutEdge(g, e)), chromaticPolynomial(merge(g, e))];
        expect(evaluate(less, 5) - evaluate(one, 5)).toBe(evaluate(p, 5));
      });
    }
  });
});

describe('sudoku', () => {
  it('deals puzzles with exactly one solution', () => {
    const net = sudokuGraph();
    expect(net.reduce((s, r) => s + r.length, 0) / 2).toBe(810);
    for (let s = 1; s <= 4; s++) for (const n of [24, 36]) {
      const p = dig(s, n);
      expect(p.filter((d) => d >= 0).length).toBeGreaterThanOrEqual(n);
      expect(countFinishes(net, 9, p, 3)).toBe(1);
    }
  });
});

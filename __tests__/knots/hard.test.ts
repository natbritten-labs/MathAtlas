import { describe, expect, it } from 'vitest';
import { jones } from '@/lib/knots/bracket';
import { componentCount, isPlanar } from '@/lib/knots/diagram';
import { equals, ONE } from '@/lib/knots/poly';
import { r1Sites, r2Sites, simplify } from '@/lib/knots/moves';
import { HARD_UNKNOTS, fromGauss, greedyPath, untangle } from '@/lib/knots/hard';
import { diagramOf, findKnot, knotsTo10 } from '@/lib/knots/table';
import { randomPolygon, simplifierTrial } from '@/lib/knots/random';
import { scramble } from '@/lib/knots/examples';

describe('hard unknot diagrams', () => {
  for (const h of HARD_UNKNOTS) {
    it(`rebuilds ${h.name} as a planar unknot diagram that the greedy simplifier cannot shrink`, () => {
      const d = fromGauss(h.gauss)!;
      expect(d).not.toBeNull();
      expect(isPlanar(d)).toBe(true);
      expect(componentCount(d)).toBe(1);
      expect(d.x.length).toBe(h.gauss.length / 2);
      expect(equals(jones(d), ONE)).toBe(true);
      expect(r1Sites(d)).toEqual([]);
      expect(r2Sites(d)).toEqual([]);
      const g = greedyPath(d);
      expect(Math.min(...g.map((s) => s.diagram.x.length))).toBe(d.x.length);
    });

    it(`untangles ${h.name} after making it worse first`, () => {
      const d = fromGauss(h.gauss)!;
      const res = untangle(d)!;
      expect(res).not.toBeNull();
      expect(res.extra).toBeGreaterThan(0);
      const counts = res.steps.map((s) => s.diagram.x.length);
      expect(counts[counts.length - 1]).toBe(0);
      expect(Math.max(...counts)).toBe(d.x.length + res.extra);
      // Every step is a genuine diagram of the unknot.
      for (const s of res.steps) expect(isPlanar(s.diagram)).toBe(true);
    });
  }

  it('rejects codes that are not Gauss codes of knots', () => {
    expect(() => fromGauss([1, 2, -1])).toThrow();
    expect(() => fromGauss([1, -2, 1, -2])).toThrow();
  });

  it('matches the library simplifier on ordinary diagrams', () => {
    for (const [name, moves, seed] of [['3_1', 4, 1], ['5_2', 6, 3], ['4_1', 8, 9]] as const) {
      const d = scramble(diagramOf(findKnot(name)!), moves, seed);
      const g = greedyPath(d);
      expect(g[g.length - 1].diagram.x.length).toBe(simplify(d).diagram.x.length);
      expect(equals(jones(g[g.length - 1].diagram), jones(d))).toBe(true);
    }
  });
});

describe('random knots and the simplifier', () => {
  it('makes deterministic polygons in the ball', () => {
    const a = randomPolygon(20, 3), b = randomPolygon(20, 3);
    expect(a).toEqual(b);
    expect(a.every((p) => Math.hypot(...p) <= 1)).toBe(true);
  });

  it('reports trials honestly: minimal ends match the table crossing number', () => {
    const table = knotsTo10();
    const trials = Array.from({ length: 30 }, (_, k) => simplifierTrial(24, k + 1, table));
    for (const t of trials) {
      expect(t.end.x.length).toBeLessThanOrEqual(t.start.x.length);
      if (t.outcome === 'minimal' && t.knot) expect(t.end.x.length).toBe(t.knot.crossings);
      if (t.outcome === 'minimal' && !t.knot) expect(t.end.x.length).toBe(0);
      if (t.outcome === 'stuck' && t.knot) expect(t.end.x.length).toBeGreaterThan(t.knot.crossings);
    }
    // At 24 vertices some trials stall above the minimum (seeds found by experiment).
    expect(trials.some((t) => t.outcome === 'stuck')).toBe(true);
  });

  it('stays finite at the extremes of the demo', () => {
    const table = knotsTo10();
    const t0 = Date.now();
    for (const n of [6, 26]) for (const s of [1, 30]) simplifierTrial(n, s, table);
    expect(Date.now() - t0).toBeLessThan(10000);
  });
});

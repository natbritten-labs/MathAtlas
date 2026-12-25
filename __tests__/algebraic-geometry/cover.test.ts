import { describe, expect, it } from 'vitest';
import { patches, tally } from '@/lib/algebraic-geometry/cover';
import { genusReport, sheetsOf } from '@/lib/algebraic-geometry/monodromy';
import { compile, poly } from '@/lib/algebraic-geometry/poly';

const P = (s: string) => poly(s, 'xy');
describe('the surface over the x-plane', () => {
  it('covers the square with the right number of sheets, up to tiny gaps', () => {
    for (const [f, n] of [['y^2-x', 2], ['y^3-x', 3], ['y^2-x^3+x', 2], ['y^3-3y-2x', 3], ['x^2+y^2-1', 2]] as const) {
      const cells = 20;
      const p = patches(sheetsOf(P(f)), 1.6, cells);
      const area = p.reduce((t, c) => t + (c.corners[2].x.re - c.corners[0].x.re) ** 2, 0);
      expect(area / 3.2 ** 2 / n).toBeGreaterThan(0.995);
      expect(area / 3.2 ** 2 / n).toBeLessThan(1.0001);
      const g = compile(P(f));
      // the real points among the corners lie on the curve
      for (const c of p.flatMap((v) => v.corners)) if (c.x.im === 0 && c.y.im === 0) expect(Math.abs(g(c.x.re, c.y.re))).toBeLessThan(1e-8);
    }
  });
  it('counts holes from the shuffles', () => {
    for (const [f, g] of [['y^2-x^3+x', [1]], ['y^2-x^3-x^2', [0]], ['y^2-x^5+x', [2]], ['x^5+y^5-1', [6]], ['(x^2+y^2-1)*(x^2+y^2-4)', [0, 0]], ['(4x^2+y^2-4)*(x^2+4y^2-4)+1/2', [3]]] as const) {
      const t = tally(genusReport(P(f))!);
      expect(t.map((p) => p.genus)).toEqual(g);
      for (const p of t) expect(p.euler).toBe(2 - 2 * p.genus);
    }
  });
});

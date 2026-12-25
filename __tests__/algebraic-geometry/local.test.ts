import { describe, expect, it } from 'vitest';
import { resolve, summary, transform } from '@/lib/algebraic-geometry/blowup';
import { singularLink } from '@/lib/algebraic-geometry/singularLink';
import { poly, text } from '@/lib/algebraic-geometry/poly';

const P = (s: string) => poly(s, 'xy');
describe('blowing up', () => {
  it('makes the node two branches and the cusp smooth', () => {
    expect(text(transform(P('y^2-x^2-x^3'), 'x'), 'xy')).toBe(text(P('y^2-1-x'), 'xy'));
    expect(text(transform(P('y^2-x^3'), 'x'), 'xy')).toBe(text(P('y^2-x'), 'xy'));
  });
  it.each([
    // curve, multiplicities, branches, cost
    ['y^2-x^2-x^3', '2', 2, 1], ['y^2-x^3', '2,1', 1, 1], ['y^2+x^2-x^3', '2', 2, 1], ['y^2-x^4', '2,2', 2, 2], ['y^2-x^5', '2,2,1', 1, 2],
    ['y^3-x^4', '3,1', 1, 3], ['(x^2+y^2)^3-4x^2y^2', '4,2,2', 4, 8], ['(x^2+y^2)^2-x^3+3x*y^2', '3', 3, 3], ['(y^2-x^3)^2-4x^5y-x^7', '4,2,2,1', 1, 8],
  ] as const)('%s', (s, m, branches, delta) => {
    const r = summary(resolve(P(s)));
    expect(r.exact).toBe(true);
    expect(r.branches).toBe(branches);
    expect(r.delta).toBe(delta);
    expect(r.multiplicities.join()).toBe(m);
  });
  it('agrees with the knot round the point: μ = 2δ − r + 1', () => {
    for (const s of ['y^2-x^2-x^3', 'y^2-x^3', 'y^2-x^5', 'y^3-x^4', 'y^2-x^4', '(x^2+y^2)^2-x^3+3x*y^2', '(y^2-x^3)^2-4x^5y-x^7', '(x^2+y^2)^3-4x^2y^2', 'y^3-x^5']) {
      const [a, b] = [summary(resolve(P(s))), singularLink(P(s))!];
      expect([s, b.components.length, b.milnor]).toEqual([s, a.branches, 2 * a.delta - a.branches + 1]);
    }
    expect(singularLink(P('y^2-x^4'))!.linking[0][1]).toBe(2);
  });
});

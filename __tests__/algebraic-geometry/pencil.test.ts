import { describe, expect, it } from 'vitest';
import { pinches, singularMembers } from '@/lib/algebraic-geometry/pencil';
import { poly } from '@/lib/algebraic-geometry/poly';

const P = (s: string) => poly(s, 'xy');
describe('pencils of cubics', () => {
  it('finds and names the singular members', () => {
    const [f, g] = [P('y^2-x^3+3x'), P('1')];
    const r = singularMembers(f, g);
    if (r.every) throw new Error('not every member');
    // two honest ones, and the line at infinity taken three times
    expect(r.real.map((m) => m.times)).toEqual([1, 10, 1]);
    expect(r.complex).toBe(0);
    const kinds = r.real.filter((m) => m.times === 1).map((m) => pinches(f, g, m.angle).map((p) => p.kind));
    expect(kinds.flat().sort()).toEqual(['crossing', 'isolated']);
  });
  it('sees a triangle in a pencil of lines', () => {
    const [f, g] = [P('x^3-x'), P('y^3-y')];
    const r = singularMembers(f, g);
    if (r.every) throw new Error('not every member');
    expect(r.real.map((m) => [Math.round(m.angle * 1e6) / 1e6, m.times])).toEqual([[0, 4], [45, 2], [90, 4], [135, 2]]);
    expect(pinches(f, g, 135).map((p) => p.kind)).toEqual(['crossing', 'crossing']);
  });
  it('says so when every member is singular', () => {
    expect(singularMembers(P('x*y*(x+1)'), P('x^3+y^3+x*y')).every).toBe(true);
  });
  it('finds the cusp', () => {
expect(pinches(P('y^2-x^3'), P('x'), 0).map((p) => p.kind)).toEqual(['cusp']);
  });
});

import { describe, expect, it } from 'vitest';
import { compile, poly } from '@/lib/algebraic-geometry/poly';
import { strands, traceTopology } from '@/lib/algebraic-geometry/curve';

const T = (s: string) => traceTopology(poly(s, 'xy'));
const shape = (s: string) => {
  const c = T(s);
  return [c.closed, c.unbounded, c.isolated, c.singular.map((p) => p.kind).sort().join()];
};
const CASES: [string, number, number, number, string][] = [
  ['x^2+y^2-1', 1, 0, 0, ''],
  ['x^2+y^2+1', 0, 0, 0, ''],
  ['x^2+y^2', 0, 0, 1, 'isolated'],
  ['x^2-y^2-1', 0, 2, 0, ''],
  ['x*y', 0, 1, 0, 'node'],
  ['y^2-x^3', 0, 1, 0, 'cusp'],
  ['y^2-x^3-x^2', 0, 1, 0, 'node'],
  ['y^2-x^3+x^2', 0, 1, 1, 'isolated'],
  ['y^2-x^3+x', 1, 1, 0, ''],
  ['y^2-x^4', 0, 1, 0, 'tacnode'],
  ['(x^2+y^2)^2-2(x^2-y^2)', 1, 0, 0, 'node'],
  ['(x^2+y^2-1)(x-1)(y+2)', 0, 1, 0, 'node,tacnode'],
  ['x(x-1)(x-2)', 0, 3, 0, ''],
  ['(x-y)^3', 0, 1, 0, ''],
  ['(4x^2+y^2-4)(x^2+4y^2-4)+1/20', 4, 0, 0, ''],
  ['(4x^2+y^2-4)(x^2+4y^2-4)-1/20', 2, 0, 0, ''],
  ['x^3+y^3-3xy', 0, 1, 0, 'node'],
  ['(x^2+y^2)^3-4x^2y^2', 1, 0, 0, 'other'],
  ['(x^2+y^2)^2+3x^2y-y^3', 1, 0, 0, 'other'],
  ['(x^2-1)^2+(y^2-1)^2', 0, 0, 4, 'isolated,isolated,isolated,isolated'],
  ['x^2y^2+x^2+y^2', 0, 0, 1, 'isolated'],
  ['y-x^3', 0, 1, 0, ''],
  ['x^2+y^2-1/10000', 1, 0, 0, ''],
];

describe('the shape of a curve', () => {
  it.each(CASES)('%s', (s, closed, unbounded, isolated, kinds) => {
    expect(shape(s)).toEqual([closed, unbounded, isolated, kinds]);
  });
  it('draws only points of the curve, and never a false stroke', () => {
    for (const [s] of CASES) {
      const c = T(s);
      const f = compile(c.reduced);
      const h = 1e-6;
      for (const { points } of strands(c, { x0: -3, x1: 3, y0: -3, y1: 3 }, 0.01))
        for (let i = 1; i < points.length; i++) {
          const m = [(points[i][0] + points[i - 1][0]) / 2, (points[i][1] + points[i - 1][1]) / 2];
          if (Math.abs(m[0]) > 3 || Math.abs(m[1]) > 3) continue;
          const g = Math.hypot((f(m[0] + h, m[1]) - f(m[0] - h, m[1])) / (2 * h), (f(m[0], m[1] + h) - f(m[0], m[1] - h)) / (2 * h));
          // the middle of each short chord stays within half a pixel (or sits at a singular point)
          expect(Math.min(Math.abs(f(m[0], m[1])) / (g || 1), g), `${s} near ${m}`).toBeLessThan(0.03);
        }
    }
  });
  it('reads the size of a singularity from the discriminant', () => {
    expect(T('y^2-x^5').singular[0]).toMatchObject({ milnor: 4, multiplicity: 2 });
    expect(T('(x^2+y^2)^2+3x^2y-y^3').singular[0]).toMatchObject({ milnor: 4, multiplicity: 3, strands: 6 });
    expect(T('(x^2+y^2)^3-4x^2y^2').singular[0]).toMatchObject({ multiplicity: 4, strands: 8 });
  });
  it('is quick enough to follow a drag', () => {
    const t = performance.now();
    for (let i = 0; i < 20; i++) T(`x^3+y^3-3xy+${i}/100`);
    const cubic = (performance.now() - t) / 20;
    const u = performance.now();
    T('(x^2+y^2-1)^3-x^2y^3');
    const sextic = performance.now() - u;
    console.log({ cubic, sextic });
    expect(cubic).toBeLessThan(60);
  });
});

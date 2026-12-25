import { describe, expect, it } from 'vitest';
import { makeMetric } from '@/lib/relativity/geometry';
import { angleBetween, carry, enclosed, refine, type Point } from '@/lib/relativity/holonomy';

const ring = (x: number, y: number, r: number): Point[] => Array.from({ length: 60 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 30), y + 0.7 * r * Math.sin((i * Math.PI) / 30)]);
const turn = (m: ReturnType<typeof makeMetric>, loop: Point[]) => {
  const walk = refine(loop, 0.02);
  const a = carry(m, walk, [0.5, 0.2]);
  return angleBetween(m, walk[0], a[0], a[a.length - 1]);
};
describe('an arrow carried round a loop', () => {
  it('turns by the enclosed curvature, on surfaces of either sign', () => {
    const surfaces = [
      makeMetric(['x', 'y'], { 'x,x': '1 + x^2/(9-x^2-y^2)', 'x,y': 'x*y/(9-x^2-y^2)', 'y,y': '1 + y^2/(9-x^2-y^2)' }),
      makeMetric(['x', 'y'], { 'x,x': '1 + 0.36*x^2', 'x,y': '-0.36*x*y', 'y,y': '1 + 0.36*y^2' }),
      makeMetric(['x', 'y'], { 'x,x': '1 + 6.76*x^2*exp(-2*(x^2+y^2))', 'x,y': '6.76*x*y*exp(-2*(x^2+y^2))', 'y,y': '1 + 6.76*y^2*exp(-2*(x^2+y^2))' }),
    ];
    for (const m of surfaces) {
      const loop = ring(0.2, 0.1, 0.9);
      expect(turn(m, loop)).toBeCloseTo(enclosed(m, loop).curvature, 2);
      expect(turn(m, [...loop].reverse())).toBeCloseTo(-enclosed(m, loop).curvature, 2);
    }
    // A ball of radius 3: curvature is area over nine.
    const e = enclosed(surfaces[0], ring(0, 0, 1));
    expect(e.curvature).toBeCloseTo(e.area / 9, 8);
  });
  it('does not turn on bent paper', () => {
    const m = makeMetric(['x', 'y'], { 'x,x': '1 + 0.81*cos(2*x)^2', 'y,y': '1' });
    expect(Math.abs(turn(m, ring(0.3, 0, 1.2)))).toBeLessThan(1e-3);
  });
});

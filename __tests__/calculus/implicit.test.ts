import { describe, expect, it } from 'vitest';
import { implicitSlope, nearestOnSegments, projectOntoCurve, zeroSet } from '@/lib/calculus/implicit';

const circle = (x: number, y: number) => x * x + y * y - 4;
const circleGrad = (x: number, y: number): [number, number] => [2 * x, 2 * y];

describe('implicit curves', () => {
  it('traces a circle whose total length is 2πr', () => {
    const segs = zeroSet(circle, -3, 3, -3, 3, 300);
    const length = segs.reduce((s, [a, b, c, d]) => s + Math.hypot(c - a, d - b), 0);
    expect(length).toBeCloseTo(4 * Math.PI, 2);
    for (const [a, b] of segs) expect(Math.hypot(a, b)).toBeCloseTo(2, 2);
  });

  it('projects a point onto the circle along the radius', () => {
    const p = projectOntoCurve(circle, circleGrad, 1, 1)!;
    expect(Math.hypot(p[0], p[1])).toBeCloseTo(2, 10);
    expect(p[0]).toBeCloseTo(p[1], 10);
    const q = nearestOnSegments(zeroSet(circle, -3, 3, -3, 3, 100), 0, 5)!;
    expect(q[1]).toBeCloseTo(2, 2);
  });

  it('projects onto the folium of Descartes and agrees with its known tangent at (3/2, 3/2)', () => {
    const F = (x: number, y: number) => x ** 3 + y ** 3 - 3 * x * y;
    const grad = (x: number, y: number): [number, number] => [3 * x * x - 3 * y, 3 * y * y - 3 * x];
    const p = projectOntoCurve(F, grad, 1.6, 1.6)!;
    expect(p[0]).toBeCloseTo(1.5, 10);
    const [fx, fy] = grad(p[0], p[1]);
    expect(implicitSlope(fx, fy)).toBeCloseTo(-1, 9);
  });

  it('reports vertical tangents and singular points', () => {
    expect(implicitSlope(4, 0)).toBe(Infinity);
    expect(implicitSlope(0, 0)).toBeNull();
    // circle at (√2, √2): slope −x/y = −1
    expect(implicitSlope(...circleGrad(Math.SQRT2, Math.SQRT2))).toBeCloseTo(-1, 12);
  });
});

import { describe, expect, it } from 'vitest';
import { clampReach, elbow, planimeterArea, traceLoop, type Planimeter, type Pt } from '@/lib/calculus/planimeter';

const circle = (cx: number, cy: number, r: number, n = 720): Pt[] =>
  Array.from({ length: n }, (_, i) => [cx + r * Math.cos((2 * Math.PI * i) / n), cy + r * Math.sin((2 * Math.PI * i) / n)] as Pt);

const square = (cx: number, cy: number, h: number): Pt[] => [
  [cx - h, cy - h],
  [cx + h, cy - h],
  [cx + h, cy + h],
  [cx - h, cy + h],
];

const amsler: Planimeter = { pole: [0, 0], a: 3.2, b: 3, c: 0.6 };

describe('polar planimeter kinematics', () => {
  it('the elbow sits at distance a from the pole and b from the tracer', () => {
    const T: Pt = [4, 1];
    const E = elbow(amsler, T)!;
    expect(Math.hypot(E[0], E[1])).toBeCloseTo(3.2, 10);
    expect(Math.hypot(E[0] - 4, E[1] - 1)).toBeCloseTo(3, 10);
    expect(elbow(amsler, [10, 0])).toBeNull();
    const c = clampReach(amsler, [10, 0]);
    expect(Math.hypot(...c)).toBeLessThanOrEqual(6.2);
  });

  it('wheel reading × arm length = area of a circle (pole outside), within 0.5%', () => {
    const s = traceLoop(amsler, circle(4, 0.5, 1.2))!;
    const area = Math.PI * 1.44;
    expect(Math.abs(amsler.b * s.roll - area) / area).toBeLessThan(0.005);
    expect(s.theta - s.theta0).toBeCloseTo(0, 8); // the arm comes back to its starting angle
  });

  it('wheel reading × arm length = area of a square, within 0.5%', () => {
    const s = traceLoop(amsler, square(4.2, -0.3, 1))!;
    expect(Math.abs(amsler.b * s.roll - 4) / 4).toBeLessThan(0.005);
    // the Green’s formula running total agrees too
    expect(s.green).toBeCloseTo(4, 10);
  });

  it('the wheel position along the arm does not matter when the pole is outside', () => {
    for (const c of [0, 1.5, 3]) {
      const p = { ...amsler, c };
      const s = traceLoop(p, circle(4.5, 0, 0.8))!;
      expect(p.b * s.roll).toBeCloseTo(Math.PI * 0.64, 2);
    }
  });

  it('clockwise tracing reads negative area', () => {
    const s = traceLoop(amsler, square(4.2, -0.3, 1).reverse())!;
    expect(amsler.b * s.roll).toBeCloseTo(-4, 1);
  });

  it('with the pole inside, the zero circle π(a² + b² − 2bc) must be added', () => {
    const p: Planimeter = { pole: [0, 0], a: 2, b: 1.5, c: 0.4 };
    const s = traceLoop(p, circle(0, 0, 2.6, 2000))!;
    const area = Math.PI * 2.6 * 2.6;
    expect(Math.abs(s.theta - s.theta0)).toBeCloseTo(2 * Math.PI, 6);
    const zeroCircle = Math.PI * (p.a * p.a + p.b * p.b - 2 * p.b * p.c);
    expect(Math.abs(p.b * s.roll + zeroCircle - area) / area).toBeLessThan(0.005);
    expect(Math.abs(planimeterArea(p, s) - area) / area).toBeLessThan(0.005);
  });
});

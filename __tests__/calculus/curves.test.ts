import { describe, expect, it } from 'vitest';
import {
  arcLengthTable,
  centreOfCurvature,
  curveDerivatives,
  frenet,
  parameterAtLength,
  planeCentre,
  planeCurvature,
} from '@/lib/calculus/curves';
import { cross, dot, norm } from '@/lib/calculus/vectors';

describe('helix', () => {
  // r(t) = (a cos t, a sin t, b t): κ = a/(a² + b²), τ = b/(a² + b²)
  for (const [a, b] of [[1, 0.3], [1.5, 0.3], [2, -1], [0.5, 2]]) {
    it(`a = ${a}, b = ${b}`, () => {
      const r = (t: number): [number, number, number] => [a * Math.cos(t), a * Math.sin(t), b * t];
      for (const t of [0, 0.7, 2.5, -4]) {
        const f = frenet(r, t);
        expect(f.speed).toBeCloseTo(Math.hypot(a, b), 8);
        expect(f.curvature).toBeCloseTo(a / (a * a + b * b), 7);
        expect(f.torsion).toBeCloseTo(b / (a * a + b * b), 4);
        // N points straight at the axis of the helix
        expect(f.N[0]).toBeCloseTo(-Math.cos(t), 6);
        expect(f.N[1]).toBeCloseTo(-Math.sin(t), 6);
        expect(f.N[2]).toBeCloseTo(0, 6);
      }
    });
  }
});

describe('Frenet frame', () => {
  const cubic = (t: number): [number, number, number] => [t, t * t, t * t * t];

  it('is right-handed and orthonormal', () => {
    for (const t of [-1, 0, 0.4, 1.3]) {
      const { T, N, B } = frenet(cubic, t);
      expect(norm(T)).toBeCloseTo(1, 10);
      expect(norm(N)).toBeCloseTo(1, 10);
      expect(dot(T, N)).toBeCloseTo(0, 10);
      const TxN = cross(T, N);
      TxN.forEach((v, i) => expect(v).toBeCloseTo(B[i], 10));
    }
  });

  it('matches the twisted cubic’s closed forms', () => {
    // r′ = (1, 2t, 3t²), r″ = (0, 2, 6t), r‴ = (0, 0, 6); at t = 0: κ = 2, τ = 3
    const f0 = frenet(cubic, 0);
    expect(f0.curvature).toBeCloseTo(2, 8);
    expect(f0.torsion).toBeCloseTo(3, 4);
    // general t: |r′ × r″| = 2√(9t⁴ + 9t² + 1), τ = 3/(9t⁴ + 9t² + 1)
    const t = 0.8;
    const q = 9 * t ** 4 + 9 * t ** 2 + 1;
    const f = frenet(cubic, t);
    expect(f.curvature).toBeCloseTo((2 * Math.sqrt(q)) / (1 + 4 * t * t + 9 * t ** 4) ** 1.5, 7);
    expect(f.torsion).toBeCloseTo(3 / q, 4);
    const { d3 } = curveDerivatives(cubic, t);
    expect(d3[2]).toBeCloseTo(6, 6);
  });

  it('has zero torsion for a plane curve', () => {
    const tilted = (t: number): [number, number, number] => [Math.cos(t), 2 * Math.sin(t), Math.cos(t)];
    expect(frenet(tilted, 0.9).torsion).toBeCloseTo(0, 6);
  });

  it('puts the centre of curvature of a circle at its centre', () => {
    const circle = (t: number): [number, number, number] => [1 + 3 * Math.cos(t), 2 + 3 * Math.sin(t), -1];
    const c = centreOfCurvature(frenet(circle, 1.1))!;
    [1, 2, -1].forEach((v, i) => expect(c[i]).toBeCloseTo(v, 6));
  });
});

describe('plane curves', () => {
  it('ellipse curvature at the vertices: a/b² and b/a²', () => {
    const a = 3;
    const b = 2;
    const r = (t: number): [number, number] => [a * Math.cos(t), b * Math.sin(t)];
    expect(planeCurvature(r, 0).kappa).toBeCloseTo(a / (b * b), 6);
    expect(planeCurvature(r, Math.PI / 2).kappa).toBeCloseTo(b / (a * a), 6);
    // running clockwise flips the sign
    expect(planeCurvature((t) => r(-t), 0).kappa).toBeCloseTo(-a / (b * b), 6);
  });

  it('parabola y = x²/2 has κ = 1 at the vertex and its evolute starts at (0, 1)', () => {
    const c = planeCurvature((t) => [t, (t * t) / 2], 0);
    expect(c.kappa).toBeCloseTo(1, 6);
    const centre = planeCentre(c)!;
    expect(centre[0]).toBeCloseTo(0, 6);
    expect(centre[1]).toBeCloseTo(1, 6);
  });

  it('measures arc length and inverts it', () => {
    const table = arcLengthTable((t) => [Math.cos(t), Math.sin(t)], 0, 2 * Math.PI, 4000);
    expect(table.s[table.s.length - 1]).toBeCloseTo(2 * Math.PI, 5);
    expect(parameterAtLength(table, Math.PI)).toBeCloseTo(Math.PI, 5);
  });
});

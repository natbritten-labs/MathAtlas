import { describe, expect, it } from 'vitest';
import { compile1, diff, parse } from '@/lib/calculus/expr';
import {
  classifyCriticalPoints,
  inflectionPoints,
  nonDifferentiablePoints,
  shapeStory,
  zerosOf,
} from '@/lib/calculus/graphShape';

const fns = (src: string) => {
  const e = parse(src);
  const d = diff(e);
  return [compile1(e), compile1(d), compile1(diff(d))] as const;
};

describe('reading the shape of a graph', () => {
  it('classifies the critical points of x³ − 3x', () => {
    const [f, df, ddf] = fns('x^3 - 3x');
    const cps = classifyCriticalPoints(f, df, ddf, -2.6, 2.6);
    expect(cps.map((c) => c.kind)).toEqual(['max', 'min']);
    expect(cps[0].x).toBeCloseTo(-1, 9);
    expect(cps[0].y).toBeCloseTo(2, 9);
    expect(cps[1].secondTest).toBe('min');
    expect(inflectionPoints(f, ddf, -2.6, 2.6)[0]).toBeCloseTo(0, 9);
  });

  it('finds a flat point that is not an extremum, where the second-derivative test is silent', () => {
    // x⁴ − 4x³: f′ = 4x²(x − 3) touches zero at 0 without changing sign
    const [f, df, ddf] = fns('x^4 - 4x^3');
    const cps = classifyCriticalPoints(f, df, ddf, -1.37, 4.5);
    expect(cps).toHaveLength(2);
    expect(cps[0].x).toBeCloseTo(0, 5);
    expect(cps[0].kind).toBe('neither');
    expect(cps[0].secondTest).toBeNull();
    expect(cps[1].x).toBeCloseTo(3, 9);
    expect(cps[1].kind).toBe('min');
    // f″ = 12x(x − 2): inflections at 0 and 2
    const infl = inflectionPoints(f, ddf, -1.37, 4.5);
    expect(infl).toHaveLength(2);
    expect(infl[1]).toBeCloseTo(2, 9);
  });

  it('finds x/(1 + x²) has inflections at 0 and ±√3', () => {
    const [f, , ddf] = fns('x/(1 + x^2)');
    const infl = inflectionPoints(f, ddf, -5, 5);
    expect(infl).toHaveLength(3);
    expect(infl[0]).toBeCloseTo(-Math.sqrt(3), 8);
    expect(infl[2]).toBeCloseTo(Math.sqrt(3), 8);
  });

  it('separates touching and crossing zeros', () => {
    const z = zerosOf((x) => (x - 1) * (x - 1) * (x + 2), -3, 3);
    expect(z).toHaveLength(2);
    expect(z[0]).toMatchObject({ crossing: true });
    expect(z[0].x).toBeCloseTo(-2, 9);
    expect(z[1].crossing).toBe(false);
    expect(z[1].x).toBeCloseTo(1, 5);
  });

  it('finds corners, cusps and vertical tangents', () => {
    const corner = nonDifferentiablePoints(parse('|x|'), -3, 3);
    expect(corner).toHaveLength(1);
    expect(corner[0]).toMatchObject({ x: 0, kind: 'corner', left: -1, right: 1 });
    expect(nonDifferentiablePoints(parse('x^(2/3)'), -3, 3)[0]).toMatchObject({ x: 0, kind: 'cusp' });
    expect(nonDifferentiablePoints(parse('cbrt(x)'), -3, 3)[0]).toMatchObject({ x: 0, kind: 'vertical tangent' });
    const sines = nonDifferentiablePoints(parse('|sin(x)|'), -4, 4);
    expect(sines.map((k) => k.x)).toEqual([expect.closeTo(-Math.PI, 6), 0, expect.closeTo(Math.PI, 6)]);
    // smooth functions and |x|³ have none
    expect(nonDifferentiablePoints(parse('x^3 - 3x'), -3, 3)).toEqual([]);
    expect(nonDifferentiablePoints(parse('|x|^3'), -3, 3)).toEqual([]);
  });

  it('tells the story of the signs', () => {
    expect(shapeStory(1, -1)).toMatch(/slowing/);
    expect(shapeStory(-1, 1)).toMatch(/easing/);
    expect(shapeStory(0, -2)).toMatch(/top/);
  });
});

import { describe, expect, it } from 'vitest';
import { accumulationTable, checkAntiderivative, interpolate, piecesSum, riemannPieces } from '@/lib/calculus/accumulation';
import { parse } from '@/lib/calculus/expr';
import { riemannSum } from '@/lib/calculus/numeric';

describe('Riemann pieces', () => {
  it('add up to riemannSum for every rule', () => {
    const f = (x: number) => Math.sin(x) + x / 3;
    for (const rule of ['left', 'right', 'midpoint', 'trapezoid', 'upper', 'lower'] as const)
      expect(piecesSum(riemannPieces(f, -1, 4, 37, rule))).toBeCloseTo(riemannSum(f, -1, 4, 37, rule), 12);
  });

  it('give the textbook left and right sums for x² on [0, 1]', () => {
    const n = 10;
    // left: (n − 1)n(2n − 1)/(6n³), right: n(n + 1)(2n + 1)/(6n³)
    expect(piecesSum(riemannPieces((x) => x * x, 0, 1, n, 'left'))).toBeCloseTo(0.285, 12);
    expect(piecesSum(riemannPieces((x) => x * x, 0, 1, n, 'right'))).toBeCloseTo(0.385, 12);
  });

  it('midpoint and trapezoid errors shrink by 4 when n doubles', () => {
    const exact = 2; // ∫₀^π sin
    const err = (n: number, rule: 'midpoint' | 'trapezoid') => Math.abs(piecesSum(riemannPieces(Math.sin, 0, Math.PI, n, rule)) - exact);
    expect(err(20, 'midpoint') / err(40, 'midpoint')).toBeCloseTo(4, 1);
    expect(err(20, 'trapezoid') / err(40, 'trapezoid')).toBeCloseTo(4, 1);
    // and the trapezoid error is about twice the midpoint error, with the opposite sign
    expect(err(40, 'trapezoid') / err(40, 'midpoint')).toBeCloseTo(2, 1);
  });
});

describe('the accumulation function', () => {
  it('tabulates ∫ₐˣ cos t dt = sin x − sin a', () => {
    const a = 0.7;
    const { xs, A } = accumulationTable(Math.cos, a, -2, 6, 400);
    for (const x of [-2, -0.3, 0.7, 2.5, 6]) expect(interpolate(xs, A, x)).toBeCloseTo(Math.sin(x) - Math.sin(a), 6);
  });

  it('moving the base point shifts A by a constant', () => {
    const f = (t: number) => t * t - 1;
    const A1 = accumulationTable(f, 0, -2, 2, 200).A;
    const A2 = accumulationTable(f, 1, -2, 2, 200).A;
    // ∫₀¹ (t² − 1) dt = −2/3
    for (let i = 0; i <= 200; i += 25) expect(A1[i] - A2[i]).toBeCloseTo(-2 / 3, 8);
  });
});

describe('antiderivatives', () => {
  it('accepts correct antiderivatives and rejects a wrong one', () => {
    expect(checkAntiderivative(parse('x^3/3'), parse('x^2'), 0, 2).agrees).toBe(true);
    expect(checkAntiderivative(parse('-cos(x)'), parse('sin(x)'), 0, 3).agrees).toBe(true);
    expect(checkAntiderivative(parse('ln(x)'), parse('1/x'), 0.5, 4).agrees).toBe(true);
    expect(checkAntiderivative(parse('x^3'), parse('x^2'), 0, 2).agrees).toBe(false);
  });
});

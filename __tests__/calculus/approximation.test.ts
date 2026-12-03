import { describe, expect, it } from 'vitest';
import { errorOrder, lhopitalStages, linearization, quadraticApproximation } from '@/lib/calculus/approximation';
import { parse } from '@/lib/calculus/expr';

describe('linear approximation', () => {
  it('estimates √4.1, sin 0.1 and 1.01¹⁰ from the tangent line', () => {
    expect(linearization(2, 1 / 4, 4)(4.1)).toBeCloseTo(2.025, 12);
    expect(Math.abs(2.025 - Math.sqrt(4.1))).toBeLessThan(2e-4);
    expect(linearization(0, 1, 0)(0.1)).toBe(0.1);
    expect(linearization(1, 10, 1)(1.01)).toBeCloseTo(1.1, 12);
    expect(1.01 ** 10 - 1.1).toBeCloseTo(0.004622, 5);
  });

  it('has an error of order 2, with E/Δx² → f″(a)/2', () => {
    expect(errorOrder(Math.exp, 1, 1, 0)).toBeCloseTo(2, 1);
    expect(errorOrder(Math.sqrt, 2, 0.25, 4)).toBeCloseTo(2, 1);
    const dx = 1e-3;
    const E = Math.exp(dx) - 1 - dx;
    expect(E / (dx * dx)).toBeCloseTo(0.5, 3);
    // at an inflection point the error is cubic
    expect(errorOrder(Math.sin, 0, 1, 0)).toBeCloseTo(3, 1);
  });

  it('the quadratic approximation is better by a factor of Δx', () => {
    const Q = quadraticApproximation(1, 1, 1, 0);
    expect(Math.abs(Math.exp(0.01) - Q(0.01))).toBeLessThan(2e-7);
  });
});

describe('l’Hôpital’s rule', () => {
  const limit = (n: string, d: string, a: number) => {
    const stages = lhopitalStages(parse(n), parse(d), a);
    const last = stages[stages.length - 1];
    return { value: last.numAt / last.denAt, rounds: last.order };
  };

  it('evaluates the classic 0/0 limits', () => {
    expect(limit('sin(x)', 'x', 0)).toEqual({ value: 1, rounds: 1 });
    expect(limit('e^x - 1', 'x', 0).value).toBeCloseTo(1, 12);
    expect(limit('ln(x)', 'x - 1', 1).value).toBeCloseTo(1, 12);
    expect(limit('x^3 - 8', 'x - 2', 2).value).toBeCloseTo(12, 12);
  });

  it('needs two rounds for (1 − cos x)/x²', () => {
    const r = limit('1 - cos(x)', 'x^2', 0);
    expect(r.rounds).toBe(2);
    expect(r.value).toBeCloseTo(0.5, 12);
  });
});

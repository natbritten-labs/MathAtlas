import { describe, expect, it } from 'vitest';
import { parse } from '@/lib/calculus/expr';
import {
  asymptoteOf,
  degree,
  dominantTerms,
  leading,
  polyDivide,
  polyMul,
  polyText,
  rationalFromExpr,
} from '@/lib/calculus/asymptotics';

const rat = (src: string) => rationalFromExpr(parse(src));

describe('rational functions from expression trees', () => {
  it('reads degrees and leading coefficients', () => {
    const r = rat('(2x^2 + 1)/(x^2 - 4)')!;
    expect(degree(r.num)).toBe(2);
    expect(degree(r.den)).toBe(2);
    expect(leading(r.num)).toBe(2);
    expect(leading(r.den)).toBe(1);
  });

  it('expands powers and products', () => {
    const r = rat('(x + 1)^3')!;
    expect(r.num).toEqual([1, 3, 3, 1]);
    expect(rat('x^-2')).toEqual({ num: [1], den: [0, 0, 1] });
  });

  it('rejects transcendental pieces', () => {
    expect(rat('sin(x)/x')).toBeNull();
    expect(rat('x/e^x')).toBeNull();
    expect(rat('sqrt(x)')).toBeNull();
    expect(rat('e^x/x^10')).toBeNull();
  });

  it('treats constant sub-expressions as numbers', () => {
    const r = rat('pi x^2 / (2x^2 + sin(1))')!;
    expect(asymptoteOf(r)).toEqual({ kind: 'horizontal', y: Math.PI / 2 });
  });
});

describe('asymptotes', () => {
  it('finds the horizontal asymptote y = 2', () => {
    expect(asymptoteOf(rat('(2x^2 + 1)/(x^2 - 4)')!)).toEqual({ kind: 'horizontal', y: 2 });
    expect(asymptoteOf(rat('x/(x^2 + 1)')!)).toEqual({ kind: 'horizontal', y: 0 });
  });

  it('finds slant asymptotes by long division', () => {
    const a = asymptoteOf(rat('(x^2 + 1)/x')!);
    expect(a).toMatchObject({ kind: 'slant', m: 1 });
    expect(a.kind === 'slant' && Math.abs(a.b)).toBeLessThan(1e-12);
    const b = asymptoteOf(rat('(3x^3 - x + 2)/(x^2 + 1)')!);
    expect(b).toMatchObject({ kind: 'slant', m: 3 });
    // (2x² + 3x + 1)/(x − 1) = 2x + 5 + 6/(x − 1)
    const c = asymptoteOf(rat('(2x^2 + 3x + 1)/(x - 1)')!);
    expect(c.kind === 'slant' && [c.m, c.b]).toEqual([2, 5]);
  });

  it('reports unbounded growth when the top wins by two or more', () => {
    expect(asymptoteOf(rat('(x^4 - 1)/(2x + 3)')!)).toEqual({ kind: 'unbounded', power: 3, coefficient: 0.5 });
  });

  it('is unchanged by a common factor', () => {
    // (x² − 1)/(x − 1) = x + 1 away from x = 1
    const a = asymptoteOf(rat('(x^2 - 1)/(x - 1)')!);
    expect(a.kind === 'slant' && [a.m, a.b]).toEqual([1, 1]);
  });
});

describe('polynomial arithmetic and printing', () => {
  it('divides exactly when it should', () => {
    const p = polyMul([1, 1], [-2, 0, 1]);
    const { quotient, remainder } = polyDivide(p, [-2, 0, 1]);
    expect(quotient).toEqual([1, 1]);
    expect(remainder).toEqual([0]);
  });

  it('prints dominant terms', () => {
    expect(dominantTerms(rat('(2x^2 + 1)/(x^2 - 4)')!)).toEqual({ num: '2x²', den: 'x²', ratio: '2' });
    expect(dominantTerms(rat('(x^2 + 1)/x')!).ratio).toBe('x');
    expect(dominantTerms(rat('3/(x^2 + 1)')!).ratio).toBe('3/x²');
    expect(polyText([1, 0, -2])).toBe('−2x² + 1');
  });
});

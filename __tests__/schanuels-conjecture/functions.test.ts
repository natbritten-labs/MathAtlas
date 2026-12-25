import { describe, expect, it } from 'vitest';
import { curveAt, curveThrough, expSeries, functionReport, pointsFor, polyLabel, ratNumber, readPolynomial, sidesOf, zeroSet } from '@/lib/schanuel/functions';
import { asFormula, finitelyMany, forcedByX, growth, readTwo, zerosWithin } from '@/lib/schanuel/graph';
import { findLink, freeCount, linkText, readShape } from '@/lib/schanuel/shadow';
import { solveByCutting } from '@/lib/schanuel/zero';

describe('free quantities', () => {
  const free = (...list: string[]) => freeCount(list.map(readShape));
  it('counts them', () => {
    expect(free('x', 'y', 'x*y')).toBe(2);
    expect(free('x+y', 'x*y', 'x^2+y^2')).toBe(2);
    expect(free('x', 'x^2', 'x^3')).toBe(1);
    expect(free('x', 'y', 'z')).toBe(3);
    expect(free('1', '2', '3')).toBe(0);
  });
  it('finds the link between them', () => {
    const l = findLink(['x+y', 'x*y', 'x^2+y^2'].map(readShape))!;
    expect(linkText(l, ['a', 'b', 'c'])).toMatch(/a\^2/);
    for (const [x, y] of [[2, 5], [-3, 7]]) {
      const v = [x + y, x * y, x * x + y * y];
      expect(l.terms.reduce((s, t) => s + t.c * t.powers.reduce((p, k, i) => p * v[i] ** k, 1), 0)).toBe(0);
    }
    expect(findLink(['x', 'y', 'z'].map(readShape))).toBeNull();
  });
  it('turns down a division by 0 instead of looking for a point forever', () => {
    for (const s of ['1/0', '1/(x-x)', 'x/(y-y)']) expect(() => readShape(s), s).toThrow(/divides by 0/);
  });
});

describe('functions in place of numbers', () => {
  it('nails a curve to the exponential at as many points as it should', () => {
    for (const d of [1, 2, 3]) {
      const xs = Array.from({ length: pointsFor(d) }, (_, k) => -1.5 + (3 * k) / pointsFor(d));
      const c = curveThrough(d, xs);
      for (const x of xs) expect(Math.abs(curveAt(c, x, Math.exp(x)))).toBeLessThan(1e-8);
      expect(Math.hypot(...c.c)).toBeCloseTo(1, 9);
    }
    expect([1, 2, 3].map(pointsFor)).toEqual([2, 5, 9]);
  });
  it('draws a circle where the circle is', () => {
    for (const [a, b] of zeroSet((x, y) => x * x + y * y - 1, [-2, 2], [-2, 2])) expect(Math.hypot(a, b)).toBeCloseTo(1, 2);
  });
  it('expands and compares exponentials exactly', () => {
    expect(expSeries(readPolynomial('x'), 5).map(ratNumber)).toEqual([1, 1, 1 / 2, 1 / 6, 1 / 24]);
    expect(polyLabel(readPolynomial('x^2 - x/2'))).toMatch(/x\^2/);
    expect(() => readPolynomial('x+1')).toThrow(/constant/);
    const fs = ['x', 'x^2', '2*x-3*x^2'].map(readPolynomial);
    const r = functionReport(fs);
    expect([r.rank, r.free, r.relations.length]).toEqual([2, 3, 1]);
    const { left, right } = sidesOf(fs, r.relations[0], 12);
    expect(left.map(ratNumber)).toEqual(right.map(ratNumber));
  });
});

describe('where a curve meets the complex exponential', () => {
  it('counts zeros of e^z − z', () => {
    const p = readTwo('y = x');
    // The first pairs are at 0.318 ± 1.337i and 2.062 ± 7.589i.
    expect([1, 2, 7, 8].map((r) => zerosWithin(p, r))).toEqual([0, 2, 2, 4]);
    expect(growth(p)).toBeCloseTo(1 / Math.PI);
  });
  it('knows the curves with finitely many', () => {
    expect(finitelyMany(readTwo('(x^2-2)*y'))).toBe(2);
    expect(finitelyMany(readTwo('y-1'))).toBeNull();
    expect(forcedByX(readTwo('(x-1)*(y-3)'), { re: 1, im: 0 })).toBe(true);
    expect(forcedByX(readTwo('y-x'), { re: 1, im: 0 })).toBe(false);
    expect(asFormula(readTwo('y-x'))).toContain('exp(1*z)');
    expect(() => readTwo('x-x')).toThrow(/everywhere/);
  });
});

describe('solving by cutting', () => {
  it.each([[2, 0], [4, 2], [Math.E + 0.2, 2]])('e^x = %d·x has %i solutions for x in [−1, 5]', (c, count) => {
    const rows = solveByCutting(c, -1, 5, 40);
    expect(rows.flat().filter((x) => x.kind === 'one')).toHaveLength(count);
    expect(rows[rows.length - 1].filter((x) => x.kind === 'open')).toHaveLength(0);
  });
  it('never settles the double solution at c = e', () => {
    const rows = solveByCutting(Math.E, -1, 5, 25);
    expect(rows[rows.length - 1].some((x) => x.kind === 'open')).toBe(true);
  });
});

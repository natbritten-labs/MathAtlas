import { describe, expect, it } from 'vitest';
import { parse } from '@/lib/calculus/expr';
import { closingIn, rationalValue, readCondition, signAt, treePath, upperEdge } from '@/lib/real-analysis/line';
import { exact, q, textQ, toNumber } from '@/lib/real-analysis/rational';

const num = (s: string) => parse(s, []);
const edge = (s: string) => upperEdge(readCondition(s).expr!, -10, 10);

describe('closing in on a number', () => {
  it('lists the fractions of the tree for √2 and never arrives', () => {
    const { list, hit } = closingIn(num('sqrt(2)'), 60);
    expect(hit).toBeNull();
    expect(list.slice(0, 6).map((k) => textQ(k.x))).toEqual(['1', '2', '3/2', '4/3', '7/5', '10/7']);
    expect(Math.abs(list.at(-1)!.gap)).toBeLessThan(1e-59);
    for (const k of list) expect(k.gap).not.toBe(0);
    for (const k of list.slice(0, 20)) expect(k.gap).toBeCloseTo(toNumber(k.x) - Math.SQRT2, 14);
  });
  it('arrives at a fraction', () => {
    expect(textQ(closingIn(num('5/7'), 40).hit!)).toBe('5/7');
    expect(textQ(closingIn(num('0.375'), 40).hit!)).toBe('3/8');
    expect(textQ(closingIn(num('2'), 40).hit!)).toBe('2');
    expect(closingIn(num('pi'), 40).hit).toBeNull();
    expect(closingIn(num('sqrt(2)^2'), 30).hit).toBeNull();
    // equal to a fraction, though digits can only suggest it
    for (const [s, x] of [['sqrt(2)^2', '2'], ['sqrt(4)', '2'], ['sqrt(9/4)', '3/2'], ['sin(0)', '0'], ['cos(pi)', '−1']]) {
      const w = closingIn(num(s), 60);
      expect(textQ(w.seems!).replace('-', '−'), s).toBe(x);
      expect(w.list.every((k) => Math.abs(k.gap) > 1e-12)).toBe(true);
    }
    for (const s of ['sqrt(2)', 'pi', 'e', 'sqrt(4.0000001)', 'e^(pi sqrt(163))']) expect(closingIn(num(s), 60).seems, s).toBeNull();
    expect(treePath(q(3, 7)).map(textQ)).toEqual(['1/2', '1/3', '2/5', '3/7']);
  });
});

describe('edges of sets', () => {
  it('finds the least upper bound', () => {
    const r = edge('x^2 < 2');
    expect(r.kind).toBe('edge');
    if (r.kind === 'edge') {
      expect(r.lo <= Math.SQRT2 && r.hi >= Math.SQRT2 && r.hi - r.lo < 1e-8).toBe(true);
      expect(r.at).toBeNull();
    }
    const t = edge('3x < 1');
    expect(t.kind === 'edge' && t.at && textQ(t.at)).toBe('1/3');
    expect(edge('x^2 < -1').kind).toBe('empty');
    expect(edge('x < 100').kind).toBe('unbounded');
    const s = edge('sin(x) < 0.5');
    expect(s.kind).toBe('unbounded');
    const c = edge('x^3 + x < 1');
    expect(c.kind === 'edge' && c.lo).toBeCloseTo(0.6823278038, 8);
    for (const bad of ['x', 'x<', 'x<y', '1<x<2']) expect(readCondition(bad).expr).toBeNull();
  });
  it('knows signs exactly', () => {
    expect(signAt(parse('x^2 - 2'), exact('1.4142135623730950488016887242096980785696718753770'))).toBe(1);
    expect(signAt(parse('x^2 - 2'), exact('1.4142135623730950488016887242096980785696718753769'))).toBe(-1);
    expect(signAt(parse('3x - 1'), q(1, 3))).toBe(0);
    expect(signAt(parse('cos(x) - x'), exact('0.7390851332151606416'))).toBe(1);
    expect(signAt(parse('ln(x)'), q(0))).toBeNull();
    expect(textQ(rationalValue(parse('x^2/(1-x)'), q(2, 3))!)).toBe('4/3');
  });
});

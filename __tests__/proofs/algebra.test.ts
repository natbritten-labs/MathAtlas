import { describe, expect, it } from 'vitest';
import { content, divideOut, equal, evaluatePoly, formatDivided, formatPoly, parsePoly, residueCheck, substitute, type Poly } from '@/lib/proofs/algebra';

const ZERO = BigInt(0);
const TWO = BigInt(2);

const P = (s: string): Poly => {
  const r = parsePoly(s);
  if (!r.ok) throw new Error(r.error);
  return r.poly;
};

describe('Integer polynomials', () => {
  it('expands and prints', () => {
    expect(formatPoly(P('(2a + 1)(2b + 1)'))).toBe('4ab + 2a + 2b + 1');
    expect(formatPoly(P('(n+1)^2 - n²'))).toBe('2n + 1');
    expect(formatPoly(P('n³ − n'))).toBe('n³ − n');
    expect(formatPoly(P('-(a - b)·(a + b)'))).toBe('−a² + b²');
    expect(formatPoly(P('3 × 4 − 12'))).toBe('0');
    expect(equal(P('(2a+1)(2b+1)'), P('2(2ab + a + b) + 1'))).toBe(true);
  });

  it('rejects bad input with a message', () => {
    for (const bad of ['', ' ', 'abc+', '1/0', '()', '√2', '3.5', '(a', 'a)', 'a^', 'a^99', '(a+b+c+d+e+f+g)^20', 'x'.repeat(200)]) {
      const r = parsePoly(bad);
      expect(r.ok).toBe(false);
    }
    expect(parsePoly('m + n', ['a', 'b']).ok).toBe(false);
    expect(parsePoly('99999999999999999999').ok).toBe(true);
  });

  it('substitutes, evaluates and divides out', () => {
    const mn = substitute(P('mn'), { m: P('2a + 1'), n: P('2b + 1') });
    expect(formatPoly(mn)).toBe('4ab + 2a + 2b + 1');
    const d = divideOut(mn, 2)!;
    expect(formatDivided(2, d.q, d.r)).toBe('2(2ab + a + b) + 1');
    expect(divideOut(P('n² + n'), 2)).toBeNull();
    expect(formatDivided(3, divideOut(P('3n + 3'), 3)!.q, ZERO)).toBe('3(n + 1)');
    expect(evaluatePoly(P('n² + n + 41'), { n: BigInt(40) })).toBe(BigInt(1681));
    expect(content(P('6a + 4b'))).toBe(TWO);
  });

  it('decides divisibility for all integers by checking every residue class', () => {
    expect(residueCheck(P('n³ − n'), 6).counterexample).toBeNull();
    expect(residueCheck(P('n⁵ − n'), 30).counterexample).toBeNull();
    expect(residueCheck(P('n² + n'), 2).counterexample).toBeNull();
    const fail = residueCheck(P('n² + 1'), 3);
    expect(fail.counterexample).toEqual({ n: 0 });
    expect(fail.remainders).toEqual([1, 2]);
    // Agrees with direct evaluation on many integers.
    for (let n = -BigInt(50); n <= BigInt(50); n++) expect(evaluatePoly(P('n⁵ − n'), { n }) % BigInt(30)).toBe(ZERO);
    expect(residueCheck(P('a + b + c + d'), 100).complete).toBe(false);
  });
});

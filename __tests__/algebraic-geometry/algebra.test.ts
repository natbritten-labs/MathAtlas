import { describe, expect, it } from 'vitest';
import { add, constant, equal, mul, parsePoly, poly, terms, text } from '@/lib/algebraic-geometry/poly';
import { dimension, groebner, isOne, normalForm, standardMonomials } from '@/lib/algebraic-geometry/groebner';
import { localBasis, meet } from '@/lib/algebraic-geometry/intersect';
import { countRoots, determinant, realRoots, squarefreeParts, sturmChain } from '@/lib/algebraic-geometry/univariate';
import { q, qfrom, qnum, qtext } from '@/lib/algebraic-geometry/rational';
import { realRootsOf } from '@/lib/algebraic-geometry/numeric';

const P = (s: string, v = 'xy') => poly(s, v);
const U = (...c: number[]) => c.map((v) => BigInt(v));

describe('reading and writing polynomials', () => {
  it('reads what people type', () => {
    expect(equal(P('2xy + x²'), P('x*x+2*y*x'))).toBe(true);
    expect(equal(P('(x+1)(y−1) = 3/4 x'), P('xy-x+y-1-0.75x'))).toBe(true);
    expect(equal(P('-x^2'), P('0-x*x'))).toBe(true);
    expect(text(P('x^2-3x y+1/2'), 'xy')).toBe('x^{2} − 3xy + 1/2');
  });
  it.each(['', 'x+', '(x', 'x^', 'x^-1', 'z', '1/0', 'x/y', 'x=1=2', 'x^99', '((((', '$', 'x^2.5', '1/(x)', '99999999999999999999999999999999'])('refuses “%s” with a sentence', (s) => {
    const r = parsePoly(s, 'xy');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message).toMatch(/\.$/);
  });
  it('keeps fractions exact', () => {
    expect(qtext(qfrom(0.1))).toBe('1/10');
    expect(qnum(q(BigInt(10) ** BigInt(400) + BigInt(1), BigInt(3) * BigInt(10) ** BigInt(400)))).toBeCloseTo(1 / 3, 14);
    expect(qnum(qfrom(-2.5e-7))).toBe(-2.5e-7);
  });
});

describe('one variable', () => {
  it('counts and traps roots', () => {
    const w = U(-6, 11, -6, 1); // (x−1)(x−2)(x−3)
    expect(countRoots(sturmChain(w))).toBe(3);
    expect(realRoots(w).map((r) => Math.round(r.value * 1e9) / 1e9)).toEqual([1, 2, 3]);
    expect(realRoots(U(1, 0, 1))).toEqual([]);
    expect(realRoots(U(-2, 0, 1))[1].value).toBeCloseTo(Math.SQRT2, 14);
  });
  it('separates roots 10⁻⁹ apart', () => {
    const big = BigInt(10) ** BigInt(9);
    const r = realRoots([big + BigInt(1), -(BigInt(2) * big + BigInt(1)), big]);
    expect(r).toHaveLength(2);
    expect(r[1].value - r[0].value).toBeCloseTo(1e-9, 14);
  });
  it('splits off repeated roots', () => {
    // (x−1)³(x+2)² x
    let p = U(0, 1);
    for (const r of [1, 1, 1, -2, -2]) p = [...p.map((c, i) => (i ? p[i - 1] : BigInt(0)) - BigInt(r) * c), p[p.length - 1]];
    expect(squarefreeParts(p).map((f) => [f.multiplicity, f.factor.map(Number)])).toEqual([[1, [0, 1]], [2, [2, 1]], [3, [-1, 1]]]);
  });
  it('agrees with the floating-point root finder', () => {
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) % 19) - 9;
    for (let k = 0; k < 200; k++) {
      const c = Array.from({ length: 7 }, rnd);
      if (!c[6]) continue;
      if (squarefreeParts(U(...c)).some((f) => f.multiplicity > 1)) continue;
      expect(realRootsOf(c), c.join()).toHaveLength(countRoots(sturmChain(U(...c))));
    }
  });
  it('finds a determinant', () => expect(determinant([U(2, 0, 1), U(1, 3, 2), U(1, 1, 1)])).toBe(BigInt(0)));
});

describe('two curves meet in mn points', () => {
  const count = (f: string, g: string) => {
    const r = meet(P(f), P(g));
    if (r.shared) return 'shared';
    expect(r.total).toBe(r.expected);
    const by: Record<string, number[]> = {};
    for (const m of r.meetings) (by[m.kind] ??= []).push(m.multiplicity);
    return by;
  };
  it('counts every kind of point', () => {
    expect(count('x^2+y^2-1', 'y')).toEqual({ real: [1, 1] });
    expect(count('x^2+y^2-1', 'y-1')).toEqual({ real: [2] });
    expect(count('x^2+y^2-1', 'y-2')).toEqual({ complex: [1, 1] });
    expect(count('y', 'y-1')).toEqual({ infinite: [1] });
    expect(count('y-x^2', 'x')).toEqual({ real: [1], infinite: [1] });
    // all circles pass through the two circular points
    expect(count('x^2+y^2-1', '(x-1)^2+y^2-1')).toEqual({ real: [1, 1], 'complex-infinite': [1, 1] });
    expect(count('x^2+y^2-1', 'x^2+y^2-4')).toEqual({ 'complex-infinite': [2, 2] });
    expect(count('y^2-x^3', 'y')).toEqual({ real: [3] });
    expect(count('y-x^3', 'y')).toEqual({ real: [3] });
    expect(count('xy', 'x(x+y)')).toBe('shared');
    expect(count('(x^2+y^2)^2+3x^2y-y^3', '(x^2+y^2)^3-4x^2y^2')).toMatchObject({ real: expect.arrayContaining([14]) });
  });
  it('gives nine real points for two cubics made of lines', () => {
    expect(count('x(x-1)(x+1)', 'y(y-1)(y+1)')).toEqual({ real: new Array(9).fill(1) });
  });
  it('is quick enough to follow a drag', () => {
    const t = performance.now();
    meet(P('x^3+y^3-3xy+0.37x-1.21'), P('x^3-2y^3+0.4x^2-0.31y+1.13'));
    expect(performance.now() - t).toBeLessThan(200);
  });
  it('agrees with the local ring', () => {
    const local = (f: string, g: string) => localBasis(P(f), P(g))?.length;
    expect(local('y-x^2', 'y')).toBe(2);
    expect(local('y^2-x^3', 'y')).toBe(3);
    expect(local('y^2-x^3', 'x')).toBe(2);
    expect(local('y^2-x^3', 'x^2-y^3')).toBe(4);
    expect(local('(x^2+y^2)^2+3x^2y-y^3', '(x^2+y^2)^3-4x^2y^2')).toBe(14);
    expect(local('x-1', 'y')).toBe(0);
    expect(localBasis(P('xy'), P('x^2'))).toBeNull();
  });
});

describe('Gröbner bases', () => {
  const B = (gens: string[], vars: string, order: 'lex' | 'grevlex' | number) => groebner(gens.map((g) => P(g, vars)), order);
  it('solves a triangular system', () => {
    const r = B(['x^2+y^2-5', 'xy-2'], 'xy', 'lex');
    expect(r.complete).toBe(true);
    expect(text(r.basis[0], 'xy')).toBe('y^{4} − 5y^{2} + 4');
    expect(standardMonomials(r.basis, 'lex')).toHaveLength(4);
    expect(dimension(r.basis, 'lex')).toBe(0);
  });
  it('knows cyclic-4 has a curve of solutions, and Katsura-3 has eight points', () => {
    const c = B(['a+b+c+d', 'ab+bc+cd+da', 'abc+bcd+cda+dab', 'abcd-1'], 'abcd', 'grevlex');
    expect(c.complete).toBe(true);
    expect(dimension(c.basis, 'grevlex')).toBe(1);
    const k = B(['x+2y+2z+2w-1', 'x^2+2y^2+2z^2+2w^2-x', '2xy+2yz+2zw-y', 'y^2+2xz+2yw-z'], 'xyzw', 'grevlex');
    expect(standardMonomials(k.basis, 'grevlex')).toHaveLength(8);
  });
  it('turns a parametrised curve into an equation', () => {
    const r = B(['x-t^2', 'y-t^3'], 'txy', 1);
    const eq = r.basis.filter((p) => terms(p).every((t) => t.e[0] === 0));
    expect(eq).toHaveLength(1);
    expect(text(eq[0], 'txy').replace(/\s/g, '')).toMatch(/x\^\{3\}−y\^\{2\}/);
  });
  it('proves that there is no solution, and that a member is a member', () => {
    expect(isOne(B(['x^2+y^2-1', 'x+y-3', 'x-y'], 'xy', 'grevlex').basis)).toBe(true);
    const gens = [P('x^2+y^2-1'), P('x-y^2')];
    const member = add(mul(gens[0], P('3x-y')), mul(gens[1], P('x^2y+7')));
    const g = groebner(gens, 'grevlex').basis;
    expect(normalForm(member, g, 'grevlex').t.size).toBe(0);
    expect(normalForm(add(member, constant(2, 1)), g, 'grevlex').t.size).toBe(1);
  });
  it('stops at a cap and says so', () => {
    const r = groebner([P('x^5+y^4+z^3-1', 'xyz'), P('x^3+y^3+z^2-1', 'xyz'), P('x^4+y^2+z^5-3', 'xyz')], 'lex', { pairs: 12 });
    expect(r.complete).toBe(false);
  });
});

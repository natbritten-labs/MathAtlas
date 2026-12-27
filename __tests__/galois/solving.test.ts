import { describe, expect, it } from 'vitest';
import { abs, add, cx, mul, powInt, scale, sub, type Complex } from '@/lib/complex/arithmetic';
import { evalPoly, polyRoots } from '@/lib/complex/polynomial';
import { readPoly } from '@/lib/galois/exact';
import { findGroup, type Finding } from '@/lib/galois/finder';
import { cardano, ferrari, nthRoots, quinticRadicals, resolvents, unit } from '@/lib/galois/lagrange';
import { chainOf, gaussResolvent, isFermatPolygon, period, split, sumOf, totient } from '@/lib/galois/periods';
import { addM, constant, elementary, mulM, readMany, reduceSymmetric, sameM, showM, valuesOf } from '@/lib/galois/symmetric';

const many = (s: string, n: number) => { const r = readMany(s, n); if ('error' in r) throw new Error(r.error); return r.m; };
describe('expressions in the roots', () => {
  it('count their values under shuffles', () => {
    const count = (s: string, n: number) => valuesOf(many(s, n), n).length;
    expect(count('a+b+c', 3)).toBe(1);
    expect(count('(a-b)(b-c)(c-a)', 3)).toBe(2);
    expect(count('ab+cd', 4)).toBe(3);
    expect(count('a+2b+3c', 3)).toBe(6);
    expect(count('a b^2 + b c^2 + c d^2 + d a^2', 4)).toBe(6);
    for (const v of valuesOf(many('ab+cd', 4), 4)) expect(v.by).toHaveLength(8);
  });
  it('reduce to elementary ones', () => {
    for (const [s, n] of [['a^2+b^2+c^2', 3], ['(a-b)^2(b-c)^2(c-a)^2', 3], ['a^4+b^4+c^4+d^4', 4], ['(a-b)^2', 2], ['3', 2], ['(ab+cd)(ac+bd)(ad+bc)', 4]] as const) {
      const m = many(s, n);
      const { result } = reduceSymmetric(m, n);
      let back = new Map<string, number>();
      result.forEach((c, k) => { let t = constant(n, c); k.split(',').forEach((e, i) => { for (let j = 0; j < Number(e); j++) t = mulM(t, elementary(n, i + 1)); }); back = addM(back, t); });
      expect(sameM(back, m)).toBe(true);
    }
    expect(showM(reduceSymmetric(many('(a-b)^2(b-c)^2(c-a)^2', 3), 3).result, ['p', 'q', 'r'])).toBe('−4p^{3}r + p^{2}q^{2} + 18pqr − 4q^{3} − 27r^{2}');
    expect(() => reduceSymmetric(many('a^2 b', 2), 2)).toThrow();
    for (const bad of ['', 'x', 'a^', 'a^20', '(a', 'c']) expect(readMany(bad, 2)).toHaveProperty('error');
  });
});
const near = (a: readonly Complex[], b: readonly Complex[], eps = 1e-6) => { for (const z of a) expect(Math.min(...b.map((w) => abs(sub(z, w))))).toBeLessThan(eps); };
describe('formulas for the roots', () => {
  it('solve cubics', () => {
    for (const [p, q] of [[-15, -4], [6, -20], [-3, 1], [0, -2], [-3, 2], [0, 0], [-1, 0], [1e-3, -5], [30, 1e-4], [30, -1e-4]]) {
      near(cardano(p, q).roots, polyRoots([cx(q), cx(p), cx(0), cx(1)]), 1e-5);
      near(polyRoots([cx(q), cx(p), cx(0), cx(1)]), cardano(p, q).roots, 1e-5);
    }
    expect(cardano(-15, -4).u.re).toBeCloseTo(2);
    expect(cardano(-15, -4).u.im).toBeCloseTo(1);
  });
  it('solve quartics, and the pairings are right', () => {
    for (const [a, b, c] of [[-5, 1, 4], [0, 0, -2], [-10, 0, 1], [2, -3, 5], [1, 1, 1], [0, 1, 0], [-2, 0, 1]]) {
      const w = ferrari(a, b, c);
      for (const r of w.roots) expect(abs(evalPoly([cx(c), cx(b), cx(a), cx(0), cx(1)], r))).toBeLessThan(1e-6);
      const [r1, r2, r3, r4] = w.roots;
      near(w.pairs, [add(mul(r1, r2), mul(r3, r4)), add(mul(r1, r3), mul(r2, r4)), add(mul(r1, r4), mul(r2, r3))]);
    }
  });
  it('come from resolvents that only turn when the roots are turned', () => {
    const r = [cx(1, 2), cx(-0.5, 1), cx(3, -1), cx(0.2, 0.3), cx(-2, 0)];
    const [a, b] = [resolvents(r), resolvents([...r.slice(1), r[0]])];
    a.forEach((z, k) => expect(abs(sub(powInt(z, 5), powInt(b[k], 5)))).toBeLessThan(1e-8 * (1 + abs(powInt(z, 5)))));
    expect(abs(sub(scale(a.reduce(add), 1 / 5), r[0]))).toBeLessThan(1e-12);
  });
  it('solve solvable quintics with whole numbers under the signs', () => {
    for (const s of ['x^5-2', 'x^5-5x+12', 'x^5+15x+12', 'x^5+x^4-4x^3-3x^2+3x+1', 'x^5+20x+32', 'x^5-x^4+2x^3-x^2+x+2', '2x^5-3']) {
      const p = (readPoly(s) as { p: ReturnType<typeof readPoly> extends { p: infer P } ? P : never }).p as never;
      const g = findGroup(p) as Finding;
      const w = quinticRadicals(p, g)!;
      expect(w, s).not.toBeNull();
      near(w.roots, g.roots, 1e-7);
      near(g.roots, w.roots, 1e-7);
      const q = w.quartic.map((c) => cx(Number(c)));
      const size = Math.max(1, ...w.under.map(abs));
      for (const l of w.under) expect(abs(evalPoly(q, l)) / size ** 4).toBeLessThan(1e-9);
      w.fifth.forEach((l, k) => expect(abs(sub(powInt(l, 5), w.under[k]))).toBeLessThan(1e-8 * (1 + abs(w.under[k]))));
    }
    const bad = readPoly('x^5-x-1') as { p: never };
    expect(quinticRadicals(bad.p, findGroup(bad.p) as Finding)).toBeNull();
  });
});
describe('Gauss’s periods', () => {
  it('split with equations over the old periods', () => {
    for (const p of [5, 7, 11, 13, 17, 19, 31, 37, 73, 257]) {
      let e = 1;
      for (const q of chainOf(p)) {
        const s = split(p, e, q, 0);
        const old = Array.from({ length: e }, (_, i) => sumOf(p, period(p, e, i)));
        const kids = s.children.map((c) => sumOf(p, period(p, e * q, c)));
        // Elementary symmetric functions of the children, computed from the numbers.
        let el = [cx(1)];
        for (const k of kids) { const n = [...el, cx(0)]; el.forEach((v, i) => (n[i + 1] = add(n[i + 1], mul(v, k)))); el = n; }
        s.symmetric.forEach((c, i) => expect(abs(sub(el[i + 1], c.of.reduce((sum, v, j) => add(sum, scale(old[j], v)), cx(c.constant))))).toBeLessThan(1e-6));
        e *= q;
      }
      expect(e).toBe(p - 1);
    }
  });
  it('are the roots Gauss wrote down for 17', () => {
    const s = split(17, 1, 2, 0);
    expect(s.symmetric).toEqual([{ constant: -1, of: [0] }, { constant: -4, of: [0] }]);
    expect(2 * Math.cos((2 * Math.PI) / 17)).toBeCloseTo((-1 + Math.sqrt(17) + Math.sqrt(34 - 2 * Math.sqrt(17)) + 2 * Math.sqrt(17 + 3 * Math.sqrt(17) - Math.sqrt(34 - 2 * Math.sqrt(17)) - 2 * Math.sqrt(34 + 2 * Math.sqrt(17)))) / 8, 12);
  });
  it('are one n-th root away from the roots of unity', () => {
    for (const [p, n] of [[7, 3], [11, 5], [13, 3], [31, 5], [29, 7], [31, 3], [23, 11]]) {
      const r = gaussResolvent(p, n);
      const value = r.under.reduce((s, c, k) => add(s, scale(unit(n, k), c)), cx(0));
      expect(abs(sub(powInt(r.line, n), value)) / abs(value)).toBeLessThan(1e-8);
      expect(abs(value)).toBeCloseTo(p ** (n / 2), -Math.floor(n / 2 * Math.log10(p)) + 6);
      expect(Math.min(...nthRoots(value, n).map((z) => abs(sub(z, r.line))))).toBeLessThan(1e-6);
    }
  });
  it('knows which polygons can be drawn', () => {
    const ok = Array.from({ length: 30 }, (_, i) => i + 3).filter(isFermatPolygon);
    expect(ok).toEqual([3, 4, 5, 6, 8, 10, 12, 15, 16, 17, 20, 24, 30, 32]);
    for (let n = 3; n < 400; n++) expect(isFermatPolygon(n)).toBe(Number.isInteger(Math.log2(totient(n))));
  });
});

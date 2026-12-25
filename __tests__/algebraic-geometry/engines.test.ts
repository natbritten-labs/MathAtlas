import { describe, expect, it } from 'vitest';
import { certificate, checks } from '@/lib/algebraic-geometry/certificate';
import { groebner, isOne } from '@/lib/algebraic-geometry/groebner';
import { armEquations, couplerCurve, pose, rat, type Linkage } from '@/lib/algebraic-geometry/mechanisms';
import { colour, type Edge } from '@/lib/algebraic-geometry/colouring';
import { gcd, intersection, membership, picture, productOf, quotient, sumOf, tidy } from '@/lib/algebraic-geometry/ideals';
import { compile, degree, poly, terms, text, type Poly } from '@/lib/algebraic-geometry/poly';
import { prove, THEOREMS } from '@/lib/algebraic-geometry/theorems';

describe('proving theorems', () => {
  it.each(THEOREMS.map((t) => [t.id, t] as const))('%s', (id, t) => {
    const v = prove(t);
    expect(v.complete).toBe(true);
    expect(v.proved).toBe(id !== 'false');
    if (t.condition) {
      const w = prove(t, false);
      expect(w.proved).toBe(false);
    }
  });
});

describe('mechanisms', () => {
  it('finds the two elbows, one, or none', () => {
    const b = groebner(armEquations(rat(1.5), rat(1), rat(1.2), rat(0.7)), 'lex').basis;
    expect(b).toHaveLength(2);
    expect(degree(b[0]) + degree(b[1])).toBe(3);
  });
  it('gives the coupler curve as an equation of degree six that the pen obeys', () => {
    const L: Linkage = { ground: rat(2), crank: rat(0.7), coupler: rat(1.9), rocker: rat(1.4), along: rat(1.1), across: rat(0.8) };
    const f = couplerCurve(L)!;
    expect(degree(f)).toBe(6);
    const F = compile(f);
    const size = Math.max(...terms(f).map((t) => Math.abs(Number(t.c.n) / Number(t.c.d))));
    let seen = 0;
    for (let k = 0; k < 40; k++) for (const way of [1, -1] as const) {
      const p = pose(L, k / 6, way);
      if (!p) continue;
      seen++;
      expect(Math.abs(F(...p.pen)) / size).toBeLessThan(1e-9);
    }
    expect(seen).toBeGreaterThan(60);
  });
});

describe('certificates', () => {
  const S = (...s: string[]) => s.map((v) => poly(v, 'xy'));
  it('finds multipliers when there is no solution, and only then', () => {
    const none = S('x^2+y^2-1', 'x+y-3', 'x-y');
    let r = 1;
    while (!certificate(none, r).multipliers && r < 8) r++;
    expect(r).toBeLessThan(6);
    expect(checks(none, certificate(none, r).multipliers!)).toBe(true);
    const some = S('x^2+y^2-1', 'x-y');
    for (let d = 1; d < 7; d++) expect(certificate(some, d).multipliers).toBeNull();
    expect(isOne(groebner(none, 'grevlex').basis)).toBe(true);
  });
});

describe('ideals', () => {
  const S = (s: string) => s.split(',').map((v) => poly(v, 'xy'));
  it('adds, multiplies, intersects and divides', () => {
    const same = (a: Poly[], b: string) => expect(tidy(a).map((p) => text(p, 'xy'))).toEqual(tidy(S(b)).map((p) => text(p, 'xy')));
    same(intersection(S('x'), S('y')), 'x*y');
    same(intersection(S('x^2-1,y'), S('x-1,y')), 'x^2-1,y');
    same(intersection(S('x,y'), S('y-1')), 'x*(y-1),y*(y-1)');
    same(quotient(S('x*(y-1),y*(y-1)'), S('y-1')), 'x,y');
    same(quotient(S('x^2*y'), S('x')), 'x*y');
    same(sumOf(S('x^2+y^2-1'), S('x-y')), 'x^2+y^2-1,x-y');
    same(productOf(S('x,y'), S('x,y')), 'x^2,x*y,y^2');
    expect(text(gcd(S('x*(y^2-x^3)*(x+y)')[0], S('x^2*(x+y)^2')[0]), 'xy')).toBe('−x^{2} − xy');
  });
  it('draws the curve and the loose points', () => {
    const p = picture(S('x*(y-1),y*(y-1)'));
    expect(p.curve?.unbounded).toBe(1);
    expect(p.points).toHaveLength(1);
    expect(Math.hypot(...p.points[0])).toBeLessThan(1e-9);
    expect(picture(S('x^2+y^2-1,x-y')).points).toHaveLength(2);
    expect(picture(S('x^2+y^2-1,x-3')).points).toHaveLength(0);
  });
  it('knows which powers belong', () => {
    const m = membership(S('x^2,y^3'), poly('x+y', 'xy'))!;
    expect(m.vanishes).toBe(true);
    expect(m.powers).toEqual([false, false, false, true]);
    expect(membership(S('x^2+y^2-1'), poly('x', 'xy'))!.vanishes).toBe(false);
  });
});

describe('colouring by equations', () => {
  const brute = (n: number, e: Edge[]) => Array.from({ length: 3 ** n }, (_, k) => Array.from({ length: n }, (_, i) => Math.floor(k / 3 ** i) % 3)).filter((c) => e.every(([a, b]) => c[a] !== c[b])).length;
  it('counts the colourings as a search does', () => {
    const wheel: Edge[] = [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [2, 3], [3, 4], [4, 5], [5, 1]];
    expect(colour(6, wheel).possible).toBe(false);
    for (let drop = 0; drop < wheel.length; drop++) {
      const e = wheel.filter((_, i) => i !== drop);
      expect(colour(6, e).ways).toBe(brute(6, e));
    }
    expect(colour(6, wheel.slice(0, 4)).ways).toBe(brute(6, wheel.slice(0, 4)));
  });
});

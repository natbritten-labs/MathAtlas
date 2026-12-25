import { describe, expect, it } from 'vitest';
import { coefficient, equal, homogenize, poly, primitive, terms, text, type Poly } from '@/lib/algebraic-geometry/poly';
import { withoutRepeats } from '@/lib/algebraic-geometry/squarefree';
import { surfaceData, coefficientsFor, surfaceShape } from '@/lib/algebraic-geometry/surface';
import { meet } from '@/lib/algebraic-geometry/intersect';
import { membership, picture } from '@/lib/algebraic-geometry/ideals';
import { huntLines, MONO4 } from '@/lib/algebraic-geometry/cubicSurface';
import { bezierPowers, doublePoint } from '@/lib/algebraic-geometry/parametric';
import { snap } from '@/lib/algebraic-geometry/rational';
import { countRoots, sturmChain, ugcd, umul } from '@/lib/algebraic-geometry/univariate';

const same = (a: Poly, b: Poly) => equal(primitive(a), primitive(b)) || equal(primitive(a), primitive(poly(`-(${text(b, 'xyz').replace(/[{}]/g, '').replace(/−/g, '-')})`, 'xyz')));
const big = (v: number[]) => v.map(BigInt);

describe('repeated factors', () => {
  const S = 'x^2 + y^2 + z^2 - 1';
  it.each([
    [`(${S})^2`, S],
    ['(x + 2y - z)^3', 'x + 2y - z'],
    [`(${S})^2*(x - 1/3)`, `(${S})*(x - 1/3)`],
    ['((x^2+y^2+z^2+3/4)^2 - 4(x^2+y^2))^2', '(x^2+y^2+z^2+3/4)^2 - 4(x^2+y^2)'],
  ])('%s keeps each factor once', (p, r) => expect(same(withoutRepeats(poly(p, 'xyz')), poly(r, 'xyz'))).toBe(true));
  it('leaves everything else alone', () => {
    for (const e of ['x^2 - y^2*z', 'x*y*z', S, '(x^2+y^2)^2 - z^3']) {
      const p = poly(e, 'xyz');
      expect(withoutRepeats(p)).toBe(p);
    }
  });
  it('gives a doubled sphere the picture data of the sphere', () => {
    const [one, two] = [S, `(${S})^2`].map((e) => surfaceData(poly(e, 'xyz')));
    expect(two.degree).toBe(one.degree);
  });
  it('still lets a blend of two surfaces share one shape', () => {
    const [a, b] = [poly(S, 'xyz'), poly('x^4 - z', 'xyz')];
    expect(coefficientsFor(surfaceShape(a, b), a).filter((v) => v)).toHaveLength(terms(a).length);
  });
});

describe('real, complex and infinite are decided exactly', () => {
  const kinds = (f: string, g: string) => {
    const r = meet(poly(f, 'xy'), poly(g, 'xy'));
    return r.shared ? 'shared' : r.meetings.map((m) => `${m.kind}×${m.multiplicity}`).sort().join(' ');
  };
  it('keeps a far tangency in the plane', () => expect(kinds('y - 10000', 'y - 10000 - (x - 20000)^2')).toBe('real×2'));
  it('sees tiny real meetings as real', () => expect(kinds('y^4 - x^4 - 4y^2 + 5x^2', 'x^2 + y^2 - 1/100000000')).toBe('complex-infinite×2 complex-infinite×2 real×1 real×1 real×1 real×1'));
  it('sends nearly equal ellipses to infinity, not to a large number', () => expect(kinds('x^2 + 4y^2 - 4', 'x^2 + 4y^2 - 4 + 1/1000000000')).toBe('complex-infinite×2 complex-infinite×2'));
  it('finds a tangency at infinity', () => expect(kinds('x*y - 1', 'x')).toBe('infinite×2'));
  it('says so when a piece is shared', () => expect(kinds('(y-x^2)*(x-1)', '(y-x^2)*(y+1)')).toBe('shared'));
});

describe('subresultant chains', () => {
  it('count real roots through a gap in the degrees', () => {
    // x^8 + x^6 − 3x^4 − 3x^3 + 8x^2 + 2x − 5 has two real roots
    expect(countRoots(sturmChain(big([-5, 2, 8, -3, -3, 0, 1, 0, 1])))).toBe(2);
    expect(countRoots(sturmChain(big([1, 0, 0, 0, 0, 1])))).toBe(1);
    expect(countRoots(sturmChain(big([-6, 11, -6, 1])))).toBe(3);
  });
  it('find a common factor', () => {
    const c = big([3, -1, 0, 2]);
    expect(ugcd(umul(c, big([1, 0, 5])), umul(c, big([-7, 2])))).toEqual(c);
    expect(ugcd(big([1, 0, 1]), big([-1, 0, 1]))).toEqual(big([1]));
  });
});

describe('what a picture and a membership test say', () => {
  it('does not draw a point that is on the curve already', () => {
    const p = picture([poly('x*y', 'xy'), poly('x^2', 'xy')]);
    expect(p.curve?.unbounded).toBe(1);
    expect(p.points).toHaveLength(0);
  });
  it('finds a high first power', () => {
    const m = membership([poly('x^5', 'xy'), poly('y^5 - x', 'xy')], poly('y', 'xy'));
    expect(m?.vanishes).toBe(true);
    expect(m?.powers.indexOf(true)).toBe(24);
  });
});

describe('lines on cubics that are not smooth', () => {
  const hunt = (e: string) => {
    const h = homogenize(poly(e, 'xyz'), 3);
    return huntLines(MONO4.map((m) => { const c = coefficient(h, m); return Number(c.n) / Number(c.d); }));
  };
  it('three planes are not smooth, although 27 different lines turn up', () => expect(hunt('x*y*z').smooth).toBe(false));
  it('does not count lines that never came together', () => expect(hunt('x^3 + y^2 + z').counted).toBe(false));
  it('Cayley’s cubic has nine', () => {
    const h = hunt('4(x^2+y^2+z^2) + 16xyz - 1');
    expect([h.smooth, h.counted, h.lines.length]).toEqual([false, true, 9]);
  });
});

it('four control points that make a parabola have no double point', () => {
  const [x, y] = bezierPowers([[-1.5, 0], [-0.5, 1], [0.5, 1], [1.5, 0]].map(([a, b]) => [snap(a, 20), snap(b, 20)] as const));
  expect(doublePoint(x, y).kind).toBe('none');
});

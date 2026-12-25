import { describe, expect, it } from 'vitest';
import { addMod, addPoints, jInvariant, multiplesMod, nearest, pointsMod, qAddPoints, smoothMod, third } from '@/lib/algebraic-geometry/cubicGroup';
import { cubicsThrough, evaluateAt, hessian, ninthPoint } from '@/lib/algebraic-geometry/ninePoints';
import { cubicDiscriminant, jOf, pencilDiscriminant } from '@/lib/algebraic-geometry/aronhold';
import { carry, crossRatio, HOME, homePeriods, jOfLambda, monodromyMatrix, sixValues, tauOf } from '@/lib/algebraic-geometry/legendre';
import { countOver, field, goodPrime, primesTo, solutions, trace, weil } from '@/lib/algebraic-geometry/counting';
import { jInvariant as jOfTau } from '@/lib/beautiful-varieties/weierstrass';
import { genusReport } from '@/lib/algebraic-geometry/monodromy';
import { meet } from '@/lib/algebraic-geometry/intersect';
import { add, poly, scale, sub } from '@/lib/algebraic-geometry/poly';
import { q, qnum, qtext, qzero, type Q } from '@/lib/algebraic-geometry/rational';
import { abs, cx } from '@/lib/complex/arithmetic';
import { squarefreeParts, udeg } from '@/lib/algebraic-geometry/univariate';

const P = (s: string) => poly(s, 'xy');
describe('adding points', () => {
  it('is associative on real points, to rounding', () => {
    for (let s = 1; s < 60; s++) {
      const [a, b] = [Math.sin(s) * 2, 1.5 + Math.cos(3 * s)];
      const [x, y, z] = [0.3, 1.1, 2.2].map((v, i) => nearest(a, b, v + Math.sin(s + i), i % 2 ? -1 : 1));
      const [l, r] = [addPoints(a, addPoints(a, x, y), z)!, addPoints(a, x, addPoints(a, y, z))!];
      if (Math.abs(l[0]) < 1e3) expect(Math.hypot(l[0] - r[0], l[1] - r[1])).toBeLessThan(1e-4 * (1 + Math.abs(l[1])));
    }
    expect(third(0, [0, 1], [0, 1])).toEqual([0, 1]);
  });
  it('gives exact fractions on y² = x³ − 2', () => {
    const p = { x: q(3), y: q(5) };
    const two = qAddPoints(q(0), p, p)!;
    expect([qtext(two.x), qtext(two.y)]).toEqual(['129/100', '−383/1000']);
    expect(qAddPoints(q(0), p, { x: q(3), y: q(-5) })).toBeNull();
  });
  it('makes a group modulo p', () => {
    const [a, b, p] = [2, 3, 23];
    const all = [null, ...pointsMod(a, b, p)];
    for (const x of all) for (const y of all) for (const z of all.slice(0, 6)) expect(addMod(a, p, addMod(a, p, x, y), z)).toEqual(addMod(a, p, x, addMod(a, p, y, z)));
    for (const x of all.slice(1)) expect(all.length % multiplesMod(a, p, x).length).toBe(0);
    expect(smoothMod(-3, 2, 101)).toBe(false);
  });
});
describe('nine points', () => {
  it('finds the ninth meeting', () => {
    const grid: [Q, Q][] = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2]].map(([x, y]) => [q(x), q(y)]);
    const r = ninthPoint(grid).ninth;
    expect(r.kind === 'point' && r.at.map(qtext)).toEqual(['2', '2']);
    const wild: [Q, Q][] = [[-13, 4], [7, 12], [15, -3], [2, -14], [-8, -9], [5, 1], [-3, 13], [12, 9]].map(([x, y]) => [q(x, 10), q(y, 10)]);
    const w = ninthPoint(wild);
    expect(w.pencil).toHaveLength(2);
    if (w.ninth.kind !== 'point') throw new Error('no point');
    for (const f of w.pencil) expect(qzero(evaluateAt(f, ...w.ninth.at))).toBe(true);
    expect(cubicsThrough(wild.slice(0, 5))).toHaveLength(5);
    expect(ninthPoint(Array.from({ length: 8 }, (_, i): [Q, Q] => [q(i), q(0)])).ninth.kind).toBe('loose');
    expect(ninthPoint(Array.from({ length: 8 }, (_, i): [Q, Q] => (i < 4 ? [q(i), q(0)] : [q(i * i - 20, 3), q(i, 2)]))).ninth.kind).toBe('shared');
  });
  it('finds nine flexes on a smooth cubic, three on a crossing and one on a cusp', () => {
    const places = (s: string) => {
      const [f, m] = [P(s), meet(P(s), hessian(P(s)))];
      if (m.shared) throw new Error(s);
      expect(m.total).toBe(9);
      return [f && m.meetings.length, m.meetings.filter((v) => v.multiplicity === 1).length];
    };
    expect(places('y^2-x^3+x-1')).toEqual([9, 9]);
    expect(places('y^2-x^3-x^2')).toEqual([4, 3]);
    expect(places('y^2-x^3')).toEqual([2, 1]);
  });
});
describe('invariants and families', () => {
  it('finds j and the discriminant', () => {
    expect(qnum(jOf(P('y^2-x^3+x'))!)).toBe(1728);
    expect(qnum(jOf(P('x^3+y^3+1'))!)).toBe(0);
    expect(qnum(jOf(P('y^2-x^3-2x-3'))!)).toBeCloseTo(jInvariant(2, 3)!, 9);
    for (const s of ['y^2-x^3-x^2', 'x*y*(x+y-1)', '(x^2+y^2-1)*(x-3)']) expect(cubicDiscriminant(P(s))).toBe(BigInt(0));
  });
  it('gives a pencil twelve singular members', () => {
    for (const [f, g] of [['x^3+y^3+1', 'x*y'], ['x^3-x+y^2/2', 'y^3-y+x/3+1/5'], ['(x-1)*x*(x+1)', '(y-1)*y*(y+1)']]) {
      const d = pencilDiscriminant(P(f), P(g));
      const atInfinity = 12 - udeg(d);
      const total = squarefreeParts(d).reduce((n, p) => n + p.multiplicity * udeg(p.factor), 0);
      expect(atInfinity).toBeGreaterThanOrEqual(0);
      expect(total + atInfinity).toBe(12);
      const t = q(3, 7);
      let [v, k] = [0, 1];
      for (const c of d) {
        v += Number(c) * k;
        k *= 3 / 7;
      }
      expect(Math.sign(v)).toBe(Math.sign(Number(cubicDiscriminant(add(P(f), scale(P(g), t))))));
    }
  });
  it('keeps j when four points are reordered', () => {
    const l = cx(0.3, 1.2);
    for (const v of sixValues(l)) expect(abs({ re: jOfLambda(v).re - jOfLambda(l).re, im: jOfLambda(v).im - jOfLambda(l).im })).toBeLessThan(1e-7);
    expect(crossRatio(cx(5), cx(1), cx(0), cx(1e9)).re).toBeCloseTo(5, 5);
  });
  it('changes the lattice by the right matrices when λ goes round 0 and 1', () => {
    const ring = (c: number, turns = 1) => Array.from({ length: 65 }, (_, k) => cx(c + (0.5 - c) * Math.cos((2 * Math.PI * turns * k) / 64), (0.5 - c) * Math.sin((2 * Math.PI * turns * k) / 64)));
    const trip = (c: number) => ring(c).slice(1).reduce((s, z, i) => carry(s, ring(c)[i], z), homePeriods());
    const [m0, m1] = [monodromyMatrix(trip(0)), monodromyMatrix(trip(1))];
    expect(Math.max(m0.error, m1.error)).toBeLessThan(1e-5);
    expect([m0.a, m0.b, m0.c, m0.d].map(Math.abs)).toEqual([1, 2, 0, 1]);
    expect([m1.a, m1.b, m1.c, m1.d].map(Math.abs)).toEqual([1, 0, 2, 1]);
    for (const m of [m0, m1]) expect(m.a * m.d - m.b * m.c).toBe(1);
    const to = cx(0.8, 0.9);
    const t = tauOf(carry(homePeriods(), HOME, to));
    const [a, b] = [jOfTau(t), jOfLambda(to)];
    expect(Math.hypot(a.re - b.re, a.im - b.im)).toBeLessThan(1e-3 * (1 + abs(b)));
  });
});
describe('counting', () => {
  it('counts plainly and by squares alike', () => {
    for (const p of primesTo(60)) {
      const t = trace(-1, 1, p);
      if (t !== null) expect(p - solutions(P('y^2-x^3+x-1'), p)!.length).toBe(t);
    }
    expect(solutions(P('x/3+y'), 3)).toBeNull();
    for (const p of primesTo(400)) if (p % 4 === 3 && p > 3) expect(trace(-1, 0, p)).toBe(0);
  });
  it('predicts counts over larger fields', () => {
    for (const [h, p] of [[[1, -1, 0, 1], 7], [[1, 0, 0, 0, 0, 1], 7], [[1, 1, 0, 0, 0, 1], 5], [[1, 1, 0, 0, 0, 0, 1], 5], [[1, -1, 0, 1], 5]] as [number[], number][]) {
      expect(goodPrime(h, p)).toBe(!(h.length === 6 && h[1] === 0 && p === 5));
      const g = Math.floor((h.length - 2) / 2);
      const w = weil(Array.from({ length: g }, (_, i) => countOver(h, field(p, i + 1))), p);
      for (let k = 1; k <= (p === 5 ? 4 : 3); k++) expect(w.predict(k)).toBe(countOver(h, field(p, k)));
      for (const r of w.roots) expect(abs(r)).toBeCloseTo(Math.sqrt(p), 6);
    }
    expect(goodPrime([1, 0, 0, 0, 0, 1], 5)).toBe(false);
  });
  it('matches the genus of the complex curve', () => {
    expect(genusReport(P('y^2-x^5-1'))!.pieces.map((p) => p.genus)).toEqual([2]);
    expect(sub(P('x'), P('x')).t.size).toBe(0);
  });
});

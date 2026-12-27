import { describe, expect, it } from 'vitest';
import { discriminant, eqP, evalP, gcdP, mulP, plain, poly, rat, readPoly, same, showP, squareOut, sqrtR } from '@/lib/galois/exact';
import { act, average, conjugateBy, correspondence, cubicField, cyclotomic, galoisField, type FieldId } from '@/lib/galois/fields';
import { abs, sub } from '@/lib/complex/arithmetic';
import { isAbelian, orders } from '@/lib/group-theory/finite';

const IDS: [FieldId, number, number][] = [['v', 4, 5], ['s3', 6, 6], ['c3', 3, 2], ['d4', 8, 10], ['z5', 4, 3], ['z7', 6, 4], ['z8', 4, 5], ['z12', 4, 5], ['z15', 8, 8], ['z17', 16, 5], ['z24', 8, 16], ['q8', 8, 6], ['f20', 20, 14]];
describe('exact polynomials', () => {
  it('reads and writes', () => {
    const r = readPoly('(x²−2)(x^2 - 3)/2 + 3x');
    expect('p' in r && showP(r.p)).toBe('(1/2)x^{4} − (5/2)x^{2} + 3x + 3');
    expect(plain('x^{12} − 3x_{2}')).toBe('x¹² − 3x₂');
    for (const bad of ['', 'x^', 'y', '(x', 'x)', 'x/0', 'x^99', '1/x', 'x^x']) expect(readPoly(bad)).toHaveProperty('error');
  });
  it('knows discriminants', () => {
    expect(discriminant(poly(-1, -1, 0, 1))).toEqual(rat(-23));
    expect(discriminant(poly(-1, -1, 0, 0, 0, 1))).toEqual(rat(2869));
    expect(discriminant(poly(5, 3, 2))).toEqual(rat(-31));
    expect(eqP(gcdP(mulP(poly(-1, 1), poly(2, 1)), mulP(poly(-1, 1), poly(5, 1))), poly(-1, 1))).toBe(true);
    expect(squareOut(rat(18, 4))).toEqual({ k: rat(3, 2), m: BigInt(2) });
    expect(sqrtR(rat(9, 4))).toEqual(rat(3, 2));
  });
  it('knows cyclotomic polynomials', () => {
    expect(showP(cyclotomic(12))).toBe('x^{4} − x^{2} + 1');
    expect(cyclotomic(105)[7]).toEqual(rat(-2));
  });
});
describe.each(IDS)('the field %s', (id, order, subs) => {
  const F = galoisField(id);
  const t = F.tower;
  it('has a group as large as its degree, and the listed roots are roots', () => {
    expect(F.group.n).toBe(order);
    expect(t.dim).toBe(order);
    for (const r of F.roots) {
      const v = F.poly.reduceRight((s, c) => t.add(t.mul(s, r), t.of(c)), t.zero());
      expect(t.isZero(v)).toBe(true);
    }
  });
  it('acts by maps that respect + and ×, composed from left to right', () => {
    const [x, y] = [t.add(t.gen(0), t.of(2)), t.add(t.gen(t.steps.length - 1), t.gen(0))];
    for (let g = 0; g < order; g++) {
      expect(t.eq(act(F, g, t.mul(x, y)), t.mul(act(F, g, x), act(F, g, y)))).toBe(true);
      const h = (g * 7 + 1) % order;
      expect(t.eq(act(F, F.group.mul[g * order + h], x), act(F, h, act(F, g, x)))).toBe(true);
    }
  });
  it('matches subgroups with subfields, upside down', () => {
    const L = correspondence(F);
    expect(L.subgroups).toHaveLength(subs);
    L.subgroups.forEach((H, i) => {
      const f = L.fields[i];
      expect(f.degree * H.length).toBe(order);
      expect(f.minimal.length - 1).toBe(f.degree === 1 ? 1 : f.degree);
      for (const g of H) expect(t.eq(act(F, g, f.generator), f.generator)).toBe(true);
      const avg = average(F, H, t.add(t.gen(0), t.gen(t.steps.length - 1)));
      for (const g of H) expect(t.eq(act(F, g, avg), avg)).toBe(true);
      const g = F.group.gens[0];
      const moved = act(F, g, f.generator);
      for (const h of conjugateBy(F, H, g)) expect(t.eq(act(F, h, moved), moved)).toBe(true);
    });
    expect(new Set(L.fields.map((f) => f.name)).size).toBe(subs);
  });
  it('has numbers that agree with the algebra', () => {
    const [x, y] = [t.add(t.gen(0), t.of(1)), F.roots[F.roots.length - 1]];
    const inv = t.inv(x)!;
    expect(t.eq(t.mul(x, inv), t.one())).toBe(true);
    const a = t.value(t.mul(x, y));
    const [u, v] = [t.value(x), t.value(y)];
    expect(abs(sub(a, { re: u.re * v.re - u.im * v.im, im: u.re * v.im + u.im * v.re }))).toBeLessThan(1e-9);
  });
});
it('names the subfields people know', () => {
  const names = (id: FieldId) => correspondence(galoisField(id)).fields.map((f) => f.name);
  expect(names('v').sort()).toEqual(['ℚ', 'ℚ(√2)', 'ℚ(√2, √3)', 'ℚ(√3)', 'ℚ(√6)']);
  expect(names('d4')).toContain('ℚ(∜2)');
  expect(names('z17')).toContain('ℚ(√17)');
});
it('builds the field of any cubic', () => {
  for (const [p, q, n] of [[-3, 1, 3], [-1, -1, 6], [0, -2, 6], [-21, -28, 3], [1, 1, 6]]) {
    const F = cubicField(p, q);
    expect(F.group.n).toBe(n);
    expect(same(F.roots.reduce((s, r) => F.tower.add(s, r))[0], rat(0))).toBe(true);
    expect(isAbelian(F.group)).toBe(n === 3);
  }
  expect(orders(galoisField('q8').group).filter((o) => o === 4)).toHaveLength(6);
  expect(evalP(poly(1, 2), rat(3))).toEqual(rat(7));
});

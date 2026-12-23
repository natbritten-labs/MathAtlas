import { describe, expect, it } from 'vitest';
import { canonical, divideExact, eis, factorEis, fromPlane, isEisPrime, LAMBDA, mul, norm, same, splitCubes, toPlane, type Eis } from '@/lib/fermat/eisenstein';
import { allFactorisations, eulerStepCases, isIrreducible, quadMul, quadNorm } from '@/lib/fermat/quadratic';
import { cycMul, cycNorm, lameProducts, normForm23, reduceCyclotomic, relativeClassNumber, toComplex } from '@/lib/fermat/cyclotomic';
import { irregularIndices } from '@/lib/fermat/bernoulli';
import { primesUpTo } from '@/lib/langlands/arith';

const B = (n: number) => BigInt(n);

describe('Eisenstein integers', () => {
  it('multiplies like complex numbers and factors every small number back to itself', () => {
    for (let a = -9; a <= 9; a++)
      for (let b = -9; b <= 9; b++) {
        const u = eis(a, b);
        if (norm(u) === 0) continue;
        const f = factorEis(u);
        expect(norm(f.unit)).toBe(1);
        let w: Eis = f.unit;
        for (const { p, e } of f.primes) {
          expect(isEisPrime(p)).toBe(true);
          expect(same(canonical(p), p)).toBe(true);
          for (let i = 0; i < e; i++) w = mul(w, p);
        }
        expect(same(w, u)).toBe(true);
        expect(same(fromPlane(...toPlane(u)), u)).toBe(true);
      }
  });

  it('2 stays prime, 3 is a unit times λ², 7 splits', () => {
    expect(isEisPrime(eis(2))).toBe(true);
    expect(factorEis(eis(3)).primes).toHaveLength(1);
    expect(factorEis(eis(3)).primes[0].e).toBe(2);
    expect(factorEis(eis(7)).primes).toHaveLength(2);
    expect(norm(LAMBDA)).toBe(3);
  });

  it('x³ + y³ is the product of the three factors, which share λ exactly when 3 | x + y', () => {
    for (let x = 1; x <= 12; x++)
      for (let y = 1; y <= 12; y++) {
        const s = splitCubes(x, y);
        const p = s.factors.reduce((u, v) => mul(u, v), eis(1));
        expect(p).toEqual({ a: x ** 3 + y ** 3, b: 0 });
        expect(s.shared).toBe((x + y) % 3 === 0);
        if (s.shared) expect(s.factors.every((f) => divideExact(f, LAMBDA))).toBe(true);
      }
  });
});

describe('ℤ[√−D]', () => {
  it('6 factors in two ways when D = 5 and 4 in two ways when D = 3', () => {
    const six = allFactorisations({ a: 6, b: 0 }, 5);
    expect(six).toHaveLength(2);
    for (const f of six) {
      let w = { a: 1, b: 0 };
      for (const u of f) {
        expect(isIrreducible(u, 5)).toBe(true);
        w = quadMul(w, u, 5);
      }
      expect(quadNorm(w, 5)).toBe(36);
    }
    expect(allFactorisations({ a: 4, b: 0 }, 3)).toHaveLength(2);
  });

  it('D = 2 never gives two factorisations, since that ring factors uniquely', () => {
    for (let a = 0; a <= 12; a++) for (let b = 0; b <= 8; b++) if (a * a + 2 * b * b > 1) expect(allFactorisations({ a, b }, 2).length).toBe(1);
  });

  it('Euler’s step: true for every case when D = 3, false at 4² + 11 = 27', () => {
    const three = eulerStepCases(3, 1500, 900);
    expect(three.length).toBeGreaterThan(5);
    expect(three.every((c) => c.root)).toBe(true);
    const eleven = eulerStepCases(11, 60, 30);
    expect(eleven[0]).toMatchObject({ p: 4, q: 1, r: 3, root: null });
    expect(eulerStepCases(26, 10, 10).some((c) => c.p === 1 && c.q === 1 && c.root === null)).toBe(true);
    expect(eulerStepCases(2, 200, 100).every((c) => c.root)).toBe(true);
  });
});

describe('cyclotomic integers', () => {
  it('Lamé’s factors multiply to xᵖ + yᵖ exactly', () => {
    for (const p of [3, 5, 7, 11, 23])
      for (const [x, y] of [[1, 2], [3, 5], [4, -1]]) {
        const all = lameProducts(x, y, p);
        expect(all).toHaveLength(p);
        const last = all[p - 1];
        expect(last[0]).toBe(B(x) ** B(p) + B(y) ** B(p));
        expect(last.slice(1).every((c) => c === B(0))).toBe(true);
      }
  });

  it('norms: 1 − ζ has norm p, norms multiply, and toComplex is a homomorphism', () => {
    for (const p of [3, 5, 7, 13]) expect(cycNorm(reduceCyclotomic([B(1), B(-1)], p), p)).toBe(B(p));
    const [u, v] = [reduceCyclotomic([B(2), B(1), B(3)], 7), reduceCyclotomic([B(1), B(0), B(-2), B(1)], 7)];
    const w = cycMul(u, v, 7);
    expect(cycNorm(w, 7)).toBe(cycNorm(u, 7) * cycNorm(v, 7));
    const [[a, b], [c, d], [e, f]] = [toComplex(u, 7), toComplex(v, 7), toComplex(w, 7)];
    expect(a * c - b * d).toBeCloseTo(e, 9);
    expect(a * d + b * c).toBeCloseTo(f, 9);
  });

  it('relative class numbers match Washington’s table, first exceed 1 at 23, and p | h⁻ exactly for irregular p', () => {
    const table: Record<number, number> = { 3: 1, 5: 1, 7: 1, 11: 1, 13: 1, 17: 1, 19: 1, 23: 3, 29: 8, 31: 9, 37: 37, 41: 121, 43: 211, 47: 695, 53: 4889, 59: 41241, 61: 76301, 67: 853513, 71: 3882809, 73: 11957417, 79: 100146415, 83: 838216959, 89: 13379363737, 97: 411322824001 };
    for (const p of primesUpTo(97)) {
      if (p === 2) continue;
      const h = relativeClassNumber(p);
      expect(h, `p = ${p}`).toBe(table[p]);
      expect(h % p === 0).toBe(irregularIndices(p).length > 0);
    }
  });

  it('47 and 139 are 1 mod 23 but are not norms from ℤ[ζ₂₃]', () => {
    for (const q of [47, 139]) {
      expect(q % 23).toBe(1);
      expect(normForm23(q)).toBeNull();
    }
    const { u, v } = normForm23(59)!;
    expect(u * u + u * v + 6 * v * v).toBe(59);
  });
});

import { describe, expect, it, vi } from 'vitest';
import { seededRandom } from '@/lib/hodge/dec';
import { cx } from '@/lib/hodge/lattice';
import {
  FIBRE_1, FIBRE_2, hodgeResidual, intersection, NEGATIVE_CLASS, negativeOmega, orientation, periodMatrix, plucker, realDeterminant,
  searchHodgeClasses, selfIntersection, sigmaPairing, symmetricEigenvalues, THETA_CLASS, type Omega,
} from '@/lib/hodge/complex-tori';

vi.setConfig({ testTimeout: 30_000 });

const randomSymmetric = (rand: () => number): Omega => {
  // Im Ω positive definite: diagonal dominant.
  const w = cx(rand() - 0.5, (rand() - 0.5) * 0.6);
  return [
    [cx(rand() - 0.5, 1 + rand()), w],
    [w, cx(rand() - 0.5, 1 + rand())],
  ];
};

describe('complex 2-tori', () => {
  it('has orientation −sign det Im Ω for (I | Ω)', () => {
    const rand = seededRandom(1);
    for (let t = 0; t < 50; t++) {
      const O = randomSymmetric(rand);
      const detIm = O[0][0].im * O[1][1].im - O[0][1].im * O[1][0].im;
      expect(realDeterminant(periodMatrix(O))).toBeCloseTo(-detIm, 10);
      expect(orientation(periodMatrix(O))).toBe(-1);
    }
    const flat: Omega = [[cx(0.3, 1), cx(0, 1)], [cx(0, 1), cx(0.1, 1)]]; // det Im Ω = 0
    expect(orientation(periodMatrix(flat))).toBeNull();
    expect(searchHodgeClasses(periodMatrix(flat), 2)).toBeNull();
  });

  it('for symmetric Ω, the symplectic class T₁₃ + T₂₄ is exactly (1,1) and has square 2', () => {
    const rand = seededRandom(2);
    for (let t = 0; t < 50; t++) {
      const P = periodMatrix(randomSymmetric(rand));
      const p = plucker(P);
      const s = orientation(P)!;
      expect(hodgeResidual(THETA_CLASS, p)).toBeLessThan(1e-15);
      expect(selfIntersection(THETA_CLASS, s)).toBe(2);
    }
  });

  it('on E × E′ the fibre classes have square 0 and meet once', () => {
    const O: Omega = [[cx(0.2, 1.3), cx(0)], [cx(0), cx(-0.4, 0.9)]];
    const P = periodMatrix(O);
    const s = orientation(P)!;
    const p = plucker(P);
    expect(hodgeResidual(FIBRE_1, p)).toBe(0);
    expect(hodgeResidual(FIBRE_2, p)).toBe(0);
    expect(selfIntersection(FIBRE_1, s)).toBe(0);
    expect(selfIntersection(FIBRE_2, s)).toBe(0);
    expect(intersection(FIBRE_1, FIBRE_2, s)).toBe(1);
    // Their sum is the theta class of the product.
    expect(selfIntersection([0, 1, 0, 0, 1, 0], s)).toBe(2);
    const search = searchHodgeClasses(P, 2)!;
    expect(search.rank).toBeGreaterThanOrEqual(2);
    expect(search.positive).toBe(true);
  });

  it('the intersection form is symmetric and E·E is twice the Pfaffian-type expression', () => {
    const rand = seededRandom(9);
    for (let t = 0; t < 100; t++) {
      const e = Array.from({ length: 6 }, () => Math.floor(rand() * 7) - 3);
      const f = Array.from({ length: 6 }, () => Math.floor(rand() * 7) - 3);
      expect(intersection(e, f, 1)).toBe(intersection(f, e, 1));
      expect(selfIntersection(e, 1)).toBe(2 * (e[0] * e[5] - e[1] * e[4] + e[2] * e[3]));
      expect(selfIntersection(e, -1) + selfIntersection(e, 1)).toBe(0);
    }
  });

  it('a generic non-symmetric Ω has no (1,1) class with entries up to 3', () => {
    const O: Omega = [[cx(0.137, 1.21), cx(0.311, 0.172)], [cx(-0.263, 0.094), cx(0.419, 0.887)]];
    const search = searchHodgeClasses(periodMatrix(O), 3)!;
    expect(search.found.length).toBe(0);
    expect(search.rank).toBe(0);
    expect(search.positive).toBe(false);
    expect(search.nearestMiss!.residual).toBeGreaterThan(1e-6);
  });

  it('the constructed torus has exactly the class T₁₃ − T₂₄, of negative square, and no positive class', () => {
    const O = negativeOmega(cx(0.271828, 1.1415926), cx(-0.1732, 0.9414213), cx(0.3162277, 0.2236068));
    const P = periodMatrix(O);
    const s = orientation(P)!;
    expect(hodgeResidual(NEGATIVE_CLASS, plucker(P))).toBeLessThan(1e-12);
    expect(selfIntersection(NEGATIVE_CLASS, s)).toBe(-2);
    const search = searchHodgeClasses(P, 3)!;
    expect(search.rank).toBe(1);
    expect(search.found.map((c) => c.e)).toEqual([NEGATIVE_CLASS]);
    expect(search.positive).toBe(false);
    expect(search.nearestMiss!.residual).toBeGreaterThan(1e-6);
  });

  it('the pairing is linear, and eigenvalues of small symmetric matrices are right', () => {
    const p = plucker(periodMatrix(randomSymmetric(seededRandom(4))));
    const a = sigmaPairing([1, 2, 0, 0, 0, 1], p);
    const b = sigmaPairing([0, 1, 0, 3, 0, 0], p);
    const c = sigmaPairing([1, 3, 0, 3, 0, 1], p);
    expect(c.re).toBeCloseTo(a.re + b.re, 12);
    expect(c.im).toBeCloseTo(a.im + b.im, 12);
    expect(hodgeResidual([0, 0, 0, 0, 0, 0], p)).toBeNull();
    expect(symmetricEigenvalues([[0, 1], [1, 0]]).map((x) => +x.toFixed(10))).toEqual([1, -1]);
    expect(symmetricEigenvalues([[2, 0, 0], [0, -3, 0], [0, 0, 1]])).toEqual([2, 1, -3]);
  });
});

import { describe, expect, it, vi } from 'vitest';
import {
  cabs, cmDiscriminant, cx, exactHomRank, gcd, mobius, nearestRelation, neronSeveriRank, normaliseQuadratic, pairing, periods,
  quadraticToComplex, reduceTau, relationMatrix, relationsNear, rankOf, SPECIAL_TAUS,
} from '@/lib/hodge/lattice';

vi.setConfig({ testTimeout: 30_000 });

describe('lattices and Hodge classes on a product of elliptic curves', () => {
  it('reduces τ to the fundamental domain with a matrix that really maps it there', () => {
    for (const t of [cx(3.7, 0.2), cx(-0.4, 0.05), cx(0.1, 3)]) {
      const { tau, matrix } = reduceTau(t);
      expect(Math.abs(tau.re)).toBeLessThanOrEqual(0.5 + 1e-12);
      expect(tau.re ** 2 + tau.im ** 2).toBeGreaterThanOrEqual(1 - 1e-9);
      const mapped = mobius(matrix, t)!;
      expect(cabs(cx(mapped.re - tau.re, mapped.im - tau.im))).toBeLessThan(1e-9);
      expect(matrix[0][0] * matrix[1][1] - matrix[0][1] * matrix[1][0]).toBe(1);
    }
    expect(() => reduceTau(cx(0, -1))).toThrow();
    expect(mobius([[0, 1], [0, 0]], cx(0, 1))).toBeNull();
    expect(periods(cx(0.3, 1.2))[1]).toEqual(cx(0.3, 1.2));
  });

  it('counts curve classes on E × E′ exactly: 2 generically different fields, 4 for the same CM field', () => {
    const { square, hexagonal, sqrt2 } = SPECIAL_TAUS;
    expect(neronSeveriRank(exactHomRank(square, square))).toBe(4);
    expect(neronSeveriRank(exactHomRank(hexagonal, hexagonal))).toBe(4);
    expect(neronSeveriRank(exactHomRank(square, { a: 1, b: 2, c: 3, D: 4 }))).toBe(4); // (1 + 4i)/3 is in ℚ(i)
    expect(neronSeveriRank(exactHomRank(square, sqrt2))).toBe(2);
    expect(neronSeveriRank(exactHomRank(sqrt2, { a: 0, b: 3, c: 1, D: 8 }))).toBe(4); // 3√−8 = 6√−2
    expect(() => exactHomRank({ a: 1, b: 0, c: 1, D: 1 }, square)).toThrow();
    expect(normaliseQuadratic({ a: 0, b: 1, c: 1, D: 12 })).toEqual({ a: 0, b: 2, c: 1, D: 3 });
  });

  it('finds numerically the relations that exact arithmetic predicts', () => {
    const i = quadraticToComplex(SPECIAL_TAUS.square);
    // E × E with τ = i: the diagonal (τ₂ − τ₁ = 0) and complex multiplication (τ₁τ₂ + 1 = 0).
    const rel = relationsNear(i, i, 2);
    expect(rel.length).toBe(2);
    for (const r of rel) expect(cabs(pairing(r.coefficients, i, i))).toBeLessThan(1e-12);
    // Isogenous but without CM: τ₂ = 2τ₁ for a transcendental-looking τ₁ gives exactly one relation.
    const t = cx(0.1234567, 1.3456789);
    const r2 = relationsNear(t, cx(2 * t.re, 2 * t.im), 3, 1e-9);
    expect(r2.length).toBe(1);
    const M = relationMatrix(r2[0].coefficients);
    const image = mobius(M, t)!;
    expect(cabs(cx(image.re - 2 * t.re, image.im - 2 * t.im))).toBeLessThan(1e-9);
    expect(Math.abs(M[0][0] * M[1][1] - M[0][1] * M[1][0])).toBe(2);
    // Unrelated curves: no small relation, and the nearest is a real distance away.
    expect(relationsNear(t, cx(-0.31, 1.07), 3).length).toBe(0);
    expect(nearestRelation(t, cx(-0.31, 1.07), 3).residual).toBeGreaterThan(1e-4);
  });

  it('computes the CM discriminant and small helpers', () => {
    expect(cmDiscriminant(SPECIAL_TAUS.square)).toBe(-4);
    expect(cmDiscriminant(SPECIAL_TAUS.hexagonal)).toBe(-3);
    expect(cmDiscriminant(SPECIAL_TAUS.sqrt2)).toBe(-8);
    expect(gcd(12, -18)).toBe(6);
    expect(rankOf([[1, 2], [2, 4], [0, 1]])).toBe(2);
    expect(rankOf([])).toBe(0);
  });
});

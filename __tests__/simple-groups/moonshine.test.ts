import { describe, it, expect } from 'vitest';
import {
  C4_IMPOSTOR,
  MOONSHINE_ROWS,
  decompositionSum,
  jCoefficients,
  jInvariant,
  reduceTau,
} from '@/lib/simple-groups/moonshine';

describe('j-invariant coefficients (OEIS A000521)', () => {
  it('are exact', () => {
    const c = jCoefficients(8).map(String);
    expect(c).toEqual([
      '1', '744', '196884', '21493760', '864299970', '20245856256', '333202640600', '4252023300096',
    ]);
  });
});

describe('Monster decompositions', () => {
  it('add up to the coefficients of j − 744', () => {
    const c = jCoefficients(6);
    for (const row of MOONSHINE_ROWS) {
      expect(decompositionSum(row)).toBe(row.coefficient);
      expect(c[row.n + 1]).toBe(row.coefficient);
    }
  });

  it('include McKay’s and Thompson’s observations', () => {
    expect(MOONSHINE_ROWS[0].multiplicities).toEqual([1, 1]);
    expect(MOONSHINE_ROWS[1].multiplicities).toEqual([1, 1, 1]);
    expect(MOONSHINE_ROWS[2].multiplicities).toEqual([2, 2, 1, 1]);
  });

  it('cannot be decided by dimensions alone at q⁴', () => {
    expect(decompositionSum(C4_IMPOSTOR)).toBe(MOONSHINE_ROWS[3].coefficient);
  });
});

describe('numerical j', () => {
  const close = (a: number, b: number, tol = 1e-6) => expect(Math.abs(a - b)).toBeLessThan(tol * Math.max(1, Math.abs(b)));

  it('takes the classical special values', () => {
    close(jInvariant({ re: 0, im: 1 }).re, 1728);
    const rho = jInvariant({ re: -0.5, im: Math.sqrt(3) / 2 });
    expect(Math.hypot(rho.re, rho.im)).toBeLessThan(1e-3);
    close(jInvariant({ re: 0, im: Math.sqrt(2) }).re, 8000); // j(i√2) = 20³
    close(jInvariant({ re: 0.5, im: Math.sqrt(7) / 2 }).re, -3375); // j((1+√−7)/2) = −15³
  });

  it('is invariant under τ ↦ −1/τ and τ ↦ τ + 1', () => {
    const tau = { re: 0.23, im: 0.41 };
    const a = jInvariant(tau);
    const r2 = tau.re ** 2 + tau.im ** 2;
    const b = jInvariant({ re: -tau.re / r2, im: tau.im / r2 });
    const c = jInvariant({ re: tau.re + 3, im: tau.im });
    close(a.re, b.re, 1e-8);
    close(a.im, c.im, 1e-8);
    expect(reduceTau(tau).tau.re ** 2 + reduceTau(tau).tau.im ** 2).toBeGreaterThanOrEqual(1 - 1e-9);
  });
});

describe('j near a cusp', () => {
  it('stays finite where E₄³ − E₆² would round to zero', () => {
    // τ = 0.1i reduces to 10i, where q ≈ 5·10⁻²⁸ and j = q⁻¹ + 744 + O(q)
    const j = jInvariant({ re: 0, im: 0.1 });
    expect(Number.isFinite(j.re) && Number.isFinite(j.im)).toBe(true);
    expect(j.re / (Math.exp(20 * Math.PI) + 744)).toBeCloseTo(1, 9);
  });
});

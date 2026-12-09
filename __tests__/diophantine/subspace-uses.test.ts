import { describe, expect, it } from 'vitest';
import { decimalExponents, largestSUnit, lll, lllApproximations, lllSnapshots, smoothNumbers, sUnitSolutions, vectorApproximation, approximationLattice } from '@/lib/diophantine/subspace';
import { numberValue } from '@/lib/diophantine/numbers';

describe('replaying LLL', () => {
  it('ends on the basis lll returns, for every weight on the slider', () => {
    const alphas = [numberValue('sqrt2', 80), numberValue('sqrt3', 80), numberValue('cbrt2', 80)];
    for (const k of [2, 12, 24]) {
      const lattice = approximationLattice(alphas, k);
      const { basis, steps } = lll(lattice);
      const snaps = lllSnapshots(lattice, steps);
      expect(snaps).toHaveLength(steps.length + 1);
      expect(snaps[0]).toEqual(lattice);
      expect(snaps[snaps.length - 1]).toEqual(basis);
      const best = lllApproximations(alphas, k).results[0];
      expect(Number.isFinite(best.dirichletRatio)).toBe(true);
      expect(vectorApproximation(alphas, basis[0])).not.toBeNull();
    }
    expect(vectorApproximation(alphas, [BigInt(0), BigInt(1)])).toBeNull();
  });
});

describe('S-unit equations', () => {
  it('recovers de Weger’s 63 solutions for S = {2, 3, 5, 7}, and nothing beyond', () => {
    const s = sUnitSolutions([2, 3, 5, 7], 1e10);
    expect(s).toHaveLength(63);
    expect(sUnitSolutions([2, 3, 5, 7], 1e12)).toHaveLength(63);
    expect(largestSUnit(s)![2]).toBeLessThan(1e7);
    expect(sUnitSolutions([2, 3, 5], 1e12)).toHaveLength(17);
    expect(largestSUnit([])).toBeNull();
    expect(smoothNumbers([2], Number.NaN)).toEqual([1]);
  });
});

describe('Ridout: decimal approximations', () => {
  it('gives exponents that fall towards 1', () => {
    const steps = decimalExponents(numberValue('cbrt2', 400), 10, 300);
    expect(steps.length).toBeGreaterThan(250);
    for (const s of steps) expect(Number.isFinite(s.exponent) && s.exponent >= 1).toBe(true);
    // Beyond k = 50, nothing beats exponent 1.2 for ∛2.
    expect(steps.filter((s) => s.k > 50 && s.exponent > 1.2)).toHaveLength(0);
    expect(decimalExponents(numberValue('sqrt2', 60), Number.NaN, Number.NaN)).toHaveLength(1);
    // Precision runs out gracefully.
    expect(decimalExponents(numberValue('sqrt2', 60), 10, 300).length).toBeLessThanOrEqual(40);
  });
});

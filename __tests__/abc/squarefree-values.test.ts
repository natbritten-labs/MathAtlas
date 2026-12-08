import { describe, expect, it } from 'vitest';
import { factor } from '@/lib/abc/factor';
import {
  countSquarefreeValues,
  evalPoly,
  isSquarefreeNumber,
  predictedSquarefreeShare,
  rootsModulo,
  SQUAREFREE_POLYNOMIALS,
} from '@/lib/abc/squarefree-values';

const poly = (id: string) => SQUAREFREE_POLYNOMIALS.find((p) => p.id === id)!;

describe('squarefree values of polynomials', () => {
  it('tests squarefreeness exactly', () => {
    for (let m = 1; m <= 5000; m++) {
      const sf = factor(BigInt(m)).factors.every((f) => f.e === 1);
      expect(isSquarefreeNumber(m), String(m)).toBe(sf);
    }
    // Large cases: a square of a big prime, and a product of two big primes.
    expect(isSquarefreeNumber(1000003 * 1000003)).toBe(false);
    expect(isSquarefreeNumber(1000003 * 999983)).toBe(true);
    expect(isSquarefreeNumber(4 * 1000003 * 999983)).toBe(false);
    expect(isSquarefreeNumber(0)).toBe(false);
  });

  it('agrees with factoring on values of n³ + 2', () => {
    const f = poly('n3+2');
    for (let n = 1; n <= 400; n += 7) {
      const v = evalPoly(f.coeffs, n);
      expect(isSquarefreeNumber(v)).toBe(factor(BigInt(v)).factors.every((x) => x.e === 1));
    }
  });

  it('counts roots modulo p²', () => {
    expect(rootsModulo([1, 0, 1], 4)).toBe(0); // n² + 1 is never divisible by 4
    expect(rootsModulo([1, 0, 1], 25)).toBe(2);
    expect(rootsModulo([1, 0, 1], 9)).toBe(0);
  });

  it('matches the predicted share for n² + 1 (about 0.8949) and n³ + 2', () => {
    for (const [id, N] of [['n2+1', 20_000], ['n3+2', 10_000], ['n4+2', 3000]] as const) {
      const f = poly(id);
      const share = countSquarefreeValues(f, 0, N) / N;
      expect(Math.abs(share - predictedSquarefreeShare(f.coeffs)), id).toBeLessThan(0.01);
    }
    expect(predictedSquarefreeShare([1, 0, 1])).toBeCloseTo(0.8949, 3);
  });

  it('keeps every value below 2^53', () => {
    for (const f of SQUAREFREE_POLYNOMIALS) {
      expect(Math.abs(evalPoly(f.coeffs, f.maxN))).toBeLessThan(Number.MAX_SAFE_INTEGER);
      expect(f.maxN).toBeGreaterThan(1000);
    }
  });
});

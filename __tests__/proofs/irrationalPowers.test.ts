import { describe, expect, it } from 'vitest';
import { classifyPair, constructiveWitness, familyWitnesses, frac, multiplySurds, surd, surdText } from '@/lib/proofs/irrationalPowers';

const half = frac(1, 2);
const zero = frac(0);
const one = frac(1);

describe('irrational powers in the family 2^(p + q√2)', () => {
  it('multiplies exponents exactly in ℚ(√2)', () => {
    // (√2/2) · √2 = 1
    expect(multiplySurds(surd(zero, half), surd(zero, one))).toEqual({ x: frac(1), y: frac(0) });
    // (1 + √2)(1 − √2) = −1
    expect(multiplySurds(surd(one, one), surd(one, frac(-1)))).toEqual({ x: frac(-1), y: frac(0) });
    expect(surdText(surd(zero, half))).toBe('√2/2');
    expect(surdText(surd(frac(-3, 2), frac(-1)))).toBe('-3/2 − √2');
  });

  it('settles Jarden’s two cases with Gelfond–Schneider but not elementarily', () => {
    // Case 1: a = b = √2, a = 2^(1/2).
    const case1 = classifyPair(surd(half, zero), surd(zero, one), 'transcendence');
    expect(case1.a.status).toBe('irrational');
    expect(case1.power.status).toBe('irrational');
    expect(case1.witness).toBe(false);
    expect(classifyPair(surd(half, zero), surd(zero, one), 'elementary').power.status).toBe('not known');
    // Case 2: a = √2^√2 = 2^(√2/2), b = √2, aᵇ = 2.
    const case2 = classifyPair(surd(zero, half), surd(zero, one), 'transcendence');
    expect(case2.witness).toBe(true);
    expect(case2.exponent).toEqual({ x: frac(1), y: frac(0) });
    expect(classifyPair(surd(zero, half), surd(zero, one), 'elementary').a.status).toBe('not known');
  });

  it('finds witnesses only with the transcendence theorems', () => {
    expect(familyWitnesses(2, 'elementary')).toHaveLength(0);
    const ws = familyWitnesses(2, 'transcendence');
    expect(ws.length).toBeGreaterThan(0);
    for (const w of ws) {
      expect(w.alpha.y.n).not.toBe(0);
      expect(w.b.y.n).not.toBe(0);
      expect(w.exponent.y.n).toBe(0);
      expect(w.exponent.x.d).toBe(1);
    }
    expect(familyWitnesses(-5, 'transcendence')).toHaveLength(0);
    expect(familyWitnesses(99, 'transcendence').length).toBeGreaterThanOrEqual(ws.length);
  });

  it('builds the constructive witness √2^(log₂ m²) = m', () => {
    expect(constructiveWitness(3)).toMatchObject({ m: 3, bIrrational: true, oddFactor: 3 });
    expect(constructiveWitness(12)).toMatchObject({ bIrrational: true, oddFactor: 3 });
    expect(constructiveWitness(8)).toMatchObject({ bIrrational: false, exponentIfRational: 6 });
    expect(constructiveWitness(Number.NaN).m).toBe(2);
    expect(constructiveWitness(1e12).m).toBe(1_000_000);
    // √2^(log₂ 9) = 3 numerically
    expect(Math.SQRT2 ** Math.log2(9)).toBeCloseTo(3, 12);
  });

  it('rejects a zero denominator', () => {
    expect(() => frac(1, 0)).toThrow();
  });
});

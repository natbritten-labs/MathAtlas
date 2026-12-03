import { describe, it, expect } from 'vitest';
import {
  mod,
  modAdd,
  modMul,
  modPow,
  modPowSteps,
  isUnit,
  modInverse,
  primitiveRoots,
  chineseRemainder,
} from '@/lib/number-theory/modular';

describe('mod', () => {
  it('returns value in [0, m)', () => {
    expect(mod(7, 3)).toBe(1);
    expect(mod(10, 5)).toBe(0);
  });

  it('handles negative values correctly', () => {
    expect(mod(-3, 5)).toBe(2);
    expect(mod(-1, 7)).toBe(6);
    expect(mod(-10, 3)).toBe(2);
  });
});

describe('modAdd', () => {
  it('computes modular addition', () => {
    expect(modAdd(3, 5, 7)).toBe(1);
    expect(modAdd(10, 5, 6)).toBe(3);
  });
});

describe('modMul', () => {
  it('computes modular multiplication', () => {
    expect(modMul(3, 5, 7)).toBe(1);
    expect(modMul(4, 3, 5)).toBe(2);
  });
});

describe('modPow', () => {
  it('computes modular exponentiation', () => {
    expect(modPow(2, 10, 1000)).toBe(24);
    expect(modPow(3, 4, 5)).toBe(1);
    expect(modPow(2, 0, 7)).toBe(1);
  });

  it('returns 0 when m = 1', () => {
    expect(modPow(5, 3, 1)).toBe(0);
  });

  it('handles Fermat little theorem: a^(p-1) ≡ 1 (mod p)', () => {
    expect(modPow(2, 6, 7)).toBe(1);
    expect(modPow(3, 10, 11)).toBe(1);
  });
});

describe('modPowSteps', () => {
  it('returns bits and steps', () => {
    const result = modPowSteps(2, 10, 1000);
    expect(result.bits).toBeDefined();
    expect(result.steps.length).toBeGreaterThan(0);
    // Final step should have result matching modPow
    expect(result.steps[result.steps.length - 1].result).toBe(24);
  });
});

describe('isUnit', () => {
  it('returns true for coprime values', () => {
    expect(isUnit(3, 7)).toBe(true);
    expect(isUnit(1, 5)).toBe(true);
  });

  it('returns false for non-coprime values', () => {
    expect(isUnit(2, 4)).toBe(false);
    expect(isUnit(0, 5)).toBe(false);
  });
});

describe('modInverse', () => {
  it('finds inverse when it exists', () => {
    // 3 * 5 = 15 ≡ 1 (mod 7)
    expect(modInverse(3, 7)).toBe(5);
    // 2 * 4 = 8 ≡ 1 (mod 7)
    expect(modInverse(2, 7)).toBe(4);
  });

  it('returns null when inverse does not exist', () => {
    expect(modInverse(2, 4)).toBeNull();
    expect(modInverse(6, 3)).toBeNull();
  });

  it('verifies a * a^(-1) ≡ 1 (mod m)', () => {
    const inv = modInverse(5, 11);
    expect(inv).not.toBeNull();
    expect(mod(5 * inv!, 11)).toBe(1);
  });
});

describe('primitiveRoots', () => {
  it('returns [1] for n = 2', () => {
    expect(primitiveRoots(2)).toEqual([1]);
  });

  it('finds primitive roots mod 7', () => {
    const roots = primitiveRoots(7);
    expect(roots).toEqual([3, 5]);
  });

  it('finds primitive roots mod 5', () => {
    const roots = primitiveRoots(5);
    expect(roots).toEqual([2, 3]);
  });

  it('returns empty for n <= 1', () => {
    expect(primitiveRoots(0)).toEqual([]);
    expect(primitiveRoots(1)).toEqual([]);
  });
});

describe('chineseRemainder', () => {
  it('solves a simple CRT system', () => {
    // x ≡ 2 (mod 3), x ≡ 3 (mod 5)
    const result = chineseRemainder([
      { residue: 2, modulus: 3 },
      { residue: 3, modulus: 5 },
    ]);
    expect(result).not.toBeNull();
    expect(result!.solution).toBe(8);
    expect(result!.modulus).toBe(15);
  });

  it('solves a three-congruence system', () => {
    // x ≡ 1 (mod 2), x ≡ 2 (mod 3), x ≡ 3 (mod 5)
    const result = chineseRemainder([
      { residue: 1, modulus: 2 },
      { residue: 2, modulus: 3 },
      { residue: 3, modulus: 5 },
    ]);
    expect(result).not.toBeNull();
    expect(result!.solution).toBe(23);
    expect(result!.modulus).toBe(30);
  });

  it('returns null for non-coprime moduli', () => {
    const result = chineseRemainder([
      { residue: 1, modulus: 4 },
      { residue: 2, modulus: 6 },
    ]);
    expect(result).toBeNull();
  });

  it('returns null for empty congruences', () => {
    expect(chineseRemainder([])).toBeNull();
  });
});

import { describe, it, expect } from 'vitest';
import {
  mod,
  modPow,
  modInverse,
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

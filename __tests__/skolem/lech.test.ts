import { describe, expect, it } from 'vitest';
import { lechZeros, pascalModP, powersUpTo } from '@/lib/skolem/lech';

describe('Lech’s example in characteristic p', () => {
  it('vanishes exactly at the powers of p', () => {
    for (const p of [2, 3, 5, 7]) expect(lechZeros(400, p), String(p)).toEqual(powersUpTo(p, 400));
  });

  it('builds Pascal’s triangle mod p', () => {
    expect(pascalModP(4, 2)[4]).toEqual([1, 0, 0, 0, 1]);
    expect(pascalModP(6, 3)[6]).toEqual([1, 0, 0, 2, 0, 0, 1]);
  });
});

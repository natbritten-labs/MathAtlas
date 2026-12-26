import { describe, expect, it } from 'vitest';
import { dot, frequencies, rotaryScore, rotate } from '@/lib/language-models/rope';
import { makeRandom } from '@/lib/quantum-mechanics/random';

describe('rotary positions', () => {
  const r = makeRandom(7);
  const q = Array.from({ length: 16 }, () => r() - 0.5);
  const k = Array.from({ length: 16 }, () => r() - 0.5);

  it('makes the score depend only on the distance between positions', () => {
    for (const offset of [0, 1, 5, 37]) {
      const a = rotaryScore(q, k, offset, 0);
      for (const m of [3, 50, 1000, 123456]) expect(rotaryScore(q, k, m + offset, m)).toBeCloseTo(a, 6);
    }
  });

  it('keeps lengths and leaves position 0 unchanged', () => {
    expect(Math.sqrt(dot(rotate(q, 42), rotate(q, 42)))).toBeCloseTo(Math.sqrt(dot(q, q)), 12);
    expect(Array.from(rotate(q, 0))).toEqual(q);
  });

  it('uses geometrically spaced frequencies from 1 down', () => {
    const f = frequencies(8);
    expect(f[0]).toBe(1);
    expect(f[1] / f[0]).toBeCloseTo(f[3] / f[2], 12);
    expect(f[3]).toBeCloseTo(10000 ** (-6 / 8), 12);
    expect(() => rotate([1, 2, 3], 1)).toThrow();
  });
});

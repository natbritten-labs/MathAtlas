import { describe, expect, it } from 'vitest';
import { START, ascend, edgeSums, isValid, s1Range, structureFrom, volume } from '@/lib/knots/angleStructure';
import { FIGURE_EIGHT_VOLUME, solve } from '@/lib/poincare/ideal';
import { findKnot } from '@/lib/knots/table';

const T = Math.PI / 3;

describe('angle structures on the figure-eight complement', () => {
  it('every structure from structureFrom has edge sums 2π', () => {
    for (const [a, b, s] of [[0.3, 0.9, 1.5], [1.2, 0.4, 2.8], [T, T, 2 * T], [0.1, 2.9, 2.85]]) {
      const st = structureFrom(a, b, s);
      for (const e of edgeSums(st)) expect(e).toBeCloseTo(2 * Math.PI, 12);
      st.tet.forEach((t) => expect(t[0] + t[1] + t[2]).toBeCloseTo(Math.PI, 12));
    }
    expect(isValid(structureFrom(0.3, 0.9, 0.5))).toBe(false); // s1 below |a0 − b0|
    expect(s1Range(0.3, 0.9)[0]).toBeCloseTo(0.6, 12);
  });

  it('the demo starts from a valid angle structure', () => {
    const [a0, b0, s1] = START;
    expect(isValid(structureFrom(a0, b0, s1))).toBe(true);
    const [lo, hi] = s1Range(a0, b0);
    expect(s1).toBeGreaterThan(lo);
    expect(s1).toBeLessThan(hi);
  });

  it('the regular structure has the volume of the complete structure and of KnotInfo’s 4_1', () => {
    const v = volume(structureFrom(T, T, 2 * T));
    expect(v).toBeCloseTo(FIGURE_EIGHT_VOLUME, 12);
    expect(v).toBeCloseTo(solve(null).volume!, 10);
    expect(Math.abs(v - findKnot('4_1')!.volume)).toBeLessThan(1e-9);
  });

  it('gradient ascent climbs to the regular structure from anywhere, staying valid', () => {
    for (const start of [[0.2, 0.3, 2.5], [2.5, 0.2, 2.6], [0.05, 0.05, 3.0], [1.0, 1.9, 1.0]]) {
      let [a, b, s] = start;
      let last = volume(structureFrom(a, b, Math.max(s, s1Range(a, b)[0] + 0.05)));
      for (let i = 0; i < 600; i++) {
        [a, b, s] = ascend(a, b, s);
        const st = structureFrom(a, b, s);
        expect(isValid(st)).toBe(true);
        const v = volume(st);
        expect(Number.isFinite(v)).toBe(true);
        last = v;
      }
      expect(last).toBeCloseTo(FIGURE_EIGHT_VOLUME, 6);
    }
  });

  it('every other structure has less volume', () => {
    for (let i = 0; i < 200; i++) {
      const a = 0.05 + ((i * 0.37) % 2.9);
      const b = 0.05 + ((i * 0.61) % (Math.PI - a - 0.1));
      const [lo, hi] = s1Range(a, b);
      const s = lo + ((i * 0.13) % 1) * (hi - lo);
      const st = structureFrom(a, b, s);
      if (!isValid(st)) continue;
      expect(volume(st)).toBeLessThanOrEqual(FIGURE_EIGHT_VOLUME + 1e-12);
    }
  });
});

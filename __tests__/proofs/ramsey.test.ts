import { describe, expect, it } from 'vitest';
import {
  colouringFromCode,
  continueExhaustive,
  countForCode,
  edgeIndex,
  edgeList,
  monochromaticTriangles,
  pentagonColouring,
  pigeonholeTrace,
  startExhaustive,
} from '@/lib/proofs/ramsey';

const run = (n: number) => {
  let s = startExhaustive(n);
  while (s.next < s.total) s = continueExhaustive(s, 4096);
  return s;
};

describe('R(3, 3) = 6', () => {
  it('indexes edges consistently', () => {
    for (const n of [5, 6]) edgeList(n).forEach(([i, j], e) => {
      expect(edgeIndex(i, j, n)).toBe(e);
      expect(edgeIndex(j, i, n)).toBe(e);
    });
  });

  it('the pentagon and pentagram colouring of K₅ has no monochromatic triangle', () => {
    expect(monochromaticTriangles(5, pentagonColouring())).toHaveLength(0);
    expect(pentagonColouring().filter((c) => c === 0)).toHaveLength(5);
  });

  it('exhausts K₅: exactly 12 of 1024 colourings avoid monochromatic triangles', () => {
    const s = run(5);
    expect(s.total).toBe(1024);
    expect(s.free).toBe(12);
    expect(s.fewest).toBe(0);
    expect(s.histogram.reduce((a, b) => a + b, 0)).toBe(1024);
    expect(monochromaticTriangles(5, colouringFromCode(s.firstFree!, 10))).toHaveLength(0);
  });

  it('exhausts K₆: all 32768 colourings have one, and at least two (Goodman 1959)', () => {
    const s = run(6);
    expect(s.total).toBe(32768);
    expect(s.free).toBe(0);
    expect(s.firstFree).toBeNull();
    expect(s.fewest).toBe(2);
    expect(s.histogram[20]).toBe(2); // all red, all blue
  });

  it('agrees with the slow triangle count', () => {
    for (const code of [0, 1, 12345, 32767, 21845]) expect(countForCode(6, code)).toBe(monochromaticTriangles(6, colouringFromCode(code, 15)).length);
  });

  it('the pigeonhole argument always produces a monochromatic triangle', () => {
    for (let code = 0; code < 32768; code += 37) {
      const c = colouringFromCode(code, 15);
      for (const v of [0, 3, 5]) {
        const t = pigeonholeTrace(c, v);
        const [a, b, d] = t.triangle.vertices;
        expect(new Set([a, b, d]).size).toBe(3);
        for (const [x, y] of [[a, b], [a, d], [b, d]]) expect(c[edgeIndex(x, y, 6)]).toBe(t.triangle.colour);
        for (const u of t.three) expect(c[edgeIndex(v, u, 6)]).toBe(t.colour);
      }
    }
  });

  it('clamps the size', () => {
    expect(startExhaustive(99).n).toBe(6);
    expect(startExhaustive(-1).n).toBe(3);
  });
});

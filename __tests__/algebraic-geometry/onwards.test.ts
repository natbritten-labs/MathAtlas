import { describe, expect, it } from 'vitest';
import { fatReport } from '@/lib/algebraic-geometry/fatPoints';
import { canShrink, corner, cut, edgeLength, isMinimal, nameOf, selfMeeting, shrink, STARTS, type Toric } from '@/lib/algebraic-geometry/toric';

const POINTS: [number, number][] = [[-31, 17], [23, 41], [47, -19], [-13, -43], [7, 5], [-52, -28], [38, 12], [-22, 51], [15, -36], [-44, 33]];
describe('fat points', () => {
  it.each([
    // degree, points, multiplicity, expected, actual
    [3, 9, 1, 1, 1], [2, 2, 2, 0, 1], [4, 5, 2, 0, 1], [6, 10, 2, 0, 0], [4, 9, 1, 6, 6], [10, 10, 3, 6, 6], [5, 6, 2, 3, 3], [3, 9, 1, 1, 1], [12, 10, 4, 0, 0],
  ])('degree %i, %i points ×%i', (d, r, m, expected, actual) => {
    const v = fatReport(POINTS.slice(0, r), Array(r).fill(m), d);
    expect([v.expected, v.actual]).toEqual([expected, actual]);
  });
  it('sees points in special position', () => {
    expect(fatReport([[0, 0], [10, 0], [20, 0], [30, 0]], [1, 1, 1, 1], 2).actual).toBe(3);
  });
});
describe('toric surfaces', () => {
  const sum = (t: Toric) => t.reduce((n, _, i) => n + selfMeeting(t, i), 0);
  it('keeps the sum of self-meetings at 12 − 3n, and undoes a cut', () => {
    expect(STARTS.map((s) => nameOf(s.edges))).toEqual(['the projective plane', 'a line times a line', 'the ruled surface with twist 2']);
    for (const { edges } of STARTS) {
      let t = edges;
      for (let k = 0; k < 9; k++) {
        const i = (k * 5) % t.length;
        const next = cut(t, i);
        expect(selfMeeting(next, i + 1)).toBe(-1);
        expect(shrink(next, i + 1)).toEqual(t);
        t = next;
        expect(sum(t)).toBe(12 - 3 * t.length);
        t.forEach((_, j) => expect(edgeLength(t, j)).toBeGreaterThan(1e-4));
        // corners stay inside every edge line
        t.forEach((_, j) => t.forEach((e) => expect(e.v[0] * corner(t, j)[0] + e.v[1] * corner(t, j)[1] + e.h).toBeGreaterThan(-1e-9)));
      }
      while (!isMinimal(t)) t = shrink(t, t.findIndex((_, i) => canShrink(t, i)));
      expect(nameOf(t)).toBeTruthy();
    }
  });
});

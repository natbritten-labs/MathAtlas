import { describe, expect, it } from 'vitest';
import { contour } from '@/components/PartialDifferentialEquations/shared/contours';

describe('lines of equal height', () => {
  const n = 41;
  const grid = (f: (x: number, y: number) => number) => Float64Array.from({ length: n * n }, (_, i) => f((i % n) + 0.5, Math.floor(i / n) + 0.5));
  it('follow a circle, and close', () => {
    const p = contour(grid((x, y) => Math.hypot(x - 20.3, y - 19.8)), n, n, 11);
    const ends = new Map<string, number>();
    let round = 0;
    for (let k = 0; k < p.length; k += 4) {
      expect(Math.hypot(p[k] - 20.3, p[k + 1] - 19.8)).toBeCloseTo(11, 1);
      round += Math.hypot(p[k + 2] - p[k], p[k + 3] - p[k + 1]);
      for (const e of [0, 2]) {
        const key = `${p[k + e].toFixed(6)},${p[k + e + 1].toFixed(6)}`;
        ends.set(key, (ends.get(key) ?? 0) + 1);
      }
    }
    expect(round / (22 * Math.PI)).toBeCloseTo(1, 2);
    expect([...ends.values()].every((v) => v === 2)).toBe(true);
  });
  it('part the right way at a saddle, and stop at missing values', () => {
    // Middle above the level: the two high corners belong together, so each low corner is cut off alone.
    const cut = (v: number[]) => contour(v, 2, 2, 0);
    for (const v of [[1, -0.5, -0.5, 1], [-0.5, 1, 1, -0.5]]) {
      const p = cut(v);
      expect(p).toHaveLength(8);
      const low = v[0] < 0 ? [[0.5, 0.5], [1.5, 1.5]] : [[1.5, 0.5], [0.5, 1.5]];
      for (const k of [0, 4]) expect(Math.min(...low.map(([x, y]) => Math.max(Math.hypot(p[k] - x, p[k + 1] - y), Math.hypot(p[k + 2] - x, p[k + 3] - y))))).toBeLessThan(0.5);
    }
    expect(cut([1, -1, -1, NaN])).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import { cosine, nearest, principal } from '@/lib/language-models/vectors';
import { makeRandom } from '@/lib/quantum-mechanics/random';

describe('vector geometry', () => {
  it('measures cosine similarity', () => {
    expect(cosine([1, 0], [0, 1])).toBe(0);
    expect(cosine([1, 2], [2, 4])).toBeCloseTo(1, 12);
    expect(cosine([1, 2], [-1, -2])).toBeCloseTo(-1, 12);
    expect(cosine([0, 0], [1, 1])).toBe(0);
  });

  it('finds nearest rows by direction, skipping excluded ones', () => {
    const table = [1, 0, 0, 1, 1, 1, -1, 0];
    expect(nearest(table, 2, [1, 0.1], 2).map((r) => r.id)).toEqual([0, 2]);
    expect(nearest(table, 2, [1, 0.1], 1, new Set([0]))[0].id).toBe(2);
  });

  it('recovers the axes of a stretched cloud, and its variances', () => {
    const r = makeRandom(4);
    const g = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
    const n = 4000;
    const c = Math.cos(0.5);
    const s = Math.sin(0.5);
    const table = new Float64Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = 3 * g();
      const b = 1 * g();
      table[i * 3] = c * a - s * b;
      table[i * 3 + 1] = s * a + c * b;
      table[i * 3 + 2] = 0.1 * g();
    }
    const p = principal(table, 3, 2);
    expect(Math.abs(p.directions[0][0] * c + p.directions[0][1] * s)).toBeCloseTo(1, 2);
    expect(p.variances[0]).toBeCloseTo(9, 0);
    expect(p.variances[1]).toBeCloseTo(1, 0);
    // The directions are orthogonal unit vectors.
    const dot = p.directions[0].reduce((t, v, i) => t + v * p.directions[1][i], 0);
    expect(Math.abs(dot)).toBeLessThan(1e-6);
    expect(p.total).toBeGreaterThan(p.variances[0] + p.variances[1]);
  });
});

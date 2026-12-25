import { describe, expect, it } from 'vitest';
import { clipPath } from '@/lib/algebraic-geometry/clip';

describe('cutting a path to a box', () => {
  it('leaves a path inside the box alone', () => {
    const p: [number, number][] = [[0, 0], [10, 5], [3, 9], [0, 0]];
    expect(clipPath(p, -100, 100)).toEqual([p]);
  });
  it('keeps every piece inside the box, on the original segments', () => {
    const parts = clipPath([[0, 0], [1e9, 5e8], [-1e9, 5e8], [-20, 10]], -100, 100);
    expect(parts).toHaveLength(2);
    for (const [x, y] of parts.flat()) expect(Math.max(Math.abs(x), Math.abs(y))).toBeLessThanOrEqual(100.001);
    expect(parts[0]).toEqual([[0, 0], [100, 50]]);
    expect(parts[1][1]).toEqual([-20, 10]);
  });
  it('drops segments that miss the box and breaks at missing points', () => {
    expect(clipPath([[200, 0], [0, 900]], -100, 100)).toEqual([]);
    expect(clipPath([[200, -50], [200, 50]], -100, 100)).toEqual([]);
    expect(clipPath([[0, 0], [1, 1], [NaN, 0], [2, 2], [3, 3]], -100, 100)).toHaveLength(2);
  });
  it('keeps a line that crosses the whole box', () => {
    expect(clipPath([[-1e8, 7], [1e8, 7]], -100, 100)).toHaveLength(1);
  });
});

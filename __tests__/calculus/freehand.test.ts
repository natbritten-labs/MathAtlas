import { describe, expect, it } from 'vitest';
import {
  bridged,
  fillFrom,
  gaussianSmooth,
  gridDerivative,
  gridX,
  gridZeroCrossings,
  makeGrid,
  paintSegment,
} from '@/lib/calculus/freehand';

describe('freehand strokes as functions', () => {
  it('paints a stroke onto every grid cell it crosses, in either direction', () => {
    const g = makeGrid(0, 10, 11);
    paintSegment(g, 0, 0, 4, 8);
    paintSegment(g, 10, 0, 7, 3);
    expect(Array.from(g.ys.slice(0, 5))).toEqual([0, 2, 4, 6, 8]);
    expect(g.ys[5]).toBeNaN();
    expect(g.ys[7]).toBeCloseTo(3, 12);
    expect(g.ys[10]).toBe(0);
    const b = bridged(g)!;
    expect(b.start).toBe(0);
    expect(b.end).toBe(10);
    // straight bridge from (4, 8) to (7, 3)
    expect(b.values[5]).toBeCloseTo(8 - 5 / 3, 12);
  });

  it('differentiates a sampled sine into a cosine', () => {
    const g = makeGrid(-Math.PI, Math.PI, 401);
    fillFrom(g, Math.sin);
    const { start, end, values } = bridged(g)!;
    const smooth = gaussianSmooth(values, start, end, 2);
    const d = gridDerivative(smooth, start, end, gridX(g, 1) - gridX(g, 0));
    // away from the ends the light smoothing barely changes the slope
    for (let i = 40; i <= 360; i += 20) expect(d[i]).toBeCloseTo(Math.cos(gridX(g, i)), 2);
    const zeros = gridZeroCrossings(d, start, end, (i) => gridX(g, i));
    expect(zeros.map((z) => z.direction)).toEqual([1, -1]);
    expect(zeros[0].x).toBeCloseTo(-Math.PI / 2, 3);
    expect(zeros[1].x).toBeCloseTo(Math.PI / 2, 3);
  });

  it('smoothing preserves straight lines away from the ends and removes noise', () => {
    const g = makeGrid(0, 1, 201);
    let seed = 1;
    const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 0.02;
    fillFrom(g, (x) => 3 * x + 1 + noise());
    const { start, end, values } = bridged(g)!;
    const d = gridDerivative(gaussianSmooth(values, start, end, 6), start, end, 1 / 200);
    for (let i = 30; i <= 170; i += 10) expect(Math.abs(d[i] - 3)).toBeLessThan(0.3);
  });
});

import { describe, expect, it } from 'vitest';
import { bottomOf, copyNear, DIVES, periodNear, shift, sizeOfCopy } from '@/lib/fractals/dive';
import { escapeDirect } from '@/lib/fractals/escape';
import { fixedPoint, fromFixed } from '@/lib/fractals/fixed';

const M = { kind: 'mandelbrot' } as const;

describe('small copies of the Mandelbrot set', () => {
  it('finds the period-3 copy on the needle', () => {
    const copy = copyNear(fixedPoint(-1.75, 0.002), 0.02)!;
    expect(copy.period).toBe(3);
    expect(fromFixed(copy.centre.re)).toBeCloseTo(-1.7548776662466927, 12);
    expect(copy.size[1]).toBeCloseTo(0, 12);
    expect(copy.size[0]).toBeCloseTo(0.019, 3);
  });

  it('gives the whole set size 1 and finds nothing far outside', () => {
    expect(sizeOfCopy(fixedPoint(0, 0), 1)).toEqual([1, -0]);
    expect(periodNear(fixedPoint(2, 2), 0.1, 100)).toBe(0);
  });

  it.each(DIVES.map((d, i) => [i, d] as const))('dive %i ends at a copy, placed and turned as its size says', (_, dive) => {
    const { centre, period, size: [x, y] } = bottomOf(dive);
    // The body of the whole set reaches 0.25 to the right of 0 and 0.75 to the left, and so does the copy's
    const at = (s: number) => escapeDirect(M, shift(centre, x * s, y * s), period * 60);
    expect(at(0.22)).toBe(-1);
    expect(at(-0.7)).toBe(-1);
    expect(at(0.32)).toBeGreaterThan(0);
  });

  it('is as small as the words say, if the whole set were as wide as the visible universe', () => {
    const [hand, sand, cell] = DIVES.map((d) => Math.hypot(...bottomOf(d).size) * 8.8e26); // metres
    expect(hand).toBeGreaterThan(0.05);
    expect(hand).toBeLessThan(0.2);
    expect(sand).toBeGreaterThan(6e-5);
    expect(sand).toBeLessThan(2e-3);
    expect(cell).toBeGreaterThan(5e-6);
    expect(cell).toBeLessThan(1e-5);
  });
});

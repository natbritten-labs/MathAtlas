import { describe, expect, it } from 'vitest';
import { escapeDirect } from '@/lib/fractals/escape';
import { fixedPoint, fromFixed } from '@/lib/fractals/fixed';
import { PLACES, locate, repeatRatio } from '@/lib/fractals/places';
import { MIN_HALF, offsetPoint, sampleView } from '@/lib/fractals/scene';

describe('the places offered', () => {
  it.each(PLACES.map((p) => [p.name, p] as const))('%s is on the boundary: some points in view escape and some do not, or nearly', (_n, p) => {
    const centre = locate(p);
    expect(p.half).toBeGreaterThan(MIN_HALF);
    const { base, stuck } = sampleView({ family: { kind: 'mandelbrot' }, view: { centre, half: p.half }, steps: p.steps }, 1.4);
    expect(base).toBeGreaterThanOrEqual(0);
    expect(stuck).toBeLessThan(0.6);
    // The steps given are enough: hardly anything more escapes with twice as many.
    const more = sampleView({ family: { kind: 'mandelbrot' }, view: { centre, half: p.half }, steps: 2 * p.steps }, 1.4);
    expect(stuck - more.stuck).toBeLessThan(0.05);
  });
  it('centres the copies on points whose orbit returns to 0', () => {
    for (const p of PLACES.filter((q) => q.copy)) {
      const centre = locate(p);
      expect(escapeDirect({ kind: 'mandelbrot' }, centre, 5000)).toBe(-1);
      expect(escapeDirect({ kind: 'mandelbrot' }, offsetPoint({ centre, half: 1 }, 2 * p.half, 0), 20000)).toBeGreaterThan(0);
    }
  });
  it('states the right ratio for the point with three arms', () => {
    expect(repeatRatio(PLACES.find((p) => p.name === 'A point with three arms')!)).toBeCloseTo(1.33, 2);
    // c = −2 has its critical orbit land on the fixed point 2, of multiplier 4.
    expect(repeatRatio({ name: '', half: 1, steps: 1, note: '', branch: [-2, 0, 2, 1] })).toBeCloseTo(4, 12);
    expect(fromFixed(fixedPoint(0.1, 0).re)).toBe(0.1);
  });
});

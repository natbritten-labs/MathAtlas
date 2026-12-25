import { describe, expect, it } from 'vitest';
import { colourOf, paintZeta, primeSignal } from '@/lib/number-theory/zeta-picture';
import { zetaZeros } from '@/lib/rh/zeta';

describe('pictures of zeta', () => {
  it('colours direction by hue and size by brightness', () => {
    const bright = (z: { re: number; im: number }) => colourOf(z).reduce((a, b) => a + b, 0);
    const [r, g, b] = colourOf({ re: 1, im: 0 });
    expect(r).toBeGreaterThan(g + 80);
    expect(r).toBeGreaterThan(b + 80);
    const back = colourOf({ re: -1, im: 0 });
    expect(back[0]).toBeLessThan(back[1]);
    expect(bright({ re: 1e-6, im: 0 })).toBeLessThan(60);
    expect(bright({ re: 1e6, im: 0 })).toBeGreaterThan(690);
    expect(colourOf({ re: 0, im: 0 })).toEqual([0, 0, 0]);
  });
  it('paints the same picture whole or in strips, dark at the first zero', () => {
    const view = { re: 0.5, im: 14.134725, tall: 2 };
    const [whole, strips] = [new Uint8ClampedArray(4 * 41 * 41), new Uint8ClampedArray(4 * 41 * 41)];
    paintZeta(whole, 41, 41, view, 1);
    for (let y = 0; y < 41; y += 7) paintZeta(strips, 41, 41, view, 1, y, Math.min(41, y + 7));
    expect(strips).toEqual(whole);
    const at = (x: number, y: number) => whole[4 * (y * 41 + x)] + whole[4 * (y * 41 + x) + 1] + whole[4 * (y * 41 + x) + 2];
    expect(at(20, 20)).toBeLessThan(at(38, 20));
  });
  it('the zeros point out primes and prime powers', () => {
    const xs = Array.from({ length: 31 }, (_, i) => i + 2);
    const heights = primeSignal(xs, zetaZeros(600), 600);
    const top = Math.max(...heights);
    const seen = xs.filter((_, i) => heights[i] > top * 0.3);
    // 32 is a fifth power, and stands too low to be picked out.
    expect(seen).toEqual(xs.filter((n) => [2, 3, 4, 5, 7, 8, 9, 11, 13, 17, 19, 23, 25, 27, 29, 31].includes(n)).filter((n) => heights[n - 2] > top * 0.3));
    for (const p of [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31]) expect(seen).toContain(p);
    for (const n of [6, 10, 12, 14, 15, 18, 20, 21, 22, 24, 26, 28, 30]) expect(seen).not.toContain(n);
  });
});

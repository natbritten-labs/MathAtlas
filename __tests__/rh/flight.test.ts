import { describe, expect, it } from 'vitest';
import { COLUMNS, PER_UNIT, primeLights, REACH, zerosPast, zetaRow } from '@/lib/rh/flight';
import { zeta, zeroCountSmooth } from '@/lib/rh/zeta';

describe('the zeta landscape', () => {
  it.each([8, 14.134725, 40.3, 151.7, 903.2])('agrees with ζ across the whole row at height %d', (t) => {
    const row = new Float32Array(2 * COLUMNS);
    zetaRow(t, row);
    for (let k = 0; k < COLUMNS; k += 5) {
      const a = k / PER_UNIT - REACH;
      const z = zeta({ re: 0.5 + a, im: t });
      const f = (t / (2 * Math.PI)) ** (a / 2);
      const size = Math.hypot(z.re, z.im) * f;
      expect(Math.hypot(row[2 * k] - z.re * f, row[2 * k + 1] - z.im * f)).toBeLessThan(2e-6 * (1 + size));
    }
  });

  it('knows how many zeros it should have found', () => {
    const zeros = zerosPast(400);
    expect(zeros[0]).toBeCloseTo(14.134725, 5);
    expect(Math.abs(zeros.filter((g) => g < 400).length - zeroCountSmooth(400))).toBeLessThan(1);
  });

  it('puts lights at the primes and their powers, and nowhere else', () => {
    const [from, to, n] = [Math.log(1.7), Math.log(24), 2000];
    const lights = new Float32Array(n);
    primeLights(zerosPast(300), 300, from, to, lights);
    const at = (x: number) => lights[Math.round(((Math.log(x) - from) / (to - from)) * (n - 1))];
    const powers: Record<number, number> = { 2: 2, 3: 3, 4: 2, 5: 5, 7: 7, 8: 2, 9: 3, 11: 11, 13: 13, 16: 2, 17: 17, 19: 19, 23: 23 };
    // Waves up to a height T also leave a smooth background of about 2π√x/T
    for (let x = 2; x < 24; x++) expect(Math.abs(at(x) - (powers[x] ? Math.log(powers[x]) / Math.sqrt(x) : 0))).toBeLessThan(0.1);
  });
});

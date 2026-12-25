import { describe, expect, it } from 'vitest';
import { contact, foldsNeeded, regions, rippleField, rippleHeight, ripples, SKY } from '@/lib/cosmology/inflation';

describe('contact before the oldest light', () => {
  it('leaves thousands of regions two degrees wide without inflation', () => {
    const r = regions(contact(1e16, 0));
    expect((r.angle * 180) / Math.PI).toBeCloseTo(2.3, 1);
    expect(r.patches).toBeGreaterThan(9000);
    expect(r.patches).toBeLessThan(10500);
  });
  it('covers the sky after about sixty e-folds at the highest energies, and fewer at lower ones', () => {
    const need = (e: number) => foldsNeeded(e) + Math.log(SKY.distance / 4451);
    expect(need(1e16)).toBeCloseTo(62, 0);
    expect(need(1e3)).toBeLessThan(35);
    expect(contact(1e16, need(1e16) + 0.01)).toBeGreaterThan(SKY.distance);
    expect(contact(1e16, need(1e16) - 0.1)).toBeLessThan(SKY.distance);
    expect(regions(20000).patches).toBe(1);
  });
});
describe('ripples in a space that grows exponentially', () => {
  it('solve the field equation and freeze', () => {
    // With τ = −q/k: u″ − (2/τ)u′ + k²u = 0, so in q: u″ − (2/q)u′ + u = 0.
    const h = 1e-3;
    for (const q of [0.3, 1, 4, 11])
      for (const i of [0, 1]) {
        const [a, b, c] = [q - h, q, q + h].map((v) => ripples(v)[i]);
        expect((a - 2 * b + c) / (h * h) - (2 / q) * ((c - a) / (2 * h)) + b).toBeCloseTo(0, 3);
      }
    expect(ripples(0.01)[0]).toBeCloseTo(1, 3);
    expect(ripples(0.01)[1]).toBeCloseTo(0, 5);
    // Their squares add up to 1 + q², the known height.
    expect(Math.hypot(...ripples(3))).toBeCloseTo(rippleHeight(3), 10);
  });
  it('make a field that stops changing', () => {
    const field = rippleField(32, 5);
    const early = field(400, 1).slice();
    const late = field(4000, 1);
    expect(Math.max(...late.map((v, i) => Math.abs(v - early[i])))).toBeLessThan(0.01);
  });
});

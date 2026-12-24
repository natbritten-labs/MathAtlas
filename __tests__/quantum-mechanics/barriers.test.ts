import { describe, expect, it } from 'vitest';
import { slice, steadyWave, transmission } from '@/lib/quantum-mechanics/barriers';
import { H2M } from '@/lib/quantum-mechanics/units';

describe('the steady wave through a barrier', () => {
  const steps = slice((x) => 1.5 * Math.exp(-((x - 0.6) ** 2) / 0.08) + 0.4, 0, 1.2, 80);
  for (const E of [0.2, 0.9, 2.5]) {
    const xs = Float64Array.from({ length: 6001 }, (_, i) => -2 + i * 0.001);
    const { re, im } = steadyWave(E, steps, xs);
    const { T, R } = transmission(E, steps);
    it(`leaves with the transmitted strength at ${E} eV`, () => {
      expect(re[5999] ** 2 + im[5999] ** 2).toBeCloseTo(T, 9);
      let hi = 0;
      let lo = 9;
      for (let i = 0; i < 1999; i++) {
        const p = Math.hypot(re[i], im[i]);
        hi = Math.max(hi, p);
        lo = Math.min(lo, p);
      }
      if (E < 0.5) expect(hi).toBeGreaterThan(1.5);
      if (xs.length && 2 * Math.PI / Math.sqrt(E / H2M) / 2 < 2) expect((hi - lo) / 2).toBeCloseTo(Math.sqrt(R), 2);
    });
    it(`carries the same current everywhere at ${E} eV`, () => {
      const j = (i: number) => (re[i] * (im[i + 1] - im[i - 1]) - im[i] * (re[i + 1] - re[i - 1])) / 0.002 / Math.sqrt(E / H2M);
      for (const i of [300, 1500, 2300, 2600, 3000, 4000, 5500]) expect(j(i)).toBeCloseTo(T, 3);
    });
  }
  it('survives a barrier so thick that nothing measurable gets through', () => {
    const { re, im } = steadyWave(0.05, [{ w: 60, V: 3 }], [-1, 0, 30, 61]);
    expect([...re, ...im].every(Number.isFinite)).toBe(true);
    expect(Math.hypot(re[3], im[3])).toBeLessThan(1e-100);
  });
});

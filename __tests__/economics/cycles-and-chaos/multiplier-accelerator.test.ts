import { describe, expect, it } from 'vitest';
import {
  characteristicRoots,
  classify,
  cyclePeriod,
  dominantModulus,
  oscillationBoundary,
  simulate,
  steadyState,
} from '@/lib/economics/cycles-and-chaos/multiplier-accelerator';

describe('the multiplier–accelerator', () => {
  it('reproduces Samuelson’s 1939 table for c = 0.5 and v = 1', () => {
    // Yₜ = 1 + Yₜ₋₁ − 0.5·Yₜ₋₂ from rest
    const Y = simulate(0.5, 1, 9).map((p) => p.Y);
    const expected = [1, 2, 2.5, 2.5, 2.25, 2, 1.875, 1.875, 1.9375];
    expected.forEach((y, i) => expect(Y[i]).toBeCloseTo(y, 12));
  });

  it('splits income into consumption and induced investment', () => {
    const [, second] = simulate(0.5, 1, 2);
    // C₂ = 0.5·1, I₂ = 1·(0.5 − 0)
    expect(second.C).toBeCloseTo(0.5, 12);
    expect(second.I).toBeCloseTo(0.5, 12);
  });

  it('finds the characteristic roots and the cycle period', () => {
    // λ² − λ + 0.5 = 0 has roots ½ ± ½i: modulus 1/√2, angle π/4, period 8
    const [a, b] = characteristicRoots(0.5, 1);
    expect(a.re).toBeCloseTo(0.5, 12);
    expect(a.im).toBeCloseTo(0.5, 12);
    expect(b.im).toBeCloseTo(-0.5, 12);
    expect(dominantModulus(0.5, 1)).toBeCloseTo(Math.SQRT1_2, 12);
    expect(cyclePeriod(0.5, 1)).toBeCloseTo(8, 10);
    // λ² − 4λ + 3.2 = 0 has real roots 2 ± √0.8
    const [r1, r2] = characteristicRoots(0.8, 4);
    expect(r1.re).toBeCloseTo(2 + Math.sqrt(0.8), 12);
    expect(r2.re).toBeCloseTo(2 - Math.sqrt(0.8), 12);
    expect(cyclePeriod(0.8, 4)).toBe(Infinity);
  });

  it('classifies Samuelson’s four regions', () => {
    expect(oscillationBoundary(1)).toBe(1);
    expect(oscillationBoundary(2)).toBeCloseTo(8 / 9, 12);
    expect(classify(0.5, 0)).toBe('monotone');
    expect(classify(0.5, 1)).toBe('damped');
    expect(classify(0.6, 2)).toBe('explosive-oscillation');
    expect(classify(0.8, 4)).toBe('explosive');
    expect(classify(0.9, 0.5)).toBe('monotone');
  });

  it('settles at the multiplier in the stable regions and runs away in the others', () => {
    expect(steadyState(0.5, 1)).toBe(2);
    const damped = simulate(0.5, 1, 200);
    expect(damped[199].Y).toBeCloseTo(2, 10);
    const smooth = simulate(0.9, 0.5, 400, { G: 1 });
    expect(smooth[399].Y).toBeCloseTo(10, 6);
    for (let t = 1; t < 400; t++) expect(smooth[t].Y).toBeGreaterThanOrEqual(smooth[t - 1].Y - 1e-12);
    const wild = simulate(0.6, 2, 60);
    expect(Math.abs(wild[59].Y - steadyState(0.6, 1))).toBeGreaterThan(10);
  });

  it('keeps a constant amplitude on the boundary cv = 1', () => {
    expect(dominantModulus(0.5, 2)).toBeCloseTo(1, 12);
    const path = simulate(0.5, 2, 400, { initialIncome: 2, G: (t) => (t === 1 ? 2 : 1) });
    const swing = (from: number) => Math.max(...path.slice(from, from + 40).map((p) => Math.abs(p.Y - 2)));
    expect(swing(360)).toBeCloseTo(swing(40), 3);
  });

  it('rests at Y* when it starts there', () => {
    const rest = simulate(0.75, 1.5, 20, { G: 2, initialIncome: 8 });
    for (const p of rest) expect(p.Y).toBeCloseTo(8, 12);
  });
});

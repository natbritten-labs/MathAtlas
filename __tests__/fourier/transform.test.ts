import { describe, expect, it } from 'vitest';
import {
  closedForm,
  linspace,
  maxDeviation,
  numericTransform,
  predictedTransform,
  pulse,
  pulseSupport,
  scaledSeriesCoefficients,
  transformed,
  type PulseKind,
} from '@/lib/fourier/transform';

const KINDS: PulseKind[] = ['box', 'gaussian', 'exponential', 'triangle', 'one-sided'];

describe('transform pairs', () => {
  it('closed forms take known values', () => {
    expect(closedForm('box', 1)(0).re).toBe(2);
    expect(closedForm('box', 1)(Math.PI).re).toBeCloseTo(0, 14);
    expect(closedForm('gaussian', 1)(0).re).toBeCloseTo(Math.sqrt(2 * Math.PI), 14);
    expect(closedForm('exponential', 2)(0.5).re).toBeCloseTo(4 / 2, 14);
    expect(closedForm('triangle', 1)(2 * Math.PI).re).toBeCloseTo(0, 14);
    const os = closedForm('one-sided', 1)(1);
    expect(os.re).toBeCloseTo(0.5, 14);
    expect(os.im).toBeCloseTo(-0.5, 14);
  });

  it('numerical transforms match the closed forms', () => {
    const omegas = linspace(-12, 12, 97);
    for (const kind of KINDS) {
      const w = 0.8;
      const L = pulseSupport(kind, w) * 1.05;
      const num = numericTransform(pulse(kind, w), omegas, -L, L, 40000);
      const exact = Array.from(omegas, closedForm(kind, w));
      const tol = kind === 'box' || kind === 'one-sided' ? 5e-3 : 1e-4;
      expect(maxDeviation(num, exact), kind).toBeLessThan(tol);
    }
  });

  it('the Gaussian is its own transform shape: width σ goes to width 1/σ', () => {
    const F = closedForm('gaussian', 0.5);
    expect(F(2).re / F(0).re).toBeCloseTo(Math.exp(-0.5), 14);
  });
});

describe('series to transform', () => {
  it('T·cₙ equals F(2πn/T) for every period (Poisson summation)', () => {
    for (const kind of ['box', 'gaussian', 'exponential'] as PulseKind[]) {
      for (const T of [3, 8, 20]) {
        const w = 1;
        const { omegas, coeffs } = scaledSeriesCoefficients(pulse(kind, w), T, 12, pulseSupport(kind, w), 8192);
        const exact = omegas.map(closedForm(kind, w));
        expect(maxDeviation(coeffs, exact), `${kind} T=${T}`).toBeLessThan(kind === 'box' ? 5e-3 : 2e-3);
      }
    }
  });
  it('even when the period is shorter than the pulse, so copies overlap', () => {
    const { omegas, coeffs } = scaledSeriesCoefficients(pulse('gaussian', 1), 2, 6, pulseSupport('gaussian', 1), 4096);
    expect(maxDeviation(coeffs, omegas.map(closedForm('gaussian', 1)))).toBeLessThan(1e-9);
  });
});

describe('shift, modulation and scaling', () => {
  const omegas = linspace(-10, 10, 81);
  for (const [kind, p] of [
    ['shift', 1.3],
    ['modulation', 4],
    ['scaling', 2.5],
    ['scaling', 0.6],
  ] as const) {
    it(`${kind} by ${p} transforms as the rule predicts`, () => {
      const f = pulse('gaussian', 0.7);
      const F = closedForm('gaussian', 0.7);
      const g = transformed(f, kind, p);
      const num = numericTransform(g, omegas, -12, 12, 30000);
      const pred = Array.from(omegas, predictedTransform(F, kind, p));
      expect(maxDeviation(num, pred)).toBeLessThan(1e-6);
    });
  }
  it('a shift leaves |F| unchanged', () => {
    const F = closedForm('triangle', 1);
    const G = predictedTransform(F, 'shift', 2);
    for (const om of [0.3, 1.7, 5]) expect(Math.hypot(G(om).re, G(om).im)).toBeCloseTo(Math.abs(F(om).re), 12);
  });
});

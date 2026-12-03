import { describe, it, expect } from 'vitest';
import { decayedCoefficients, heatAt, heatBasis, heatModes, heatProfile, modeDecay, totalHeat } from '@/lib/fourier/heat';

const N = 200;
const mid = Array.from({ length: N }, (_, j) => (j + 0.5) / N);

describe('lib/fourier/heat', () => {
  it('recovers a single sine mode exactly and lets it decay at e^(−αn²π²t)', () => {
    const alpha = 0.02;
    const modes = heatModes(mid.map((x) => Math.sin(3 * Math.PI * x)), 'fixed', 20);
    modes.coefficients.forEach((c, n) => expect(c).toBeCloseTo(n === 3 ? 1 : 0, 10));
    for (const t of [0, 0.5, 2]) {
      for (const x of [0.1, 0.37, 0.8]) {
        expect(heatAt(modes, alpha, x, t)).toBeCloseTo(Math.sin(3 * Math.PI * x) * Math.exp(-alpha * 9 * Math.PI ** 2 * t), 10);
      }
    }
  });

  it('recovers a single cosine mode for insulated ends', () => {
    const modes = heatModes(mid.map((x) => 0.4 + Math.cos(2 * Math.PI * x)), 'insulated', 12);
    modes.coefficients.forEach((c, n) => expect(c).toBeCloseTo(n === 0 ? 0.4 : n === 2 ? 1 : 0, 10));
  });

  it('solves the PDE: u_t = α u_xx at interior points', () => {
    const alpha = 0.01;
    const profile = mid.map((x) => (Math.abs(x - 0.3) < 0.1 ? 1 : 0) + 0.5 * Math.exp(-((x - 0.7) ** 2) / 0.005));
    for (const boundary of ['fixed', 'insulated'] as const) {
      const modes = heatModes(profile, boundary, 40);
      const t = 0.3;
      const x = 0.45;
      const dt = 1e-5;
      const dx = 1e-3;
      const ut = (heatAt(modes, alpha, x, t + dt) - heatAt(modes, alpha, x, t - dt)) / (2 * dt);
      const uxx = (heatAt(modes, alpha, x + dx, t) - 2 * heatAt(modes, alpha, x, t) + heatAt(modes, alpha, x - dx, t)) / dx ** 2;
      expect(ut).toBeCloseTo(alpha * uxx, 4);
    }
  });

  it('meets the boundary conditions', () => {
    const profile = mid.map((x) => x * x);
    const fixed = heatModes(profile, 'fixed', 30);
    expect(heatAt(fixed, 0.01, 0, 1)).toBeCloseTo(0, 12);
    expect(heatAt(fixed, 0.01, 1, 1)).toBeCloseTo(0, 12);
    const insulated = heatModes(profile, 'insulated', 30);
    const h = 1e-5;
    expect((heatAt(insulated, 0.01, h, 1) - heatAt(insulated, 0.01, 0, 1)) / h).toBeCloseTo(0, 3);
  });

  it('damps high modes first, conserves heat when insulated and leaks it when fixed', () => {
    expect(modeDecay(10, 0.01, 1)).toBeLessThan(modeDecay(2, 0.01, 1) ** 20);
    const spike = mid.map((x) => (Math.abs(x - 0.5) < 0.02 ? 1 : 0));
    const ins = heatModes(spike, 'insulated', 60);
    expect(totalHeat(ins, 0.01, 5)).toBeCloseTo(totalHeat(ins, 0.01, 0), 12);
    const fix = heatModes(spike, 'fixed', 60);
    expect(totalHeat(fix, 0.01, 5)).toBeLessThan(totalHeat(fix, 0.01, 0));
    const later = decayedCoefficients(fix, 0.01, 1);
    expect(Math.abs(later[1] / fix.coefficients[1])).toBeGreaterThan(Math.abs(later[9] / fix.coefficients[9]));
  });

  it('evaluates whole profiles from a basis table identically to pointwise', () => {
    const modes = heatModes(mid.map((x) => Math.exp(-((x - 0.4) ** 2) / 0.01)), 'fixed', 25);
    const xs = [0, 0.2, 0.5, 0.9, 1];
    const u = heatProfile(modes, heatBasis(xs, 'fixed', 25), 0.02, 0.7);
    xs.forEach((x, j) => expect(u[j]).toBeCloseTo(heatAt(modes, 0.02, x, 0.7), 12));
  });
});

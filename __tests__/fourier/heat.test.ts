import { describe, it, expect } from 'vitest';
import {
  ftcsAmplification, ftcsStep, heatAt, heatModes, heatProfile, makeGrid, maxDifference, modeAmplitudes, modeDecay, modeSamples,
  sampleProfile, stableTimeStep, timeToFade, totalHeat, worstAmplification,
} from '@/lib/fourier/heat';

const N = 256;
const L = Math.PI;
const mid = Array.from({ length: N }, (_, j) => ((j + 0.5) * L) / N);
const nodes = Array.from({ length: N }, (_, j) => (j * 2 * Math.PI) / N);

/** March the FTCS scheme to time t (or the last whole step before it). */
function ftcsTo(u0: Float64Array, r: number, dx: number, t: number, boundary: 'fixed' | 'insulated' | 'ring') {
  const steps = Math.round(t / (r * dx * dx));
  let u = Float64Array.from(u0);
  let v = new Float64Array(u.length);
  for (let s = 0; s < steps; s++) {
    ftcsStep(u, r, boundary, v);
    [u, v] = [v, u];
  }
  return { u, time: steps * r * dx * dx };
}

describe('Fourier’s solution', () => {
  it('recovers a single sine mode exactly and lets it decay as e^(−n²t)', () => {
    const modes = heatModes(mid.map((x) => Math.sin(3 * x)), 'fixed', 20);
    modes.coefficients.forEach((c, n) => expect(c).toBeCloseTo(n === 3 ? 1 : 0, 10));
    for (const t of [0, 0.1, 0.5]) {
      for (const x of [0.3, 1.2, 2.9]) expect(heatAt(modes, 1, x, t)).toBeCloseTo(Math.sin(3 * x) * Math.exp(-9 * t), 10);
    }
    expect(modeDecay(4, 1, 0.25)).toBeCloseTo(Math.exp(-4), 14);
  });

  it('recovers cosine modes for insulated ends and sines and cosines round a ring', () => {
    const ins = heatModes(mid.map((x) => 0.4 + Math.cos(2 * x)), 'insulated', 12);
    ins.coefficients.forEach((c, n) => expect(c).toBeCloseTo(n === 0 ? 0.4 : n === 2 ? 1 : 0, 10));
    const ring = heatModes(nodes.map((x) => 0.2 + 0.5 * Math.cos(x) - 0.3 * Math.sin(4 * x)), 'ring', 10, 2 * Math.PI);
    expect(ring.coefficients[0]).toBeCloseTo(0.2, 12);
    expect(ring.coefficients[1]).toBeCloseTo(0.5, 12);
    expect(ring.sines[4]).toBeCloseTo(-0.3, 12);
    // on a ring of circumference 2π, mode n also decays as e^(−n²t)
    expect(heatAt(ring, 1, 0.7, 0.3)).toBeCloseTo(0.2 + 0.5 * Math.cos(0.7) * Math.exp(-0.3) - 0.3 * Math.sin(2.8) * Math.exp(-16 * 0.3), 10);
  });

  it('solves the PDE u_t = u_xx in the interior for every boundary', () => {
    const box = (s: number) => (Math.abs(s - 0.3) < 0.1 ? 1 : 0) + 0.5 * Math.exp(-((s - 0.7) ** 2) / 0.005);
    for (const boundary of ['fixed', 'insulated', 'ring'] as const) {
      const length = boundary === 'ring' ? 2 * Math.PI : Math.PI;
      const drawn = Array.from({ length: 101 }, (_, i) => box(i / 100));
      const modes = heatModes(modeSamples(drawn, boundary), boundary, 60, length);
      const t = 0.05;
      const x = 1.3;
      const dt = 1e-5;
      const dx = 1e-3;
      const ut = (heatAt(modes, 1, x, t + dt) - heatAt(modes, 1, x, t - dt)) / (2 * dt);
      const uxx = (heatAt(modes, 1, x + dx, t) - 2 * heatAt(modes, 1, x, t) + heatAt(modes, 1, x - dx, t)) / dx ** 2;
      expect(ut).toBeCloseTo(uxx, 3);
    }
  });

  it('meets the boundary conditions and the heat budget of each', () => {
    const profile = mid.map((x) => (x / L) ** 2);
    const fixed = heatModes(profile, 'fixed', 30);
    expect(heatAt(fixed, 1, 0, 0.2)).toBeCloseTo(0, 12);
    expect(heatAt(fixed, 1, L, 0.2)).toBeCloseTo(0, 12);
    const insulated = heatModes(profile, 'insulated', 30);
    const h = 1e-6;
    expect((heatAt(insulated, 1, h, 0.2) - heatAt(insulated, 1, 0, 0.2)) / h).toBeCloseTo(0, 4);
    const spike = mid.map((x) => (Math.abs(x - 1.5) < 0.1 ? 1 : 0));
    const ins = heatModes(spike, 'insulated', 60);
    expect(totalHeat(ins, 1, 5)).toBeCloseTo(totalHeat(ins, 1, 0), 12);
    const fix = heatModes(spike, 'fixed', 60);
    expect(totalHeat(fix, 1, 1)).toBeLessThan(totalHeat(fix, 1, 0));
    // total heat from the modes matches the integral of the samples
    expect(totalHeat(fix, 1, 0)).toBeCloseTo(spike.reduce((s: number, v) => s + v, 0) * (L / N), 2);
    // long-run limits: zero for fixed ends, the mean for insulated ends and the ring
    expect(heatAt(fix, 1, 1, 20)).toBeCloseTo(0, 6);
    expect(heatAt(ins, 1, 1, 20)).toBeCloseTo(spike.reduce((s: number, v) => s + v, 0) / N, 6);
  });

  it('damps the high modes first', () => {
    const modes = heatModes(mid.map((x) => (x < 1.5 ? 1 : 0)), 'fixed', 20);
    const amps = modeAmplitudes(modes, 1, 0.1);
    expect(amps[1] / Math.abs(modes.coefficients[1])).toBeCloseTo(Math.exp(-0.1), 12);
    expect(amps[9] / Math.abs(modes.coefficients[9])).toBeCloseTo(Math.exp(-8.1), 12);
    expect(timeToFade(0.01)).toBeCloseTo(Math.log(100), 12);
    expect(heatProfile(modes, [0.5, 1], 1, 0.1, 3)[1]).toBeCloseTo(heatAt(modes, 1, 1, 0.1, 3), 14);
  });

  it('samples drawn profiles safely', () => {
    expect(sampleProfile([], 0.5)).toBe(0);
    expect(sampleProfile([2], 0.9)).toBe(2);
    expect(sampleProfile([0, 1], 0.25)).toBeCloseTo(0.25, 14);
    expect(sampleProfile([0, NaN, 1], 0.5)).toBe(0);
    expect(heatModes([], 'fixed', 5).coefficients.every((c) => c === 0)).toBe(true);
  });
});

describe('the finite-difference grid', () => {
  const drawn = Array.from({ length: 101 }, (_, i) => Math.exp(-((i / 100 - 0.4) ** 2) / 0.01));

  it('agrees with Fourier’s answer below the stability limit, more closely on a finer grid', () => {
    const errors: number[] = [];
    for (const m of [20, 40]) {
      for (const boundary of ['fixed', 'insulated', 'ring'] as const) {
        const length = boundary === 'ring' ? 2 * Math.PI : Math.PI;
        const grid = makeGrid(m, boundary, length);
        const u0 = Float64Array.from(grid.xs, (x) => sampleProfile(drawn, x / length));
        if (boundary === 'fixed') u0[0] = u0[u0.length - 1] = 0;
        const { u, time } = ftcsTo(u0, 0.4, grid.dx, 0.1, boundary);
        const exact = heatProfile(heatModes(modeSamples(drawn, boundary, 2048), boundary, 200, length), grid.xs, 1, time);
        const err = maxDifference(u, exact);
        expect(err).toBeLessThan(0.02);
        if (boundary === 'fixed') errors.push(err);
      }
    }
    expect(errors[1]).toBeLessThan(errors[0] / 2.5); // second order in Δx
  });

  it('conserves heat exactly on the ring and the insulated rod', () => {
    for (const boundary of ['ring', 'insulated'] as const) {
      const grid = makeGrid(30, boundary);
      const u0 = Float64Array.from(grid.xs, (x) => sampleProfile(drawn, x / Math.PI));
      const { u } = ftcsTo(u0, 0.3, grid.dx, 0.5, boundary);
      // the ring's sum, and the insulated rod's trapezoid sum, are invariants of the scheme
      const sum = (v: Float64Array) => (boundary === 'ring' ? v.reduce((s, x) => s + x, 0) : v.reduce((s, x) => s + x, 0) - (v[0] + v[v.length - 1]) / 2);
      expect(sum(u)).toBeCloseTo(sum(u0), 10);
    }
  });

  it('blows up above r = ½, as the amplification factor predicts', () => {
    const grid = makeGrid(30, 'fixed');
    expect(worstAmplification(0.5, grid)).toBeLessThanOrEqual(1);
    expect(worstAmplification(0.6, grid)).toBeGreaterThan(1);
    expect(ftcsAmplification(0.5, Math.PI / grid.dx, grid.dx)).toBeCloseTo(-1, 12);
    const u0 = Float64Array.from(grid.xs, (x) => sampleProfile(drawn, x / Math.PI));
    u0[0] = u0[u0.length - 1] = 0;
    const stable = ftcsTo(u0, 0.45, grid.dx, 1, 'fixed').u;
    expect(Math.max(...stable.map(Math.abs))).toBeLessThan(1);
    const unstable = ftcsTo(u0, 0.6, grid.dx, 1, 'fixed').u;
    expect(Math.max(...unstable.map(Math.abs))).toBeGreaterThan(1e3);
    expect(stableTimeStep(0.1)).toBeCloseTo(0.005, 14);
  });
});

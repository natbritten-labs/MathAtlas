import { describe, expect, it } from 'vitest';
import { fft, fft2, ifft, ifft2 } from '@/lib/navier-stokes/fft';
import { Flow2D, gaussianVortices, helmholtz, randomVorticity, rescaled, sampleGrid, shearLayers, taylorGreen } from '@/lib/navier-stokes/flow2d';

describe('FFT', () => {
  it('matches the direct DFT and inverts exactly', () => {
    const n = 16;
    const re = Float64Array.from({ length: n }, (_, j) => Math.sin(j) + j * 0.1);
    const im = Float64Array.from({ length: n }, (_, j) => Math.cos(2 * j));
    const r0 = re.slice();
    const i0 = im.slice();
    fft(re, im);
    for (let k = 0; k < n; k++) {
      let sr = 0;
      let si = 0;
      for (let j = 0; j < n; j++) {
        const a = (-2 * Math.PI * j * k) / n;
        sr += r0[j] * Math.cos(a) - i0[j] * Math.sin(a);
        si += r0[j] * Math.sin(a) + i0[j] * Math.cos(a);
      }
      expect(re[k]).toBeCloseTo(sr, 10);
      expect(im[k]).toBeCloseTo(si, 10);
    }
    ifft(re, im);
    for (let j = 0; j < n; j++) expect(re[j]).toBeCloseTo(r0[j], 12);
  });

  it('round-trips in two dimensions and rejects bad lengths', () => {
    const n = 8;
    const re = Float64Array.from({ length: n * n }, (_, i) => Math.sin(i * 0.7));
    const im = new Float64Array(n * n);
    const r0 = re.slice();
    fft2(re, im, n);
    ifft2(re, im, n);
    for (let i = 0; i < n * n; i++) expect(re[i]).toBeCloseTo(r0[i], 12);
    expect(() => fft(new Float64Array(6), new Float64Array(6))).toThrow();
  });
});

describe('Flow2D', () => {
  it('decays the Taylor–Green vortex at exactly e^{−2νt}', () => {
    const n = 32;
    const nu = 0.05;
    const flow = new Flow2D({ n, nu });
    const { u, v } = taylorGreen(n, 1);
    flow.setVelocity(u, v);
    const e0 = flow.energy();
    expect(e0).toBeCloseTo(0.25, 12);
    flow.advance(2);
    expect(flow.energy() / e0).toBeCloseTo(Math.exp(-4 * nu * 2), 10);
    expect(flow.diagnostics().maxVorticity).toBeCloseTo(2 * Math.exp(-2 * nu * 2), 8);
  });

  it('keeps the velocity divergence-free to rounding error', () => {
    const n = 32;
    const flow = new Flow2D({ n, nu: 0.01 });
    flow.setVorticity(randomVorticity(n, 3));
    flow.stir(1, 2, 3, -1);
    flow.advance(0.5);
    const d = flow.diagnostics();
    expect(d.divergence / Math.sqrt(2 * d.gradient)).toBeLessThan(1e-13);
  });

  it('obeys the 2D energy and enstrophy budgets dE/dt = −2νZ and dZ/dt = −2νP', () => {
    const n = 64;
    const nu = 0.02;
    const flow = new Flow2D({ n, nu, dtMax: 0.002 });
    flow.setVorticity(gaussianVortices(n, [
      { x: 2, y: 3, strength: 3, radius: 0.5 },
      { x: 4, y: 3.2, strength: -2.5, radius: 0.6 },
    ]));
    const before = flow.diagnostics();
    const dt = 0.002;
    flow.step(dt);
    const after = flow.diagnostics();
    const dE = (after.energy - before.energy) / dt;
    const dZ = (after.enstrophy - before.enstrophy) / dt;
    const zMid = (before.enstrophy + after.enstrophy) / 2;
    const pMid = (before.palinstrophy + after.palinstrophy) / 2;
    expect(dE / (-2 * nu * zMid)).toBeCloseTo(1, 4);
    expect(dZ / (-2 * nu * pMid)).toBeCloseTo(1, 3);
    // In 2D the gradient energy equals the enstrophy.
    expect(after.gradient / after.enstrophy).toBeCloseTo(1, 10);
  });

  it('conserves energy and enstrophy without viscosity, and accounts for dissipated energy with it', () => {
    const n = 64;
    const flow = new Flow2D({ n, nu: 0 });
    flow.setVorticity(randomVorticity(n, 7, 3));
    const d0 = flow.diagnostics();
    flow.advance(0.5);
    const d1 = flow.diagnostics();
    expect(Math.abs(d1.energy / d0.energy - 1)).toBeLessThan(1e-6);
    expect(Math.abs(d1.enstrophy / d0.enstrophy - 1)).toBeLessThan(1e-3);
    // Inviscid 2D flow: the largest vorticity can only fall (vorticity is carried by the flow).
    expect(d1.maxVorticity).toBeLessThanOrEqual(d0.maxVorticity * 1.02);

    const viscous = new Flow2D({ n, nu: 0.02 });
    viscous.setVorticity(randomVorticity(n, 7, 3));
    const e0 = viscous.energy();
    viscous.advance(1);
    expect(viscous.energy() + viscous.dissipated).toBeCloseTo(e0, 8);
  });

  it('balances Kolmogorov forcing against viscosity in the laminar state', () => {
    // The steady solution of u_t = νΔu + A sin(ky) is u = A sin(ky)/(νk²).
    const n = 32;
    const nu = 0.5;
    const flow = new Flow2D({ n, nu, forcing: { kind: 'kolmogorov', k: 2, amplitude: 1 } });
    flow.setVelocity(new Float64Array(n * n), new Float64Array(n * n));
    flow.advance(10);
    const { u } = flow.velocity();
    const expected = sampleGrid(n, (_x, y) => Math.sin(2 * y) / (nu * 4));
    for (let i = 0; i < n * n; i += 37) expect(u[i]).toBeCloseTo(expected[i], 5);
    // Injected energy = energy now + dissipated.
    expect(flow.injected).toBeCloseTo(flow.energy() + flow.dissipated, 4);
  });

  it('respects the scaling symmetry u_λ(x, t) = λ u(λx, λ²t)', () => {
    const n = 64;
    const nu = 0.05;
    const base = new Flow2D({ n, nu, dtMax: 0.01 });
    base.setVorticity(
      gaussianVortices(n, [
        { x: 2, y: 2, strength: 2, radius: 0.7 },
        { x: 4, y: 4, strength: -2, radius: 0.7 },
      ]),
    );
    const small = rescaled(base, 1);
    const scaled = rescaled(base, 2);
    small.advance(0.4);
    scaled.advance(0.1);
    const ws = small.vorticity();
    const wl = scaled.vorticity();
    // ω_λ(x, t) = λ² ω(λx, λ²t): compare at grid points x = 2πi/n, where λx lands on grid point λi.
    let err = 0;
    let size = 0;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const mapped = ws[((2 * j) % n) * n + ((2 * i) % n)] * 4;
        err = Math.max(err, Math.abs(wl[j * n + i] - mapped));
        size = Math.max(size, Math.abs(mapped));
      }
    expect(err / size).toBeLessThan(0.02);
  });

  it('rolls a shear layer up and stays finite', () => {
    const n = 32;
    const flow = new Flow2D({ n, nu: 0.005 });
    const { u, v } = shearLayers(n, 0.2);
    flow.setVelocity(u, v);
    flow.advance(1);
    const d = flow.diagnostics();
    expect(Number.isFinite(d.energy)).toBe(true);
    expect(d.bkm).toBeGreaterThan(0);
  });

  it('develops divergence when the pressure is switched off', () => {
    const n = 32;
    const flow = new Flow2D({ n, nu: 0.05, pressure: false });
    const { u, v } = taylorGreen(n, 1);
    flow.setVelocity(u, v);
    flow.advance(0.5);
    expect(flow.diagnostics().divergence).toBeGreaterThan(0.05);
  });

  it('rejects bad grid sizes', () => {
    expect(() => new Flow2D({ n: 48, nu: 0 })).toThrow();
    expect(() => new Flow2D({ n: 4, nu: 0 })).toThrow();
  });
});

describe('dye', () => {
  it('is carried exactly by a uniform flow over whole cells, and keeps its range', async () => {
    const { advectDye, addDye, samplePeriodic, stripes } = await import('@/lib/navier-stokes/dye');
    const n = 16;
    const dye = Float64Array.from({ length: n * n }, (_, k) => (k % n) / n);
    const u = new Float64Array(n * n).fill(1);
    const v = new Float64Array(n * n);
    const h = (2 * Math.PI) / n;
    const moved = advectDye(dye, u, v, n, h);
    for (let j = 0; j < n; j++) for (let i = 1; i < n; i++) expect(moved[j * n + i]).toBeCloseTo(dye[j * n + i - 1], 12);
    expect(samplePeriodic(dye, n, 2 * Math.PI + h, 0)).toBeCloseTo(dye[1], 12);
    const s = stripes(n);
    addDye(s, n, 1, 1);
    for (const x of s) expect(x).toBeLessThanOrEqual(1);
  });
});

describe('Flow2D field helpers', () => {
  it('computes the divergence, the vorticity gradient and the resolution tail', () => {
    const n = 32;
    const flow = new Flow2D({ n, nu: 0.01, pressure: false });
    const { u, v } = taylorGreen(n, 1);
    // Add a compressive part u = sin x, whose divergence is cos x.
    const u2 = u.map((val, k) => val + Math.sin((2 * Math.PI * (k % n)) / n));
    flow.setVelocity(u2, v);
    const div = flow.divergence();
    for (let k = 0; k < n * n; k += 17) expect(div[k]).toBeCloseTo(Math.cos((2 * Math.PI * (k % n)) / n), 10);
    const tg = new Flow2D({ n, nu: 0 });
    tg.setVelocity(u, v);
    // ω = 2 sin x sin y, so |∇ω| peaks at 2.
    expect(tg.maxVorticityGradient()).toBeCloseTo(2, 6);
    expect(tg.tailShare()).toBeLessThan(1e-20);
  });
});

describe('helmholtz', () => {
  it('splits a field into a divergence-free part and a gradient, orthogonally', () => {
    const n = 32;
    const tg = taylorGreen(n, 1);
    // Gradient of φ = cos(x + 2y): (−sin(x + 2y), −2 sin(x + 2y)).
    const g = (k: number) => Math.sin((2 * Math.PI * (k % n)) / n + (4 * Math.PI * Math.floor(k / n)) / n);
    const u = tg.u.map((val, k) => val - g(k) + 0.3);
    const v = tg.v.map((val, k) => val - 2 * g(k));
    const { free, gradient } = helmholtz(u, v, n);
    let dot = 0;
    for (let k = 0; k < n * n; k++) {
      expect(free.u[k]).toBeCloseTo(tg.u[k] + 0.3, 10);
      expect(free.v[k]).toBeCloseTo(tg.v[k], 10);
      expect(gradient.u[k] + free.u[k]).toBeCloseTo(u[k], 10);
      dot += free.u[k] * gradient.u[k] + free.v[k] * gradient.v[k];
    }
    expect(Math.abs(dot) / (n * n)).toBeLessThan(1e-10);
  });
});

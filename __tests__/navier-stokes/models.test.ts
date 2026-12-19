import { describe, expect, it } from 'vitest';
import { CylinderFlow, roshkoStrouhal } from '@/lib/navier-stokes/lattice-boltzmann';
import { Model1D, clmBlowUpTime, clmExact, extrapolateBlowUp, hilbert } from '@/lib/navier-stokes/models1d';
import { StretchedTube, burgersVortex, gaussianTube, invariants, norm, restrictedEulerRhs, runRestrictedEuler } from '@/lib/navier-stokes/vortex';

const grid = (n: number, f: (x: number) => number) => Float64Array.from({ length: n }, (_, j) => f((2 * Math.PI * j) / n));

describe('Hilbert transform and the Constantin–Lax–Majda model', () => {
  it('H sin = −cos and H cos = sin', () => {
    const s = hilbert(grid(64, Math.sin));
    const c = hilbert(grid(64, Math.cos));
    for (let j = 0; j < 64; j++) {
      expect(s[j]).toBeCloseTo(-Math.cos((2 * Math.PI * j) / 64), 12);
      expect(c[j]).toBeCloseTo(Math.sin((2 * Math.PI * j) / 64), 12);
    }
  });

  it('the solver matches the exact CLM solution, which blows up at t = 2/Hω₀', () => {
    const n = 1024;
    const m = new Model1D({ n, kind: 'osw', a: 0 });
    m.set(Math.sin);
    while (m.t < 1.5) m.step(Math.min(0.01, 1.5 - m.t));
    const exact = clmExact(grid(n, Math.sin), m.t);
    for (let j = 0; j < n; j += 7) expect(m.omega[j]).toBeCloseTo(exact[j], 9);
    expect(clmBlowUpTime(grid(n, Math.sin))).toBeCloseTo(2, 10);
    // From the numbers alone, 1/max|ω| extrapolates to the blow-up time.
    const hist: { t: number; max: number }[] = [];
    while (m.t < 1.95) {
      m.step(0.005);
      hist.push({ t: m.t, max: m.maxOmega() });
    }
    expect(extrapolateBlowUp(hist)).toBeCloseTo(2, 2);
  });

  it('De Gregorio’s transport term holds sin x still; reversed transport blows up sooner', () => {
    const dg = new Model1D({ n: 256, kind: 'osw', a: 1 });
    dg.set(Math.sin);
    for (let i = 0; i < 300; i++) dg.step(0.01);
    expect(dg.maxOmega()).toBeCloseTo(1, 8);
    const rev = new Model1D({ n: 1024, kind: 'osw', a: -1 });
    rev.set(Math.sin);
    while (rev.t < 1.9 && rev.tailShare() < 1e-6) rev.step(0.01);
    expect(rev.t).toBeLessThan(1.9);
  });

  it('the Hou–Luo model steepens until the grid is outrun, and two resolutions agree until then', () => {
    const run = (n: number, until: number) => {
      const m = new Model1D({ n, kind: 'hou-luo' });
      m.set(() => 0, Math.cos);
      while (m.t < until) m.step(Math.min(0.01, until - m.t));
      return m;
    };
    const a = run(512, 1);
    const b = run(1024, 1);
    expect(Math.abs(a.maxOmega() - b.maxOmega())).toBeLessThan(1e-4);
    expect(b.maxOmega()).toBeGreaterThan(0.5);
    expect(() => new Model1D({ n: 100, kind: 'osw' })).toThrow();
  });
});

describe('vortex stretching', () => {
  it('the radial solver keeps circulation and converges to Burgers’ vortex', () => {
    const tube = new StretchedTube(400, 4, 1, 0.05);
    tube.set((r) => (r < 1 ? 1 : 0));
    const g0 = tube.circulation();
    tube.advance(12);
    expect(tube.circulation() / g0).toBeCloseTo(1, 4);
    const b = burgersVortex(g0, 1, 0.05);
    expect(tube.peak() / b.peak).toBeCloseTo(1, 2);
  });

  it('a Gaussian tube matches the exact width law, and thins forever without viscosity', () => {
    const tube = new StretchedTube(600, 3, 2, 0.02);
    const G = 1;
    tube.set((r) => (G / Math.PI) * Math.exp(-r * r));
    tube.advance(1);
    expect(tube.peak()).toBeCloseTo(gaussianTube(G, 1, 2, 0.02, 1).peak, 2);
    const inviscid = gaussianTube(1, 1, 1, 0, 10);
    expect(inviscid.peak).toBeCloseTo(Math.exp(10) / Math.PI, 6);
    expect(gaussianTube(1, 1, 1, 0.1, 100).delta).toBeCloseTo(Math.sqrt(0.4), 10);
  });

  it('restricted Euler: frozen in 2D, finite-time blow-up in 3D, with Q³ + 27R²/4 conserved', () => {
    const a2 = [
      [0.3, 1.2],
      [-0.7, -0.3],
    ];
    expect(norm(restrictedEulerRhs(a2))).toBeLessThan(1e-15);
    // A = diag(a, a, −2a) obeys a′ = a², blowing up at t = 1/a₀.
    const run = runRestrictedEuler(
      [
        [0.5, 0, 0],
        [0, 0.5, 0],
        [0, 0, -1],
      ],
      10,
      1e5,
    );
    expect(run.blowUp).not.toBeNull();
    expect(run.blowUp!).toBeCloseTo(2, 3);
    const a0 = [
      [0.2, 0.9, -0.3],
      [-0.5, 0.1, 0.4],
      [0.6, -0.2, -0.3],
    ];
    const inv0 = invariants(a0);
    const r = runRestrictedEuler(a0, 1);
    const inv1 = invariants(r.final);
    const D = (q: number, rr: number) => q ** 3 + (27 / 4) * rr * rr;
    expect(D(inv1.q, inv1.r)).toBeCloseTo(D(inv0.q, inv0.r), 8);
  });
});

describe('flow past a cylinder (lattice Boltzmann)', () => {
  it('sheds vortices at a Strouhal number near the measured value', () => {
    const c = new CylinderFlow({ reynolds: 100 });
    for (let i = 0; i < 7000; i++) c.step();
    const st = c.strouhal(4000);
    expect(st).not.toBeNull();
    // Roshko's fit gives 0.167 at Re = 100 in open flow; the channel walls raise it somewhat.
    expect(st!.st).toBeGreaterThan(0.95 * roshkoStrouhal(100));
    expect(st!.st).toBeLessThan(1.2 * roshkoStrouhal(100));
    expect(c.unstable).toBe(false);
  });

  it('stays steady below the shedding threshold', () => {
    const c = new CylinderFlow({ reynolds: 25 });
    for (let i = 0; i < 5000; i++) c.step();
    expect(c.strouhal(2000)).toBeNull();
  });
});

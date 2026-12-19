import { describe, expect, it } from 'vitest';
import {
  Burgers1D,
  bumpProfile,
  characteristicCurve,
  coleHopf,
  fourierProfile,
  inviscidMaxSlope,
  inviscidSolution,
  jumpEntropyProduction,
  riemannSolution,
  shockTime,
  sineShockEnergy,
  sineViscousEnergy,
  viscousShockSlope,
  weakResidual,
} from '@/lib/navier-stokes/burgers';

const sine = fourierProfile(1, 0, 0);

describe('inviscid Burgers', () => {
  it('finds the shock time 1/max(−u₀′)', () => {
    expect(shockTime(sine).time).toBeCloseTo(1, 10);
    expect(shockTime(sine).at).toBeCloseTo(Math.PI, 6);
    expect(shockTime(fourierProfile(2, 0, 0)).time).toBeCloseTo(0.5, 10);
    // u₀ = sin x + sin 2x: compare with a fine sampling of −u₀′.
    const p = fourierProfile(1, 1, 0);
    let best = 0;
    for (let i = 0; i < 100000; i++) best = Math.max(best, -p.du((i * 2 * Math.PI) / 100000));
    expect(shockTime(p).time).toBeCloseTo(1 / best, 6);
    expect(shockTime(fourierProfile(0, 0, 0)).time).toBe(Infinity);
  });

  it('solves u = u₀(x − ut) before the shock and the slope blows up like 1/(T* − t)', () => {
    const t = 0.5;
    for (const x of [0.3, 1, 2.5, 4, 6]) {
      const u = inviscidSolution(sine, x, t);
      expect(u).toBeCloseTo(Math.sin(x - u * t), 10);
    }
    // At x = π the slope is −1/(1 − t).
    expect(inviscidMaxSlope(sine, 0.9)).toBeCloseTo(10, 2);
    expect(inviscidMaxSlope(sine, 0.99)).toBeCloseTo(100, 0);
    expect(inviscidMaxSlope(sine, 1.01)).toBe(Infinity);
  });

  it('draws characteristics that fold only after T*', () => {
    const folded = (t: number) => {
      const c = characteristicCurve(sine, t, 2000);
      return c.some((p, i) => i > 0 && p.x < c[i - 1].x);
    };
    expect(folded(0.95)).toBe(false);
    expect(folded(1.1)).toBe(true);
  });
});

describe('viscous Burgers', () => {
  it('agrees with the exact Cole–Hopf solution', () => {
    const nu = 0.05;
    const solver = new Burgers1D({ n: 512, nu, dtMax: 0.002 });
    solver.set(sine);
    solver.advance(1.5);
    const xs = Array.from({ length: 32 }, (_, i) => (i * 2 * Math.PI) / 32);
    const exact = coleHopf(sine, nu, 1.5, xs);
    const v = solver.values();
    for (let i = 0; i < xs.length; i++) expect(v[i * 16]).toBeCloseTo(exact[i], 4);
  });

  it('Cole–Hopf reduces to u₀ at t = 0 and keeps a slope of order 1/ν after the shock', () => {
    const xs = [0.5, 1, 2];
    const c = coleHopf(sine, 0.01, 0, xs);
    xs.forEach((x, i) => expect(c[i]).toBeCloseTo(Math.sin(x), 12));
    // Well after T* = 1 the profile near x = π is a viscous shock with jump Δ ≈ 2u(π⁻); slope Δ²/(8ν).
    const nu = 0.005;
    const t = 2;
    const xsFine = Array.from({ length: 801 }, (_, i) => Math.PI - 0.2 + (i * 0.4) / 800);
    const u = coleHopf(sine, nu, t, xsFine);
    let slope = 0;
    for (let i = 1; i < u.length; i++) slope = Math.max(slope, Math.abs(u[i] - u[i - 1]) / (xsFine[i] - xsFine[i - 1]));
    // The jump read 0.2 either side of the shock slightly underestimates the jump across it.
    const jump = u[0] - u[u.length - 1];
    expect(Math.abs(slope / viscousShockSlope(jump, nu) - 1)).toBeLessThan(0.15);
  });

  it('keeps the slope bounded for α = 1 and lets it run to the grid for weak dissipation', () => {
    const strong = new Burgers1D({ n: 1024, nu: 0.05 });
    strong.set(sine);
    let peak = 0;
    for (let i = 0; i < 40; i++) {
      strong.advance(0.1);
      peak = Math.max(peak, strong.maxSlope());
    }
    expect(peak).toBeLessThan(viscousShockSlope(2.2, 0.05));
    const weak = new Burgers1D({ n: 1024, nu: 0.05, alpha: 0.2 });
    weak.set(sine);
    weak.advance(1.4);
    expect(weak.maxSlope()).toBeGreaterThan(peak);
  });

  it('dissipates energy and never creates it', () => {
    const s = new Burgers1D({ n: 256, nu: 0.02 });
    s.set(bumpProfile(1.2));
    let e = s.energy();
    for (let i = 0; i < 20; i++) {
      s.advance(0.1);
      const e2 = s.energy();
      expect(e2).toBeLessThanOrEqual(e * (1 + 1e-9));
      e = e2;
    }
  });

  it('rejects bad grid sizes', () => {
    expect(() => new Burgers1D({ n: 100, nu: 0.1 })).toThrow();
  });
});

describe('weak solutions of the Riemann problem', () => {
  const test = { x0: 0.1, t0: 1, a: 1.5, b: 0.8 };
  it('a shock at the Rankine–Hugoniot speed is a weak solution; at the wrong speed it is not', () => {
    expect(Math.abs(weakResidual(riemannSolution(1, 0, 'entropy'), test))).toBeLessThan(0.01);
    expect(Math.abs(weakResidual(riemannSolution(1, 0, 'wrong-speed', 0.2), test))).toBeGreaterThan(0.05);
  });

  it('both the fan and the expansion shock are weak solutions when uL < uR', () => {
    expect(Math.abs(weakResidual(riemannSolution(-1, 1, 'entropy'), test))).toBeLessThan(0.01);
    expect(Math.abs(weakResidual(riemannSolution(-1, 1, 'shock'), test))).toBeLessThan(0.01);
    expect(riemannSolution(-1, 1, 'entropy')(0.3, 1)).toBeCloseTo(0.3, 12);
    expect(riemannSolution(-1, 1, 'shock')(0.3, 1)).toBe(1);
  });

  it('the entropy condition picks the physical one', () => {
    expect(jumpEntropyProduction(1, 0, 0.5)).toBeCloseTo(-1 / 12, 12);
    expect(jumpEntropyProduction(-1, 1, 0)).toBeCloseTo(8 / 12, 12);
    for (const [l, r] of [[2, -1], [0.5, 0.1], [-3, 4]]) expect(jumpEntropyProduction(l, r, (l + r) / 2)).toBeCloseTo(-((l - r) ** 3) / 12, 10);
  });
});

describe('dissipation as the viscosity goes to zero', () => {
  it('the entropy solution from sin x loses energy at the rate Δ³/12 after the shock', () => {
    expect(sineShockEnergy(0.7).energy).toBeCloseTo(Math.PI / 2, 12);
    for (const t of [1.3, 2, 4]) {
      const h = 1e-4;
      const rate = (sineShockEnergy(t - h).energy - sineShockEnergy(t + h).energy) / (2 * h);
      expect(rate).toBeCloseTo(sineShockEnergy(t).jump ** 3 / 12, 6);
    }
  });

  it('the viscous solutions approach it: the energy lost does not go to zero with ν', () => {
    expect(sineViscousEnergy(0.05, 0)).toBeCloseTo(Math.PI / 2, 4);
    const limit = sineShockEnergy(2).energy;
    const gaps = [0.05, 0.01, 0.002].map((nu) => Math.abs(sineViscousEnergy(nu, 2) - limit));
    expect(gaps[1]).toBeLessThan(gaps[0]);
    expect(gaps[2]).toBeLessThan(gaps[1]);
    expect(gaps[2]).toBeLessThan(0.02);
    // Before the shock the loss does vanish with ν.
    expect(Math.PI / 2 - sineViscousEnergy(0.002, 0.5)).toBeLessThan(0.01);
  });
});

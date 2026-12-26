import { describe, expect, it } from 'vitest';
import { Dyadic, Sabra, cascadeTimes, geometricLimit, logSlope, measureCascade } from '@/lib/navier-stokes/shells';

describe('Sabra shell model', () => {
  it('conserves energy exactly without viscosity and forcing', () => {
    const s = new Sabra({ shells: 16, nu: 0, forcing: 0, seed: 3 });
    for (let n = 0; n < s.shells; n++) {
      s.re[n] = Math.cos(n) * 0.3 * 2 ** (-n / 3);
      s.im[n] = Math.sin(2 * n) * 0.3 * 2 ** (-n / 3);
    }
    const e0 = s.energy();
    // The nonlinear term does no work: Σ Re(u* N) = 0 at any state.
    const nr = new Float64Array(16);
    const ni = new Float64Array(16);
    s.nonlinear(s.re, s.im, nr, ni);
    let work = 0;
    for (let n = 0; n < 16; n++) work += s.re[n] * nr[n] + s.im[n] * ni[n];
    expect(Math.abs(work)).toBeLessThan(1e-14);
    s.advance(20);
    expect(s.energy() / e0).toBeCloseTo(1, 7);
  });

  it('develops a Kolmogorov cascade: constant flux and |uₙ|² ∝ kₙ^(−2/3) with a small correction', () => {
    const s = new Sabra({ shells: 22, nu: 1e-7, forcing: 5e-3, forcedShell: 0 });
    s.advance(150);
    s.advance(300, true);
    const ms = Array.from(s.meanSquare, (v) => v / s.averagedTime);
    const flux = Array.from(s.meanFlux, (v) => v / s.averagedTime);
    const slope = logSlope(s.k, ms, 3, 13);
    // Kolmogorov 1941 predicts −2/3; shell models, like real turbulence, measure about −0.72.
    expect(slope).toBeLessThan(-0.62);
    expect(slope).toBeGreaterThan(-0.82);
    const mid = flux.slice(3, 14);
    const mean = mid.reduce((a, b) => a + b, 0) / mid.length;
    for (const f of mid) expect(Math.abs(f / mean - 1)).toBeLessThan(0.1);
  });

  it('waits long enough to measure a true slope, at every strength of stirring', () => {
    for (const forcing of [1e-3, 5e-3, 20e-3]) {
      const { spinUp, settle } = cascadeTimes(forcing);
      const m = new Sabra({ shells: 21, nu: 1e-5, forcing });
      while (m.averagedTime < settle) {
        const h = m.step();
        if (m.t > spinUp) m.accumulate(h);
      }
      for (let check = 0; check < 4; check++) {
        const { end, slope } = measureCascade(m);
        expect(end).toBeLessThan(15);
        expect(slope).toBeGreaterThan(-1.85);
        expect(slope).toBeLessThan(-1.6);
        for (const until = m.averagedTime + settle / 2; m.averagedTime < until; ) m.accumulate(m.step());
      }
    }
  });

  it('fits log-log slopes exactly for a power law', () => {
    const xs = [1, 2, 4, 8, 16];
    expect(logSlope(xs, xs.map((x) => 3 * x ** -1.5), 0, 4)).toBeCloseTo(-1.5, 12);
    expect(logSlope([1], [1], 0, 0)).toBeNaN();
  });
});

describe('dyadic model', () => {
  it('conserves energy in its nonlinear term and only moves energy to smaller scales', () => {
    const d = new Dyadic({ shells: 12, nu: 0, alpha: 1 });
    const a = Float64Array.from({ length: 12 }, (_, n) => 1 / (n + 1));
    const out = new Float64Array(12);
    d.nonlinear(a, out);
    let work = 0;
    for (let n = 0; n < 12; n++) work += a[n] * out[n];
    expect(Math.abs(work)).toBeLessThan(1e-12);
  });

  it('without dissipation the cascade front reaches every shell in a finite time', () => {
    const d = new Dyadic({ shells: 20, nu: 0, alpha: 0 });
    d.advance(2.2, 400_000);
    const arrivals = Array.from(d.arrival);
    expect(arrivals.every(Number.isFinite)).toBe(true);
    const T = geometricLimit(arrivals.slice(0, -1));
    expect(T).toBeGreaterThan(1.5);
    expect(T).toBeLessThan(2);
    // A fifth or more of the energy has gone beyond the last shell, with none dissipated.
    expect(d.escaped).toBeGreaterThan(0.15);
    expect(d.dissipated).toBeLessThan(1e-6);
    expect(d.energy() + d.escaped).toBeCloseTo(0.5, 6);
  });

  it('settles on the profile aₙ ∝ λ^(−n/3) right down to the last scales, with no wiggle', () => {
    for (const nu of [0, 0.05]) {
      const d = new Dyadic({ shells: 20, nu, alpha: 0.2 });
      d.advance(3.2, 400_000);
      expect(d.t).toBeCloseTo(3.2, 9);
      for (let n = 10; n < 19; n++) expect(Math.abs((d.a[n + 1] / d.a[n]) * 2 ** (1 / 3) - 1)).toBeLessThan(0.006);
    }
  });

  it('reaches the last scale within the time the demo runs, at every setting the sliders allow', () => {
    for (const lambda of [1.5, 1.7, 2, 2.5]) {
      const d = new Dyadic({ shells: 20, lambda, nu: 0.1, alpha: 0.2 });
      d.advance(4.2, 120_000);
      expect(d.arrival[19]).toBeLessThan(4);
      expect(d.escaped).toBeGreaterThan(5e-7);
    }
  });

  it('strong dissipation (α = 1) stops the cascade; weak dissipation (α = 0.25) does not', () => {
    const strong = new Dyadic({ shells: 24, nu: 0.01, alpha: 1 });
    strong.advance(4);
    expect(strong.escaped).toBeLessThan(1e-12);
    expect(strong.crossed[12]).toBeLessThan(1e-20);
    const weak = new Dyadic({ shells: 20, nu: 0.01, alpha: 0.25 });
    weak.advance(2.2, 400_000);
    expect(weak.escaped).toBeGreaterThan(0.1);
    expect(weak.energy() + weak.escaped + weak.dissipated).toBeCloseTo(0.5, 5);
  });

  it('extrapolates the limit of a sequence with geometrically shrinking gaps', () => {
    const seq = Array.from({ length: 8 }, (_, n) => 2 - 0.5 ** n);
    expect(geometricLimit(seq)).toBeCloseTo(2, 12);
    expect(geometricLimit([1, 2])).toBeNaN();
    expect(geometricLimit([1, 2, 3, 4, 5, 6, 7])).toBeNaN();
  });
});

describe('Obukhov coupling', () => {
  const run = (obukhov: number) => new Dyadic({ shells: 18, nu: 0, alpha: 0.3, start: (n) => 0.8 * 4 ** -n, obukhov });

  it('balances the energy account for every mix of couplings', () => {
    for (const q of [0, 0.3, 0.7, 1]) {
      const d = run(q);
      const e0 = d.energy();
      const dt = d.a.slice();
      d.nonlinear(d.a, dt);
      expect(Math.abs(d.a.reduce((s, v, n) => s + v * dt[n], 0))).toBeLessThan(1e-12);
      d.advance(2.2, 40_000);
      expect(d.energy() + d.escaped).toBeCloseTo(e0, 5);
    }
  });

  it('collapses with the Katz–Pavlović coupling and not with Obukhov’s', () => {
    const a = run(0);
    a.advance(2, 40_000);
    expect(a.escaped).toBeGreaterThan(0.001);
    const b = run(1);
    b.advance(8, 40_000);
    expect(b.t).toBeCloseTo(8, 9);
    expect(b.escaped).toBeLessThan(1e-12);
    expect(b.sobolev(1)).toBeLessThan(1000);
  });
});

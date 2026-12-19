import { describe, expect, it } from 'vitest';
import {
  Chain,
  chainDispersion,
  chainModeFrequency,
  chainModes,
  chainMotion,
  chainWaveSpeed,
  modeCoefficients,
  pairEnergies,
  pairMotion,
  transferTime,
} from '@/lib/waves/coupled';
import { WaveString, harmonicFrequency, junction, modeSum, pluckCoefficient, pluckShape, sineCoefficients, stringSpeed, trackJunction } from '@/lib/waves/string';
import { MAX_COURANT_2D, Membrane, drawWall, freeSquareFrequency, huygensEnvelope } from '@/lib/waves/membrane';

describe('coupled pendulums', () => {
  it('energy passes completely from one to the other in π/(ω₂ − ω₁)', () => {
    const w0 = 2;
    const kappa = 0.2;
    const T = transferTime(w0, kappa);
    const start = pairMotion(1, 0, w0, kappa, 0);
    const [e1, e2] = pairEnergies(start.x1, start.x2, start.v1, start.v2, w0, kappa);
    const later = pairMotion(1, 0, w0, kappa, T);
    const [f1, f2] = pairEnergies(later.x1, later.x2, later.v1, later.v2, w0, kappa);
    expect(f1 + f2).toBeCloseTo(e1 + e2, 12);
    expect(f1 / (f1 + f2)).toBeLessThan(0.01);
  });

  it('the exact motion satisfies the equations of motion', () => {
    const w0 = 1.5;
    const k = 0.3;
    const t = 2.7;
    const h = 1e-4;
    const x = (s: number) => pairMotion(0.4, -0.1, w0, k, s);
    const acc1 = (x(t + h).x1 - 2 * x(t).x1 + x(t - h).x1) / (h * h);
    expect(acc1).toBeCloseTo(-w0 * w0 * x(t).x1 - k * (x(t).x1 - x(t).x2), 4);
  });
});

describe('a line of masses', () => {
  it('eigenvalues of the stiffness matrix match 2 sin(nπ/2(N+1))', () => {
    for (const N of [2, 3, 6]) {
      const modes = chainModes(N);
      modes.omegas.forEach((w, i) => expect(w).toBeCloseTo(chainModeFrequency(i + 1, N), 10));
      // Orthonormal shapes.
      for (let a = 0; a < N; a++)
        for (let b = 0; b < N; b++) {
          const d = modes.shapes[a].reduce((s, v, i) => s + v * modes.shapes[b][i], 0);
          expect(d).toBeCloseTo(a === b ? 1 : 0, 10);
        }
    }
  });

  it('a pure mode keeps its shape; the mode sum matches a Verlet simulation', () => {
    const N = 5;
    const modes = chainModes(N);
    const x0 = [0.3, -0.2, 0.5, 0.1, -0.4];
    expect(modeCoefficients(modes, modes.shapes[2])[2]).toBeCloseTo(1, 10);
    const chain = new Chain(N);
    chain.u.set(x0);
    const h = 1e-3;
    for (let i = 0; i < 5000; i++) chain.step(h);
    const exact = chainMotion(modes, x0, chain.t);
    for (let i = 0; i < N; i++) expect(chain.u[i]).toBeCloseTo(exact[i], 5);
  });

  it('a long chain carries a pulse at a√(K/m) and keeps its energy', () => {
    const chain = new Chain(400, 4, 1);
    chain.bump(100, 12, 1, true);
    const e0 = chain.energy();
    const start = chain.peakIndex();
    while (chain.t < 50) chain.step(0.05);
    const moved = chain.peakIndex() - start;
    expect(moved / chain.t).toBeCloseTo(chainWaveSpeed(4, 1), 1);
    expect(Math.abs(chain.energy() - e0) / e0).toBeLessThan(1e-3);
    expect(chainDispersion(Math.PI, 4, 1)).toBeCloseTo(4, 12);
  });
});

describe('the string solver', () => {
  it('enforces the Courant condition', () => {
    const s = new WaveString({ points: 101, speed: 2, courant: 5 });
    expect(s.courant).toBe(1);
    expect((2 * s.dt) / s.dx).toBeCloseTo(1, 12);
    expect(() => new WaveString({ points: 10, speed: 0 })).toThrow();
  });

  it('a plucked string matches its Fourier mode sum, and conserves energy', () => {
    const s = new WaveString({ points: 401, speed: 1, courant: 0.5 });
    const p = 0.3;
    s.setShape(pluckShape(p, 0.1));
    const e0 = s.energy();
    const coeffs = Array.from({ length: 200 }, (_, k) => pluckCoefficient(k + 1, p, 0.1));
    while (s.t < 0.73) s.step();
    let worst = 0;
    for (let i = 0; i < s.n; i += 10) worst = Math.max(worst, Math.abs(s.u[i] - modeSum(coeffs, s.x(i), s.t)));
    expect(worst).toBeLessThan(2e-3);
    expect(Math.abs(s.energy() - e0) / e0).toBeLessThan(1e-9);
  });

  it('after one full period 2L/c the string is back where it started', () => {
    const s = new WaveString({ points: 201, speed: 1, courant: 1 });
    const f = (x: number) => Math.exp(-(((x - 0.4) / 0.05) ** 2)) * x * (1 - x);
    s.setShape(f);
    const steps = Math.round(2 / s.dt);
    for (let i = 0; i < steps; i++) s.step();
    for (let i = 0; i < s.n; i += 5) expect(s.u[i]).toBeCloseTo(f(s.x(i)), 3);
  });

  it('numerical sine coefficients agree with the plucked formula', () => {
    const c = sineCoefficients(pluckShape(0.25), 6);
    c.forEach((b, k) => expect(b).toBeCloseTo(pluckCoefficient(k + 1, 0.25), 5));
  });

  it('a pulse flips at a fixed end and not at a free end', () => {
    for (const end of ['fixed', 'free'] as const) {
      const s = new WaveString({ points: 601, speed: 1, courant: 1, left: 'open', right: end });
      s.setTravelling((x) => Math.exp(-(((x - 0.5) / 0.04) ** 2)), 1);
      while (s.t < 0.9) s.step();
      const { value } = s.peak();
      expect(Math.sign(value)).toBe(end === 'fixed' ? -1 : 1);
      expect(Math.abs(value)).toBeGreaterThan(0.95);
    }
  });

  it('an open end absorbs the pulse', () => {
    const s = new WaveString({ points: 401, speed: 1, courant: 0.9, left: 'open', right: 'open' });
    s.setTravelling((x) => Math.exp(-(((x - 0.5) / 0.04) ** 2)), 1);
    const e0 = s.energy();
    while (s.t < 1.2) s.step();
    expect(s.energy() / e0).toBeLessThan(1e-3);
  });

  it('the knot demo’s measured heights match the formulas for very light and very heavy strings', () => {
    for (const ratio of [0.01, 0.25, 4, 100]) {
      const c2 = 1 / Math.sqrt(ratio);
      const w = new WaveString({ points: 1201, speed: (x) => (x < 0.5 ? 1 : c2), left: 'open', right: 'open', courant: 0.95 });
      w.setTravelling((x) => Math.exp(-(((x - 0.2) / 0.035) ** 2)), 1);
      const best = { r: 0, t: 0 };
      // Run on until every pulse has left: the record must not fade with them.
      while (w.t < 1) {
        w.step();
        trackJunction(w, best, 0.42);
      }
      const expected = junction(1, c2);
      expect(Math.abs(best.r - expected.reflected)).toBeLessThan(0.004);
      expect(Math.abs(best.t - expected.transmitted)).toBeLessThan(0.004);
    }
  });

  it('a junction reflects and transmits the amounts impedance predicts', () => {
    const c1 = 1;
    const c2 = 0.5;
    const s = new WaveString({ points: 1601, speed: (x) => (x < 0.5 ? c1 : c2), courant: 0.9, left: 'open', right: 'open' });
    s.setTravelling((x) => Math.exp(-(((x - 0.25) / 0.03) ** 2)), 1);
    while (s.t < 0.45) s.step();
    const half = Math.floor(s.n / 2);
    const r = s.peak(0, half).value;
    const t = s.peak(half, s.n).value;
    const expected = junction(c1, c2);
    expect(r).toBeCloseTo(expected.reflected, 2);
    expect(t).toBeCloseTo(expected.transmitted, 2);
    expect(expected.transmitted - expected.reflected).toBeCloseTo(1, 12);
  });

  it('speed and harmonics', () => {
    expect(stringSpeed(100, 0.01)).toBeCloseTo(100, 12);
    expect(harmonicFrequency(3, 100, 0.5)).toBeCloseTo(300, 12);
  });
});

describe('the two-dimensional solver', () => {
  it('keeps the Courant number under 1/√2', () => {
    const m = new Membrane({ nx: 20, ny: 20, courant: 3 });
    expect(m.courant).toBeCloseTo(MAX_COURANT_2D, 12);
  });

  it('conserves energy with reflecting edges and walls, and stays bounded', () => {
    const m = new Membrane({ nx: 60, ny: 50, edge: 'fixed', courant: 0.6 });
    drawWall(m, 30, 5, 30, 30);
    m.splash(15, 25, 3, 1);
    for (let i = 0; i < 5; i++) m.step();
    const e0 = m.energy();
    for (let i = 0; i < 2000; i++) m.step();
    expect(Math.abs(m.energy() - e0) / e0).toBeLessThan(0.02);
    expect(Math.max(...m.u)).toBeLessThan(2);
  });

  it('absorbing edges soak up a splash', () => {
    const m = new Membrane({ nx: 80, ny: 80, edge: 'absorbing', sponge: 16 });
    m.splash(40, 40, 3, 1);
    for (let i = 0; i < 5; i++) m.step();
    const e0 = m.energy();
    for (let i = 0; i < 1500; i++) m.step();
    expect(m.energy() / e0).toBeLessThan(0.02);
  });

  it('a circular ripple travels at the wave speed', () => {
    const m = new Membrane({ nx: 121, ny: 121, edge: 'absorbing', speed: 1, courant: 0.5 });
    m.splash(60, 60, 2, 1);
    while (m.t < 30) m.step();
    // Find the outermost crest along the row through the centre.
    let best = 60;
    for (let i = 60; i < 110; i++) if (m.u[m.index(i, 60)] > m.u[m.index(best, 60)]) best = i;
    expect(best - 60).toBeGreaterThan(26);
    expect(best - 60).toBeLessThan(32);
  });

  it('a free square plate resonates at (πc/L)√(m² + n²)', () => {
    expect(freeSquareFrequency(1, 1, 1, Math.PI)).toBeCloseTo(Math.SQRT2, 12);
  });

  it('Huygens’ envelope of a straight front is a parallel straight front', () => {
    const front: [number, number][] = Array.from({ length: 41 }, (_, i) => [i / 4 - 5, 0]);
    const env = huygensEnvelope(front, 1, (p) => p[1] > 0 && Math.abs(p[0]) < 4);
    expect(env.length).toBeGreaterThan(10);
    for (const [, y] of env) expect(y).toBeCloseTo(1, 1);
  });
});

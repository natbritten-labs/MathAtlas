import { describe, expect, it } from 'vitest';
import { MU0 } from '@/lib/electromagnetism/constants';
import { coilLinkage, coilLinkageSlope, dipoleFlux, dipoleFluxSlope, endlessPipeDrag, fallTime, pipeDrag, stepFall } from '@/lib/electromagnetism/induction';
import { cageTorque, coupling, stepCage, stepDc, statorField, steadySpeed, torque, type CageState, type DcState } from '@/lib/electromagnetism/motor';
import { eddies, makePlate } from '@/lib/electromagnetism/eddy';
import { PANS, inSheet, panHeat, sheetHeat, skinDepth } from '@/lib/electromagnetism/skin';
import { lineOhms, powerLine, runTransformer } from '@/lib/electromagnetism/transformer';
import { linkEfficiency, pairEnergy, splitPair, stepPair, type PairState } from '@/lib/electromagnetism/resonance';
import { excite, hotspots } from '@/lib/electromagnetism/cavity';

describe('moving magnets', () => {
  it('has slopes that match, and a coil that is a stack of rings', () => {
    const h = 1e-6;
    expect((dipoleFlux(1, 0.02, 0.01 + h) - dipoleFlux(1, 0.02, 0.01 - h)) / (2 * h) / dipoleFluxSlope(1, 0.02, 0.01)).toBeCloseTo(1, 6);
    expect((coilLinkage(1, 200, 0.02, 0.05, 0.03 + h) - coilLinkage(1, 200, 0.02, 0.05, 0.03 - h)) / (2 * h) / coilLinkageSlope(1, 200, 0.02, 0.05, 0.03)).toBeCloseTo(1, 6);
    let s = 0;
    for (let i = 0; i < 2000; i++) s += (200 / 2000) * dipoleFlux(1, 0.02, 0.03 - (-0.025 + (0.05 * (i + 0.5)) / 2000));
    expect(coilLinkage(1, 200, 0.02, 0.05, 0.03) / s).toBeCloseTo(1, 5);
  });
  it('drags a magnet in a long pipe as the closed form says', () => {
    const p = { a: 0.0095, wall: 0.0015, length: 1, rho: 1.68e-8 };
    expect(pipeDrag(p, 0.8, -0.5) / endlessPipeDrag(p, 0.8)).toBeCloseTo(1, 3);
    expect(pipeDrag({ ...p, rho: Infinity }, 0.8, -0.5)).toBe(0);
    // Terminal speed, and free fall through plastic.
    let f = { z: -0.2, v: 3, t: 0 };
    for (let i = 0; i < 400; i++) f = stepFall(f, p, 0.8, 0.006, 1e-3);
    expect(f.v / ((0.006 * 9.80665) / endlessPipeDrag(p, 0.8))).toBeCloseTo(1, 2);
    expect(fallTime({ ...p, rho: Infinity }, 0.8, 0.006)).toBeCloseTo(Math.sqrt(2 / 9.80665), 2);
    expect(fallTime(p, 0.8, 0.006)).toBeGreaterThan(fallTime({ ...p, rho: 6.4e-8 }, 0.8, 0.006));
  });
});

describe('motors', () => {
  const m = { coils: 12, k: 0.05, ohms: 1, henries: 1e-4, inertia: 2e-5, friction: 1e-5, load: 0.02, commutator: true };
  it('settles where torque meets load, with power accounted for', () => {
    let s: DcState = { angle: 0.3, omega: 0, amps: 0, t: 0 };
    let sum = 0;
    let pin = 0;
    let pmech = 0;
    let heat = 0;
    for (let i = 0; i < 40000; i++) {
      s = stepDc(m, s, 6, 0, 5e-5);
      if (i >= 20000) {
        sum += s.omega / 20000;
        pin += (6 * s.amps) / 20000;
        heat += (s.amps ** 2 * m.ohms) / 20000;
        pmech += ((m.load + m.friction * s.omega) * s.omega) / 20000;
      }
    }
    expect(sum / steadySpeed(m, 6)).toBeCloseTo(1, 1);
    expect((heat + pmech) / pin).toBeCloseTo(1, 1);
  });
  it('never pushes backwards with a commutator, and stalls a single coil at its dead spot', () => {
    for (let a = -7; a < 7; a += 0.05) expect(coupling(m, a).c).toBeGreaterThan(0.95);
    expect(coupling({ ...m, coils: 1 }, 0).c).toBe(0);
    expect(coupling({ ...m, commutator: false }, -Math.PI / 2).c).toBe(-1);
    expect(torque(m, { angle: 1, omega: 0, amps: 2, t: 0 })).toBeGreaterThan(0);
  });
  it('makes a field of constant size turn when three currents are a third of a turn apart', () => {
    const p = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];
    for (let t = 0; t < 6; t += 0.4) {
      const [x, y] = statorField(p, [1, 1, 1], t);
      expect(Math.hypot(x, y)).toBeCloseTo(1.5, 9);
      expect(Math.cos(Math.atan2(y, x) - t)).toBeCloseTo(1, 9);
    }
  });
  it('drags a cage round just behind the field, with the torque theory gives', () => {
    const c = { flux: 0.05, ohms: 0.02, henries: 2e-4, inertia: 5e-4, friction: 0 };
    const w = 2 * Math.PI * 10;
    const f = (t: number) => statorField([0, (2 * Math.PI) / 3, (4 * Math.PI) / 3], [1, 1, 1], w * t);
    let s: CageState = { angle: 0, omega: 0, i: [0, 0], t: 0 };
    const load = 0.05;
    for (let i = 0; i < 60000; i++) s = stepCage(c, s, f, load, 1e-4);
    expect(s.omega).toBeLessThan(w);
    expect(s.omega).toBeGreaterThan(0.8 * w);
    expect(cageTorque(c, w, s.omega) / load).toBeCloseTo(1, 1);
    // One coil alone cannot start it.
    let one: CageState = { angle: 0, omega: 0, i: [0, 0], t: 0 };
    for (let i = 0; i < 20000; i++) one = stepCage(c, one, (t) => [Math.cos(w * t), 0], 0.001, 1e-4);
    expect(Math.abs(one.omega)).toBeLessThan(0.5);
  });
});

describe('eddy currents', () => {
  const n = 48;
  const solid = new Uint8Array(n * n).fill(1);
  it('brake along the motion, with heat equal to the work done', () => {
    const p = makePlate(n, n, 0.004, 0.002, 2.65e-8, solid);
    const e = eddies(p, 0.5, 0.03, 24, 24, 2, 0);
    expect(e.fx).toBeLessThan(0);
    expect(Math.abs(e.fy / e.fx)).toBeLessThan(1e-3);
    expect(e.heat / (-e.fx * 2)).toBeCloseTo(1, 6);
    // Currents circulate, so no net current crosses the plate: ψ is zero on the whole rim.
    expect(e.psi[5]).toBe(0);
  });
  it('are weakened by slots across their path', () => {
    const comb = Uint8Array.from(solid, (_, k) => ((k % n) % 6 === 0 && Math.floor(k / n) > 4 ? 0 : 1));
    const whole = eddies(makePlate(n, n, 0.004, 0.002, 2.65e-8, solid), 0.5, 0.03, 24, 24, 2, 0).fx;
    const cut = eddies(makePlate(n, n, 0.004, 0.002, 2.65e-8, comb), 0.5, 0.03, 24, 24, 2, 0).fx;
    expect(cut / whole).toBeLessThan(0.25);
  });
});

describe('skin effect', () => {
  it('has the skin depth of copper at 50 Hz', () => {
    expect(skinDepth(PANS.copper, 50) * 1000).toBeCloseTo(9.2, 1);
  });
  it('makes the heat that the current profile implies', () => {
    for (const m of Object.values(PANS)) {
      const d = 0.003;
      const n = 20000;
      let s = 0;
      for (let i = 0; i < n; i++) {
        const { J } = inSheet(m, 25000, d, 1000, ((i + 0.5) / n) * d);
        s += 0.5 * m.rho * (J[0] ** 2 + J[1] ** 2) * (d / n);
      }
      expect(sheetHeat(m, 25000, d, 1000) / s).toBeCloseTo(1, 2);
    }
    expect(sheetHeat(PANS.iron, 25000, 0.004, 1)).toBeGreaterThan(20 * sheetHeat(PANS.copper, 25000, 0.004, 1));
    // A thick copper base keeps the field out, so nothing leaks; a slow field goes through, and the heat falls as its square.
    expect(panHeat(PANS.copper, 25000, 0.004, 1, 0.09) / sheetHeat(PANS.copper, 25000, 0.004, 1)).toBeCloseTo(1, 3);
    expect(panHeat(PANS.stainless, 20, 0.001, 1, 0.09) / panHeat(PANS.stainless, 10, 0.001, 1, 0.09)).toBeCloseTo(4, 1);
  });
  it('is the steady state of a diffusion solved step by step', () => {
    const m = PANS.stainless;
    const f = 50000;
    const d = 0.002;
    const n = 60;
    const h = d / n;
    const D = m.rho / (MU0 * m.mu);
    const dt = (0.4 * h * h) / D;
    const H = new Float64Array(n + 1);
    const steps = Math.round(6 / f / dt);
    for (let s = 1; s <= steps; s++) {
      const old = Float64Array.from(H);
      for (let i = 1; i < n; i++) H[i] = old[i] + ((D * dt) / (h * h)) * (old[i - 1] - 2 * old[i] + old[i + 1]);
      H[0] = Math.cos(2 * Math.PI * f * s * dt);
    }
    const t = 2 * Math.PI * f * steps * dt;
    const { H: z } = inSheet(m, f, d, 1, 20 * h);
    expect(H[20]).toBeCloseTo(z[0] * Math.cos(t) - z[1] * Math.sin(t), 2);
  });
});

describe('transformers', () => {
  const t = { n1: 100, n2: 300, volts: 12, hertz: 50, ohms: 200, link: 1, perTurn: 2e-5 };
  it('multiplies voltage by the turns and conserves power', () => {
    const r = runTransformer(t);
    expect(r.v2 / 36).toBeCloseTo(1, 2);
    expect(r.pin / r.pout).toBeCloseTo(1, 6);
    expect(runTransformer({ ...t, link: 0 }).v2).toBeCloseTo(0, 9);
    expect(runTransformer({ ...t, link: 0.7 }).v2).toBeLessThan(26);
  });
  it('loses a hundredth as much at ten times the voltage', () => {
    const R = lineOhms(1e5, 3e-4);
    expect(powerLine(1e7, 1e5, R).lost / powerLine(1e7, 1e6, R).lost).toBeCloseTo(100, 6);
  });
});

describe('coupled resonators', () => {
  it('keeps the total energy and swaps it completely when matched', () => {
    const p = { w1: 1, w2: 1, g1: 0, g2: 0, k: 0.1 };
    let s: PairState = [1, 0, 0, 0];
    let best = 0;
    const total = (q: PairState) => pairEnergy(p, q)[0] + pairEnergy(p, q)[1] + p.k * q[1] * q[3];
    const e0 = total(s);
    for (let i = 0; i < 8000; i++) {
      s = stepPair(p, s, 0.01, () => 0, 0);
      best = Math.max(best, pairEnergy(p, s)[1] / e0);
    }
    expect(total(s) / e0).toBeCloseTo(1, 8);
    expect(best).toBeGreaterThan(0.95);
    const [lo, hi] = splitPair(1, 0.1);
    expect(hi - lo).toBeCloseTo(0.1006, 3);
  });
  it('delivers most power through a good link and little when detuned', () => {
    const p = { w1: 1, w2: 1, g1: 0.002, g2: 0.05, k: 0.1 };
    expect(linkEfficiency(p, 1, 1)).toBeGreaterThan(0.95);
    expect(linkEfficiency({ ...p, w2: 1.4 }, 1, 1)).toBeLessThan(0.6);
  });
});

describe('the oven', () => {
  it('satisfies the wave equation away from the source and vanishes on the walls', () => {
    const o = { w: 0.33, h: 0.3, hertz: 2.45e9, Q: 40 };
    const modes = excite(o, 0.05, 0.08);
    const E = (x: number, y: number) => modes.reduce((s, c) => s + c.re * Math.sin((c.m * Math.PI * x) / o.w) * Math.sin((c.n * Math.PI * y) / o.h), 0);
    const I = (x: number, y: number) => modes.reduce((s, c) => s + c.im * Math.sin((c.m * Math.PI * x) / o.w) * Math.sin((c.n * Math.PI * y) / o.h), 0);
    expect(Math.abs(E(0, 0.1))).toBeLessThan(1e-12);
    const k2 = ((2 * Math.PI * o.hertz) / 299792458) ** 2;
    // Averaged over a patch, because the sum is cut off at 14 waves each way.
    const h = 0.012;
    const lap = (E(0.22 + h, 0.2) + E(0.22 - h, 0.2) + E(0.22, 0.2 + h) + E(0.22, 0.2 - h) - 4 * E(0.22, 0.2)) / (h * h);
    expect(Math.abs(lap + k2 * (E(0.22, 0.2) - I(0.22, 0.2) / o.Q))).toBeLessThan(0.15 * k2 * Math.max(Math.abs(E(0.22, 0.2)), 0.2));
    const f = hotspots(o, 0.05, 0.08, 40, 36);
    expect(Math.max(...f)).toBe(1);
  });
});

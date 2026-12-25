import { describe, expect, it } from 'vitest';
import { restState, stepCircuit, storedEnergy, type Part } from '@/lib/electromagnetism/circuit';
import { makeMetal, stepMetal } from '@/lib/electromagnetism/drude';
import { mulberry } from '@/lib/electromagnetism/random';

const dc = (volts: number): Part => ({ kind: 'source', a: 1, b: 0, wave: 'dc', volts, hertz: 0 });
const run = (parts: Part[], t: number, dt: number) => {
  let s = stepCircuit(parts, restState(parts), dt * 1e-3, true);
  while (s.time < t) s = stepCircuit(parts, s, dt);
  return s;
};

describe('circuit solver', () => {
  it('divides a voltage and obeys Kirchhoff', () => {
    const parts: Part[] = [dc(9), { kind: 'resistor', a: 1, b: 2, ohms: 1000 }, { kind: 'resistor', a: 2, b: 0, ohms: 2000 }, { kind: 'resistor', a: 2, b: 0, ohms: 2000 }];
    const s = run(parts, 1e-3, 1e-4);
    expect(s.volts[2]).toBeCloseTo(4.5, 4);
    expect(s.amps[1]).toBeCloseTo(s.amps[2] + s.amps[3], 9);
    expect(s.amps[0]).toBeCloseTo(-s.amps[1], 6);
  });
  it('charges a capacitor on time', () => {
    const parts: Part[] = [dc(5), { kind: 'resistor', a: 1, b: 2, ohms: 1000 }, { kind: 'capacitor', a: 2, b: 0, farads: 1e-6 }];
    expect(run(parts, 1e-3, 1e-6).volts[2]).toBeCloseTo(5 * (1 - Math.exp(-1)), 2);
  });
  it('rings at 1/2π√LC and keeps its energy', () => {
    const parts: Part[] = [{ kind: 'capacitor', a: 1, b: 0, farads: 1e-6 }, { kind: 'inductor', a: 1, b: 0, henries: 1e-3 }];
    let s = { ...restState(parts), volts: [5, 5] };
    const e0 = storedEnergy(parts, s);
    let cross = 0;
    let first = 0;
    let last = 0;
    for (let i = 0; i < 20000; i++) {
      const v = s.volts[0];
      s = stepCircuit(parts, s, 1e-6);
      if (v < 0 && s.volts[0] >= 0) {
        cross++;
        if (!first) first = s.time;
        last = s.time;
      }
    }
    expect(storedEnergy(parts, s) / e0).toBeCloseTo(1, 2);
    expect((cross - 1) / (last - first) / (1 / (2 * Math.PI * Math.sqrt(1e-9)))).toBeCloseTo(1, 2);
  });
  it('matches the damped series circuit', () => {
    const [R, L, C] = [20, 1e-3, 1e-6];
    const parts: Part[] = [dc(1), { kind: 'resistor', a: 1, b: 2, ohms: R }, { kind: 'inductor', a: 2, b: 3, henries: L }, { kind: 'capacitor', a: 3, b: 0, farads: C }];
    const t = 1.5e-4;
    const g = R / (2 * L);
    const w = Math.sqrt(1 / (L * C) - g * g);
    expect(run(parts, t, 1e-7).volts[3]).toBeCloseTo(1 - Math.exp(-g * t) * (Math.cos(w * t) + (g / w) * Math.sin(w * t)), 2);
  });
  it('rectifies with diodes, and says when a loop has no answer', () => {
    const parts: Part[] = [
      { kind: 'source', a: 1, b: 0, wave: 'sine', volts: 10, hertz: 50 },
      { kind: 'diode', a: 1, b: 2 }, { kind: 'diode', a: 0, b: 2 }, { kind: 'diode', a: 3, b: 1 }, { kind: 'diode', a: 3, b: 0 },
      { kind: 'resistor', a: 2, b: 3, ohms: 1000 }, { kind: 'capacitor', a: 2, b: 3, farads: 1e-4 },
    ];
    let s = restState(parts);
    let lo = Infinity;
    let ok = true;
    for (let i = 0; i < 4000; i++) {
      s = stepCircuit(parts, s, 2.5e-5);
      ok &&= s.ok;
      if (i > 2000) lo = Math.min(lo, s.volts[5]);
    }
    expect(ok).toBe(true);
    expect(lo).toBeGreaterThan(7.5);
    expect(lo).toBeLessThan(9.2);
    // A battery across a bare wire: a huge current, still finite.
    const short = run([dc(9), { kind: 'switch', a: 1, b: 0, closed: true }], 1e-3, 1e-4);
    expect(short.ok).toBe(true);
    expect(Number.isFinite(short.amps[0])).toBe(true);
  });
  it('keeps separate pieces apart', () => {
    const s = run([dc(3), { kind: 'resistor', a: 1, b: 0, ohms: 100 }, { kind: 'resistor', a: 7, b: 8, ohms: 100 }], 1e-3, 1e-4);
    expect(s.volts[1]).toBeCloseTo(3, 3);
    expect(s.amps[2]).toBeCloseTo(0, 12);
  });
});

describe('a metal as pinball', () => {
  const current = (field: number, T = 1, impurity = 0) => {
    const m = makeMetal(16, 10, 1500, T, impurity, mulberry(4));
    for (let i = 0; i < 400; i++) stepMetal(m, field, 0.05);
    m.carried = 0;
    for (let i = 0; i < 1500; i++) stepMetal(m, field, 0.05);
    return m.carried / (1500 * 1500 * 0.05);
  };
  it('carries a current in proportion to the push, less when hot or impure', () => {
    const one = current(0.03);
    expect(current(0.06) / one).toBeGreaterThan(1.6);
    expect(current(0.06) / one).toBeLessThan(2.4);
    expect(current(0.06, 2)).toBeLessThan(0.8 * current(0.06));
    expect(current(0.06, 1, 0.2)).toBeLessThan(0.85 * current(0.06));
    expect(Math.abs(current(0))).toBeLessThan(0.2 * one);
  });
});

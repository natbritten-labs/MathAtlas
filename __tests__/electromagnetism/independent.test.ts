import { describe, expect, it } from 'vitest';
import { loopField, outOfPage, segmentField } from '@/lib/electromagnetism/biot';
import { restState, stepCircuit, type Part } from '@/lib/electromagnetism/circuit';
import { dab, makeTank, stepTank } from '@/lib/electromagnetism/fdtd';
import { swingPattern, swingPeak } from '@/lib/electromagnetism/lienard';
import { cageTorque, statorField, stepCage, type Cage, type CageState } from '@/lib/electromagnetism/motor';

describe('which way round', () => {
  it('draws dots and crosses on coils so that they agree with the field', () => {
    // The page is the x–y plane and z points at the reader. The axis of the coil runs along x.
    for (const along of [2, -2])
      for (const side of [1, -1] as const) {
        const I = outOfPage(side, along);
        const b = segmentField([0, side * 0.1, -50], [0, side * 0.1, 50], I, [0, 0, 0]);
        expect(Math.sign(b[0])).toBe(Math.sign(along));
      }
    expect(loopField(0.1, 2, 0, 0)[1]).toBeGreaterThan(0);
  });
});

describe('circuits that nobody should build', () => {
  const source = (wave: 'dc' | 'sine', volts: number): Part => ({ kind: 'source', a: 1, b: 0, wave, volts, hertz: 50 });
  const D = (a: number, b: number): Part => ({ kind: 'diode', a, b });
  const R = (a: number, b: number, ohms: number): Part => ({ kind: 'resistor', a, b, ohms });
  const cases: Record<string, Part[]> = {
    'a diode straight across a battery': [source('dc', 9), D(1, 0)],
    'a diode straight across a supply': [source('sine', 12), D(1, 0)],
    'two diodes in a row across a supply': [source('sine', 12), D(1, 2), D(2, 0)],
    'diodes both ways across a supply': [source('sine', 12), D(1, 0), D(0, 1)],
    'a bridge straight into a short': [source('sine', 12), D(1, 2), D(0, 2), D(3, 1), D(3, 0), R(2, 3, 1e-3)],
    'a bridge into a large capacitor': [source('sine', 12), D(1, 2), D(0, 2), D(3, 1), D(3, 0), { kind: 'capacitor', a: 2, b: 3, farads: 1e-3 }],
    'a diode between two floating ends': [source('dc', 9), D(5, 6)],
    'a loop of three diodes': [D(1, 2), D(2, 3), D(3, 1)],
    'a coil and a diode': [source('sine', 12), D(1, 2), { kind: 'inductor', a: 2, b: 0, henries: 1e-3 }],
  };
  it.each(Object.entries(cases))('%s has an answer at every step', (_name, parts) => {
    let s = restState(parts);
    for (let i = 0; i < 800; i++) {
      s = stepCircuit(parts, s, 5e-5, i < 2);
      expect(s.ok).toBe(true);
      expect([...s.volts, ...s.amps].every(Number.isFinite)).toBe(true);
    }
  });
});

describe('the wire cage', () => {
  /** How much field a ring of wires lets into its middle, against the same place without it. */
  const inside = (wave: number) => {
    const n = 121;
    const mid = 60;
    const strength = (cage: boolean) => {
      const s = makeTank(n, n);
      if (cage) for (let a = 0; a < 24; a++) dab(s.matter, n, n, mid + Math.round(23 * Math.cos((a * Math.PI) / 12)), mid + Math.round(23 * Math.sin((a * Math.PI) / 12)), 0.8, 'metal');
      let most = 0;
      for (let i = 0; i < 700; i++) {
        stepTank(s, [{ x: 20, y: mid, value: Math.sin((2 * Math.PI * s.t) / wave) * Math.min(1, s.t / 60) }]);
        if (i > 500) most = Math.max(most, Math.abs(s.ezx[mid * n + mid] + s.ezy[mid * n + mid]));
      }
      return most;
    };
    return strength(true) / strength(false);
  };
  it('keeps out waves much longer than its gaps and lets short ones in', () => {
    expect(inside(40)).toBeLessThan(0.3);
    expect(inside(9)).toBeGreaterThan(0.4);
  });
});

describe('a charge swung to and fro', () => {
  it('sends out what the moving-charge formula gives when it is averaged over a swing', () => {
    const average = (beta: number, angle: number) => {
      let sum = 0;
      for (let i = 0; i < 4000; i++) {
        const f = (2 * Math.PI * (i + 0.5)) / 4000;
        sum += (Math.sin(angle) ** 2 * Math.cos(f) ** 2) / (1 - beta * Math.sin(f) * Math.cos(angle)) ** 5;
      }
      return sum / 4000;
    };
    for (const beta of [0.2, 0.6, 0.85]) {
      const k = average(beta, 1.5) / swingPattern(beta, 1.5);
      for (const angle of [0.2, 0.5, 0.9, 1.3]) expect(average(beta, angle) / swingPattern(beta, angle) / k).toBeCloseTo(1, 6);
    }
    expect(swingPeak(0.3)).toBeCloseTo(Math.PI / 2, 2);
    expect(swingPeak(0.8)).toBeLessThan(0.8);
  });
});

describe('the cage of a motor', () => {
  it('is turned by the forces on its bars, the way the field turns, with the torque that the chart shows', () => {
    const cage: Cage = { flux: 1, ohms: 1.5, henries: 1, inertia: 1e9, friction: 0 };
    const sync = 2 * Math.PI;
    const phases = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];
    const f = (t: number) => statorField(phases, [1, 1, 1], sync * t);
    let s: CageState = { angle: 0.4, omega: 0, i: [0, 0], t: 0 };
    let sum = 0;
    let bars = 0;
    for (let k = 0; k < 40000; k++) {
      s = stepCage(cage, s, f, 0, 2.5e-4);
      if (k < 20000) continue;
      const [x, y] = f(s.t);
      sum += s.i[0] * (-x * Math.sin(s.angle) + y * Math.cos(s.angle)) + s.i[1] * (-x * Math.cos(s.angle) - y * Math.sin(s.angle));
      // Each bar carries current towards the reader, I, and is pushed by I ẑ × B.
      for (let b = 0; b < 14; b++) {
        const a = s.angle + (2 * Math.PI * b) / 14;
        const I = s.i[0] * Math.sin(a - s.angle) - s.i[1] * Math.cos(a - s.angle);
        bars += (Math.cos(a) * I * x + Math.sin(a) * I * y) / 7;
      }
    }
    expect(bars / sum).toBeCloseTo(1, 6);
    expect(sum / 20000).toBeGreaterThan(0);
    expect(sum / 20000 / cageTorque(cage, sync, 0)).toBeCloseTo(1, 2);
  });
});

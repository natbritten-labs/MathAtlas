import { describe, expect, it } from 'vitest';
import { levels, makeLine, makeStepper, zeroWave } from '@/lib/quantum-mechanics/line';
import { beyondTurning, naturalLength, oscillatorState, packetShares, swingingBall, swingingPacket } from '@/lib/quantum-mechanics/oscillator';
import { morseOf } from '@/lib/quantum-mechanics/morse';
import { ATOM_MASS, DIATOMICS } from '@/lib/quantum-mechanics/data/molecules';
import { HBAR } from '@/lib/quantum-mechanics/units';

describe('the harmonic oscillator', () => {
  const quantum = 0.4;
  const l = naturalLength(quantum);
  const line = makeLine(-9 * l, 9 * l, 1800, (x) => (quantum * (x / l) ** 2) / 2);

  it('has the exact states the grid solver finds', () => {
    levels(line, 8).forEach((lv, n) => {
      expect(lv.E).toBeCloseTo(quantum * (n + 0.5), 3);
      const sign = Math.sign(lv.psi[1000] * oscillatorState(n, line.x[1000] / l)) || 1;
      for (let i = 100; i < 1700; i += 97) expect(sign * lv.psi[i] * Math.sqrt(l)).toBeCloseTo(oscillatorState(n, line.x[i] / l), 3);
    });
  });

  it('puts 15.7% of the lowest level where a ball could not go, and less higher up', () => {
    expect(beyondTurning(0)).toBeCloseTo(0.1573, 4);
    expect(beyondTurning(10)).toBeLessThan(beyondTurning(1));
  });

  it('gives a ball a density that adds up to one', () => {
    let s = 0;
    for (let i = 0; i < 200000; i++) s += swingingBall(3, -Math.sqrt(7) + ((i + 0.5) / 200000) * 2 * Math.sqrt(7)) * ((2 * Math.sqrt(7)) / 200000);
    expect(s).toBeCloseTo(1, 2);
  });

  it('swings a packet exactly as direct stepping does, squeezed or not', () => {
    for (const width of [1, 0.6, 1.5]) {
      const w = zeroWave(1800);
      line.x.forEach((x, i) => ([w.re[i], w.im[i]] = swingingPacket(x / l, 0, 2.5, width)));
      const dt = (0.002 * HBAR) / quantum;
      const step = makeStepper(line, dt);
      for (let k = 1; k <= 2000; k++) step(w);
      for (let i = 200; i < 1600; i += 83) {
        const [re, im] = swingingPacket(line.x[i] / l, 4, 2.5, width);
        expect(w.re[i]).toBeCloseTo(re, 2);
        expect(w.im[i]).toBeCloseTo(im, 2);
      }
    }
  });

  it('shares an unsqueezed packet among the levels by Poisson’s law', () => {
    const mean = 2.5 ** 2 / 2;
    let p = Math.exp(-mean);
    packetShares(2.5, 1, 12).forEach((s, n) => {
      if (n) p *= mean / n;
      expect(s).toBeCloseTo(p, 8);
    });
    expect(packetShares(0, 0.6, 40).reduce((a, b) => a + b)).toBeCloseTo(1, 6);
    expect(packetShares(0, 0.6, 40)[1]).toBeLessThan(1e-12);
  });
});

describe('heavy hydrogen in the same bond', () => {
  it('slows the vibration as its mass says, within 0.2%', () => {
    const get = (f: string) => DIATOMICS.find((d) => d.formula === f)!;
    const mu = (a: number, b: number) => (a * b) / (a + b);
    const { H, D, Cl35 } = ATOM_MASS;
    for (const [light, heavy, ratio] of [
      [get('H_2'), get('D_2'), Math.sqrt(mu(H, H) / mu(D, D))],
      [get('HCl'), get('DCl'), Math.sqrt(mu(H, Cl35) / mu(D, Cl35))],
    ] as const) {
      expect(Math.abs((light.we * ratio) / heavy.we - 1)).toBeLessThan(0.002);
      expect(morseOf(light).D).toBeGreaterThan(4);
    }
  });
});

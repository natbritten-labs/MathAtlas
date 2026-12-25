import { describe, expect, it } from 'vitest';
import { expectedSquare, skyMap } from '@/lib/cosmology/map';
import { ripple } from '@/lib/cosmology/ripple';
import { PLANCK } from '@/lib/cosmology/recombination';

describe('a made-up sky', () => {
  it('has the mean square its spectrum demands', () => {
    const p = new Float64Array(200).fill(1000);
    const want = expectedSquare(p, 199);
    let got = 0;
    for (let s = 1; s <= 4; s++) got += skyMap(p, 199, 512, s).rms ** 2 / 4;
    expect(got / want).toBeCloseTo(1, 1);
  });
  it('draws a single harmonic correctly', () => {
    const p = new Float64Array(4);
    p[2] = 1;
    const m = skyMap(p, 2, 64, 3);
    // Only l = 2: opposite points agree, and the mean over the sphere vanishes.
    let mean = 0;
    for (let j = 0; j < 32; j++) for (let i = 0; i < 64; i++) {
      expect(m.values[j * 64 + i]).toBeCloseTo(m.values[(31 - j) * 64 + ((i + 32) % 64)], 5);
      mean += m.values[j * 64 + i] * Math.sin((Math.PI * (j + 0.5)) / 32);
    }
    expect(mean / 2048).toBeCloseTo(0, 3);
  });
  it('stays finite with many harmonics near the poles', () => {
    const p = new Float64Array(500).fill(2000);
    const m = skyMap(p, 480, 1024, 9);
    expect(m.values.every(Number.isFinite)).toBe(true);
    // The same scatter near the pole as at the equator.
    const row = (j: number) => Math.sqrt(m.values.slice(j * 1024, (j + 6) * 1024).reduce((s, v) => s + v * v, 0) / 6144);
    expect(row(20) / row(250)).toBeGreaterThan(0.6);
    expect(row(20) / row(250)).toBeLessThan(1.6);
  });
});
describe('a ripple', () => {
  it('runs out at the speed of sound and stops near 147 Mpc', () => {
    const t0 = performance.now();
    const w = ripple(PLANCK);
    console.log('ripple ms', performance.now() - t0);
    const last = w.frames[w.frames.length - 1];
    const from = w.r.findIndex((r) => r >= 100);
    const peak = last.gas.reduce((b, v, i) => (i > from && v > last.gas[b] ? i : b), from);
    console.log(w.r[peak], last.z, last.age);
    expect(Math.abs(w.r[peak] - w.ruler)).toBeLessThan(8);
    // The dark matter stayed at the centre, and has pulled gas back to it.
    expect(last.dark.indexOf(Math.max(...last.dark))).toBeLessThan(12);
    const f = w.frames.find((q) => q.z < 4000)!;
    const shell = (a: number[]) => w.r[a.indexOf(Math.max(...a))];
    expect(Math.abs(shell(f.gas) - shell(f.light))).toBeLessThan(5);
  });
});

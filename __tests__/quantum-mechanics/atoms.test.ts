import { describe, expect, it } from 'vitest';
import { configurationText, exchangeCorrelation, groundConfiguration, ionConfiguration, radialState, ruleConfiguration, shell, solveAtom, type Shell } from '@/lib/quantum-mechanics/atoms';
import { ELEMENTS } from '@/lib/quantum-mechanics/data/elements';
import { HARTREE } from '@/lib/quantum-mechanics/units';

/**
 * Total energies (hartrees) from the NIST Atomic Reference Data for Electronic Structure
 * Calculations (S. Kotochigova et al., math.nist.gov/DFTdata), local spin-density column, retrieved
 * 23 December 2026.
 */
const NIST: [number, number, number][] = [
  [1, -0.478671, 0], [2, -2.834836, -1.941703], [3, -7.343957, -7.142818], [4, -14.447209, -14.115512], [5, -24.353614, -24.038275],
  [6, -37.470031, -37.037413], [7, -54.136799, -53.585407], [8, -74.52741, -74.016721], [9, -99.114192, -98.450427], [10, -128.233481, -127.418114],
  [11, -161.447625, -161.25034], [18, -525.946195, -525.360439], [19, -598.206032, -598.039506], [24, -1042.218348, -1041.944126],
  [29, -1637.793358, -1637.48514], [36, -2750.14794, NaN],
];

describe('atoms with many electrons', () => {
  it('find hydrogen’s own levels when there is only the nucleus', () => {
    const h = 1 / 45;
    const r = Float64Array.from({ length: 800 }, (_, i) => 1e-6 * Math.exp(i * h));
    const V = r.map((x) => -1 / x);
    for (const [n, l] of [[1, 0], [2, 0], [2, 1], [3, 2]]) expect(radialState(r, h, V, n, l).E).toBeCloseTo(-0.5 / (n * n), 6);
  });
  it.each(NIST)('Z = %i agrees with the NIST reference calculation, atom and ion', (Z, atom, ion) => {
    const a = solveAtom(Z, groundConfiguration(Z));
    expect(a.converged).toBe(true);
    expect(Math.abs(a.total - atom)).toBeLessThan(2e-3);
    if (Z > 1 && Number.isFinite(ion)) {
      const i = solveAtom(Z, ionConfiguration(Z), { from: a });
      expect(i.converged).toBe(true);
      expect(Math.abs(i.total - a.total - (ion - atom))).toBeLessThan(3e-4);
    }
  });
  it('hold every electron, and orbitals are normalised', () => {
    const a = solveAtom(17, groundConfiguration(17));
    let s = 0;
    a.r.forEach((r, i) => (s += a.shellDensity[i] * r * a.h));
    expect(s).toBeCloseTo(17, 5);
  });
  it('have an exchange–correlation potential that is the derivative of its energy', () => {
    const E = (u: number, d: number) => (u + d) * exchangeCorrelation(u, d)[0];
    for (const [u, d] of [[0.3, 0.1], [2, 2], [1e-3, 2e-4], [5, 0.01]]) {
      const [, vu, vd] = exchangeCorrelation(u, d);
      const e = 1e-5 * u;
      const f = 1e-5 * d;
      expect((E(u + e, d) - E(u - e, d)) / (2 * e)).toBeCloseTo(vu, 5);
      expect((E(u, d + f) - E(u, d - f)) / (2 * f)).toBeCloseTo(vd, 5);
    }
  });
  it('fill shells by the rule, but for chromium and copper', () => {
    const count = (c: Shell[]) => c.reduce((s, x) => s + x.up + x.down, 0);
    for (let Z = 1; Z <= 36; Z++) {
      expect(count(ruleConfiguration(Z))).toBe(Z);
      expect(count(groundConfiguration(Z))).toBe(Z);
      expect(count(ionConfiguration(Z))).toBe(Z - 1);
    }
    expect(configurationText(groundConfiguration(24))).toBe('1s² 2s² 2p⁶ 3s² 3p⁶ 3d⁵ 4s¹');
    expect(configurationText(ruleConfiguration(24))).toBe('1s² 2s² 2p⁶ 3s² 3p⁶ 3d⁴ 4s²');
    expect(shell(2, 1, 4)).toEqual({ n: 2, l: 1, up: 3, down: 1 });
  });
  it('predict most ionisation energies within an electronvolt, for every element to krypton', () => {
    let sum = 0;
    for (let Z = 1; Z <= 36; Z++) {
      const a = solveAtom(Z, groundConfiguration(Z));
      const i = Z > 1 ? solveAtom(Z, ionConfiguration(Z), { from: a }) : null;
      expect(a.converged, `atom ${Z}`).toBe(true);
      if (i) expect(i.converged, `ion ${Z}`).toBe(true);
      const I = ((i?.total ?? 0) - a.total) * HARTREE;
      sum += Math.abs(I - ELEMENTS[Z - 1].ionisation);
    }
    expect(sum / 36).toBeLessThan(0.6);
  }, 60_000);
  it('put chromium’s and copper’s odd arrangements lowest', () => {
    for (const Z of [24, 29]) {
      const real = solveAtom(Z, groundConfiguration(Z)).total;
      const rule = solveAtom(Z, ruleConfiguration(Z)).total;
      expect(real).toBeLessThan(rule);
    }
  });
});

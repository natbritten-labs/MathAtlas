import { describe, expect, it } from 'vitest';
import { sky } from '@/lib/cosmology/boltzmann';
import { EARLY_HOLES } from '@/lib/cosmology/data/early-holes';
import { PLANCK_LOW } from '@/lib/cosmology/data/planck';
import { skyMap } from '@/lib/cosmology/map';
import { PLANCK } from '@/lib/cosmology/recombination';
import { EXPECTED_LOW, foldTime, grown, neutrinoEffect, neutrinos, NEUTRINO_LIMITS, SPLIT, timeAtRedshift } from '@/lib/cosmology/unknowns';

describe('neutrinos', () => {
  it('weigh at least 0.059 or 0.099 eV together, depending on the order', () => {
    expect(neutrinos(0, 'normal').sum).toBeCloseTo(0.0588, 3);
    expect(neutrinos(0, 'inverted').sum).toBeCloseTo(0.0992, 3);
  });
  it('keep the measured differences and limits', () => {
    const { masses: n } = neutrinos(0.02, 'normal');
    expect(n[1] ** 2 - n[0] ** 2).toBeCloseTo(SPLIT.small, 9);
    const { masses: i } = neutrinos(0.02, 'inverted');
    expect(i[1] ** 2 - i[2] ** 2).toBeCloseTo(SPLIT.inverted, 9);
    // A mass above the laboratory's limit is far above that of the sky.
    expect(neutrinos(0.45, 'normal').lab).toBeGreaterThan(NEUTRINO_LIMITS.lab);
    expect(neutrinoEffect(0.06).share).toBeCloseTo(0.0045, 4);
  });
});
describe('black holes that came too early', () => {
  it('double every 35 million years at the limit', () => {
    expect((foldTime(0.1) * Math.LN2) / 1e6).toBeCloseTo(34.7, 1);
    expect(grown(2, 1e8, 1e8 + foldTime(0.1) * Math.LN10, 1)).toBeCloseTo(3, 6);
  });
  it('cannot be reached from a dead star at the limit', () => {
    for (const h of EARLY_HOLES) expect(grown(2, 1.8e8, timeAtRedshift(h.z), 1)).toBeLessThan(h.mass - h.error);
    expect(timeAtRedshift(7.642) / 1e6).toBeCloseTo(675, -1);
    expect(timeAtRedshift(14.44) / 1e6).toBeCloseTo(285, -1);
  });
});
describe('one sky', () => {
  it('has expected strengths that the solver gives again', () => {
    const { tt } = sky(PLANCK, 400);
    for (let l = 2; l < EXPECTED_LOW.length; l++) expect(tt[l] / EXPECTED_LOW[l]).toBeCloseTo(1, 2);
  });
  it('lists Planck’s patterns 2 to 29 one by one', () => {
    expect(PLANCK_LOW.map((b) => b[0])).toEqual(Array.from({ length: 28 }, (_, i) => i + 2));
  });
  it('makes a pattern as weak as ours in about one sky in twenty', () => {
    const all = Array.from({ length: 1500 }, (_, i) => skyMap(EXPECTED_LOW, 8, 32, 50 + i).strength);
    const mean = all.reduce((s, v) => s + v[5], 0) / all.length;
    expect(mean / EXPECTED_LOW[5]).toBeCloseTo(1, 1);
    const weak = all.filter((s) => s[2] <= PLANCK_LOW[0][1]).length / all.length;
    // For five numbers with a bell curve: P(χ²₅ < 5 × 226/1016) = 4.7%.
    expect(weak).toBeGreaterThan(0.03);
    expect(weak).toBeLessThan(0.065);
  });
});

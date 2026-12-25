import { describe, expect, it } from 'vitest';
import { gaussians } from '@/lib/cosmology/nbody';
import { combine, NO_CHANGE, outcome, siren, speedAt, speedsSeen } from '@/lib/cosmology/tension';

describe('moving the Hubble constant with the angle of the spots held', () => {
  it('gives back Planck’s numbers when nothing is changed', () => {
    const o = outcome(NO_CHANGE);
    expect(o.h0).toBeCloseTo(67.36, 1);
    expect(o.ruler).toBeCloseTo(147.05, 0);
    expect(o.distance / 1000).toBeCloseTo(13.87, 1);
  });
  it('agrees with the published early dark energy solution', () => {
    // T. Smith, V. Poulin, M. Amin, arXiv:1908.06995: f = 10.7%, dark matter +8.3% go with H0 of 71.5 or so.
    const o = outcome({ early: 0.107, extra: 0, dark: 1.083, w: -1 });
    expect(o.h0).toBeGreaterThan(71);
    expect(o.h0).toBeLessThan(72);
    expect(o.ruler).toBeLessThan(142);
  });
  it('cannot please the galaxies by changing dark energy alone', () => {
    const late = outcome({ ...NO_CHANGE, w: -1.2 });
    expect(late.h0).toBeGreaterThan(73);
    expect(late.ruler).toBeCloseTo(outcome(NO_CHANGE).ruler, 6);
    expect(late.galaxies).toBeGreaterThan(30);
    expect(outcome({ early: 0.12, extra: 0, dark: 1.09, w: -1 }).galaxies).toBeLessThan(13);
  });
  it('turns DESI’s distances into speeds that follow the curve', () => {
    const o = outcome({ early: 0.12, extra: 0, dark: 1.09, w: -1 });
    const chi2 = speedsSeen(o.ruler).reduce((s, p) => s + ((p.v - speedAt(o.universe, p.z)) / p.error) ** 2, 0);
    expect(speedsSeen(o.ruler).length).toBeGreaterThan(4);
    expect(chi2).toBeLessThan(12);
  });
});
describe('sirens', () => {
  it('are right on average, with an error that shrinks as √n', () => {
    const g = gaussians(3);
    const all = Array.from({ length: 4000 }, () => siren(70, 0.15, g, () => Math.exp(-(g() ** 2 + g() ** 2) / 2)));
    const m = combine(all);
    expect(Math.abs(m.value - 70)).toBeLessThan(4 * m.error);
    expect(combine(all.slice(0, 1000)).error / m.error).toBeCloseTo(2, 1);
  });
});

import { describe, expect, it } from 'vitest';
import { background, PLANCK, thermal } from '@/lib/cosmology/recombination';
import { besselTable, matterTransfer, sky, spline } from '@/lib/cosmology/boltzmann';
import { PLANCK_THEORY } from './planck-theory';

const t = thermal(PLANCK);
describe('the clearing of the fog', () => {
  it('agrees with Planck’s own numbers for the last scattering, the drag epoch and the sound horizon', () => {
    // arXiv:1807.06209, Table 2: z* = 1089.92, r* = 144.43, z_drag = 1059.94, r_drag = 147.09 Mpc
    expect(Math.abs(t.last.z - 1089.9)).toBeLessThan(6);
    expect(Math.abs(t.last.sound - 144.43)).toBeLessThan(0.8);
    expect(Math.abs(t.drag.z - 1059.9)).toBeLessThan(6);
    expect(Math.abs(t.drag.sound - 147.09)).toBeLessThan(0.8);
    expect(t.last.sound / (t.now - t.last.eta)).toBeCloseTo(0.0104, 4);
  });
  it('leaves a few electrons in ten thousand', () => {
    const none = thermal({ ...PLANCK, tau: 0 });
    const x = none.free[Math.round((Math.log(1 / 21) - none.x0) / none.dx)];
    expect(x).toBeGreaterThan(1.2e-4);
    expect(x).toBeLessThan(4e-4);
  });
});
describe('Bessel functions', () => {
  it('match closed forms and the sum rule', () => {
    const b = besselTable([0, 1, 2, 40], 60);
    for (const n of [5, 50, 400]) {
      const y = n * b.step;
      expect(b.j[0][n]).toBeCloseTo(Math.sin(y) / y, 5);
      expect(b.j[2][n]).toBeCloseTo((3 / y ** 3 - 1 / y) * Math.sin(y) - (3 * Math.cos(y)) / (y * y), 5);
    }
    const all = besselTable(Array.from({ length: 90 }, (_, i) => i), 40);
    const sum = all.j.reduce((s, j, l) => s + (2 * l + 1) * j[300] ** 2, 0);
    expect(sum).toBeCloseTo(1, 4);
  });
});
describe('the microwave sky', () => {
  it('moves the first peak when space is curved, and raises odd peaks with ordinary matter', () => {
    const peak = (s: Float64Array) => s.reduce((b, v, l) => (l > 80 && l < 420 && v > s[b] ? l : b), 100);
    const flat = sky(PLANCK, 900).tt;
    const closed = sky({ ...PLANCK, curvature: -0.1 }, 900).tt;
    const open = sky({ ...PLANCK, curvature: 0.1 }, 900).tt;
    expect(Math.abs(peak(flat) - 220)).toBeLessThan(5);
    expect(peak(closed)).toBeLessThan(peak(flat) - 15);
    expect(peak(open)).toBeGreaterThan(peak(flat) + 15);
    const more = sky({ ...PLANCK, baryons: 0.03 }, 900).tt;
    expect(more[220] / more[535]).toBeGreaterThan(1.15 * (flat[220] / flat[535]));
  });
  it('follows the spectra computed by CAMB for Planck', () => {
    const s = sky(PLANCK);
    for (const [l, tt, te, ee] of PLANCK_THEORY) {
      // CAMB's spectra include lensing, which smooths the short waves by a few per cent. Ours do not.
      const near = l < 850;
      expect(Math.abs(s.tt[l] / tt - 1), `TT ${l}`).toBeLessThan(near ? 0.02 : 0.055);
      expect(Math.abs(s.te[l] - te), `TE ${l}`).toBeLessThan(near ? 5.5 : 8.5);
      if (l > 30 && l < 1500) expect(Math.abs(s.ee[l] / ee - 1), `EE ${l}`).toBeLessThan(0.065);
    }
  });
});
it('spline passes through its points', () => {
  const s = spline([2, 5, 9, 14], [1, 4, 2, 3], 14);
  expect(s[5]).toBeCloseTo(4);
  expect(s[9]).toBeCloseTo(2);
});
it('dark matter ripples: small waves were held back', () => {
  const m = matterTransfer(t, [1e-4, 0.2]);
  expect(background(PLANCK).lambda).toBeCloseTo(0.6847, 2);
  // Without radiation the ratio would be (0.2/1e-4)².
  expect(m[1] / m[0]).toBeGreaterThan(1e3);
  expect(m[1] / m[0]).toBeLessThan(1e5);
});

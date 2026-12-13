import { describe, it, expect } from 'vitest';
import { aperture, diffractionImage, diffractionIntensity } from '@/lib/fourier/optics';

const n = 256;
const row = (img: Float64Array, y = n / 2) => Array.from({ length: n }, (_, x) => img[y * n + x]);

describe('lib/fourier/optics', () => {
  it('a single slit gives sinc² fringes with zeros at multiples of n / width', () => {
    const w = 16;
    const I = row(diffractionIntensity(aperture('slit', n, w, 0), n));
    expect(I[n / 2]).toBeCloseTo(1, 12);
    for (const k of [1, 2, 3]) expect(I[n / 2 + (k * n) / w]).toBeLessThan(1e-20);
    // the first side lobe is about 4.7% of the centre (sinc² at 1.43π)
    expect(Math.max(...I.slice(n / 2 + n / w, n / 2 + (2 * n) / w))).toBeCloseTo(0.047, 2);
  });

  it('two slits add cos² fringes spaced n / spacing under the single-slit envelope', () => {
    const w = 4;
    const d = 32;
    const two = row(diffractionIntensity(aperture('double-slit', n, w, d), n));
    const one = row(diffractionIntensity(aperture('slit', n, w, 0), n));
    for (let k = -20; k <= 20; k++) {
      const f = k; // frequency offset from the centre
      const fringe = Math.cos((Math.PI * f * d) / n) ** 2;
      expect(two[n / 2 + f]).toBeCloseTo(one[n / 2 + f] * fringe, 10);
    }
  });

  it('a round hole gives an Airy pattern whose first dark ring is at 1.22 n / diameter', () => {
    const D = 40;
    const I = row(diffractionIntensity(aperture('circle', n, D, 0), n));
    const expected = (1.2197 * n) / D;
    // the first local minimum going out from the centre
    let x = n / 2 + 1;
    while (I[x + 1] < I[x]) x++;
    expect(Math.abs(x - n / 2 - expected)).toBeLessThan(1);
    expect(I[x]).toBeLessThan(1e-3);
  });

  it('a lattice of holes diffracts into a lattice of spots at multiples of n / spacing', () => {
    const s = 16;
    const I = diffractionIntensity(aperture('lattice', n, 6, s), n);
    const at = (fx: number, fy: number) => I[(n / 2 + fy) * n + n / 2 + fx];
    const spot = at(n / s, 0);
    expect(spot).toBeGreaterThan(0.1);
    expect(at(0, n / s)).toBeCloseTo(spot, 6);
    expect(at(n / s / 2, 0)).toBeLessThan(spot / 100);
    expect(at(n / s / 2, n / s / 2)).toBeLessThan(spot / 100);
  });

  it('the log image is finite and in [0, 1]', () => {
    const img = diffractionImage(aperture('grating', 64, 2, 4), 64);
    expect(img.every((v) => Number.isFinite(v) && v >= 0 && v <= 1)).toBe(true);
  });
});

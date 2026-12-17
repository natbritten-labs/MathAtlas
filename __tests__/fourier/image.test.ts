import { describe, it, expect } from 'vitest';
import {
  addInterference, correlation, energyFraction, findSpikes, hybrid, imageSpectrum, logMagnitudeCentered, mirrorIndex2d, phantom, planeWave,
  radialMask, reconstruct, renderPlaneWave, scene, shapes, shiftedToNatural, stretch, stripes, topWavesMask, wavesByMagnitude,
} from '@/lib/fourier/image';

describe('images and their spectra', () => {
  it('stripes have exactly three spectral peaks that rotate with the angle', () => {
    const n = 64;
    for (const angle of [0, Math.PI / 4, 1.1]) {
      const spec = imageSpectrum(stripes(n, angle, 8), n);
      const big = Array.from(spec.re.keys()).filter((i) => Math.hypot(spec.re[i], spec.im[i]) > 1e-6);
      expect(big).toHaveLength(3);
      const kx = Math.round(8 * Math.cos(angle));
      const ky = Math.round(8 * Math.sin(angle));
      expect(big).toContain(((ky + n) % n) * n + ((kx + n) % n));
    }
  });

  it('reconstructs exactly with a full mask, and energy fractions follow Parseval', () => {
    const n = 32;
    const img = scene(n);
    const spec = imageSpectrum(img, n);
    reconstruct(spec).forEach((v, i) => expect(v).toBeCloseTo(img[i], 10));
    const order = wavesByMagnitude(spec);
    const all = topWavesMask(order, order.length, n);
    expect(all.every((m) => m === 1)).toBe(true);
    expect(energyFraction(spec, all)).toBeCloseTo(1, 12);
    expect(energyFraction(spec, topWavesMask(order, 10, n))).toBeGreaterThan(0.9);
    // Parseval: Σ|F|² = n² Σ|f|²
    const e = spec.re.reduce((s, r, i) => s + r * r + spec.im[i] ** 2, 0);
    expect(e).toBeCloseTo(n * n * img.reduce((s, v) => s + v * v, 0), 6);
  });

  it('adding plane waves one at a time equals the masked inverse FFT', () => {
    const n = 16;
    const spec = imageSpectrum(scene(n), n);
    const order = wavesByMagnitude(spec);
    const acc = new Float64Array(n * n);
    for (let k = 0; k < 20; k++) renderPlaneWave(planeWave(spec, order[k]), n, acc, true);
    const viaFft = reconstruct(spec, topWavesMask(order, 20, n));
    acc.forEach((v, i) => expect(v).toBeCloseTo(viaFft[i], 10));
    // the largest wave is the average brightness
    expect(order[0]).toBe(0);
    expect(planeWave(spec, 0).amplitude).toBeCloseTo(scene(n).reduce((s, v) => s + v, 0) / (n * n), 12);
  });

  it('mirror and shift index helpers are consistent', () => {
    const n = 8;
    for (let i = 0; i < n * n; i++) expect(mirrorIndex2d(mirrorIndex2d(i, n), n)).toBe(i);
    expect(shiftedToNatural(n / 2, n / 2, n)).toBe(0);
    const spec = imageSpectrum(new Float64Array(n * n).fill(1), n);
    expect(logMagnitudeCentered(spec)[(n / 2) * n + n / 2]).toBe(1);
  });
});

describe('magnitude and phase', () => {
  const n = 64;
  const a = scene(n);
  const b = shapes(n);
  const A = imageSpectrum(a, n);
  const B = imageSpectrum(b, n);

  it('magnitude and phase together give back the image', () => {
    hybrid(A, A, n).forEach((v, i) => expect(v).toBeCloseTo(a[i], 10));
  });

  it('the phase carries the structure: a swapped hybrid looks like its phase donor', () => {
    const magAphaseB = hybrid(A, B, n);
    const magBphaseA = hybrid(B, A, n);
    expect(correlation(magAphaseB, b)).toBeGreaterThan(correlation(magAphaseB, a) + 0.2);
    expect(correlation(magBphaseA, a)).toBeGreaterThan(correlation(magBphaseA, b) + 0.2);
    // phase alone still shows the edges; magnitude alone shows nothing recognisable
    expect(Math.abs(correlation(hybrid(null, B, n), b))).toBeGreaterThan(Math.abs(correlation(hybrid(B, null, n), b)));
  });

  it('correlation and stretch behave', () => {
    expect(correlation(a, a)).toBeCloseTo(1, 12);
    expect(correlation(a, a.map((v) => 3 - 2 * v))).toBeCloseTo(-1, 12);
    expect(correlation([1, 1], [1, 2])).toBe(0);
    const s = stretch([2, 4, 3]);
    expect(Array.from(s)).toEqual([0, 1, 0.5]);
    expect(Array.from(stretch([5, 5]))).toEqual([0.5, 0.5]);
  });
});

describe('masks and periodic noise', () => {
  const n = 64;
  const clean = scene(n);

  it('low- and high-pass masks split the spectrum and are mirror-symmetric', () => {
    const low = radialMask(n, 6, 'low');
    const high = radialMask(n, 6, 'high');
    for (let i = 1; i < n * n; i++) {
      expect(low[i] + high[i]).toBe(1);
      expect(low[i]).toBe(low[mirrorIndex2d(i, n)]);
    }
    expect(high[0]).toBe(1);
    // a low-pass image is smoother: its total variation is smaller
    const spec = imageSpectrum(clean, n);
    const tv = (img: ArrayLike<number>) => {
      let s = 0;
      for (let i = 1; i < img.length; i++) s += Math.abs(img[i] - img[i - 1]);
      return s;
    };
    expect(tv(reconstruct(spec, low))).toBeLessThan(tv(clean) / 2);
  });

  it('finds the spikes of periodic noise, and notching them restores the picture', () => {
    const noisy = addInterference(clean, n, 0.25, 10, 7);
    const spec = imageSpectrum(noisy, n);
    const spikes = findSpikes(spec);
    expect(spikes).toContain(7 * n + 10);
    expect(spikes).toContain(mirrorIndex2d(7 * n + 10, n));
    const mask = new Float64Array(n * n).fill(1);
    spikes.forEach((i) => (mask[i] = 0));
    const restored = reconstruct(spec, mask);
    const rms = (x: ArrayLike<number>) => Math.sqrt(Array.from(x).reduce((s, v, i) => s + (v - clean[i]) ** 2, 0) / x.length);
    expect(rms(noisy)).toBeGreaterThan(0.15);
    expect(rms(restored)).toBeLessThan(0.03);
    expect(findSpikes(imageSpectrum(clean, n), 20).length).toBeLessThan(10);
  });

  it('the phantom and the shapes stay in range', () => {
    for (const img of [phantom(32), shapes(32), scene(32)]) expect(img.every((v) => v >= 0 && v <= 1)).toBe(true);
  });
});

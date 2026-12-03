import { describe, it, expect } from 'vitest';
import {
  energyFraction, imageSpectrum, logMagnitudeCentered, mirrorIndex2d, phantom, planeWave, reconstruct, renderPlaneWave,
  shiftedToNatural, stripes, topWavesMask, wavesByMagnitude, scene,
} from '@/lib/fourier/image';
import { reconstructMagnitude, rmsError, scanPlan } from '@/lib/fourier/mri';

describe('lib/fourier/image', () => {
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
    expect(energyFraction(spec, topWavesMask(order, 10, n))).toBeGreaterThan(0.9); // DC and the largest waves dominate
  });

  it('adding plane waves one at a time equals the masked inverse FFT', () => {
    const n = 16;
    const spec = imageSpectrum(scene(n), n);
    const order = wavesByMagnitude(spec);
    const acc = new Float64Array(n * n);
    for (let k = 0; k < 20; k++) renderPlaneWave(planeWave(spec, order[k]), n, acc, true);
    const viaFft = reconstruct(spec, topWavesMask(order, 20, n));
    acc.forEach((v, i) => expect(v).toBeCloseTo(viaFft[i], 10));
  });

  it('mirror and shift index helpers are consistent', () => {
    const n = 8;
    for (let i = 0; i < n * n; i++) expect(mirrorIndex2d(mirrorIndex2d(i, n), n)).toBe(i);
    expect(shiftedToNatural(n / 2, n / 2, n)).toBe(0);
    const spec = imageSpectrum(new Float64Array(n * n).fill(1), n);
    expect(logMagnitudeCentered(spec)[(n / 2) * n + n / 2]).toBe(1);
  });
});

describe('lib/fourier/mri', () => {
  const n = 32;
  const img = phantom(n);
  const spec = imageSpectrum(img, n);
  const maskOf = (plan: number[][]) => {
    const m = new Uint8Array(n * n);
    plan.flat().forEach((i) => (m[i] = 1));
    return m;
  };

  it('a full Cartesian scan reconstructs the phantom', () => {
    for (const p of ['sequential', 'center-out'] as const) {
      const plan = scanPlan(p, n);
      expect(plan).toHaveLength(n);
      expect(rmsError(reconstructMagnitude(spec, maskOf(plan)), img)).toBeLessThan(1e-10);
    }
  });

  it('skipping every other line folds a ghost half a field of view away', () => {
    const plan = scanPlan('skip2', n);
    expect(plan).toHaveLength(n / 2);
    const rec = reconstructMagnitude(spec, maskOf(plan));
    // zero-filling every other ky = average of the image and its copy shifted by n/2 rows
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const expected = Math.abs(img[y * n + x] + img[((y + n / 2) % n) * n + x]) / 2;
        expect(rec[y * n + x]).toBeCloseTo(expected, 10);
      }
    }
  });

  it('undersampled patterns acquire fewer samples and lose fidelity', () => {
    const full = maskOf(scanPlan('sequential', n)).reduce((s, v) => s + v, 0);
    for (const p of ['skip4', 'random', 'radial'] as const) {
      const m = maskOf(scanPlan(p, n));
      expect(m.reduce((s, v) => s + v, 0)).toBeLessThan(full);
      expect(rmsError(reconstructMagnitude(spec, m), img)).toBeGreaterThan(0.01);
    }
  });
});

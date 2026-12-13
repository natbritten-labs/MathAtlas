import { describe, it, expect } from 'vitest';
import { imageSpectrum, phantom } from '@/lib/fourier/image';
import { reconstructMagnitude, rmsError, scanPlan } from '@/lib/fourier/mri';
import {
  backProject, detectorPositions, phantomProjection, phantomSinogram, projectImage, projectionAngles, projectionSlice, rampFilter,
} from '@/lib/fourier/ct';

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

describe('lib/fourier/ct', () => {
  it('analytic projections of a disc are chords, and every projection carries the same total', () => {
    // the outer ellipse of the phantom: A = 1, semi-axes 0.69 × 0.92; at s = 0, θ = 0 the chord is 2 × 0.92 through it
    const D = 400;
    const s = detectorPositions(D);
    const totals = projectionAngles(6).map((t) => s.reduce((sum, x) => sum + phantomProjection(t, x) * (2 / D), 0));
    // ∫ p ds = ∫∫ f dA, the same for every angle
    for (const t of totals) expect(t).toBeCloseTo(totals[0], 2);
    const img = phantom(256);
    const pixelTotal = img.reduce((a, b) => a + b, 0) * (2 / 256) ** 2;
    expect(totals[0]).toBeCloseTo(pixelTotal, 1);
  });

  it('the pixel projector agrees with the exact line integrals', () => {
    const n = 256;
    const D = 64;
    const img = phantom(n);
    const s = detectorPositions(D);
    for (const theta of [0, 0.7, 2]) {
      const p = projectImage(img, n, theta, D);
      const exact = s.map((x) => phantomProjection(theta, x));
      expect(rmsError(p, exact)).toBeLessThan(0.02);
    }
  });

  it('projection-slice: the 1D transform of a projection equals the 2D transform along that line', () => {
    const n = 48;
    const img = phantom(n);
    const omegas = [0, 2, 5, 9, 14];
    for (const theta of [0.3, 1.2, 2.5]) {
      const { projection, slice } = projectionSlice(img, n, theta, 96, omegas);
      omegas.forEach((_, k) => expect(Math.abs(projection[k] - slice[k])).toBeLessThan(0.01 + 0.03 * slice[k]));
    }
  });

  it('the ramp filter removes the average and sharpens', () => {
    const D = 64;
    const box = Float64Array.from({ length: D }, (_, j) => (j > 20 && j < 44 ? 1 : 0));
    const q = rampFilter(box, 2 / D);
    expect(q[32]).toBeLessThan(q[21]); // edges are emphasised
    expect(q[5]).toBeLessThan(0); // negative lobes outside
  });

  it('filtered back-projection recovers the phantom; plain back-projection blurs it; fewer angles streak', () => {
    const n = 64;
    const D = 128;
    const img = phantom(n);
    const many = projectionAngles(180);
    const fbp = backProject(phantomSinogram(many, D), many, D, n);
    const plain = backProject(phantomSinogram(many, D), many, D, n, false);
    const few = projectionAngles(12);
    const sparse = backProject(phantomSinogram(few, D), few, D, n);
    const eFbp = rmsError(fbp, img);
    expect(eFbp).toBeLessThan(0.08);
    // the right way up: upside down it matches far worse
    const flipped = img.map((_, i) => img[(n - 1 - Math.floor(i / n)) * n + (i % n)]);
    expect(rmsError(fbp, flipped)).toBeGreaterThan(2 * eFbp);
    expect(rmsError(plain, img)).toBeGreaterThan(2 * eFbp);
    expect(rmsError(sparse, img)).toBeGreaterThan(3 * eFbp);
  });
});

import { describe, expect, it } from 'vitest';
import { intersectionArea, polygonArea, unionArea } from '@/lib/kakeya/geometry';
import { perronTriangles, bestBoundAlpha } from '@/lib/kakeya/perron';
import {
  CAP_COUNT,
  ExtensionJob,
  FeffermanAreaJob,
  capSpecs,
  cellCentre,
  feffermanFamily,
  feffermanRatio,
  fft,
  fft2d,
  gridNorm,
  halfLineValue,
  halfPlane,
  insideConvex,
  isPowerOfTwo,
  rasterIndicator,
  rectangle,
  rectangleExperiment,
} from '@/lib/kakeya/fourier';

describe('the FFT', () => {
  it('round-trips random data', () => {
    const n = 64;
    const re = Float64Array.from({ length: n }, (_, i) => Math.sin(i * 1.3) + (i % 5));
    const im = Float64Array.from({ length: n }, (_, i) => Math.cos(i * 0.7));
    const r0 = Float64Array.from(re);
    const i0 = Float64Array.from(im);
    fft(re, im);
    fft(re, im, true);
    for (let i = 0; i < n; i++) {
      expect(re[i]).toBeCloseTo(r0[i], 12);
      expect(im[i]).toBeCloseTo(i0[i], 12);
    }
  });

  it('matches known transforms: a delta, a constant and a cosine', () => {
    const n = 16;
    const re = new Float64Array(n);
    const im = new Float64Array(n);
    re[0] = 1;
    fft(re, im);
    for (let k = 0; k < n; k++) expect(re[k]).toBeCloseTo(1, 14);
    const c = new Float64Array(n).fill(1);
    const ci = new Float64Array(n);
    fft(c, ci);
    expect(c[0]).toBeCloseTo(n, 12);
    for (let k = 1; k < n; k++) expect(Math.hypot(c[k], ci[k])).toBeCloseTo(0, 12);
    const cosr = Float64Array.from({ length: n }, (_, j) => Math.cos((2 * Math.PI * 3 * j) / n));
    const cosi = new Float64Array(n);
    fft(cosr, cosi);
    expect(cosr[3]).toBeCloseTo(n / 2, 12);
    expect(cosr[n - 3]).toBeCloseTo(n / 2, 12);
    expect(Math.hypot(cosr[4], cosi[4])).toBeCloseTo(0, 12);
  });

  it('agrees with the direct DFT and satisfies Parseval in 2D', () => {
    const n = 8;
    const re = Float64Array.from({ length: n * n }, (_, i) => ((i * 7) % 11) - 5);
    const im = new Float64Array(n * n);
    const copy = Float64Array.from(re);
    fft2d(re, im, n);
    // Direct DFT at one frequency.
    let dr = 0;
    let di = 0;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const a = (-2 * Math.PI * (2 * x + 3 * y)) / n;
        dr += copy[y * n + x] * Math.cos(a);
        di += copy[y * n + x] * Math.sin(a);
      }
    }
    expect(re[3 * n + 2]).toBeCloseTo(dr, 10);
    expect(im[3 * n + 2]).toBeCloseTo(di, 10);
    const e1 = copy.reduce((s, v) => s + v * v, 0);
    let e2 = 0;
    for (let i = 0; i < n * n; i++) e2 += re[i] ** 2 + im[i] ** 2;
    expect(e2 / (n * n)).toBeCloseTo(e1, 9);
  });

  it('rejects lengths that are not powers of two', () => {
    expect(isPowerOfTwo(64)).toBe(true);
    expect(isPowerOfTwo(48)).toBe(false);
    expect(() => fft(new Float64Array(6), new Float64Array(6))).toThrow();
  });
});

describe('the half-plane multiplier', () => {
  it('keeps half of a constant and is idempotent', () => {
    const n = 32;
    const one = new Float64Array(n * n).fill(1);
    const out = halfPlane(one, n, 0.4);
    // The zero frequency lies on the boundary line, where the multiplier is ½.
    expect(out.re[5]).toBeCloseTo(0.5, 12);
    const f = rasterIndicator(rectangle([0, 0], 0.3, 4, 1), n, 16);
    const once = halfPlane(f, n, 1.1);
    // Applying it to its own output (as a complex grid) changes nothing away from the boundary.
    const twiceRe = halfPlane(once.re, n, 1.1);
    const twiceIm = halfPlane(once.im, n, 1.1);
    let maxDiff = 0;
    for (let i = 0; i < n * n; i++) {
      maxDiff = Math.max(maxDiff, Math.abs(twiceRe.re[i] - twiceIm.im[i] - once.re[i]));
    }
    expect(maxDiff).toBeLessThan(0.05);
  });

  it('turns a sum of the two opposite half-planes into the identity', () => {
    const n = 32;
    const f = rasterIndicator(rectangle([1, -2], 0.7, 6, 1.5), n, 20);
    const a = halfPlane(f, n, 0.9);
    const b = halfPlane(f, n, 0.9 + Math.PI);
    for (let i = 0; i < n * n; i += 37) {
      expect(a.re[i] + b.re[i]).toBeCloseTo(f[i], 10);
      expect(a.im[i] + b.im[i]).toBeCloseTo(0, 10);
    }
  });

  it('gives the Hilbert-transform value on the adjacent rectangle, near log 2 / 2π', () => {
    expect(halfLineValue(2, 1)).toBeCloseTo(Math.log(2) / (2 * Math.PI), 14);
    expect(halfLineValue(0.5, 1)).toBeNaN();
    const e = rectangleExperiment(256, 64, 0, 8, 1, 0);
    expect(e.minOnNext).toBeGreaterThan(0.09);
    expect(e.minOnNext).toBeLessThan(0.13);
    expect(e.meanOnNext).toBeGreaterThan(e.minOnNext);
    expect(e.meanOnRect).toBeGreaterThan(0.4);
  });

  it('stays near log 2 / 2π at the demo’s default and every slider extreme', () => {
    // Default: direction 30°, length 8, width 1. Edge cells used to pull this to about 0.066.
    expect(rectangleExperiment(256, 64, Math.PI / 6, 8, 1, Math.PI / 6).minOnNext).toBeGreaterThan(0.1);
    for (const deg of [0, 17, 30, 45, 90, 179])
      for (const [length, width] of [
        [4, 0.5],
        [4, 2],
        [14, 0.5],
        [14, 2],
      ]) {
        const a = (deg * Math.PI) / 180;
        const e = rectangleExperiment(256, 64, a, length, width, a);
        // Periodicity of the FFT costs most for the longest rectangles along the grid axes.
        expect(e.minOnNext).toBeGreaterThan(0.05);
        expect(e.minOnNext).toBeLessThan(0.16);
      }
  });

  it('loses the constant when the half-plane is turned across the rectangle', () => {
    const aligned = rectangleExperiment(128, 64, 0.5, 12, 1, 0.5);
    const turned = rectangleExperiment(128, 64, 0.5, 12, 1, 0.5 + Math.PI / 2);
    expect(aligned.minOnNext).toBeGreaterThan(0.05);
    expect(turned.minOnNext).toBeLessThan(0.5 * aligned.minOnNext);
  });
});

describe('Fefferman’s rectangles', () => {
  it('puts each R_j inside its triangle and R̃_j at the reflection through the apex', () => {
    const k = 4;
    const fam = feffermanFamily(k);
    const tris = perronTriangles({ k, alpha: bestBoundAlpha(k) });
    expect(fam.R.length).toBe(16);
    fam.R.forEach((r, j) => {
      expect(intersectionArea(r, tris[j])).toBeCloseTo(polygonArea(r), 12);
      expect(polygonArea(fam.Rt[j])).toBeCloseTo(polygonArea(r), 12);
    });
    expect(fam.sumArea).toBeCloseTo(fam.R.reduce((s, r) => s + polygonArea(r), 0), 12);
    // Half of each triangle's area: Σ|R_j| = ½ · (area of the original triangle) = ½.
    expect(fam.sumArea).toBeCloseTo(0.5, 12);
  });

  it('keeps the reflected rectangles almost disjoint while the R_j pile up, more so with depth', () => {
    const ratios = [1, 2, 3, 4, 5, 6].map((k) => feffermanRatio(k));
    for (let i = 1; i < ratios.length; i++) expect(ratios[i].ratio).toBeGreaterThan(ratios[i - 1].ratio);
    const last = ratios[ratios.length - 1];
    expect(last.unionRt).toBeGreaterThan(0.95 * 0.5);
    expect(last.unionR).toBeLessThan(0.5 * last.unionRt);
    expect(unionArea(feffermanFamily(0).R)).toBeCloseTo(0.5, 12);
  });

  it('computes the same areas in chunks', () => {
    const job = new FeffermanAreaJob(5);
    let guard = 0;
    while (job.step(0) && guard++ < 1e6);
    const direct = feffermanRatio(5);
    expect(job.unionR).toBeCloseTo(direct.unionR, 12);
    expect(job.unionRt).toBeCloseTo(direct.unionRt, 12);
  });
});

describe('wave packets', () => {
  it('concentrates one cap on a tube in its normal direction', () => {
    const n = 64;
    const S = 40;
    const job = new ExtensionJob(capSpecs('one', [0], [0, 0], 0), n, S);
    while (job.step(1e9));
    // Cap at angle 0: the packet runs along the x-axis. Compare a point on the axis with one off it.
    const at = (x: number, y: number) => {
      const i = Math.floor(((x + S / 2) / S) * n);
      const j = Math.floor(((y + S / 2) / S) * n);
      return Math.hypot(job.re[j * n + i], job.im[j * n + i]);
    };
    expect(at(12, 0)).toBeGreaterThan(5 * at(0, 12));
  });

  it('peaks at the focus with the full L¹ norm when every packet is aimed there', () => {
    const n = 64;
    const S = 40;
    const all = Array.from({ length: CAP_COUNT }, (_, i) => i);
    const focus = cellCentre(n / 2, n / 2, n, S);
    const focused = new ExtensionJob(capSpecs('focused', all, focus, 0), n, S);
    while (focused.step(1e9));
    const peak = gridNorm(focused.re, focused.im, S, n, Infinity);
    expect(peak).toBeLessThanOrEqual(focused.fL1 + 1e-9);
    expect(peak).toBeGreaterThan(0.85 * focused.fL1);
    const scattered = new ExtensionJob(capSpecs('random-phases', all, [0, 0], 0, 3), n, S);
    while (scattered.step(1e9));
    expect(gridNorm(scattered.re, scattered.im, S, n, Infinity)).toBeLessThan(0.7 * peak);
    // L² over the box is about the same; high L^p norms see the focus.
    const r2 = gridNorm(focused.re, focused.im, S, n, 2) / gridNorm(scattered.re, scattered.im, S, n, 2);
    const r6 = gridNorm(focused.re, focused.im, S, n, 6) / gridNorm(scattered.re, scattered.im, S, n, 6);
    expect(r6).toBeGreaterThan(r2);
  });

  it('handles no caps and the point-in-polygon edge cases', () => {
    const job = new ExtensionJob([], 16, 10);
    expect(job.done).toBe(true);
    expect(gridNorm(job.re, job.im, 10, 16, 4)).toBe(0);
    const sq = rectangle([0, 0], 0, 2, 2);
    expect(insideConvex(sq, [0, 0])).toBe(true);
    expect(insideConvex(sq, [2, 0])).toBe(false);
  });
});

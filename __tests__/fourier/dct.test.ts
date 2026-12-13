import { describe, it, expect } from 'vitest';
import { blockBits, dct, dct8x8, dctBasisImage, estimatedBytes, idct, idct8x8, jpegRoundTrip, JPEG_OVERHEAD_BYTES, psnr, quantTable, sizeCategory, ZIGZAG, LUMA_QUANT } from '@/lib/fourier/dct';
import { seededRandom } from '@/lib/fourier/random';
import { scene } from '@/lib/fourier/image';

describe('lib/fourier/dct', () => {
  it('is orthonormal: invertible and energy-preserving', () => {
    const r = seededRandom(2);
    for (const n of [8, 13]) {
      const x = Array.from({ length: n }, () => r() * 10 - 5);
      const X = dct(x);
      expect(X.reduce((s, v) => s + v * v, 0)).toBeCloseTo(x.reduce((s, v) => s + v * v, 0), 10);
      idct(X).forEach((v, i) => expect(v).toBeCloseTo(x[i], 10));
    }
    const block = Array.from({ length: 64 }, () => r() * 255 - 128);
    idct8x8(dct8x8(block)).forEach((v, i) => expect(v).toBeCloseTo(block[i], 9));
  });

  it('sends a flat block to the DC coefficient alone', () => {
    const C = dct8x8(new Array(64).fill(10));
    expect(C[0]).toBeCloseTo(80, 10); // 8 × mean for the orthonormal 2D DCT
    for (let k = 1; k < 64; k++) expect(C[k]).toBeCloseTo(0, 10);
  });

  it('scales the quantisation table like libjpeg and zig-zags correctly', () => {
    expect(Array.from(quantTable(50))).toEqual(Array.from(LUMA_QUANT));
    expect(quantTable(100).every((v) => v === 1)).toBe(true);
    expect(quantTable(10)[0]).toBe(80);
    expect(Array.from(ZIGZAG.slice(0, 10))).toEqual([0, 1, 8, 16, 9, 2, 3, 10, 17, 24]);
    expect(new Set(ZIGZAG).size).toBe(64);
    expect(ZIGZAG[63]).toBe(63);
    expect([0, 1, -1, 2, 3, 4, -255].map(sizeCategory)).toEqual([0, 1, 1, 2, 2, 3, 8]);
  });

  it('trades size for fidelity as quality falls', () => {
    const img = Float64Array.from(scene(64), (v) => v * 255);
    const hi = jpegRoundTrip(img, 64, 64, 90);
    const lo = jpegRoundTrip(img, 64, 64, 10);
    expect(lo.bits).toBeLessThan(hi.bits);
    expect(lo.nonzero).toBeLessThan(hi.nonzero);
    expect(psnr(img, lo.pixels)).toBeLessThan(psnr(img, hi.pixels));
    expect(psnr(img, hi.pixels)).toBeGreaterThan(30);
    // a block of zeros costs just its DC code and end-of-block
    expect(blockBits(new Int16Array(64), 0)).toBe(3 + 4);
  });

  it('the basis images are the inverse transforms of single coefficients, and orthonormal', () => {
    for (const [u, v] of [
      [0, 0],
      [3, 1],
      [7, 7],
    ]) {
      const unit = new Float64Array(64);
      unit[v * 8 + u] = 1;
      const viaIdct = idct8x8(unit);
      dctBasisImage(u, v).forEach((x, i) => expect(x).toBeCloseTo(viaIdct[i], 12));
      expect(dctBasisImage(u, v).reduce((s, x) => s + x * x, 0)).toBeCloseTo(1, 12);
    }
    expect(dctBasisImage(1, 0).reduce((s, x, i) => s + x * dctBasisImage(0, 1)[i], 0)).toBeCloseTo(0, 12);
  });

  it('estimates file sizes that shrink with quality and stay below the raw size', () => {
    const img = Float64Array.from(scene(64), (v) => v * 255);
    const q90 = estimatedBytes(jpegRoundTrip(img, 64, 64, 90));
    const q20 = estimatedBytes(jpegRoundTrip(img, 64, 64, 20));
    expect(q20).toBeLessThan(q90);
    expect(q20).toBeGreaterThan(JPEG_OVERHEAD_BYTES);
    expect(estimatedBytes(jpegRoundTrip(new Float64Array(64 * 64).fill(128), 64, 64, 50))).toBeLessThan(JPEG_OVERHEAD_BYTES + 64 * 2);
  });
});

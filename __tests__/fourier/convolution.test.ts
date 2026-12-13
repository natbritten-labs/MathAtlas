import { describe, expect, it } from 'vitest';
import {
  applyKernel,
  closedFormConvolution,
  convolveCircular,
  convolveDirect,
  convolveFFT,
  kernel,
  magnitudeOf,
  maxDifference,
  multiplicationCosts,
  multiplyDigits,
  multiplyPolynomials,
  parseCoefficients,
  parseDigits,
  shape,
  slideAt,
} from '@/lib/fourier/convolution';
import { linspace } from '@/lib/fourier/transform';
import { fft } from '@/lib/fourier/fft';
import { seededRandom } from '@/lib/fourier/random';

describe('sliding and multiplying', () => {
  const taus = linspace(-4, 4, 8001);
  it('two unit boxes make a triangle', () => {
    const exact = closedFormConvolution('box', 'box')!;
    for (const t of [-1.2, -0.5, 0, 0.3, 0.9, 1.5]) {
      expect(slideAt(shape('box'), shape('box'), t, taus).integral).toBeCloseTo(exact(t), 2);
    }
  });
  it('two Gaussians make a wider Gaussian', () => {
    const exact = closedFormConvolution('gaussian', 'gaussian')!;
    for (const t of [-0.6, 0, 0.25, 0.8]) expect(slideAt(shape('gaussian'), shape('gaussian'), t, taus).integral).toBeCloseTo(exact(t), 6);
  });
  it('returns the flipped kernel and the product', () => {
    const s = slideAt(shape('box'), shape('decay'), 0.2, [0, 0.1]);
    expect(s.flipped[0]).toBeCloseTo(Math.exp(-0.5), 12);
    expect(s.product[1]).toBeCloseTo(Math.exp(-0.25), 12);
    expect(closedFormConvolution('box', 'decay')).toBeNull();
  });
});

describe('the convolution theorem', () => {
  const r = seededRandom(11);
  const a = Array.from({ length: 37 }, () => r() - 0.5);
  const b = Array.from({ length: 12 }, () => r() - 0.5);

  it('FFT convolution equals the direct sum', () => {
    const d = convolveDirect(a, b);
    const f = convolveFFT(a, b);
    expect(f.length).toBe(48);
    expect(maxDifference(d, f)).toBeLessThan(1e-13);
    expect(convolveFFT([], b).length).toBe(0);
  });

  it('the spectrum of a circular convolution is the product of spectra', () => {
    const x = Array.from({ length: 32 }, () => r());
    const h = Array.from({ length: 32 }, () => r());
    const y = convolveCircular(x, h);
    const X = fft(x);
    const H = fft(h);
    const Y = fft(y);
    for (let k = 0; k < 32; k++) {
      expect(Y.re[k]).toBeCloseTo(X.re[k] * H.re[k] - X.im[k] * H.im[k], 10);
      expect(Y.im[k]).toBeCloseTo(X.re[k] * H.im[k] + X.im[k] * H.re[k], 10);
    }
    const mag = magnitudeOf(y, 32);
    for (let k = 0; k < 32; k++) expect(mag[k]).toBeCloseTo(Math.hypot(Y.re[k], Y.im[k]), 10);
  });
});

describe('kernels', () => {
  it('blurs keep the mean, echoes add delayed copies, edges find jumps', () => {
    for (const k of ['box', 'gaussian'] as const) expect(kernel(k, 9).taps.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 12);
    const impulse = new Float64Array(40);
    impulse[5] = 1;
    const echoed = applyKernel(impulse, kernel('echo', 10));
    expect([echoed[5], echoed[15], echoed[25]]).toEqual([1, 0.55, 0.3].map((v) => expect.closeTo(v, 12)));
    const step = Float64Array.from({ length: 40 }, (_, i) => (i >= 20 ? 1 : 0));
    const edge = applyKernel(step, kernel('edge', 2), false);
    let best = 0;
    edge.forEach((v, i) => (v > edge[best] ? (best = i) : 0));
    expect(Math.abs(best - 19.5)).toBeLessThanOrEqual(2);
    expect(edge[5]).toBe(0);
    // The blurred output lines up with the input (no delay).
    const blurred = applyKernel(impulse, kernel('gaussian', 4));
    let peak = 0;
    blurred.forEach((v, i) => (v > blurred[peak] ? (peak = i) : 0));
    expect(peak).toBe(5);
  });
});

describe('polynomials and big integers', () => {
  it('parses coefficient lists and rejects junk', () => {
    expect(parseCoefficients('1, −2, 3.5')).toEqual([1, -2, 3.5]);
    expect(parseCoefficients('1 2 3')).toEqual([1, 2, 3]);
    expect(parseCoefficients('')).toBeNull();
    expect(parseCoefficients('1, abc')).toBeNull();
    expect(parseCoefficients('1e400')).toBeNull();
  });

  it('multiplies polynomials: (1 + x)³ = 1 + 3x + 3x² + x³', () => {
    expect(multiplyPolynomials(multiplyPolynomials([1, 1], [1, 1]), [1, 1])).toEqual([1, 3, 3, 1]);
    expect(multiplyPolynomials([1, -1], [1, 1])).toEqual([1, 0, -1]);
  });

  it('parses digits', () => {
    expect(parseDigits('1203', 10)).toEqual([3, 0, 2, 1]);
    expect(parseDigits('0007', 10)).toEqual([7]);
    expect(parseDigits('12 345', 10)).toEqual([5, 4, 3, 2, 1]);
    expect(parseDigits('12a', 10)).toBeNull();
    expect(parseDigits('-5', 10)).toBeNull();
    expect(parseDigits('123456', 5)).toBeNull();
  });

  it('multiplies integers exactly, checked against BigInt', () => {
    const r = seededRandom(21);
    const randomDigits = (len: number) => String(1 + Math.floor(r() * 9)) + Array.from({ length: len - 1 }, () => Math.floor(r() * 10)).join('');
    for (const [la, lb] of [
      [1, 1],
      [5, 9],
      [60, 45],
      [1000, 1000],
      [2000, 2000],
    ]) {
      const a = randomDigits(la);
      const b = randomDigits(lb);
      const p = multiplyDigits(parseDigits(a, 5000)!, parseDigits(b, 5000)!);
      expect(p.product).toBe((BigInt(a) * BigInt(b)).toString());
      expect(p.roundingError).toBeLessThan(0.01);
    }
    expect(multiplyDigits([0], [7, 3]).product).toBe('0');
    expect(multiplyDigits([9, 9], [9, 9]).raw).toEqual([81, 162, 81]);
  });

  it('multiplies at the maximum length exactly, worst case included, with a wide rounding margin', () => {
    const r = seededRandom(5);
    const cases = [
      ['9'.repeat(2000), '9'.repeat(2000)],
      ['9'.repeat(2000), '1' + '0'.repeat(1999)],
      [String(1 + Math.floor(r() * 9)) + Array.from({ length: 1999 }, () => Math.floor(r() * 10)).join(''), '9'.repeat(2000)],
    ];
    for (const [a, b] of cases) {
      const p = multiplyDigits(parseDigits(a, 2000)!, parseDigits(b, 2000)!);
      expect(p.product).toBe((BigInt(a) * BigInt(b)).toString());
      // The error bound for this length is about 3e-9; the guard only triggers at 0.25.
      expect(p.roundingError).toBeLessThan(1e-8);
    }
  });

  it('rounds integer polynomial products exactly even with the largest coefficients allowed', () => {
    const big = Array.from({ length: 64 }, () => 1e6);
    const alt = Array.from({ length: 64 }, (_, i) => (i % 2 ? -999999 : 1e6));
    for (const q of [big, alt]) {
      const prod = multiplyPolynomials(big, q);
      expect(prod).toEqual(Array.from(convolveDirect(big, q)));
      expect(prod.every(Number.isInteger)).toBe(true);
    }
  });

  it('counts costs', () => {
    expect(multiplicationCosts(1000, 1000).schoolbook).toBe(1e6);
    expect(multiplicationCosts(1000, 1000).fft).toBeLessThan(1e5);
  });
});

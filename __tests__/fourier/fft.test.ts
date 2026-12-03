import { describe, it, expect } from 'vitest';
import { fft, fft2d, fft2dInPlace, fftComplex, fftInPlace, ifft, mirrorIndex, nextPowerOfTwo, signedFrequency } from '@/lib/fourier/fft';
import { fftReal } from '@/lib/fourier/transform';
import { dftNaive, fftIterative, convolveFFT, convolveNaive } from '@/lib/algorithms';
import { seededRandom } from '@/lib/fourier/signals';

const randomSignal = (n: number, seed = 1) => {
  const r = seededRandom(seed);
  return Array.from({ length: n }, () => r() * 2 - 1);
};

function naiveDft(x: number[]) {
  const n = x.length;
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    for (let j = 0; j < n; j++) {
      re[k] += x[j] * Math.cos((-2 * Math.PI * k * j) / n);
      im[k] += x[j] * Math.sin((-2 * Math.PI * k * j) / n);
    }
  }
  return { re, im };
}

describe('lib/fourier/fft', () => {
  it('matches the defining DFT sum', () => {
    const x = randomSignal(64);
    const a = fft(x);
    const b = naiveDft(x);
    for (let k = 0; k < 64; k++) {
      expect(a.re[k]).toBeCloseTo(b.re[k], 9);
      expect(a.im[k]).toBeCloseTo(b.im[k], 9);
    }
  });

  it('inverts: ifft(fft(x)) = x', () => {
    const x = randomSignal(1024, 2);
    const y = randomSignal(1024, 3);
    const X = fft(x, y);
    const back = ifft(X.re, X.im);
    for (let i = 0; i < 1024; i++) {
      expect(back.re[i]).toBeCloseTo(x[i], 12);
      expect(back.im[i]).toBeCloseTo(y[i], 12);
    }
  });

  it("satisfies Parseval's theorem: Σ|x|² = Σ|X|²/N", () => {
    const x = randomSignal(512, 4);
    const X = fft(x);
    const timeEnergy = x.reduce((s, v) => s + v * v, 0);
    let freqEnergy = 0;
    for (let k = 0; k < 512; k++) freqEnergy += X.re[k] ** 2 + X.im[k] ** 2;
    expect(freqEnergy / 512).toBeCloseTo(timeEnergy, 9);
  });

  it('gives a real signal a conjugate-symmetric spectrum', () => {
    const x = randomSignal(128, 5);
    const X = fft(x);
    for (let k = 1; k < 128; k++) {
      const m = mirrorIndex(k, 128);
      expect(X.re[k]).toBeCloseTo(X.re[m], 10);
      expect(X.im[k]).toBeCloseTo(-X.im[m], 10);
    }
  });

  it('puts a pure cosine in exactly two bins', () => {
    const n = 256;
    const x = Array.from({ length: n }, (_, i) => Math.cos((2 * Math.PI * 9 * i) / n));
    const X = fft(x);
    for (let k = 0; k < n; k++) {
      const mag = Math.hypot(X.re[k], X.im[k]);
      expect(mag).toBeCloseTo(k === 9 || k === n - 9 ? n / 2 : 0, 8);
    }
  });

  it('rejects lengths that are not powers of two', () => {
    expect(() => fftInPlace(new Float64Array(12), new Float64Array(12))).toThrow();
    expect(nextPowerOfTwo(12)).toBe(16);
    expect(signedFrequency(3, 8)).toBe(3);
    expect(signedFrequency(5, 8)).toBe(-3);
  });

  it('2D: separable, invertible and Parseval-preserving', () => {
    const w = 16;
    const h = 8;
    const img = randomSignal(w * h, 6);
    const F = fft2d(img, w, h);
    // DC term is the sum of all pixels
    expect(F.re[0]).toBeCloseTo(img.reduce((s, v) => s + v, 0), 10);
    let e = 0;
    for (let i = 0; i < w * h; i++) e += F.re[i] ** 2 + F.im[i] ** 2;
    expect(e / (w * h)).toBeCloseTo(img.reduce((s, v) => s + v * v, 0), 9);
    fft2dInPlace(F.re, F.im, w, h, true);
    for (let i = 0; i < w * h; i++) expect(F.re[i]).toBeCloseTo(img[i], 12);
  });

  it('2D: a plane wave lands on its wave vector', () => {
    const n = 32;
    const img = Array.from({ length: n * n }, (_, i) => Math.cos((2 * Math.PI * (3 * (i % n) + 5 * Math.floor(i / n))) / n));
    const F = fft2d(img, n, n);
    const peak = 5 * n + 3;
    expect(Math.hypot(F.re[peak], F.im[peak])).toBeCloseTo((n * n) / 2, 6);
  });

  it('keeps the older callers working on the shared transform', () => {
    const x = randomSignal(32, 7);
    const viaComplex = fftComplex(x.map((re) => ({ re, im: 0 })));
    const viaReal = fftReal(x);
    const viaAlgorithms = fftIterative(x.map((re) => ({ re, im: 0 })));
    const reference = dftNaive(x.map((re) => ({ re, im: 0 })));
    for (let k = 0; k < 32; k++) {
      for (const z of [viaComplex[k], viaReal[k], viaAlgorithms[k]]) {
        expect(z.re).toBeCloseTo(reference[k].re, 9);
        expect(z.im).toBeCloseTo(reference[k].im, 9);
      }
    }
    expect(fftReal([1, 2, 3])).toHaveLength(4); // still pads to a power of two
    expect(convolveFFT([1, 2, 3], [4, 5])).toEqual(convolveNaive([1, 2, 3], [4, 5]));
  });
});

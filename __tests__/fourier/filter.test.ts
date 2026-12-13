import { describe, it, expect } from 'vitest';
import { binGains, circularConvolve, convolveBySpectra, filterSpectrum, gainAt, makeKernel, presetGain } from '@/lib/fourier/filter';
import { fft } from '@/lib/fourier/fft';
import { synthesize, resample } from '@/lib/fourier/signals';
import { seededRandom } from '@/lib/fourier/random';

describe('lib/fourier/filter', () => {
  it('convolution theorem: sliding sum equals IFFT(FFT(x)·FFT(h))', () => {
    const r = seededRandom(9);
    const x = Array.from({ length: 128 }, () => r() - 0.5);
    for (const kind of ['box', 'gaussian', 'edge', 'echo'] as const) {
      const h = makeKernel(kind, 128, 9);
      const direct = circularConvolve(x, h);
      const spectral = convolveBySpectra(x, h);
      direct.forEach((v, i) => expect(spectral[i]).toBeCloseTo(v, 10));
    }
  });

  it('smoothing kernels preserve the mean', () => {
    for (const kind of ['box', 'gaussian'] as const) {
      expect(makeKernel(kind, 64, 7).reduce((s, v) => s + v, 0)).toBeCloseTo(1, 12);
    }
  });

  it('presets have the right shape', () => {
    const lp = presetGain('lowpass', 500);
    expect(gainAt(lp, 60)).toBeGreaterThan(0.99);
    expect(gainAt(lp, 4000)).toBeLessThan(0.01);
    expect(gainAt(lp, 500)).toBeCloseTo(0.5, 2);
    const hp = presetGain('highpass', 500);
    expect(gainAt(hp, 60)).toBeLessThan(0.01);
    const bp = presetGain('bandpass', 1000, { width: 1 });
    expect(gainAt(bp, 1000)).toBeGreaterThan(0.9);
    expect(gainAt(bp, 100)).toBeLessThan(0.01);
    const notch = presetGain('notch', 1000, { width: 0.5 });
    expect(gainAt(notch, 1000)).toBeLessThan(0.05);
    expect(gainAt(notch, 200)).toBeGreaterThan(0.99);
  });

  it('an all-pass curve returns the signal; a low-pass removes a high tone', () => {
    const sr = 8192;
    const n = 4096;
    const x = Float64Array.from({ length: n }, (_, i) => Math.sin((2 * Math.PI * 200 * i) / sr) + Math.sin((2 * Math.PI * 3000 * i) / sr));
    const X = fft(x);
    const same = filterSpectrum(X.re, X.im, binGains(presetGain('flat', 1000), n, sr));
    same.forEach((v, i) => expect(v).toBeCloseTo(x[i], 10));
    const low = filterSpectrum(X.re, X.im, binGains(presetGain('lowpass', 800, { softness: 0.3 }), n, sr));
    low.forEach((v, i) => expect(v).toBeCloseTo(Math.sin((2 * Math.PI * 200 * i) / sr), 3));
  });

  it('synthesises deterministic, normalised sounds', () => {
    for (const id of ['voice', 'chord', 'noisy'] as const) {
      const a = synthesize(id, 4096, 8192);
      const b = synthesize(id, 4096, 8192);
      expect(Array.from(a)).toEqual(Array.from(b));
      expect(Math.max(...a.map(Math.abs))).toBeLessThanOrEqual(0.8 + 1e-12);
    }
    const up = resample([0, 1, 2, 3], 2, 4, 6);
    expect(Array.from(up)).toEqual([0, 0.5, 1, 1.5, 2, 2.5]);
  });
});

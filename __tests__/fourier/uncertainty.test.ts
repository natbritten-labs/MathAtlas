import { describe, expect, it } from 'vitest';
import { exactProduct, framePower, levelAt, magnitudeSpectrum, samplePulse, spectrogram, widths, windowFunction, windowWidths, type ShapeKind } from '@/lib/fourier/uncertainty';
import { timeFrequencySignal } from '@/lib/fourier/signals';
import { seededRandom } from '@/lib/fourier/random';

const measure = (kind: ShapeKind, w: number, beta = 0) => {
  const L = kind === 'exponential' ? 40 * w : kind === 'gaussian' || kind === 'chirp' ? 10 * w : 1.2 * w;
  const s = samplePulse(kind, w, L, 40001, beta);
  return widths(s.re, kind === 'chirp' ? s.im : null, s.t0, s.dt);
};

describe('the uncertainty product', () => {
  it('a Gaussian of σ has σt = σ/√2 and σω = 1/(σ√2): product exactly 1/2', () => {
    for (const w of [0.2, 1, 3]) {
      const r = measure('gaussian', w);
      expect(r.sigmaT).toBeCloseTo(w / Math.SQRT2, 5);
      expect(r.sigmaW).toBeCloseTo(1 / (w * Math.SQRT2), 4);
      expect(r.product).toBeCloseTo(0.5, 6);
    }
  });

  it('other shapes match their closed-form products, all above 1/2', () => {
    for (const kind of ['exponential', 'triangle', 'hann'] as ShapeKind[]) {
      const r = measure(kind, 0.7);
      expect(r.product, kind).toBeCloseTo(exactProduct(kind), 3);
      expect(r.product).toBeGreaterThan(0.5);
    }
    expect(exactProduct('triangle')).toBeCloseTo(0.5477, 4);
    expect(exactProduct('hann')).toBeCloseTo(0.5131, 4);
  });

  it('a chirp has the same |f| as a Gaussian but a larger product: ½√(1 + β²σ⁴)', () => {
    const r = measure('chirp', 1, 2);
    expect(r.product).toBeCloseTo(exactProduct('chirp', 2, 1), 4);
    expect(r.product).toBeCloseTo(0.5 * Math.sqrt(5), 4);
  });

  it('moving a pulse in time or frequency changes neither width', () => {
    const s = samplePulse('gaussian', 1, 10, 8001);
    const shifted = widths(s.re, null, s.t0 + 3, s.dt);
    expect(shifted.meanT).toBeCloseTo(3, 6);
    expect(shifted.product).toBeCloseTo(0.5, 5);
    const w0 = 4;
    const re = s.re.map((v, i) => v * Math.cos(w0 * (s.t0 + i * s.dt)));
    const im = s.re.map((v, i) => v * Math.sin(w0 * (s.t0 + i * s.dt)));
    const mod = widths(re, im, s.t0, s.dt);
    expect(mod.meanW).toBeCloseTo(w0, 3);
    expect(mod.product).toBeCloseTo(0.5, 3);
  });

  it('no random pulse beats the bound', () => {
    const r = seededRandom(4);
    for (let trial = 0; trial < 40; trial++) {
      const re = Float64Array.from({ length: 64 }, (_, i) => (i === 0 || i === 63 ? 0 : r() - 0.3));
      expect(widths(re, null, 0, 0.1).product).toBeGreaterThanOrEqual(0.5);
    }
  });

  it('a zero signal gives NaN rather than a number', () => {
    expect(Number.isNaN(widths(new Float64Array(10), null, 0, 1).product)).toBe(true);
  });

  it('the spectrum of a Gaussian peaks at σ√(2π)', () => {
    const s = samplePulse('gaussian', 0.5, 6, 2049);
    const { mags } = magnitudeSpectrum(s.re, null, s.dt, 8192);
    expect(Math.max(...mags)).toBeCloseTo(0.5 * Math.sqrt(2 * Math.PI), 4);
  });
});

describe('windows and the spectrogram', () => {
  it('windows have the expected ends', () => {
    const h = windowFunction('hann', 64);
    expect(h[0]).toBeCloseTo(0, 14);
    expect(windowFunction('rectangular', 8).every((v) => v === 1)).toBe(true);
    expect(windowFunction('gaussian', 61)[30]).toBe(1);
  });

  it('a longer window is longer in time and narrower in frequency', () => {
    const a = windowWidths(windowFunction('hann', 64));
    const b = windowWidths(windowFunction('hann', 256));
    expect(b.samples / a.samples).toBeCloseTo(4, 1);
    expect(a.cyclesPerSample / b.cyclesPerSample).toBeCloseTo(4, 1);
  });

  it('finds a steady tone in the right bin', () => {
    const rate = 8000;
    const x = Float64Array.from({ length: 8000 }, (_, i) => Math.sin((2 * Math.PI * 1000 * i) / rate));
    const s = spectrogram(x, rate, 256, 128, 'hann', { fftSize: 512 });
    const f = Math.floor(s.frames / 2);
    let best = 0;
    for (let b = 1; b < s.bins; b++) if (s.db[f * s.bins + b] > s.db[f * s.bins + best]) best = b;
    expect(best * s.binHz).toBeCloseTo(1000, -1);
    expect(s.db[f * s.bins + best]).toBeGreaterThan(-1);
  });

  it('long windows resolve the two close tones; short ones blur them', () => {
    const rate = 22050;
    const x = timeFrequencySignal('close-tones', rate, 1.5);
    const resolved = (len: number) => {
      const s = spectrogram(x, rate, len, len / 2, 'hann', { fftSize: 8192, maxHz: 2000 });
      const f = Math.floor(s.frames * 0.3);
      const at = (hz: number) => s.db[f * s.bins + Math.round(hz / s.binHz)];
      return at(1020) < Math.min(at(1000), at(1040)) - 3;
    };
    expect(resolved(4096)).toBe(true);
    expect(resolved(256)).toBe(false);
  });

  it('reads levels and frame power, and separates two clicks 15 ms apart only with short windows', () => {
    const rate = 22050;
    const x = timeFrequencySignal('close-tones', rate, 1.5);
    const clicks = [1.125, 1.14];
    const split = (len: number) => {
      const s = spectrogram(x, rate, len, 91, 'hann', { fftSize: 1024, maxHz: 6000 });
      return framePower(s, (clicks[0] + clicks[1]) / 2) < 0.5 * Math.min(framePower(s, clicks[0]), framePower(s, clicks[1]));
    };
    expect(split(128)).toBe(true);
    expect(split(2048)).toBe(false);
    const s = spectrogram(x, rate, 4096, 2048, 'hann', { fftSize: 4096, maxHz: 2000 });
    expect(levelAt(s, 0.4, 1000)).toBeGreaterThan(levelAt(s, 0.4, 1500) + 40);
  });

  it('the rectangular window has a huge rms bandwidth (infinite in the continuum)', () => {
    const rect = windowWidths(windowFunction('rectangular', 256));
    const hann = windowWidths(windowFunction('hann', 256));
    expect(rect.cyclesPerSample).toBeGreaterThan(5 * hann.cyclesPerSample);
    expect(2 * Math.PI * hann.samples * hann.cyclesPerSample).toBeGreaterThan(0.5);
  });
});

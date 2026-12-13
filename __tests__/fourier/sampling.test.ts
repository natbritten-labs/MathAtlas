import { describe, expect, it } from 'vitest';
import {
  aliasFrequency,
  aliasIsMirrored,
  apparentFrequency,
  bandlimitedResample,
  dominantFrequency,
  paddedSpectrum,
  sampleSine,
  sinc,
  sincInterpolate,
  spectralPeaks,
  wagonWheelRate,
} from '@/lib/fourier/sampling';

describe('aliasing', () => {
  it('folds frequencies into [0, fs/2]', () => {
    expect(aliasFrequency(300, 1000)).toBe(300);
    expect(aliasFrequency(700, 1000)).toBe(300);
    expect(aliasFrequency(1300, 1000)).toBe(300);
    expect(aliasFrequency(1000, 1000)).toBe(0);
    expect(aliasFrequency(500, 1000)).toBe(500);
    expect(aliasFrequency(-200, 1000)).toBe(200);
    expect(Number.isNaN(aliasFrequency(100, 0))).toBe(true);
  });

  it('keeps the sign for apparent motion', () => {
    expect(apparentFrequency(900, 1000)).toBe(-100);
    expect(apparentFrequency(1100, 1000)).toBe(100);
    expect(aliasIsMirrored(700, 1000)).toBe(true);
    expect(aliasIsMirrored(1300, 1000)).toBe(false);
  });

  it('gives identical samples for a sine and its alias (with the phase flipped when mirrored)', () => {
    const fs = 1000;
    const a = sampleSine(700, fs, 50);
    const b = sampleSine(300, fs, 50);
    a.forEach((v, i) => expect(v).toBeCloseTo(-b[i], 10));
    const c = sampleSine(1300, fs, 50);
    c.forEach((v, i) => expect(v).toBeCloseTo(b[i], 10));
  });

  it('a reconstruction of an undersampled tone contains the alias, measured by FFT', () => {
    const fs = 4000;
    const samples = sampleSine(3100, fs, 4000);
    const out = bandlimitedResample(samples, fs, 16000, 24);
    expect(out.length).toBe(16000);
    expect(Math.abs(dominantFrequency(out, 16000) - 900)).toBeLessThan(2);
    // Above Nyquist nothing is lost: a 1200 Hz tone comes back at 1200 Hz.
    const ok = bandlimitedResample(sampleSine(1200, fs, 4000), fs, 16000, 24);
    expect(Math.abs(dominantFrequency(ok, 16000) - 1200)).toBeLessThan(2);
  });

  it('measures the dominant frequency of a pure tone', () => {
    const rate = 8000;
    const x = sampleSine(437, rate, 8192);
    expect(Math.abs(dominantFrequency(x, rate) - 437)).toBeLessThan(0.5);
    expect(dominantFrequency(new Float64Array(64), rate)).toBe(0);
  });
});

describe('sinc interpolation', () => {
  it('sinc has zeros at the integers and 1 at 0', () => {
    expect(sinc(0)).toBe(1);
    for (let k = 1; k < 6; k++) expect(sinc(k)).toBeCloseTo(0, 14);
    expect(sinc(0.5)).toBeCloseTo(2 / Math.PI, 14);
  });

  it('passes through the samples exactly', () => {
    const x = [0.3, -1, 0.5, 2, 0];
    x.forEach((v, n) => expect(sincInterpolate(x, 10, n / 10)).toBeCloseTo(v, 12));
  });

  it('rebuilds a band-limited signal between the samples, better with more terms', () => {
    const fs = 10;
    const f = (t: number) => Math.sin(2 * Math.PI * 1.3 * t) + 0.5 * Math.cos(2 * Math.PI * 3.1 * t);
    const samples = Float64Array.from({ length: 2001 }, (_, n) => f(n / fs));
    const t = 100.037;
    const few = Math.abs(sincInterpolate(samples, fs, t, 5) - f(t));
    const many = Math.abs(sincInterpolate(samples, fs, t, 800) - f(t));
    expect(many).toBeLessThan(2e-3);
    expect(many).toBeLessThan(few);
  });
});

describe('the wagon wheel', () => {
  it('stands still when a spoke moves exactly one spoke-gap per frame', () => {
    // 6 spokes, 24 fps: 4 rev/s moves 1/6 turn per frame.
    expect(wagonWheelRate(4, 24, 6)).toBeCloseTo(0, 12);
  });
  it('turns backwards just below that speed, forwards just above', () => {
    expect(wagonWheelRate(3.5, 24, 6)).toBeCloseTo(-0.5, 12);
    expect(wagonWheelRate(4.25, 24, 6)).toBeCloseTo(0.25, 12);
    expect(wagonWheelRate(1, 24, 6)).toBeCloseTo(1, 12);
  });
});

describe('zero-padding against real resolution', () => {
  const rate = 1000;
  const twoTones = (t: number) => Math.sin(2 * Math.PI * 100 * t) + Math.sin(2 * Math.PI * 104 * t);
  it('a short record cannot separate two tones 4 Hz apart, however much it is padded', () => {
    for (const pad of [128, 1024, 16384]) {
      const s = paddedSpectrum(twoTones, rate, 128, pad);
      expect(spectralPeaks(s.freqs, s.mags, 0.5).length).toBe(1);
    }
  });
  it('a long enough record separates them', () => {
    const s = paddedSpectrum(twoTones, rate, 2048, 16384);
    const peaks = spectralPeaks(s.freqs, s.mags, 0.5);
    expect(peaks.length).toBe(2);
    expect(Math.abs(peaks[0] - 100)).toBeLessThan(0.2);
    expect(Math.abs(peaks[1] - 104)).toBeLessThan(0.2);
  });
  it('scales a full-scale sine to height about 1', () => {
    const s = paddedSpectrum((t) => Math.sin(2 * Math.PI * 125 * t), rate, 1024, 1024);
    expect(Math.max(...s.mags)).toBeCloseTo(1, 2);
  });
});

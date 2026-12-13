import { describe, expect, it } from 'vitest';
import {
  applyFir,
  bandEnergyFraction,
  blockSpectrum,
  designFir,
  equaliserGain,
  filterByGain,
  firWindow,
  frequencyResponse,
  idealGain,
  lowpassSummary,
  overshoot,
  snrDb,
  spectralGate,
  stepResponse,
  toDb,
  type Band,
} from '@/lib/fourier/filter';
import { normalize, peakNormalize, synthesize, timeFrequencySignal, toneBurst } from '@/lib/fourier/signals';
import { gaussianRandom, seededRandom } from '@/lib/fourier/random';

const rate = 8000;
const tone = (f: number, n = 8192) => Float64Array.from({ length: n }, (_, i) => Math.sin((2 * Math.PI * f * i) / rate));

describe('ideal filters', () => {
  it('pass and stop by band', () => {
    const lp: Band = { kind: 'lowpass', low: 1000, high: 0 };
    expect(idealGain(lp, 999)).toBe(1);
    expect(idealGain(lp, 1001)).toBe(0);
    expect(idealGain({ kind: 'highpass', low: 1000, high: 0 }, 1500)).toBe(1);
    expect(idealGain({ kind: 'bandpass', low: 500, high: 900 }, 700)).toBe(1);
    expect(idealGain({ kind: 'bandpass', low: 500, high: 900 }, 1000)).toBe(0);
  });

  it('filtering by an all-pass gain returns the block; a brick wall removes a tone', () => {
    const x = tone(200).map((v, i) => v + Math.sin((2 * Math.PI * 3000 * i) / rate));
    const same = filterByGain(x, rate, () => 1);
    same.forEach((v, i) => expect(v).toBeCloseTo(x[i], 10));
    const low = filterByGain(x, rate, (f) => idealGain({ kind: 'lowpass', low: 1000, high: 0 }, f));
    // Away from the ends (where the block wraps round) only the 200 Hz tone is left.
    for (let i = 500; i < 7500; i += 37) expect(low[i]).toBeCloseTo(Math.sin((2 * Math.PI * 200 * i) / rate), 1);
    expect(bandEnergyFraction(low, rate, 0, 1000)).toBeGreaterThan(0.99);
  });

  it('a brick wall rings on a jump: about 9% overshoot (Gibbs)', () => {
    const n = 4096;
    const square = Float64Array.from({ length: n }, (_, i) => (Math.floor(i / 512) % 2 === 0 ? 1 : -1));
    const out = filterByGain(square, rate, (f) => (f <= 400 ? 1 : 0));
    // The jump is from −1 to 1, so the overshoot is measured against a jump of 2.
    const fraction = (Math.max(...out) - 1) / 2;
    expect(fraction).toBeGreaterThan(0.08);
    expect(fraction).toBeLessThan(0.1);
  });
});

describe('FIR filters by the window method', () => {
  it('have unit gain at 0 Hz and the right shape', () => {
    const h = designFir({ kind: 'lowpass', low: 1000, high: 0 }, 101, rate, 'hann');
    expect(h.length).toBe(101);
    expect(h.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 12);
    const [pass, edge, stop] = frequencyResponse(h, [200, 1000, 2000], rate);
    expect(pass).toBeCloseTo(1, 2);
    expect(edge).toBeCloseTo(0.5, 1);
    expect(stop).toBeLessThan(1e-3);
    // Even tap counts are rounded up to odd.
    expect(designFir({ kind: 'lowpass', low: 1000, high: 0 }, 50, rate, 'hann').length).toBe(51);
  });

  it('high-pass and band-pass', () => {
    const hp = designFir({ kind: 'highpass', low: 1000, high: 0 }, 151, rate, 'blackman');
    const [lo, hi] = frequencyResponse(hp, [100, 3000], rate);
    expect(lo).toBeLessThan(1e-3);
    expect(hi).toBeCloseTo(1, 2);
    const bp = designFir({ kind: 'bandpass', low: 800, high: 1600 }, 201, rate, 'hamming');
    const [b0, b1, b2] = frequencyResponse(bp, [200, 1200, 3000], rate);
    expect(b1).toBeCloseTo(1, 1);
    expect(b0).toBeLessThan(0.02);
    expect(b2).toBeLessThan(0.02);
  });

  it('a long, sharp filter rings about 9% whatever the window; a short one does not ring', () => {
    const lp = (taps: number, w: 'rectangular' | 'hann' | 'blackman') => designFir({ kind: 'lowpass', low: 500, high: 0 }, taps, rate, w);
    for (const w of ['rectangular', 'hann', 'blackman'] as const) {
      const o = overshoot(stepResponse(lp(321, w)));
      expect(o, w).toBeGreaterThan(0.08);
      expect(o, w).toBeLessThan(0.1);
    }
    expect(overshoot(stepResponse(lp(21, 'hann')))).toBeLessThan(0.005);
    expect(overshoot(stepResponse(lp(21, 'blackman')))).toBeLessThan(0.005);
  });

  it('smooth windows leak far less into the stop band, at the price of a wider transition', () => {
    const summary = (w: 'rectangular' | 'hann' | 'hamming' | 'blackman') =>
      lowpassSummary(designFir({ kind: 'lowpass', low: 1000, high: 0 }, 101, rate, w), rate);
    const rect = summary('rectangular');
    const hann = summary('hann');
    const blackman = summary('blackman');
    expect(rect.stopbandDb).toBeGreaterThan(-26);
    expect(rect.stopbandDb).toBeLessThan(-18);
    expect(hann.stopbandDb).toBeLessThan(-40);
    expect(summary('hamming').stopbandDb).toBeLessThan(-45);
    expect(blackman.stopbandDb).toBeLessThan(-70);
    expect(blackman.transitionHz).toBeGreaterThan(rect.transitionHz * 2);
    expect(toDb(0)).toBe(-120);
  });

  it('applying a filter keeps the timing and removes the stop band', () => {
    const x = tone(300).map((v, i) => v + Math.sin((2 * Math.PI * 2500 * i) / rate));
    const y = applyFir(x, designFir({ kind: 'lowpass', low: 1000, high: 0 }, 101, rate, 'hann'));
    expect(y.length).toBe(x.length);
    for (let i = 200; i < 8000; i += 41) expect(y[i]).toBeCloseTo(Math.sin((2 * Math.PI * 300 * i) / rate), 2);
  });

  it('windows have the textbook end values', () => {
    expect(firWindow('hamming', 11)[0]).toBeCloseTo(0.08, 12);
    expect(firWindow('blackman', 11)[0]).toBeCloseTo(0, 12);
    expect(firWindow('hann', 11)[5]).toBeCloseTo(1, 12);
    expect(firWindow('rectangular', 1)[0]).toBe(1);
  });
});

describe('denoising', () => {
  it('a low-pass and a spectral gate both raise the SNR of a noisy tone', () => {
    const clean = tone(440, 16384);
    const g = gaussianRandom(seededRandom(3));
    const noisy = clean.map((v) => v + 0.5 * g());
    const before = snrDb(clean, noisy);
    expect(before).toBeCloseTo(3, 0);
    const lp = filterByGain(noisy, rate, (f) => (f < 600 ? 1 : 0));
    expect(snrDb(clean, lp)).toBeGreaterThan(before + 6);
    const gate = spectralGate(noisy, 6);
    expect(snrDb(clean, gate.out)).toBeGreaterThan(before + 15);
    expect(gate.kept).toBeLessThan(0.01);
    expect(snrDb(clean, clean)).toBe(Infinity);
  });
});

describe('the equaliser', () => {
  it('is flat at 0 dB, hits each band gain, and joins them smoothly', () => {
    const flat = new Array(8).fill(0);
    expect(equaliserGain(flat, 777)).toBe(1);
    const g = [12, 0, 0, 0, 0, 0, 0, -12];
    expect(equaliserGain(g, 62)).toBeCloseTo(10 ** (12 / 20), 12);
    expect(equaliserGain(g, 20)).toBeCloseTo(10 ** (12 / 20), 12);
    expect(equaliserGain(g, 8000)).toBeCloseTo(10 ** (-12 / 20), 12);
    const mid = equaliserGain(g, Math.sqrt(62 * 125));
    expect(20 * Math.log10(mid)).toBeCloseTo(6, 6);
  });

  it('boosting the bass raises the low-frequency energy of the mix', () => {
    const x = synthesize('mix', 16384, rate);
    const boosted = filterByGain(x, rate, (f) => equaliserGain([12, 12, 0, 0, 0, 0, 0, 0], f));
    expect(bandEnergyFraction(boosted, rate, 0, 150)).toBeGreaterThan(bandEnergyFraction(x, rate, 0, 150));
  });
});

describe('test signals', () => {
  it('are deterministic and normalised', () => {
    for (const id of ['voice', 'chord', 'noisy', 'mix', 'pluck'] as const) {
      const a = synthesize(id, 4096, rate);
      expect(Array.from(a)).toEqual(Array.from(synthesize(id, 4096, rate)));
      expect(Math.max(...a.map(Math.abs))).toBeLessThanOrEqual(0.8 + 1e-12);
      expect(Math.max(...a.map(Math.abs))).toBeGreaterThan(0.3);
    }
    expect(Array.from(normalize(new Float64Array(8), 0.8, rate))).toEqual(new Array(8).fill(0));
    expect(Math.max(...peakNormalize([0.1, -0.4, 0.2]).map(Math.abs))).toBeCloseTo(0.8, 12);
    expect(Array.from(peakNormalize([0, 0]))).toEqual([0, 0]);
  });

  it('the chord has its three fundamentals', () => {
    const x = synthesize('chord', 32768, rate);
    const { freqs, mags } = blockSpectrum(x, rate, 8192);
    const at = (f: number) => mags[Math.round((f / rate) * 8192)];
    for (const f of [220, 277.18, 329.63]) expect(at(f)).toBeGreaterThan(10 * at(f + 25));
    expect(freqs[1]).toBeCloseTo(rate / 8192, 12);
  });

  it('time–frequency signals and tone bursts are finite and bounded', () => {
    for (const k of ['chirp-and-clicks', 'close-tones', 'bird'] as const) {
      const x = timeFrequencySignal(k, 22050, 1.5);
      expect(x.length).toBe(33075);
      expect(x.every((v) => Number.isFinite(v) && Math.abs(v) <= 1.6)).toBe(true);
    }
    const b = toneBurst(440, 0.05, 8000, 1);
    expect(Math.abs(b[0])).toBeLessThan(1e-10);
    expect(Math.max(...b)).toBeGreaterThan(0.95);
  });
});

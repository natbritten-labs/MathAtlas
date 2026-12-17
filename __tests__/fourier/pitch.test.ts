import { describe, it, expect } from 'vitest';
import { autocorrelationPitch, guessNotes, hann, harmonicProductPitch, magnitudeSpectrum, spectralPeaks, spectrogram, toDb } from '@/lib/fourier/pitch';
import {
  chordPartials, demoSound, formantGain, harmonicWeights, midiToFrequency, nearestNote, noteName, renderPartials, VOWELS, vowelPartials,
} from '@/lib/fourier/synth';
import { gaussianRandom, seededRandom } from '@/lib/fourier/random';

const SR = 22050;
const tone = (f: number, n = 4096, amp = 1) => Float64Array.from({ length: n }, (_, i) => amp * Math.sin((2 * Math.PI * f * i) / SR));

describe('notes and timbres', () => {
  it('uses equal temperament from A4 = 440 Hz', () => {
    expect(midiToFrequency(69)).toBe(440);
    expect(midiToFrequency(60)).toBeCloseTo(261.6256, 4);
    expect(midiToFrequency(81)).toBeCloseTo(880, 10);
    expect(noteName(60)).toBe('C4');
    expect(noteName(61)).toBe('C♯4');
    expect(nearestNote(445).midi).toBe(69);
    expect(nearestNote(445).cents).toBeCloseTo(19.56, 2);
    // a just fifth (3/2) is about 2 cents sharp of the tempered fifth; a just major third (5/4) is about 14 cents flat
    expect(nearestNote(midiToFrequency(60) * 1.5).cents).toBeCloseTo(1.955, 3);
    expect(nearestNote(midiToFrequency(60) * 1.25).cents).toBeCloseTo(-13.686, 3);
  });

  it('chord partials are normalised and carry their note and harmonic', () => {
    const p = chordPartials([60, 64, 67], 'flute');
    expect(p.reduce((s, q) => s + q.amp, 0)).toBeCloseTo(1, 12);
    expect(p.filter((q) => q.note === 1 && q.harmonic === 1)[0].freq).toBeCloseTo(midiToFrequency(64), 12);
    expect(harmonicWeights('clarinet')[1]).toBeLessThan(harmonicWeights('clarinet')[2]);
  });
});

describe('spectra', () => {
  it('a windowed sine peaks at its frequency with about its amplitude', () => {
    const mag = magnitudeSpectrum(tone(1000, 4096, 0.5), 4096);
    const k = mag.indexOf(Math.max(...mag));
    expect((k * SR) / 4096).toBeCloseTo(1000, -1);
    expect(mag[k]).toBeGreaterThan(0.4);
    expect(mag[k]).toBeLessThan(0.51);
    const peaks = spectralPeaks(mag, SR, 4096, 3);
    expect(peaks[peaks.length - 1].freq).toBeCloseTo(1000, 0);
    expect(hann(5)[2]).toBe(1);
    expect(toDb(0)).toBe(-100);
    expect(toDb(1)).toBe(0);
  });

  it('the spectrogram follows a glide', () => {
    const s = demoSound('whistle', SR);
    const sg = spectrogram(s.samples, SR, 1024, 512);
    expect(sg.frames).toBe(Math.floor((s.samples.length - 1024) / 512) + 1);
    for (const f of [5, Math.floor(sg.frames / 2), sg.frames - 8]) {
      const col = sg.data.subarray(f * sg.bins, (f + 1) * sg.bins);
      let k = 0;
      for (let i = 1; i < sg.bins; i++) if (col[i] > col[k]) k = i;
      const t = (f * 512 + 512) / SR;
      expect((k * SR) / 1024).toBeCloseTo(s.truePitch(t), -2); // within a bin or two (21.5 Hz bins)
    }
    expect(spectrogram([1, 2, 3], SR, 1024).frames).toBe(0);
  });
});

describe('pitch detection', () => {
  const frame = (x: Float64Array, start = 0, n = 2048) => x.subarray(start, start + n);

  it('finds the pitch of tones, chords’ roots and vowels', () => {
    for (const f of [82.4, 196, 440, 987.8]) {
      const x = renderPartials([1, 0.5, 0.3, 0.2].map((a, k) => ({ freq: f * (k + 1), amp: a })), 4096, SR);
      expect(autocorrelationPitch(frame(x), SR).frequency).toBeCloseTo(f, 0);
      expect(harmonicProductPitch(frame(x), SR)).toBeCloseTo(f, f < 100 ? -1 : 0);
    }
    for (const v of VOWELS) {
      const x = renderPartials(vowelPartials(v, 120), 4096, SR);
      expect(autocorrelationPitch(frame(x), SR).frequency).toBeCloseTo(120, 0);
      expect(Math.abs(harmonicProductPitch(frame(x), SR) - 120)).toBeLessThan(2);
    }
  });

  it('hears the missing fundamental', () => {
    const v = VOWELS.find((x) => x.id === 'a')!;
    const partials = vowelPartials(v, 150, { dropFundamental: true });
    expect(partials[0].freq).toBe(300);
    const x = renderPartials(partials, 4096, SR);
    expect(autocorrelationPitch(frame(x), SR).frequency).toBeCloseTo(150, 0);
    // the product spectrum multiplies in the (empty) fundamental bin, so it reports the octave above
    expect(harmonicProductPitch(frame(x), SR)).toBeCloseTo(300, -1);
  });

  it('copes with noise, silence and tiny frames', () => {
    const g = gaussianRandom(seededRandom(4));
    const noisy = Float64Array.from(tone(300), (v) => v + 0.3 * g());
    expect(autocorrelationPitch(frame(noisy), SR).frequency).toBeCloseTo(300, -1);
    const noise = Float64Array.from({ length: 2048 }, () => g());
    expect(autocorrelationPitch(noise, SR).clarity).toBeLessThan(0.5);
    expect(autocorrelationPitch(new Float64Array(2048), SR)).toEqual({ frequency: 0, clarity: 0 });
    expect(autocorrelationPitch([1, 2, 3], SR).frequency).toBe(0);
    expect(Number.isFinite(harmonicProductPitch([0, 0, 0], SR))).toBe(true);
  });
});

describe('formants and chords', () => {
  it('the vocal tract boosts its formants', () => {
    const ah = VOWELS.find((x) => x.id === 'a')!;
    expect(formantGain(0, ah.formants)).toBeCloseTo(1, 12);
    expect(formantGain(730, ah.formants)).toBeGreaterThan(5 * formantGain(400, ah.formants));
    // the strongest harmonic of "ah" at 100 Hz sits near F1 = 730 Hz
    const p = vowelPartials(ah, 100);
    const loudest = p.reduce((a, b) => (b.amp > a.amp ? b : a));
    expect(Math.abs(loudest.freq - 730)).toBeLessThanOrEqual(50);
    expect(vowelPartials(ah, 0)).toEqual([]);
  });

  it('names the notes of chords from their spectra', () => {
    const chords: number[][] = [
      [60, 64, 67],
      [57, 60, 64],
      [55, 59, 62, 65],
      [62, 66, 69],
      [60, 67],
    ];
    for (const timbre of ['flute', 'bright', 'sine'] as const) {
      for (const chord of chords) {
        const x = renderPartials(chordPartials(chord, timbre), 8192, SR);
        const mag = magnitudeSpectrum(x, 16384);
        const notes = guessNotes(spectralPeaks(mag, SR, 16384, 40));
        expect(notes).toEqual(chord);
      }
    }
    expect(guessNotes([])).toEqual([]);
  });
});

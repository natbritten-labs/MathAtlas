/**
 * Sounds for "Seeing Sound", synthesised from formulas so every visit hears (and every test sees)
 * the same samples: notes and chords from harmonic partials, vowels by the source–filter model,
 * and a few longer sounds for the spectrogram.
 */

/** Equal temperament: MIDI note 69 is A4 = 440 Hz, and each semitone is a factor 2^(1/12). */
export function midiToFrequency(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

const NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];

/** Note name with octave, e.g. 60 → "C4". */
export function noteName(midi: number): string {
  const m = Math.round(midi);
  return `${NAMES[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`;
}

/** The nearest equal-tempered note to a frequency, and how far off it is in cents. */
export function nearestNote(freq: number): { midi: number; cents: number } {
  if (!(freq > 0)) return { midi: 0, cents: 0 };
  const exact = 69 + 12 * Math.log2(freq / 440);
  const midi = Math.round(exact);
  return { midi, cents: 100 * (exact - midi) };
}

export type Timbre = 'sine' | 'flute' | 'clarinet' | 'bright';

/** Relative strengths of harmonics 1, 2, 3, … for each timbre. */
export function harmonicWeights(timbre: Timbre): number[] {
  switch (timbre) {
    case 'sine':
      return [1];
    case 'flute':
      return [1, 0.45, 0.2, 0.08];
    case 'clarinet':
      // mostly odd harmonics, as a closed cylindrical tube gives
      return [1, 0.04, 0.55, 0.03, 0.35, 0.02, 0.22, 0.02, 0.14];
    case 'bright':
      return Array.from({ length: 10 }, (_, k) => 1 / (k + 1));
  }
}

export interface Partial {
  freq: number;
  amp: number;
  /** Index of the note (in the chord) this partial belongs to. */
  note: number;
  /** Which harmonic of that note it is. */
  harmonic: number;
}

/** Every partial of every note of a chord, each note scaled so the chord's total amplitude is 1. */
export function chordPartials(midis: readonly number[], timbre: Timbre, maxFreq = 5000): Partial[] {
  const weights = harmonicWeights(timbre);
  const out: Partial[] = [];
  midis.forEach((midi, note) => {
    const f0 = midiToFrequency(midi);
    weights.forEach((w, k) => {
      const f = f0 * (k + 1);
      if (f < maxFreq) out.push({ freq: f, amp: w, note, harmonic: k + 1 });
    });
  });
  const total = out.reduce((s, p) => s + p.amp, 0) || 1;
  return out.map((p) => ({ ...p, amp: p.amp / total }));
}

/** n samples of a steady sum of partials (random-looking but fixed phases, so the peak stays modest). */
export function renderPartials(partials: readonly { freq: number; amp: number }[], n: number, sampleRate: number): Float64Array {
  const out = new Float64Array(n);
  partials.forEach((p, k) => {
    if (!(p.freq > 0 && p.freq < sampleRate / 2)) return;
    const w = (2 * Math.PI * p.freq) / sampleRate;
    const phase = (k * 2.399963) % (2 * Math.PI); // golden-angle phases
    for (let i = 0; i < n; i++) out[i] += p.amp * Math.sin(w * i + phase);
  });
  return out;
}

/* ------------------------------------------------------------------------------------------ */
/* Vowels                                                                                       */
/* ------------------------------------------------------------------------------------------ */

export interface Vowel {
  id: string;
  /** IPA symbol. */
  ipa: string;
  /** The /h_d/ word Peterson and Barney's speakers read. */
  word: string;
  /** Average formant frequencies F1, F2, F3 in hertz for adult men. */
  formants: [number, number, number];
}

/**
 * Average formant frequencies of ten American English vowels spoken by 33 men, from G. E. Peterson
 * and H. L. Barney, "Control methods used in a study of the vowels", Journal of the Acoustical
 * Society of America 24 (1952), 175–184, as reproduced in P. R. Cook (ed.), Music,
 * Cognition, and Computerized Sound (MIT Press, 1999), chapter 11. Values checked 2026-12-13.
 */
export const VOWELS: Vowel[] = [
  { id: 'i', ipa: 'i', word: 'heed', formants: [270, 2290, 3010] },
  { id: 'I', ipa: 'ɪ', word: 'hid', formants: [390, 1990, 2550] },
  { id: 'e', ipa: 'ɛ', word: 'head', formants: [530, 1840, 2480] },
  { id: 'ae', ipa: 'æ', word: 'had', formants: [660, 1720, 2410] },
  { id: 'a', ipa: 'ɑ', word: 'hod', formants: [730, 1090, 2440] },
  { id: 'o', ipa: 'ɔ', word: 'hawed', formants: [570, 840, 2410] },
  { id: 'U', ipa: 'ʊ', word: 'hood', formants: [440, 1020, 2240] },
  { id: 'u', ipa: 'u', word: 'who’d', formants: [300, 870, 2240] },
  { id: 'A', ipa: 'ʌ', word: 'hud', formants: [640, 1190, 2390] },
  { id: 'r', ipa: 'ɝ', word: 'heard', formants: [490, 1350, 1690] },
];

/** Bandwidths in hertz used for the three resonances. Illustrative values, not from the 1952 study. */
export const FORMANT_BANDWIDTHS: [number, number, number] = [80, 110, 160];

/**
 * Gain of the vocal tract at frequency f: three second-order resonances in cascade, each with
 * gain 1 at 0 Hz and a peak of about F/B at its formant frequency F.
 */
export function formantGain(f: number, formants: readonly number[], bandwidths: readonly number[] = FORMANT_BANDWIDTHS): number {
  let g = 1;
  formants.forEach((F, k) => {
    const B = bandwidths[k] ?? 100;
    const w2 = F * F + (B / 2) ** 2;
    g *= w2 / Math.sqrt((w2 - f * f) ** 2 + (B * f) ** 2);
  });
  return g;
}

/**
 * The partials of a vowel at pitch f0: harmonics k·f0 of the voice's buzz, whose strength falls as
 * 1/k (the glottal pulse at −12 dB per octave, lifted 6 dB per octave by radiation from the lips),
 * each multiplied by the vocal tract's gain. With `dropFundamental` harmonic 1 is removed.
 */
export function vowelPartials(vowel: Vowel, f0: number, { dropFundamental = false, maxFreq = 5000 } = {}): { freq: number; amp: number }[] {
  const out: { freq: number; amp: number }[] = [];
  if (!(f0 > 0)) return out;
  for (let k = 1; k * f0 < maxFreq && k < 200; k++) {
    if (dropFundamental && k === 1) continue;
    out.push({ freq: k * f0, amp: formantGain(k * f0, vowel.formants) / k });
  }
  const total = out.reduce((s, p) => s + p.amp, 0) || 1;
  return out.map((p) => ({ freq: p.freq, amp: p.amp / total }));
}

/* ------------------------------------------------------------------------------------------ */
/* Longer sounds for the spectrogram                                                            */
/* ------------------------------------------------------------------------------------------ */

export type DemoSoundId = 'whistle' | 'chords' | 'vowels' | 'birdsong';

export const DEMO_SOUNDS: { value: DemoSoundId; label: string }[] = [
  { value: 'whistle', label: 'Whistled glide' },
  { value: 'chords', label: 'Four chords' },
  { value: 'vowels', label: 'Sung vowels' },
  { value: 'birdsong', label: 'Birdsong' },
];

/** Fade in and out over `ramp` samples. */
function fade(x: Float64Array, ramp: number): Float64Array {
  const n = x.length;
  for (let i = 0; i < Math.min(ramp, n); i++) {
    const g = i / ramp;
    x[i] *= g;
    x[n - 1 - i] *= g;
  }
  return x;
}

/** Add a segment's samples (from a phase-continuous oscillator bank) into out at `start`. */
function addSegment(out: Float64Array, start: number, segment: Float64Array): void {
  for (let i = 0; i < segment.length && start + i < out.length; i++) out[start + i] += segment[i];
}

export interface DemoSound {
  samples: Float64Array;
  sampleRate: number;
  /** The pitch (or, for chords, the lowest note) at each time, for checking the pitch tracker. */
  truePitch: (t: number) => number;
}

/** About three seconds of a demo sound at the given rate, peak-normalised to ±0.8. */
export function demoSound(id: DemoSoundId, sampleRate = 22050): DemoSound {
  const seconds = 3.2;
  const n = Math.round(seconds * sampleRate);
  const out = new Float64Array(n);
  let truePitch: (t: number) => number = () => 0;

  if (id === 'whistle') {
    // a glide from 600 Hz up to 1800 Hz and back, with vibrato; phase accumulated sample by sample
    const pitch = (t: number) => 600 * 3 ** Math.sin((Math.PI * t) / seconds) * (1 + 0.01 * Math.sin(2 * Math.PI * 6 * t));
    let phase = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sampleRate;
      phase += (2 * Math.PI * pitch(t)) / sampleRate;
      out[i] = Math.sin(phase) + 0.08 * Math.sin(2 * phase);
    }
    truePitch = pitch;
  } else if (id === 'chords') {
    // C major, F major, G major, C major: one chord every 0.8 s
    const chords = [
      [48, 60, 64, 67],
      [53, 60, 65, 69],
      [55, 59, 62, 67],
      [48, 60, 64, 72],
    ];
    const len = Math.floor(n / 4);
    chords.forEach((chord, c) => addSegment(out, c * len, fade(renderPartials(chordPartials(chord, 'flute'), len, sampleRate), 400)));
    truePitch = (t) => midiToFrequency(chords[Math.min(3, Math.floor(t / (seconds / 4)))][0]);
  } else if (id === 'vowels') {
    // "ah, ee, oo, eh, er" sung on a slowly rising pitch
    const order = ['a', 'i', 'u', 'e', 'r'].map((v) => VOWELS.find((x) => x.id === v)!);
    const len = Math.floor(n / order.length);
    order.forEach((vowel, k) => {
      const f0 = 110 * 2 ** (k / 12);
      addSegment(out, k * len, fade(renderPartials(vowelPartials(vowel, f0), len, sampleRate), 600));
    });
    truePitch = (t) => 110 * 2 ** (Math.min(order.length - 1, Math.floor(t / (seconds / order.length))) / 12);
  } else {
    // short falling chirps, as some songbirds make
    let phase = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sampleRate;
      const k = Math.floor(t / 0.32);
      const local = t - k * 0.32;
      const on = local < 0.16;
      const f = 4200 - 9000 * local + 300 * (k % 3);
      phase += (2 * Math.PI * Math.max(500, f)) / sampleRate;
      const env = on ? Math.sin((Math.PI * local) / 0.16) ** 2 : 0;
      out[i] = env * Math.sin(phase);
    }
    truePitch = (t) => {
      const local = t - Math.floor(t / 0.32) * 0.32;
      return local < 0.16 ? 4200 - 9000 * local + 300 * (Math.floor(t / 0.32) % 3) : 0;
    };
  }
  let max = 0;
  for (let i = 0; i < n; i++) max = Math.max(max, Math.abs(out[i]));
  for (let i = 0; i < n; i++) out[i] = max > 0 ? (0.8 * out[i]) / max : 0;
  return { samples: fade(out, 200), sampleRate, truePitch };
}

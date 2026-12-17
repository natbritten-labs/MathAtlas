/**
 * Synthesised test sounds for the sampling, uncertainty, convolution and filtering demos.
 * Everything is computed from formulas (and a fixed seed for noise), so every visit hears, and
 * every test sees, exactly the same samples. No recordings are bundled.
 */

import { gaussianRandom, seededRandom } from './random';

export type SoundId = 'voice' | 'chord' | 'noisy' | 'mix' | 'pluck';

/** Formant peaks (Hz, bandwidth Hz, gain) of an open "ah" vowel, from standard vowel charts. */
const AH_FORMANTS: [number, number, number][] = [
  [730, 90, 1],
  [1090, 110, 0.5],
  [2440, 170, 0.25],
  [3400, 250, 0.08],
];

/**
 * A voice-like "ah": harmonics of a 130 Hz pitch with slight vibrato, each weighted by the
 * vowel's formant resonances, so the spectrum is a comb of harmonics under four broad humps.
 */
function voice(n: number, rate: number): Float64Array {
  const out = new Float64Array(n);
  const f0 = 130;
  const harmonics = Math.max(1, Math.floor(Math.min(3800, rate / 2 - 200) / f0));
  const weights: number[] = [];
  for (let h = 1; h <= harmonics; h++) {
    const f = h * f0;
    let w = 0;
    for (const [fc, bw, g] of AH_FORMANTS) w += g / (1 + ((f - fc) / bw) ** 2);
    weights.push((w + 0.02) / Math.sqrt(h));
  }
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    phase += (2 * Math.PI * f0 * (1 + 0.012 * Math.sin(2 * Math.PI * 5.5 * t))) / rate;
    let s = 0;
    for (let h = 0; h < harmonics; h++) s += weights[h] * Math.sin((h + 1) * phase);
    out[i] = s;
  }
  return out;
}

/** An A-major chord (A3, C♯4, E4 in equal temperament) with a few decaying overtones each. */
function chord(n: number, rate: number): Float64Array {
  const out = new Float64Array(n);
  const notes = [220, 277.18, 329.63];
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    let s = 0;
    for (const f of notes) for (let h = 1; h <= 5; h++) if (f * h < rate / 2) s += (Math.sin(2 * Math.PI * f * h * t) * 0.6 ** (h - 1)) / h;
    out[i] = s;
  }
  return out;
}

/** A 440 Hz sine buried in white noise. */
function noisy(n: number, rate: number, seed: number): Float64Array {
  const out = new Float64Array(n);
  const g = gaussianRandom(seededRandom(seed));
  for (let i = 0; i < n; i++) out[i] = Math.sin((2 * Math.PI * 440 * i) / rate) + 0.7 * g();
  return out;
}

/**
 * A short band in a loop: a bass line (55–82 Hz with harmonics), a sustained chord, and a
 * hi-hat (bursts of high-passed noise) on every off-beat, so each region of the spectrum has
 * something to boost or cut.
 */
function mix(n: number, rate: number, seed: number): Float64Array {
  const out = new Float64Array(n);
  const rnd = gaussianRandom(seededRandom(seed));
  const beat = 0.25; // seconds
  const bass = [55, 55, 73.42, 82.41];
  let prevNoise = 0;
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    const b = Math.floor(t / beat);
    const tb = t - b * beat;
    const fb = bass[Math.floor(b / 2) % bass.length];
    const env = Math.exp(-tb * 6);
    let s = 0;
    for (let h = 1; h <= 4; h++) s += (0.8 * env * Math.sin(2 * Math.PI * fb * h * t)) / h;
    for (const f of [440, 554.37, 659.25]) s += 0.12 * Math.sin(2 * Math.PI * f * t) + 0.04 * Math.sin(4 * Math.PI * f * t);
    // Hi-hat: white noise minus its previous sample (a crude high-pass), decaying fast.
    const w = rnd();
    const hp = w - prevNoise;
    prevNoise = w;
    if (b % 2 === 1) s += 0.18 * hp * Math.exp(-tb * 40);
    out[i] = s;
  }
  return out;
}

/** A plucked string at 196 Hz (G3): harmonics decaying faster the higher they are. */
function pluck(n: number, rate: number): Float64Array {
  const out = new Float64Array(n);
  const f0 = 196;
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    let s = 0;
    for (let h = 1; h <= 12 && f0 * h < rate / 2; h++) s += (Math.sin(2 * Math.PI * f0 * h * t) * Math.exp(-t * (2 + 1.5 * h))) / h;
    // Silence after the first 0.6 s, so an echo has room to be heard.
    out[i] = t < 0.6 ? s * Math.min(1, t / 0.002) * (t > 0.55 ? (0.6 - t) / 0.05 : 1) : 0;
  }
  return out;
}

/** n samples of a built-in sound at the given rate, peak-normalised to ±0.8 with short fades. */
export function synthesize(id: SoundId, n: number, rate: number, seed = 7): Float64Array {
  const raw =
    id === 'voice' ? voice(n, rate) : id === 'chord' ? chord(n, rate) : id === 'noisy' ? noisy(n, rate, seed) : id === 'mix' ? mix(n, rate, seed) : pluck(n, rate);
  return normalize(raw, 0.8, rate);
}

/** Scale to the given peak and fade the ends over 30 ms. */
export function normalize(x: Float64Array, peak: number, rate: number): Float64Array {
  let max = 0;
  for (let i = 0; i < x.length; i++) max = Math.max(max, Math.abs(x[i]));
  const out = new Float64Array(x.length);
  if (max === 0 || !Number.isFinite(max)) return out;
  const ramp = Math.max(1, Math.round(0.03 * rate));
  for (let i = 0; i < x.length; i++) out[i] = (x[i] / max) * peak * Math.min(1, i / ramp, (x.length - 1 - i) / ramp);
  return out;
}

/** Scale so the peak is `peak` (no fades); all-zero input stays zero. */
export function peakNormalize(x: ArrayLike<number>, peak = 0.8): Float64Array {
  let max = 0;
  for (let i = 0; i < x.length; i++) max = Math.max(max, Math.abs(x[i]));
  return Float64Array.from(x, (v) => (max > 0 && Number.isFinite(max) ? (v / max) * peak : 0));
}

/* ---------- Signals for the spectrogram ---------- */

export type TimeFrequencySignal = 'chirp-and-clicks' | 'close-tones' | 'bird';

/**
 * Test signals whose spectrogram shows the time–frequency trade-off:
 *  chirp-and-clicks: a tone gliding from 400 Hz to 3 kHz with four sharp clicks along the way;
 *  close-tones: two steady tones 40 Hz apart (1000 and 1040 Hz), then two clicks 15 ms apart;
 *  bird: rapid chirps sweeping down, each 60 ms long, with a harmonic.
 */
export function timeFrequencySignal(kind: TimeFrequencySignal, rate: number, seconds = 1.5): Float64Array {
  const n = Math.max(1, Math.floor(rate * seconds));
  const out = new Float64Array(n);
  const click = (t0: number, amp: number) => {
    const i0 = Math.round(t0 * rate);
    for (let j = 0; j < Math.round(rate * 0.0015); j++) if (i0 + j < n) out[i0 + j] += amp * (j % 2 === 0 ? 1 : -1) * Math.exp(-j / (rate * 0.0004));
  };
  if (kind === 'chirp-and-clicks') {
    const f0 = 400;
    const f1 = 3000;
    for (let i = 0; i < n; i++) {
      const t = i / rate;
      out[i] = 0.5 * Math.sin(2 * Math.PI * (f0 * t + ((f1 - f0) * t * t) / (2 * seconds)));
    }
    for (const t of [0.2, 0.55, 0.9, 1.25]) if (t < seconds) click(t, 1);
  } else if (kind === 'close-tones') {
    const split = seconds * 0.65;
    for (let i = 0; i < n; i++) {
      const t = i / rate;
      if (t < split) out[i] = 0.4 * Math.sin(2 * Math.PI * 1000 * t) + 0.4 * Math.sin(2 * Math.PI * 1040 * t);
    }
    click(split + 0.15, 1);
    click(split + 0.165, 1);
  } else {
    for (let i = 0; i < n; i++) {
      const t = i / rate;
      const k = Math.floor(t / 0.12);
      const tc = t - k * 0.12;
      if (tc < 0.06) {
        const env = Math.sin((Math.PI * tc) / 0.06) ** 2;
        const ph = 2 * Math.PI * (4200 * tc - (2200 * tc * tc) / (2 * 0.06));
        out[i] = env * (0.6 * Math.sin(ph) + 0.15 * Math.sin(2 * ph));
      }
    }
  }
  return out;
}

/** A tone at `freq` hertz under a Gaussian envelope of standard deviation `sigma` seconds, centred in the block. */
export function toneBurst(freq: number, sigma: number, rate: number, seconds = 1): Float64Array {
  const n = Math.max(1, Math.floor(rate * seconds));
  const out = new Float64Array(n);
  const mid = seconds / 2;
  const s = Math.max(1e-5, sigma);
  for (let i = 0; i < n; i++) {
    const t = i / rate - mid;
    out[i] = Math.exp(-(t * t) / (2 * s * s)) * Math.sin(2 * Math.PI * freq * t);
  }
  return out;
}

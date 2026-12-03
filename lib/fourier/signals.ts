/**
 * Built-in test sounds for the filtering demos, synthesised from a seed so
 * every visit hears (and the tests see) exactly the same samples.
 */

/** Small, fast, seedable PRNG (mulberry32), uniform on [0, 1). */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normal samples by Box–Muller. */
export function gaussianRandom(random: () => number): () => number {
  return () => {
    const u = Math.max(1e-12, random());
    const v = random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
}

export type SoundId = 'voice' | 'chord' | 'noisy';

/** Formant peaks (Hz, bandwidth Hz, gain) of an open "ah" vowel. */
const AH_FORMANTS: [number, number, number][] = [
  [730, 90, 1],
  [1090, 110, 0.5],
  [2440, 170, 0.25],
  [3400, 250, 0.08],
];

/** Gentle fade in and out so playback does not click. */
function envelope(i: number, n: number, sampleRate: number): number {
  const ramp = Math.round(0.03 * sampleRate);
  return Math.min(1, i / ramp, (n - 1 - i) / ramp);
}

/**
 * A voice-like "ah": harmonics of a 130 Hz pitch with slight vibrato, each
 * weighted by the vowel's formant resonances, so the spectrum is a comb
 * of harmonics under four broad humps.
 */
function voice(n: number, sampleRate: number): Float64Array {
  const out = new Float64Array(n);
  const f0 = 130;
  const harmonics = Math.floor(3800 / f0);
  const weights: number[] = [];
  for (let h = 1; h <= harmonics; h++) {
    const f = h * f0;
    let w = 0;
    for (const [fc, bw, g] of AH_FORMANTS) w += g / (1 + ((f - fc) / bw) ** 2);
    weights.push((w + 0.02) / Math.sqrt(h));
  }
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const pitch = f0 * (1 + 0.012 * Math.sin(2 * Math.PI * 5.5 * t));
    phase += (2 * Math.PI * pitch) / sampleRate;
    let s = 0;
    for (let h = 0; h < harmonics; h++) s += weights[h] * Math.sin((h + 1) * phase);
    out[i] = s;
  }
  return out;
}

/** An A-major chord (A3, C♯4, E4) with a few decaying overtones each. */
function chord(n: number, sampleRate: number): Float64Array {
  const out = new Float64Array(n);
  const notes = [220, 277.18, 329.63];
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    let s = 0;
    for (const f of notes) {
      for (let h = 1; h <= 5; h++) s += (Math.sin(2 * Math.PI * f * h * t) * 0.6 ** (h - 1)) / h;
    }
    out[i] = s;
  }
  return out;
}

/** A 440 Hz sine buried in white noise. */
function noisy(n: number, sampleRate: number, seed: number): Float64Array {
  const out = new Float64Array(n);
  const g = gaussianRandom(seededRandom(seed));
  for (let i = 0; i < n; i++) out[i] = Math.sin((2 * Math.PI * 440 * i) / sampleRate) + 0.7 * g();
  return out;
}

/** n samples of a built-in sound, peak-normalised to ±0.8 with a short fade at each end. */
export function synthesize(id: SoundId, n: number, sampleRate: number, seed = 7): Float64Array {
  const raw = id === 'voice' ? voice(n, sampleRate) : id === 'chord' ? chord(n, sampleRate) : noisy(n, sampleRate, seed);
  return normalize(raw, 0.8, sampleRate);
}

/** Scale to the given peak and fade the ends. */
export function normalize(x: Float64Array, peak: number, sampleRate: number): Float64Array {
  let max = 0;
  for (let i = 0; i < x.length; i++) max = Math.max(max, Math.abs(x[i]));
  const out = new Float64Array(x.length);
  if (max === 0) return out;
  for (let i = 0; i < x.length; i++) out[i] = (x[i] / max) * peak * envelope(i, x.length, sampleRate);
  return out;
}

/** Linear-interpolation resample, used to bring microphone audio to the demo's rate. */
export function resample(x: ArrayLike<number>, fromRate: number, toRate: number, length: number): Float64Array {
  const out = new Float64Array(length);
  const ratio = fromRate / toRate;
  for (let i = 0; i < length; i++) {
    const p = i * ratio;
    const j = Math.floor(p);
    if (j + 1 >= x.length) break;
    const t = p - j;
    out[i] = x[j] * (1 - t) + x[j + 1] * t;
  }
  return out;
}

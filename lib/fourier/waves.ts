/**
 * Sine waves and what happens when they are added: superposition, beats, interference, standing
 * waves made from two travelling waves, and musical tones built from harmonics.
 *
 * Conventions: a wave is A sin(2πft + φ) with amplitude A, frequency f in hertz (cycles per unit
 * time) and phase φ in radians. A travelling wave on a line is A sin(kx − ωt + φ) with wavenumber
 * k = 2π/λ and angular frequency ω = 2πf.
 */

export interface Sine {
  amp: number;
  freq: number;
  phase: number;
}

/** A sin(2πft + φ). */
export function sineAt(w: Sine, t: number): number {
  return w.amp * Math.sin(2 * Math.PI * w.freq * t + w.phase);
}

/** The sum of several sine waves at time t: superposition. */
export function superpose(waves: readonly Sine[], t: number): number {
  let s = 0;
  for (const w of waves) s += sineAt(w, t);
  return s;
}

/**
 * The slowly varying envelope of two summed sines,
 * |a₁e^(i(2πf₁t + φ₁)) + a₂e^(i(2πf₂t + φ₂))| = √(a₁² + a₂² + 2a₁a₂cos(2π(f₁ − f₂)t + φ₁ − φ₂)).
 * The sum never exceeds it in size, and touches it once per cycle of the average frequency.
 */
export function beatEnvelope(w1: Sine, w2: Sine, t: number): number {
  const a = Math.abs(w1.amp);
  const b = Math.abs(w2.amp);
  // Negative amplitudes are a half-turn of phase.
  const p1 = w1.phase + (w1.amp < 0 ? Math.PI : 0);
  const p2 = w2.phase + (w2.amp < 0 ? Math.PI : 0);
  const c = Math.cos(2 * Math.PI * (w1.freq - w2.freq) * t + p1 - p2);
  return Math.sqrt(Math.max(0, a * a + b * b + 2 * a * b * c));
}

/** Beats per second heard when two tones are sounded together: |f₁ − f₂|. */
export function beatFrequency(f1: number, f2: number): number {
  return Math.abs(f1 - f2);
}

/**
 * The amplitude of the sum of two sines of the same frequency whose phases differ by Δφ:
 * √(a₁² + a₂² + 2a₁a₂cos Δφ). It is a₁ + a₂ in phase (constructive) and |a₁ − a₂| half a
 * cycle out of phase (destructive).
 */
export function interferenceAmplitude(a1: number, a2: number, deltaPhase: number): number {
  return Math.sqrt(Math.max(0, a1 * a1 + a2 * a2 + 2 * a1 * a2 * Math.cos(deltaPhase)));
}

/** Phase difference reduced to (−π, π]. */
export function wrapPhase(p: number): number {
  const two = 2 * Math.PI;
  let r = ((p % two) + two) % two;
  if (r > Math.PI) r -= two;
  return r;
}

/* Standing waves. */

export interface Travelling {
  /** Amplitude of the wave moving right. */
  right: number;
  /** Amplitude of the wave moving left. */
  left: number;
  /** Wavenumber k = 2π/λ. */
  k: number;
  /** Angular frequency ω. */
  omega: number;
  /** Phase of the left-moving wave relative to the right-moving one. */
  phase: number;
}

/** The right-moving wave A sin(kx − ωt). */
export function rightWave(w: Travelling, x: number, t: number): number {
  return w.right * Math.sin(w.k * x - w.omega * t);
}

/** The left-moving wave B sin(kx + ωt + φ). */
export function leftWave(w: Travelling, x: number, t: number): number {
  return w.left * Math.sin(w.k * x + w.omega * t + w.phase);
}

/** Their sum. */
export function twoWaves(w: Travelling, x: number, t: number): number {
  return rightWave(w, x, t) + leftWave(w, x, t);
}

/**
 * How far the sum swings at position x over a whole period: √(A² + B² − 2AB cos(2kx + φ)).
 * (The sum of A sin(kx − ωt) and B sin(kx + ωt + φ) is a sine in t whose amplitude is this.)
 */
export function standingEnvelope(w: Travelling, x: number): number {
  const a = w.right;
  const b = w.left;
  return Math.sqrt(Math.max(0, a * a + b * b - 2 * a * b * Math.cos(2 * w.k * x + w.phase)));
}

/**
 * Positions in [x0, x1] where the envelope is smallest (nodes, where the two waves always cancel
 * best) and largest (antinodes). They alternate every quarter wavelength, from
 * 2kx + φ = 2πm (nodes) and 2kx + φ = (2m + 1)π (antinodes).
 */
export function nodesAndAntinodes(w: Travelling, x0: number, x1: number): { nodes: number[]; antinodes: number[] } {
  const nodes: number[] = [];
  const antinodes: number[] = [];
  if (!(w.k > 0) || !(x1 > x0)) return { nodes, antinodes };
  const half = Math.PI / w.k; // spacing between successive nodes: half a wavelength
  if ((x1 - x0) / half > 2000) return { nodes, antinodes };
  const start = Math.ceil(((2 * w.k * x0 + w.phase) / (2 * Math.PI)) - 1e-9);
  for (let m = start; ; m++) {
    const x = (2 * Math.PI * m - w.phase) / (2 * w.k);
    if (x > x1 + 1e-9) break;
    if (x >= x0 - 1e-9) nodes.push(x);
  }
  const startA = Math.ceil(((2 * w.k * x0 + w.phase - Math.PI) / (2 * Math.PI)) - 1e-9);
  for (let m = startA; ; m++) {
    const x = ((2 * m + 1) * Math.PI - w.phase) / (2 * w.k);
    if (x > x1 + 1e-9) break;
    if (x >= x0 - 1e-9) antinodes.push(x);
  }
  return { nodes, antinodes };
}

/**
 * Standing wave ratio: largest swing over smallest, (A + B)/|A − B|. It is 1 for a single
 * travelling wave and infinite for a perfect standing wave (A = B, true nodes).
 */
export function standingWaveRatio(a: number, b: number): number {
  const lo = Math.abs(Math.abs(a) - Math.abs(b));
  const hi = Math.abs(a) + Math.abs(b);
  return lo === 0 ? Infinity : hi / lo;
}

/* Tones built from harmonics. */

/** One partial of a tone: its frequency as a multiple of the fundamental, amplitude and decay. */
export interface Partial {
  ratio: number;
  amp: number;
  /** Exponential decay rate per second (0 = sustained). */
  decay: number;
}

export type ToneId = 'sine' | 'flute' | 'clarinet' | 'bowed' | 'plucked' | 'bell';

interface ToneRecipe {
  id: ToneId;
  label: string;
  /** How the recipe is made, for the demo's note. */
  model: string;
  partials: Partial[];
}

/** Harmonic count used by the harmonic recipes. */
const TONE_HARMONICS = 12;

/**
 * An ideal string of length 1 plucked at fraction p from one end, released from rest from a
 * triangle: its n-th mode has amplitude 2 sin(nπp)/(n²π²p(1 − p)), relative to the pluck height.
 * Harmonics with a node at the plucking point (n·p a whole number) are missing.
 */
export function pluckedAmplitude(n: number, p: number): number {
  const q = Math.min(0.999, Math.max(0.001, p));
  return (2 * Math.sin(n * Math.PI * q)) / (n * n * Math.PI * Math.PI * q * (1 - q));
}

/**
 * Idealised tone recipes. These are textbook models, not measurements of real instruments:
 *  - sine: one partial;
 *  - flute: a strong fundamental and quickly weakening harmonics (amplitude 1/n²), close to a sine;
 *  - clarinet: a cylindrical pipe closed at one end favours the odd harmonics (amplitude 1/n);
 *  - bowed string: Helmholtz motion drives the bridge with a sawtooth force, all harmonics 1/n;
 *  - plucked string: the formula above, plucked at a fifth of the length, higher modes dying faster;
 *  - bell: the inharmonic partials of an ideally tuned church bell (hum 0.5, prime 1, minor third
 *    1.2, fifth 1.5, nominal 2). The pitch heard (the strike note) is a virtual one, usually about an
 *    octave below the nominal.
 */
export function toneRecipe(id: ToneId): ToneRecipe {
  const harmonics = (amp: (n: number) => number, decay: (n: number) => number = () => 0): Partial[] =>
    Array.from({ length: TONE_HARMONICS }, (_, i) => ({ ratio: i + 1, amp: amp(i + 1), decay: decay(i + 1) }));
  switch (id) {
    case 'sine':
      return { id, label: 'Pure sine', model: 'One partial: the fundamental alone.', partials: harmonics((n) => (n === 1 ? 1 : 0)) };
    case 'flute':
      return { id, label: 'Flute-like', model: 'Harmonic n has amplitude 1/n², so the tone is nearly a sine.', partials: harmonics((n) => 1 / (n * n)) };
    case 'clarinet':
      return {
        id,
        label: 'Clarinet-like',
        model: 'Odd harmonics only, amplitude 1/n: the spectrum of a square wave, as for a pipe closed at one end.',
        partials: harmonics((n) => (n % 2 === 1 ? 1 / n : 0)),
      };
    case 'bowed':
      return { id, label: 'Bowed string', model: 'Every harmonic at amplitude 1/n: the spectrum of a sawtooth.', partials: harmonics((n) => 1 / n) };
    case 'plucked':
      return {
        id,
        label: 'Plucked string',
        model: 'Plucked at one fifth of its length: amplitude 2 sin(nπ/5)/(n²π²·4/25), so every fifth harmonic is missing; harmonic n dies away at rate 1.5n per second.',
        partials: harmonics((n) => Math.abs(pluckedAmplitude(n, 0.2)), (n) => 1.5 * n),
      };
    case 'bell':
      return {
        id,
        label: 'Bell',
        model: 'Partials at 0.5, 1, 1.2, 1.5, 2, 2.5 and 3 times the prime, the ideal tuning of a church bell; not whole-number multiples.',
        partials: [
          { ratio: 0.5, amp: 0.5, decay: 0.6 },
          { ratio: 1, amp: 0.6, decay: 1 },
          { ratio: 1.2, amp: 0.5, decay: 1.3 },
          { ratio: 1.5, amp: 0.3, decay: 1.6 },
          { ratio: 2, amp: 0.7, decay: 1.8 },
          { ratio: 2.5, amp: 0.25, decay: 2.5 },
          { ratio: 3, amp: 0.2, decay: 3 },
        ],
      };
  }
}

/** A tone's waveform at time t (seconds), with the fundamental at f0 and decay switched on or off. */
export function toneAt(partials: readonly Partial[], f0: number, t: number, withDecay = true): number {
  let s = 0;
  for (const p of partials) {
    if (!p.amp) continue;
    const env = withDecay && p.decay > 0 ? Math.exp(-p.decay * t) : 1;
    s += p.amp * env * Math.sin(2 * Math.PI * p.ratio * f0 * t);
  }
  return s;
}

/**
 * Samples of the tone for playback, normalised so the loudest sample is 0.9. Partials above
 * the Nyquist frequency are left out, since they would alias to wrong pitches.
 */
export function synthesizeTone(partials: readonly Partial[], f0: number, sampleRate: number, seconds: number): Float32Array {
  const n = Math.max(1, Math.min(Math.round(sampleRate * Math.max(0, seconds)), sampleRate * 10));
  const out = new Float32Array(n);
  const usable = partials.filter((p) => p.amp !== 0 && Number.isFinite(p.ratio * f0) && p.ratio * f0 > 0 && p.ratio * f0 < sampleRate / 2);
  if (!usable.length || !(sampleRate > 0)) return out;
  let peak = 0;
  for (let i = 0; i < n; i++) {
    const v = toneAt(usable, f0, i / sampleRate, true);
    out[i] = v;
    if (Math.abs(v) > peak) peak = Math.abs(v);
  }
  if (peak > 0) for (let i = 0; i < n; i++) out[i] = (out[i] / peak) * 0.9;
  return out;
}

/**
 * The fraction of the tone's power in each partial at the start: a² / Σa². A sine has all of it in
 * the fundamental; a sawtooth puts 6/π² ≈ 61% there.
 */
export function powerShares(partials: readonly Partial[]): number[] {
  const total = partials.reduce((s, p) => s + p.amp * p.amp, 0);
  return partials.map((p) => (total > 0 ? (p.amp * p.amp) / total : 0));
}

/**
 * The time–frequency uncertainty principle, measured.
 *
 * For a signal f with energy E = ∫|f|² dt, its spread in time is the standard deviation σₜ of
 * the density |f(t)|²/E and its spread in angular frequency is the standard deviation σ_ω of
 * |F(ω)|²/(2πE). With F(ω) = ∫ f(t) e^(−iωt) dt, every signal has σₜ·σ_ω ≥ 1/2, with equality
 * exactly for Gaussians (times a constant phase and frequency shift).
 *
 * σ_ω is computed in the time domain, by Plancherel: ∫ω²|F|² dω/2π = ∫|f′|² dt and
 * ∫ω|F|² dω/2π = −i∫ f̄ f′ dt. The signal is taken as the piecewise-linear curve through its
 * samples, for which these integrals are exact sums, so drawn pulses with corners are fine.
 */

import { fftInPlace, nextPowerOfTwo } from './fft';

export interface Widths {
  /** Energy ∫|f|² dt. */
  energy: number;
  /** Centre and spread in time. */
  meanT: number;
  sigmaT: number;
  /** Centre and spread in angular frequency. */
  meanW: number;
  sigmaW: number;
  /** σₜ·σ_ω, at least 1/2. */
  product: number;
}

/**
 * Widths of the piecewise-linear signal through samples (re[i] + i·im[i]) at times t0 + i·dt.
 * Returns NaNs if the signal is zero.
 */
export function widths(re: ArrayLike<number>, im: ArrayLike<number> | null, t0: number, dt: number): Widths {
  const n = re.length;
  const imag = (i: number) => (im ? im[i] : 0);
  let energy = 0;
  let m1 = 0;
  let m2 = 0;
  let d2 = 0;
  let wSum = 0;
  for (let i = 0; i + 1 < n; i++) {
    const ar = re[i];
    const ai = imag(i);
    const br = re[i + 1];
    const bi = imag(i + 1);
    // ∫ over the interval of |a + (b − a)s|², s ∈ [0, 1], times dt.
    const e = (dt * (ar * ar + ai * ai + (ar * br + ai * bi) + br * br + bi * bi)) / 3;
    energy += e;
    // First and second moments of |f|²: on each piece, |f|² is a quadratic in s.
    const ta = t0 + i * dt;
    const pa = ar * ar + ai * ai;
    const pb = br * br + bi * bi;
    const pab = ar * br + ai * bi;
    // |f(s)|² = pa(1−s)² + 2·pab·s(1−s) + pb·s², integrated against (ta + s·dt)ᵏ.
    const I0 = (pa + pab + pb) / 3;
    const I1 = pa / 12 + pab / 6 + pb / 4; // ∫ s·|f|² ds
    const I2 = pa / 30 + pab / 10 + pb / 5; // ∫ s²·|f|² ds
    m1 += dt * (ta * I0 + dt * I1);
    m2 += dt * (ta * ta * I0 + 2 * ta * dt * I1 + dt * dt * I2);
    // f′ is constant on the piece: (b − a)/dt.
    const dr = br - ar;
    const di = bi - ai;
    d2 += (dr * dr + di * di) / dt;
    // −i ∫ f̄ f′ dt: f̄ averaged over the piece is conj((a + b)/2), f′·dt = (b − a).
    const mr = (ar + br) / 2;
    const mi = -(ai + bi) / 2;
    // −i·(mr + i·mi)(dr + i·di): real part is (mr·di + mi·dr).
    wSum += mr * di + mi * dr;
  }
  if (!(energy > 0)) return { energy: 0, meanT: NaN, sigmaT: NaN, meanW: NaN, sigmaW: NaN, product: NaN };
  const meanT = m1 / energy;
  const sigmaT = Math.sqrt(Math.max(0, m2 / energy - meanT * meanT));
  const meanW = wSum / energy;
  const sigmaW = Math.sqrt(Math.max(0, d2 / energy - meanW * meanW));
  return { energy, meanT, sigmaT, meanW, sigmaW, product: sigmaT * sigmaW };
}

export type ShapeKind = 'gaussian' | 'exponential' | 'triangle' | 'hann' | 'chirp';

/**
 * Sample a pulse of width parameter w on [−L, L] with `count` points:
 *  gaussian    e^(−t²/2w²)                      product exactly 1/2
 *  exponential e^(−|t|/w)                        product 1/√2
 *  triangle    max(0, 1 − |t|/w)                 product √(3/10)
 *  hann        cos²(πt/2w) on |t| ≤ w            product √(π²/9 − 5/6)
 *  chirp       e^(−t²/2w²) e^(iβt²/2)            product ½√(1 + β²w⁴)
 */
export function samplePulse(kind: ShapeKind, w: number, L: number, count: number, beta = 0) {
  const n = Math.max(3, Math.floor(count));
  const dt = (2 * L) / (n - 1);
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const t = -L + i * dt;
    let r = 0;
    let q = 0;
    switch (kind) {
      case 'gaussian':
        r = Math.exp(-(t * t) / (2 * w * w));
        break;
      case 'exponential':
        r = Math.exp(-Math.abs(t) / w);
        break;
      case 'triangle':
        r = Math.max(0, 1 - Math.abs(t) / w);
        break;
      case 'hann':
        r = Math.abs(t) <= w ? Math.cos((Math.PI * t) / (2 * w)) ** 2 : 0;
        break;
      case 'chirp': {
        const g = Math.exp(-(t * t) / (2 * w * w));
        r = g * Math.cos((beta * t * t) / 2);
        q = g * Math.sin((beta * t * t) / 2);
        break;
      }
    }
    re[i] = r;
    im[i] = q;
  }
  return { re, im, t0: -L, dt };
}

/** The exact σₜ·σ_ω for each shape (independent of w), from the closed forms above. */
export function exactProduct(kind: ShapeKind, beta = 0, w = 1): number {
  switch (kind) {
    case 'gaussian':
      return 0.5;
    case 'exponential':
      return Math.SQRT1_2;
    case 'triangle':
      return Math.sqrt(3 / 10);
    case 'hann':
      return Math.sqrt((Math.PI * Math.PI) / 9 - 5 / 6);
    case 'chirp':
      return 0.5 * Math.sqrt(1 + beta * beta * w ** 4);
  }
}

/**
 * The magnitude of the Fourier transform of the sampled signal at angular frequencies
 * ω_k = 2πk/(N·dt), via a zero-padded FFT, centred (negative frequencies first).
 */
export function magnitudeSpectrum(re: ArrayLike<number>, im: ArrayLike<number> | null, dt: number, padTo = 4096) {
  const n = nextPowerOfTwo(Math.max(re.length, padTo));
  const r = new Float64Array(n);
  const q = new Float64Array(n);
  for (let i = 0; i < re.length; i++) {
    r[i] = re[i];
    q[i] = im ? im[i] : 0;
  }
  fftInPlace(r, q);
  const omegas = new Float64Array(n);
  const mags = new Float64Array(n);
  for (let j = 0; j < n; j++) {
    const k = j - n / 2;
    const idx = (k + n) % n;
    omegas[j] = (2 * Math.PI * k) / (n * dt);
    mags[j] = Math.hypot(r[idx], q[idx]) * dt;
  }
  return { omegas, mags };
}

/* ---------- Windows and the spectrogram ---------- */

export type WindowKind = 'rectangular' | 'hann' | 'gaussian';

/** A window of length n. The Gaussian has σ = n/6, so it is close to zero at the ends. */
export function windowFunction(kind: WindowKind, n: number): Float64Array {
  const w = new Float64Array(Math.max(1, n));
  for (let i = 0; i < w.length; i++) {
    if (kind === 'rectangular') w[i] = 1;
    else if (kind === 'hann') w[i] = n <= 1 ? 1 : 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1));
    else {
      const s = n / 6;
      const d = i - (n - 1) / 2;
      w[i] = Math.exp(-(d * d) / (2 * s * s));
    }
  }
  return w;
}

/** Root-mean-square duration (in samples) and bandwidth (in cycles per sample) of a window, by `widths`. */
export function windowWidths(window: Float64Array): { samples: number; cyclesPerSample: number } {
  // The window is zero outside its length, so add a zero at each end before measuring.
  const padded = new Float64Array(window.length + 2);
  padded.set(window, 1);
  const w = widths(padded, null, -1, 1);
  return { samples: w.sigmaT, cyclesPerSample: w.sigmaW / (2 * Math.PI) };
}

export interface Spectrogram {
  frames: number;
  bins: number;
  /** Magnitudes in decibels, frame-major: value of frame f, bin b at f·bins + b. */
  db: Float32Array;
  /** Hop between frames in seconds and bin spacing in hertz. */
  hopSeconds: number;
  binHz: number;
}

/**
 * Short-time Fourier transform magnitudes: windows of `windowLength` samples every `hop`
 * samples, each zero-padded to at least `fftSize`. Only frequencies up to `maxHz` are kept.
 */
export function spectrogram(
  x: ArrayLike<number>,
  rate: number,
  windowLength: number,
  hop: number,
  kind: WindowKind,
  { fftSize = 512, maxHz = rate / 2 }: { fftSize?: number; maxHz?: number } = {},
): Spectrogram {
  const L = Math.max(2, Math.floor(windowLength));
  const H = Math.max(1, Math.floor(hop));
  const n = nextPowerOfTwo(Math.max(L, fftSize));
  const win = windowFunction(kind, L);
  let wsum = 0;
  for (let i = 0; i < L; i++) wsum += win[i];
  const frames = Math.max(1, Math.floor((x.length - 1) / H) + 1);
  const binHz = rate / n;
  const bins = Math.max(1, Math.min(n / 2, Math.floor(maxHz / binHz)));
  const db = new Float32Array(frames * bins);
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  for (let f = 0; f < frames; f++) {
    re.fill(0);
    im.fill(0);
    // Centre the window on the frame time.
    const centre = f * H;
    for (let i = 0; i < L; i++) {
      const j = centre - Math.floor(L / 2) + i;
      if (j >= 0 && j < x.length) re[i] = x[j] * win[i];
    }
    fftInPlace(re, im);
    for (let b = 0; b < bins; b++) {
      const mag = (2 * Math.hypot(re[b], im[b])) / wsum;
      db[f * bins + b] = 20 * Math.log10(mag + 1e-6);
    }
  }
  return { frames, bins, db, hopSeconds: H / rate, binHz };
}

/** The spectrogram's level in decibels at time t (seconds) and frequency hz, nearest frame and bin. */
export function levelAt(spec: Spectrogram, t: number, hz: number): number {
  const f = Math.max(0, Math.min(spec.frames - 1, Math.round(t / spec.hopSeconds)));
  const b = Math.max(0, Math.min(spec.bins - 1, Math.round(hz / spec.binHz)));
  return spec.db[f * spec.bins + b];
}

/** Total power (linear) of the frame nearest time t, summed over all bins. */
export function framePower(spec: Spectrogram, t: number): number {
  const f = Math.max(0, Math.min(spec.frames - 1, Math.round(t / spec.hopSeconds)));
  let p = 0;
  for (let b = 0; b < spec.bins; b++) p += 10 ** (spec.db[f * spec.bins + b] / 10);
  return p;
}

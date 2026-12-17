/**
 * Images as signals: procedural test images, 2D spectra, frequency masks
 * and the "largest waves first" reconstruction. Images are square,
 * row-major Float64Arrays with values in [0, 1].
 */

import { fft2dInPlace, mirrorIndex, signedFrequency } from './fft';
import { seededRandom } from './random';

/**
 * Sinusoidal stripes: `cycles` across the image, the wave vector at `angle`
 * radians. The frequency is rounded onto the FFT grid, so the spectrum is
 * exactly two bright dots plus the DC term.
 */
export function stripes(n: number, angle: number, cycles: number): Float64Array {
  const kx = Math.round(cycles * Math.cos(angle));
  const ky = Math.round(cycles * Math.sin(angle));
  const out = new Float64Array(n * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) out[y * n + x] = 0.5 + 0.5 * Math.cos((2 * Math.PI * (kx * x + ky * y)) / n);
  }
  return out;
}

export function checkerboard(n: number, squares: number): Float64Array {
  const out = new Float64Array(n * n);
  const size = n / squares;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) out[y * n + x] = (Math.floor(x / size) + Math.floor(y / size)) % 2 ? 0.9 : 0.1;
  }
  return out;
}

const smooth = (e0: number, e1: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/**
 * A small landscape: sky gradient, a sun, two ranges of hills, a house with
 * a tiled roof and windows, a fence and textured grass. It has smooth
 * regions, hard edges and fine periodic detail, so every part of the
 * spectrum has something in it.
 */
export function scene(n: number): Float64Array {
  const out = new Float64Array(n * n);
  const rand = seededRandom(11);
  const grain = Float64Array.from({ length: n * n }, () => rand() - 0.5);
  for (let py = 0; py < n; py++) {
    for (let px = 0; px < n; px++) {
      const x = px / n;
      const y = py / n;
      let v = 0.78 - 0.35 * y; // sky
      const sun = Math.hypot(x - 0.78, y - 0.2);
      v += 0.25 * (1 - smooth(0.07, 0.075, sun)) + 0.06 * Math.exp(-sun * 12);
      const far = 0.55 + 0.06 * Math.sin(x * 9 + 1) + 0.03 * Math.sin(x * 23);
      if (y > far) v = 0.5 + 0.05 * Math.sin(x * 40);
      const near = 0.68 + 0.05 * Math.sin(x * 5 + 2);
      if (y > near) v = 0.32 + 0.12 * grain[py * n + px] + 0.05 * Math.sin(y * 300);
      // house
      if (x > 0.16 && x < 0.46 && y > 0.5 && y < 0.8) {
        v = 0.86;
        const bricks = (Math.floor(y * 64) % 2 === 0 ? Math.floor(x * 32) : Math.floor(x * 32 + 0.5)) % 2;
        v -= bricks * 0.04;
        const inWin = (cx: number) => Math.abs(x - cx) < 0.045 && Math.abs(y - 0.6) < 0.045;
        if (inWin(0.23) || inWin(0.39)) v = Math.abs(x - 0.23) < 0.004 || Math.abs(x - 0.39) < 0.004 || Math.abs(y - 0.6) < 0.004 ? 0.86 : 0.12;
        if (x > 0.28 && x < 0.34 && y > 0.66) v = 0.22;
      }
      // roof
      const roofTop = 0.32;
      if (y <= 0.5 && y > roofTop && Math.abs(x - 0.31) < ((y - roofTop) / 0.18) * 0.19) {
        v = 0.18 + (Math.floor(y * 80) % 2) * 0.08;
      }
      // fence
      if (y > 0.74 && y < 0.86 && x > 0.5 && Math.floor(x * 90) % 3 === 0) v = 0.92;
      if (Math.abs(y - 0.78) < 0.006 && x > 0.5) v = 0.92;
      out[py * n + px] = Math.min(1, Math.max(0, v));
    }
  }
  return out;
}

/** The modified Shepp–Logan head phantom: ten ellipses [intensity, a, b, x₀, y₀, tilt°]. */
export const SHEPP_LOGAN: [number, number, number, number, number, number][] = [
  [1, 0.69, 0.92, 0, 0, 0],
  [-0.8, 0.6624, 0.874, 0, -0.0184, 0],
  [-0.2, 0.11, 0.31, 0.22, 0, -18],
  [-0.2, 0.16, 0.41, -0.22, 0, 18],
  [0.1, 0.21, 0.25, 0, 0.35, 0],
  [0.1, 0.046, 0.046, 0, 0.1, 0],
  [0.1, 0.046, 0.046, 0, -0.1, 0],
  [0.1, 0.046, 0.023, -0.08, -0.605, 0],
  [0.1, 0.023, 0.023, 0, -0.606, 0],
  [0.1, 0.023, 0.046, 0.06, -0.605, 0],
];

export function phantom(n: number): Float64Array {
  const out = new Float64Array(n * n);
  for (let py = 0; py < n; py++) {
    for (let px = 0; px < n; px++) {
      const x = (2 * px) / (n - 1) - 1;
      const y = 1 - (2 * py) / (n - 1);
      let v = 0;
      for (const [A, a, b, x0, y0, deg] of SHEPP_LOGAN) {
        const t = (deg * Math.PI) / 180;
        const dx = x - x0;
        const dy = y - y0;
        const u = dx * Math.cos(t) + dy * Math.sin(t);
        const w = -dx * Math.sin(t) + dy * Math.cos(t);
        if ((u * u) / (a * a) + (w * w) / (b * b) <= 1) v += A;
      }
      out[py * n + px] = Math.min(1, Math.max(0, v));
    }
  }
  return out;
}

export interface ImageSpectrum {
  n: number;
  re: Float64Array;
  im: Float64Array;
}

export function imageSpectrum(pixels: ArrayLike<number>, n: number): ImageSpectrum {
  const re = Float64Array.from(pixels);
  const im = new Float64Array(n * n);
  fft2dInPlace(re, im, n, n, false);
  return { n, re, im };
}

/**
 * Inverse transform of spectrum × mask (mask in natural FFT order). The mask
 * should be symmetric under (u, v) → (−u, −v) for a real result; the real
 * part is returned either way.
 */
export function reconstruct(spec: ImageSpectrum, mask?: ArrayLike<number>): Float64Array {
  const { n } = spec;
  const re = new Float64Array(n * n);
  const im = new Float64Array(n * n);
  for (let i = 0; i < n * n; i++) {
    const m = mask ? mask[i] : 1;
    re[i] = spec.re[i] * m;
    im[i] = spec.im[i] * m;
  }
  fft2dInPlace(re, im, n, n, true);
  return re;
}

/** Index in natural FFT order of the display pixel (dx, dy) in a centred (fftshifted) view. */
export function shiftedToNatural(dx: number, dy: number, n: number): number {
  const half = n / 2;
  return ((dy + half) % n) * n + ((dx + half) % n);
}

/** log(1 + |F|) normalised to [0, 1], laid out centred (DC in the middle). */
export function logMagnitudeCentered(spec: ImageSpectrum): Float64Array {
  const { n } = spec;
  const out = new Float64Array(n * n);
  let max = 0;
  for (let i = 0; i < n * n; i++) {
    const v = Math.log1p(Math.hypot(spec.re[i], spec.im[i]));
    out[i] = v;
    if (v > max) max = v;
  }
  const shifted = new Float64Array(n * n);
  for (let dy = 0; dy < n; dy++) {
    for (let dx = 0; dx < n; dx++) shifted[dy * n + dx] = out[shiftedToNatural(dx, dy, n)] / (max || 1);
  }
  return shifted;
}

/** Index of the mirror frequency (−u, −v) of natural index i. */
export function mirrorIndex2d(i: number, n: number): number {
  const u = i % n;
  const v = Math.floor(i / n);
  return mirrorIndex(v, n) * n + mirrorIndex(u, n);
}

/**
 * Natural-order indices of the spectrum, one per conjugate pair (the lower
 * index stands for both), sorted by magnitude, largest first.
 */
export function wavesByMagnitude(spec: ImageSpectrum): Int32Array {
  const { n } = spec;
  const list: number[] = [];
  for (let i = 0; i < n * n; i++) if (mirrorIndex2d(i, n) >= i) list.push(i);
  const mag = (i: number) => spec.re[i] * spec.re[i] + spec.im[i] * spec.im[i];
  list.sort((a, b) => mag(b) - mag(a));
  return Int32Array.from(list);
}

/** Mask keeping the first `count` waves of `order` (and their mirrors). */
export function topWavesMask(order: Int32Array, count: number, n: number): Float64Array {
  const mask = new Float64Array(n * n);
  for (let k = 0; k < Math.min(count, order.length); k++) {
    const i = order[k];
    mask[i] = 1;
    mask[mirrorIndex2d(i, n)] = 1;
  }
  return mask;
}

export interface PlaneWave {
  /** Signed frequencies (cycles across the image) along x and y. */
  fx: number;
  fy: number;
  /** Amplitude and phase of the real wave A cos(2π(fx·x + fy·y)/n + φ). */
  amplitude: number;
  phase: number;
}

/** The real plane wave contributed by natural index i together with its mirror. */
export function planeWave(spec: ImageSpectrum, i: number): PlaneWave {
  const { n } = spec;
  const u = i % n;
  const v = Math.floor(i / n);
  const selfMirror = mirrorIndex2d(i, n) === i;
  const mag = Math.hypot(spec.re[i], spec.im[i]) / (n * n);
  return {
    fx: signedFrequency(u, n),
    fy: signedFrequency(v, n),
    amplitude: selfMirror ? mag : 2 * mag,
    phase: Math.atan2(spec.im[i], spec.re[i]),
  };
}

/** Write wave(x, y) into `out` (adding when `add`). */
export function renderPlaneWave(w: PlaneWave, n: number, out: Float64Array, add = false): void {
  const cx = (2 * Math.PI * w.fx) / n;
  const cy = (2 * Math.PI * w.fy) / n;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const v = w.amplitude * Math.cos(cx * x + cy * y + w.phase);
      out[y * n + x] = add ? out[y * n + x] + v : v;
    }
  }
}

/** Fraction of the image's energy (Σ|F|², Parseval) carried by the masked frequencies. */
export function energyFraction(spec: ImageSpectrum, mask: ArrayLike<number>): number {
  let kept = 0;
  let total = 0;
  for (let i = 0; i < spec.re.length; i++) {
    const e = spec.re[i] * spec.re[i] + spec.im[i] * spec.im[i];
    total += e;
    kept += e * mask[i] * mask[i];
  }
  return total ? kept / total : 1;
}

/**
 * A second test image of plain shapes: a disc, a ring, a triangle, bars and a letter-like
 * block. Its outlines are strong and its texture weak, the opposite of `scene`, so swapping the
 * two images' phases shows clearly which carries the structure.
 */
export function shapes(n: number): Float64Array {
  const out = new Float64Array(n * n);
  for (let py = 0; py < n; py++) {
    for (let px = 0; px < n; px++) {
      const x = px / n;
      const y = py / n;
      let v = 0.15;
      if (Math.hypot(x - 0.3, y - 0.3) < 0.17) v = 0.9;
      const r = Math.hypot(x - 0.72, y - 0.68);
      if (r > 0.12 && r < 0.2) v = 0.75;
      // triangle with apex at (0.72, 0.08) and base on y = 0.42
      if (y > 0.08 && y < 0.42 && Math.abs(x - 0.72) < ((y - 0.08) / 0.34) * 0.2) v = 0.6;
      // three bars
      if (y > 0.6 && y < 0.92 && x > 0.08 && x < 0.44 && Math.floor((x - 0.08) / 0.06) % 2 === 0) v = 0.95;
      out[py * n + px] = v;
    }
  }
  return out;
}

/** Pearson correlation of two images: 1 for the same picture up to brightness and contrast. */
export function correlation(a: ArrayLike<number>, b: ArrayLike<number>): number {
  const n = Math.min(a.length, b.length);
  if (n === 0) return 0;
  let ma = 0;
  let mb = 0;
  for (let i = 0; i < n; i++) {
    ma += a[i];
    mb += b[i];
  }
  ma /= n;
  mb /= n;
  let sab = 0;
  let saa = 0;
  let sbb = 0;
  for (let i = 0; i < n; i++) {
    const da = a[i] - ma;
    const db = b[i] - mb;
    sab += da * db;
    saa += da * da;
    sbb += db * db;
  }
  return saa > 0 && sbb > 0 ? sab / Math.sqrt(saa * sbb) : 0;
}

/**
 * Combine the magnitude of one spectrum with the phase of another and transform back:
 * |F_mag| e^(i arg F_phase). Pass null for `mag` to keep the phase alone (unit magnitude),
 * or null for `phase` to keep the magnitude alone (zero phase).
 */
export function hybrid(mag: ImageSpectrum | null, phase: ImageSpectrum | null, n: number): Float64Array {
  const re = new Float64Array(n * n);
  const im = new Float64Array(n * n);
  for (let i = 0; i < n * n; i++) {
    const m = mag ? Math.hypot(mag.re[i], mag.im[i]) : 1;
    if (phase) {
      const a = Math.atan2(phase.im[i], phase.re[i]);
      re[i] = m * Math.cos(a);
      im[i] = m * Math.sin(a);
    } else {
      re[i] = m;
    }
  }
  fft2dInPlace(re, im, n, n, true);
  return re;
}

/** Rescale an image linearly so its values fill [0, 1] (a flat image becomes 0.5). */
export function stretch(values: ArrayLike<number>): Float64Array {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < values.length; i++) {
    if (values[i] < lo) lo = values[i];
    if (values[i] > hi) hi = values[i];
  }
  const span = hi - lo;
  return Float64Array.from(values, (v) => (span > 1e-12 && Number.isFinite(span) ? (v - lo) / span : 0.5));
}

/**
 * Stripes of interference added to an image, as a faulty camera or scanner adds them:
 * amplitude · cos(2π(kx·x + ky·y)/n). The spectrum gains two bright spikes at ±(kx, ky).
 */
export function addInterference(img: ArrayLike<number>, n: number, amplitude: number, kx: number, ky: number): Float64Array {
  const out = new Float64Array(n * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) out[y * n + x] = img[y * n + x] + amplitude * Math.cos((2 * Math.PI * (kx * x + ky * y)) / n);
  }
  return out;
}

/**
 * A mask in natural FFT order from a disc in the centred view: keep frequencies within
 * `radius` (low-pass), or outside it (high-pass). The DC term is always kept by a high-pass
 * so the picture keeps its average brightness.
 */
export function radialMask(n: number, radius: number, kind: 'low' | 'high'): Float64Array {
  const mask = new Float64Array(n * n);
  for (let v = 0; v < n; v++) {
    for (let u = 0; u < n; u++) {
      const r = Math.hypot(signedFrequency(u, n), signedFrequency(v, n));
      mask[v * n + u] = kind === 'low' ? (r <= radius ? 1 : 0) : r > radius || r === 0 ? 1 : 0;
    }
  }
  return mask;
}

/**
 * Isolated spikes in a spectrum: frequencies (natural order) whose magnitude is more than
 * `factor` times the median magnitude at the same distance from the centre, ignoring the
 * lowest `skipRadius` frequencies where every image is bright. Used to find periodic noise.
 * Returned strongest first.
 */
export function findSpikes(spec: ImageSpectrum, factor = 20, skipRadius = 4): number[] {
  const { n } = spec;
  const byRing = new Map<number, number[]>();
  const mag = new Float64Array(n * n);
  for (let i = 0; i < n * n; i++) {
    mag[i] = Math.hypot(spec.re[i], spec.im[i]);
    const r = Math.round(Math.hypot(signedFrequency(i % n, n), signedFrequency(Math.floor(i / n), n)));
    const ring = byRing.get(r);
    if (ring) ring.push(mag[i]);
    else byRing.set(r, [mag[i]]);
  }
  const median = new Map<number, number>();
  byRing.forEach((list, r) => {
    const sorted = [...list].sort((a, b) => a - b);
    median.set(r, sorted[Math.floor(sorted.length / 2)]);
  });
  const out: number[] = [];
  for (let i = 0; i < n * n; i++) {
    const r = Math.round(Math.hypot(signedFrequency(i % n, n), signedFrequency(Math.floor(i / n), n)));
    if (r <= skipRadius) continue;
    if (mag[i] > factor * (median.get(r) ?? Infinity)) out.push(i);
  }
  return out.sort((a, b) => mag[b] - mag[a]);
}

import { SUN_SECONDS } from './constants';
import { decodeInt16 } from './decode';

/** Gravitational waves: what they do to rings of masses and to detectors, and how to find one in noise. */

/** Displacement of a free mass at (x, y) as a wave travelling along z passes; h₊ and h× are the strain. */
export const ringMove = (x: number, y: number, plus: number, cross: number): [number, number] => [x + (plus * x + cross * y) / 2, y + (cross * x - plus * y) / 2];

/** Response of an L-shaped detector (arms along x and y, z up) to a source at angle θ from the zenith and φ from the x arm, polarisation angle ψ. */
export function antenna(theta: number, phi: number, psi: number): { plus: number; cross: number } {
  const a = 0.5 * (1 + Math.cos(theta) ** 2) * Math.cos(2 * phi);
  const b = Math.cos(theta) * Math.sin(2 * phi);
  return { plus: a * Math.cos(2 * psi) - b * Math.sin(2 * psi), cross: a * Math.sin(2 * psi) + b * Math.cos(2 * psi) };
}
/** Overall sensitivity to a direction: √(F₊² + F×²), the same for every ψ. */
export const reachOf = (theta: number, phi: number) => {
  const f = antenna(theta, phi, 0);
  return Math.hypot(f.plus, f.cross);
};

export interface Body {
  m: number;
  x: number;
  y: number;
}
/**
 * The wave seen from direction φ in the plane where the bodies move: ½·d²/dt² of Σ m (x·e_φ)², the
 * quadrupole formula with overall constants dropped. Needs the bodies at three times a step apart.
 */
export function quadrupoleWave(before: readonly Body[], now: readonly Body[], after: readonly Body[], dt: number, phi: number): number {
  const c = Math.cos(phi);
  const s = Math.sin(phi);
  const q = (bs: readonly Body[]) => bs.reduce((t, b) => t + b.m * (b.y * c - b.x * s) ** 2, 0);
  return (q(after) - 2 * q(now) + q(before)) / (2 * dt * dt);
}

/** In-place radix-2 FFT, forward sign e^{−2πi}; `inverse` also divides by n. */
export function fft(re: Float64Array, im: Float64Array, inverse = false): void {
  const n = re.length;
  if (n & (n - 1)) throw new Error('The length must be a power of two.');
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const a = ((inverse ? 2 : -2) * Math.PI) / len;
    const half = len >> 1;
    const cos = new Float64Array(half);
    const sin = new Float64Array(half);
    for (let k = 0; k < half; k++) {
      cos[k] = Math.cos(a * k);
      sin[k] = Math.sin(a * k);
    }
    for (let i = 0; i < n; i += len) {
      for (let k = 0; k < half; k++) {
        const p = i + k;
        const q = p + half;
        const xr = re[q] * cos[k] - im[q] * sin[k];
        const xi = re[q] * sin[k] + im[q] * cos[k];
        re[q] = re[p] - xr;
        im[q] = im[p] - xi;
        re[p] += xr;
        im[p] += xi;
      }
    }
  }
  if (inverse) {
    for (let i = 0; i < n; i++) {
      re[i] /= n;
      im[i] /= n;
    }
  }
}

/** Chirp mass, the combination that sets how fast the pitch rises. */
export const chirpMass = (m1: number, m2: number) => (m1 * m2) ** 0.6 / (m1 + m2) ** 0.2;
/** Seconds left before merger when the wave's frequency is f, to leading order (masses in Suns). */
export const timeLeft = (f: number, mc: number) => (5 / 256) * (Math.PI * f) ** (-8 / 3) * (mc * SUN_SECONDS) ** (-5 / 3);
/** Innermost-orbit wave frequency for total mass M in Suns. */
export const iscoFrequency = (M: number) => 1 / (6 ** 1.5 * Math.PI * M * SUN_SECONDS);

/**
 * Inspiral, merger and ringdown of two black holes without spin, in the frequency domain: the
 * phenomenological model of P. Ajith et al., Phys. Rev. D 77, 104017 (2008), arXiv:0710.2335, with
 * the coefficients used in the LIGO Algorithm Library (LALSimIMRPhenom.c). Masses in Suns as
 * measured at the detector (so already stretched by the redshift); distance in megaparsecs.
 */
export function mergerSpectrum(m1: number, m2: number, distance: number, frequencies: ArrayLike<number>): { re: Float64Array; im: Float64Array; merge: number; ring: number; cut: number } {
  const M = m1 + m2;
  const eta = (m1 * m2) / (M * M);
  const piM = Math.PI * M * SUN_SECONDS;
  const q = (a: number, b: number, c: number) => a * eta * eta + b * eta + c;
  const merge = q(0.66389, -0.10321, 0.10979) / piM;
  const ring = q(1.3278, -0.20642, 0.21957) / piM;
  const width = q(1.1383, -0.177, 0.046834) / piM;
  const cut = q(1.7086, -0.26592, 0.28236) / piM;
  const p0 = q(-0.15829, 0.087016, -0.033382) / (eta * piM ** (5 / 3));
  const p2 = q(32.967, -19, 2.1345) / (eta * piM);
  const p3 = q(-308.49, 182.11, -21.727) / (eta * piM ** (2 / 3));
  const p4 = q(1152.5, -714.77, 99.692) / (eta * Math.cbrt(piM));
  const p6 = (q(1205.7, -842.33, 180.46) * Math.cbrt(piM)) / eta;
  const seconds = (distance * 3.0856775814913673e22) / 299_792_458;
  const amp0 = (((SUN_SECONDS * M) ** (5 / 6) * merge ** (-7 / 6)) / Math.PI ** (2 / 3)) * Math.sqrt((5 * eta) / 24) / seconds;
  const n = frequencies.length;
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const f = frequencies[i];
    if (!(f > 0) || f > cut) continue;
    const u = f / merge;
    const a =
      f <= merge ? amp0 * u ** (-7 / 6) : f <= ring ? amp0 * u ** (-2 / 3) : (amp0 * (Math.PI / 2) * (ring / merge) ** (-2 / 3) * width * width) / (2 * Math.PI * ((f - ring) ** 2 + (width * width) / 4));
    const c = Math.cbrt(f);
    const psi = (p0 * c) / (f * f) + p2 / f + (p3 * c) / f + p4 / c + p6 * c;
    re[i] = a * Math.cos(psi);
    // With the transform e^{−2πift} a rising chirp needs this sign (ψ falls with f from a large negative value).
    im[i] = a * Math.sin(psi);
  }
  return { re, im, merge, ring, cut };
}

export interface Detector {
  name: string;
  /** Whitened strain. */
  data: Float64Array;
  /** Noise amplitude spectrum on the FFT's frequency grid (length n/2 + 1), strain per √Hz. */
  asd: Float64Array;
}
export function loadDetector(name: string, strain: string, spectrum: string, scale: number): Detector {
  const data = Float64Array.from(decodeInt16(strain), (v) => v / scale);
  const raw = decodeInt16(spectrum);
  const n = data.length / 2 + 1;
  // Outside the band the data hold nothing, so give those frequencies no weight.
  const asd = Float64Array.from({ length: n }, (_, i) => (i < raw.length && i >= 40 ? 10 ** (raw[i] / 1000) : Infinity));
  return { name, data, asd };
}

export interface Match {
  /** Template as the detector would record it, whitened, at its best time, phase and loudness. */
  template: Float64Array;
  /** Signal-to-noise ratio at the best time. */
  snr: number;
  /** Sample of the peak, and SNR against time. */
  peak: number;
  series: Float64Array;
  /** Loudness relative to a face-on, overhead source at the template's distance. */
  amplitude: number;
}
/**
 * Slide a waveform along the data and measure the agreement at every moment: the matched filter.
 * `between` limits the search to a range of samples.
 */
export function matchedFilter(d: Detector, m1: number, m2: number, distance: number, rate: number, between: readonly [number, number]): Match {
  const n = d.data.length;
  const f = Float64Array.from({ length: n / 2 + 1 }, (_, i) => (i * rate) / n);
  const h = mergerSpectrum(m1, m2, distance, f);
  // The whitened template has unit-variance noise per sample when multiplied by √(2/rate)/ASD.
  const wr = new Float64Array(n);
  const wi = new Float64Array(n);
  let power = 0;
  const k = Math.sqrt(2 / rate) * rate;
  for (let i = 1; i < n / 2; i++) {
    const g = k / d.asd[i];
    wr[i] = h.re[i] * g;
    wi[i] = h.im[i] * g;
    power += 2 * (wr[i] ** 2 + wi[i] ** 2);
  }
  const sigma = Math.sqrt(power / n);
  const xr = Float64Array.from(d.data);
  const xi = new Float64Array(n);
  fft(xr, xi);
  const zr = new Float64Array(n);
  const zi = new Float64Array(n);
  for (let i = 1; i < n / 2; i++) {
    zr[i] = 2 * (xr[i] * wr[i] + xi[i] * wi[i]);
    zi[i] = 2 * (xi[i] * wr[i] - xr[i] * wi[i]);
  }
  fft(zr, zi, true);
  const series = new Float64Array(n);
  let peak = between[0];
  for (let i = 0; i < n; i++) {
    series[i] = Math.hypot(zr[i], zi[i]) / sigma;
    if (i >= between[0] && i < between[1] && series[i] > series[peak]) peak = i;
  }
  // Rebuild the template at the best time and phase.
  const phase = Math.atan2(zi[peak], zr[peak]);
  const amplitude = series[peak] / sigma;
  const tr = new Float64Array(n);
  const ti = new Float64Array(n);
  for (let i = 1; i < n / 2; i++) {
    const a = phase - (2 * Math.PI * i * peak) / n;
    const c = Math.cos(a) * 2 * amplitude;
    const s = Math.sin(a) * 2 * amplitude;
    tr[i] = wr[i] * c - wi[i] * s;
    ti[i] = wr[i] * s + wi[i] * c;
  }
  fft(tr, ti, true);
  return { template: tr, snr: series[peak], peak, series, amplitude };
}
/** How well a template explains the data: the fraction of its own shape it shares, from the residual. */
export function residualPower(d: Detector, t: Float64Array, from: number, to: number): { data: number; residual: number } {
  let a = 0;
  let b = 0;
  for (let i = from; i < to; i++) {
    a += d.data[i] ** 2;
    b += (d.data[i] - t[i]) ** 2;
  }
  return { data: a / (to - from), residual: b / (to - from) };
}

/** Second time derivatives of the quadrupole Σ m x_i x_j of a set of bodies: [xx, xy, yy]. */
export type Shake = readonly [number, number, number];
export function quadrupole(bodies: readonly Body[]): Shake {
  let [a, b, c] = [0, 0, 0];
  for (const q of bodies) {
    a += q.m * q.x * q.x;
    b += q.m * q.x * q.y;
    c += q.m * q.y * q.y;
  }
  return [a, b, c];
}
/** Wave sent in direction φ within the plane, from the second derivatives: the part across the line of sight that lies in the plane, less the part at right angles to the plane. */
export const waveTowards = ([xx, xy, yy]: Shake, phi: number) => {
  const c = Math.cos(phi);
  const s = Math.sin(phi);
  return (yy * c * c - 2 * xy * s * c + xx * s * s) / 2;
};

/** Smallest strain that light of `watts` in the arms can show in one sample of `seconds`: counting photons, for arms of 4 km and light of 1064 nm. */
export const photonNoise = (watts: number, seconds: number) => 1064e-9 / (4 * Math.PI * 4000 * Math.sqrt((watts * seconds) / 1.867e-19));
/** Difference in arrival time (seconds) at two detectors a distance `apart` (metres), for a source at angle `a` from the line through them. */
export const arrivalGap = (apart: number, a: number) => (apart * Math.cos(a)) / 299_792_458;
/** Distance between the LIGO detectors at Hanford and Livingston through the Earth. */
export const HANFORD_LIVINGSTON = 3.002e6;

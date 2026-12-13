/**
 * The vibrating string and the square plate.
 *
 * A string of length 1 and wave speed 1, fixed at both ends, obeys u_tt = u_xx. Its modes are
 * sin(nπx) cos(nπt): mode n vibrates n times as fast as mode 1, so the string's pitches form the
 * harmonic series. A pluck at position a to height 1 is a triangle, whose sine coefficients are
 *
 *   bₙ = 2 sin(nπa) / (n²π² a(1 − a)),
 *
 * so plucking at a node of mode n (a = 1/2 for every even n) leaves that mode out. A blow from a
 * narrow hammer instead gives the string a velocity, with coefficients falling only as 1/n, so a
 * struck string is brighter than a plucked one.
 *
 * The plate patterns use the classic approximation of Chladni figures on a square plate:
 * cos(nπx)cos(mπy) ± cos(mπx)cos(nπy). These are exact modes of a square with sliding (not
 * free) edges, and reproduce the look of the figures Chladni published in 1787; the true free
 * plate modes, first computed by Ritz in 1909, differ in detail.
 */

import { seededRandom } from './random';

export type Excitation = 'pluck' | 'strike';

/**
 * Mode amplitudes 1…count for a pluck (triangle of height 1 at a) or a strike (unit velocity over
 * a hammer of width w centred at a). For a strike, the amplitude is that of the displacement
 * sin(nπx) sin(nπt), which is the velocity coefficient divided by nπ.
 */
export function stringCoefficients(kind: Excitation, a: number, count: number, hammer = 0.04): Float64Array {
  const pos = Math.min(0.99, Math.max(0.01, a));
  const out = new Float64Array(count + 1);
  for (let n = 1; n <= count; n++) {
    if (kind === 'pluck') {
      out[n] = (2 * Math.sin(n * Math.PI * pos)) / (n * n * Math.PI * Math.PI * pos * (1 - pos));
    } else {
      // velocity coefficient 2∫v sin(nπx) dx with v = 1 on [a − w/2, a + w/2]
      const c = (4 / (n * Math.PI)) * Math.sin(n * Math.PI * pos) * Math.sin((n * Math.PI * hammer) / 2);
      out[n] = c / (n * Math.PI);
    }
  }
  return out;
}

/** The pluck itself: a triangle of height 1 at a. */
export function pluckShape(a: number, x: number): number {
  const pos = Math.min(0.99, Math.max(0.01, a));
  if (x <= 0 || x >= 1) return 0;
  return x < pos ? x / pos : (1 - x) / (1 - pos);
}

/**
 * The string's displacement at x and time t, from the first `upTo` modes. Plucked strings move
 * as cos(nπt), struck ones as sin(nπt); `damping` makes mode n lose e^(−damping·n·t).
 */
export function stringAt(coeffs: Float64Array, kind: Excitation, x: number, t: number, upTo = Infinity, damping = 0): number {
  let u = 0;
  for (let n = 1; n < coeffs.length && n <= upTo; n++) {
    const phase = n * Math.PI * t;
    u += coeffs[n] * Math.sin(n * Math.PI * x) * (kind === 'pluck' ? Math.cos(phase) : Math.sin(phase)) * Math.exp(-damping * n * t);
  }
  return u;
}

/**
 * d'Alembert's solution for the pluck: half the shape travels each way, reflecting upside down at
 * the fixed ends. f is extended to be odd about 0 and periodic with period 2.
 */
export function dAlembert(a: number, x: number, t: number): number {
  const odd = (s: number) => {
    const p = ((s % 2) + 2) % 2; // in [0, 2)
    return p <= 1 ? pluckShape(a, p) : -pluckShape(a, 2 - p);
  };
  return 0.5 * (odd(x - t) + odd(x + t));
}

/**
 * A second of the string's sound: the force on the bridge is proportional to the string's slope
 * there, so mode n sounds with amplitude n·bₙ, at n times the fundamental. Higher modes fade
 * faster (by e^(−decay·n·t)). Peak-normalised to ±0.8.
 */
export function stringSound(coeffs: Float64Array, f0: number, seconds: number, sampleRate: number, decay = 1.2): Float32Array {
  const length = Math.max(1, Math.round(seconds * sampleRate));
  const out = new Float32Array(length);
  const nyquist = sampleRate / 2;
  for (let n = 1; n < coeffs.length; n++) {
    const f = n * f0;
    if (f >= nyquist * 0.95) break;
    const amp = n * coeffs[n];
    if (Math.abs(amp) < 1e-6) continue;
    const w = (2 * Math.PI * f) / sampleRate;
    const d = decay * (0.6 + 0.4 * n);
    for (let i = 0; i < length; i++) out[i] += amp * Math.sin(w * i) * Math.exp((-d * i) / sampleRate);
  }
  return normalizePeak(out, 0.8);
}

export function normalizePeak(x: Float32Array, peak: number): Float32Array {
  let max = 0;
  for (let i = 0; i < x.length; i++) max = Math.max(max, Math.abs(x[i]));
  if (max > 0) for (let i = 0; i < x.length; i++) x[i] = (x[i] / max) * peak;
  return x;
}

/* ------------------------------------------------------------------------------------------ */
/* Chladni figures                                                                              */
/* ------------------------------------------------------------------------------------------ */

/** The approximate plate mode cos(nπx)cos(mπy) + sign·cos(mπx)cos(nπy) on the unit square. */
export function chladni(n: number, m: number, sign: 1 | -1, x: number, y: number): number {
  return Math.cos(n * Math.PI * x) * Math.cos(m * Math.PI * y) + sign * Math.cos(m * Math.PI * x) * Math.cos(n * Math.PI * y);
}

/**
 * Relative pitch of the approximate mode: for these shapes the plate equation's eigenvalue is
 * π⁴(n² + m²)², so the frequency is proportional to n² + m².
 */
export function chladniPitch(n: number, m: number): number {
  return n * n + m * m;
}

/** The pattern sampled on a size × size grid (row-major, y down). */
export function chladniGrid(n: number, m: number, sign: 1 | -1, size: number): Float64Array {
  const out = new Float64Array(size * size);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) out[j * size + i] = chladni(n, m, sign, (i + 0.5) / size, (j + 0.5) / size);
  }
  return out;
}

/** Sand on the plate: particle positions in the unit square, x and y interleaved. */
export function scatterSand(count: number, seed = 5): Float64Array {
  const rand = seededRandom(seed);
  return Float64Array.from({ length: 2 * count }, () => rand());
}

/**
 * One shake of the plate. Each grain jumps a random distance proportional to how hard the plate
 * moves under it, |u|, so grains on a nodal line (u = 0) stay put while the rest bounce until
 * they land on one. Modifies `sand` in place.
 */
export function shakeSand(sand: Float64Array, n: number, m: number, sign: 1 | -1, random: () => number, strength = 0.02): void {
  for (let k = 0; k < sand.length; k += 2) {
    const amp = Math.abs(chladni(n, m, sign, sand[k], sand[k + 1])) / 2;
    const step = strength * amp;
    const angle = 2 * Math.PI * random();
    sand[k] = reflect(sand[k] + step * Math.cos(angle));
    sand[k + 1] = reflect(sand[k + 1] + step * Math.sin(angle));
  }
}

const reflect = (v: number) => (v < 0 ? -v : v > 1 ? 2 - v : v);

/** Mean |u|/2 under the grains: near 0 once the sand has found the nodal lines. */
export function sandRestlessness(sand: Float64Array, n: number, m: number, sign: 1 | -1): number {
  let s = 0;
  for (let k = 0; k < sand.length; k += 2) s += Math.abs(chladni(n, m, sign, sand[k], sand[k + 1])) / 2;
  return sand.length ? s / (sand.length / 2) : 0;
}

/** A struck sound: sine partials, each fading at its own rate (per second), peak-normalised to ±0.8. */
export function decayingPartials(
  partials: readonly { freq: number; amp: number; decay: number }[],
  seconds: number,
  sampleRate: number,
): Float32Array {
  const length = Math.max(1, Math.round(seconds * sampleRate));
  const out = new Float32Array(length);
  for (const p of partials) {
    if (!(p.freq > 0 && p.freq < sampleRate * 0.45) || !Number.isFinite(p.amp) || p.amp === 0) continue;
    const w = (2 * Math.PI * p.freq) / sampleRate;
    const d = Math.max(0, p.decay) / sampleRate;
    for (let i = 0; i < length; i++) out[i] += p.amp * Math.sin(w * i) * Math.exp(-d * i);
  }
  return normalizePeak(out, 0.8);
}

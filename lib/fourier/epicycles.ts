/**
 * Drawing with circles. A closed curve, read as complex numbers z_j = x_j + i·y_j, is resampled
 * at N points equally spaced along its length; its discrete Fourier transform
 *   c_k = (1/N) Σ_j z_j e^(−2πijk/N)
 * gives one rotating circle per frequency k (radius |c_k|, starting angle arg c_k, turning k times
 * per lap), and z(t) = Σ c_k e^(2πikt) passes through every sample at t = j/N.
 *
 * Frequencies are taken symmetric, k = −N/2 … N/2 − 1, so the circles are the smoothest ones that
 * fit the samples. Dropping circles leaves an error whose mean square is exactly the sum of
 * |c_k|² over the dropped ones (Parseval's identity for the DFT).
 */
import type { Complex } from './types';

export type Pt = [number, number];

/** A cap on raw input points; longer strokes are thinned first so a huge drawing stays fast. */
export const MAX_INPUT_POINTS = 4000;
/** The most samples (and circles) the demos use. */
const MAX_SAMPLES = 512;

/** Keep every k-th point so at most `cap` remain (always keeping the last). Drops non-finite points. */
export function thinPoints(points: readonly Pt[], cap = MAX_INPUT_POINTS): Pt[] {
  const finite = points.filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]));
  if (finite.length <= cap) return finite.slice();
  const step = finite.length / cap;
  const out: Pt[] = [];
  for (let i = 0; i < cap - 1; i++) out.push(finite[Math.floor(i * step)]);
  out.push(finite[finite.length - 1]);
  return out;
}

/** Total length of the closed polygon through the points (including the closing segment). */
export function closedLength(points: readonly Pt[]): number {
  let s = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    s += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return s;
}

/**
 * Resample the closed polygon at n points equally spaced by arc length, starting at the first
 * point. Empty input gives []; a single point, or points all in one place, give n copies of it.
 */
export function resampleClosed(points: readonly Pt[], n: number): Pt[] {
  const pts = thinPoints(points);
  const count = Math.max(0, Math.min(MAX_SAMPLES, Math.floor(n)));
  if (pts.length === 0 || count === 0) return [];
  const total = closedLength(pts);
  if (pts.length === 1 || !(total > 1e-12)) return Array.from({ length: count }, () => [pts[0][0], pts[0][1]] as Pt);
  const out: Pt[] = [];
  const step = total / count;
  let seg = 0;
  let segStart = 0; // arc length at the start of segment seg
  for (let j = 0; j < count; j++) {
    const target = j * step;
    for (;;) {
      const a = pts[seg];
      const b = pts[(seg + 1) % pts.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (target <= segStart + len || seg === pts.length - 1) {
        const t = len > 0 ? Math.min(1, Math.max(0, (target - segStart) / len)) : 0;
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        break;
      }
      segStart += len;
      seg++;
    }
  }
  return out;
}

/** The DFT of the points as complex numbers, divided by N, at frequencies k = 0 … N − 1. O(N²). */
export function dftPoints(points: readonly Pt[]): Complex[] {
  const n = points.length;
  const out: Complex[] = [];
  for (let k = 0; k < n; k++) {
    let re = 0;
    let im = 0;
    for (let j = 0; j < n; j++) {
      const ang = (-2 * Math.PI * j * k) / n;
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      re += points[j][0] * c - points[j][1] * s;
      im += points[j][0] * s + points[j][1] * c;
    }
    out.push({ re: re / n, im: im / n });
  }
  return out;
}

/** One circle of the chain. */
interface Epicycle {
  /** Turns per lap; negative means clockwise. */
  freq: number;
  radius: number;
  /** Starting angle, radians. */
  phase: number;
  coef: Complex;
}

/** Signed frequency for DFT index k of n: 0, 1, …, ⌈n/2⌉ − 1, then −⌊n/2⌋, …, −1. */
export function signedFreq(k: number, n: number): number {
  return k < Math.ceil(n / 2) ? k : k - n;
}

/**
 * The circles for a set of samples, largest first. The fixed centre (frequency 0) always comes
 * first, since it does not turn: it is the curve's centre of mass.
 */
export function epicycles(points: readonly Pt[]): Epicycle[] {
  const coefs = dftPoints(points);
  const n = coefs.length;
  const list = coefs.map((c, k) => ({ freq: signedFreq(k, n), radius: Math.hypot(c.re, c.im), phase: Math.atan2(c.im, c.re), coef: c }));
  const centre = list.filter((e) => e.freq === 0);
  const rest = list.filter((e) => e.freq !== 0).sort((a, b) => b.radius - a.radius || Math.abs(a.freq) - Math.abs(b.freq) || b.freq - a.freq);
  return [...centre, ...rest];
}

/** The same circles ordered by |frequency| instead of size (centre, ±1, ±2, …). */
export function byFrequency(cycles: readonly Epicycle[]): Epicycle[] {
  return cycles.slice().sort((a, b) => Math.abs(a.freq) - Math.abs(b.freq) || b.freq - a.freq);
}

/**
 * The chain of circle centres at time t ∈ [0, 1) using the first `count` circles: joint[0] is the
 * origin, joint[i + 1] = joint[i] + c e^(2πi·freq·t). The last joint is the pen.
 */
export function chainAt(cycles: readonly Epicycle[], count: number, t: number): Pt[] {
  const m = Math.max(0, Math.min(cycles.length, Math.floor(count)));
  const joints: Pt[] = [[0, 0]];
  let x = 0;
  let y = 0;
  for (let i = 0; i < m; i++) {
    const e = cycles[i];
    const ang = e.phase + 2 * Math.PI * e.freq * t;
    x += e.radius * Math.cos(ang);
    y += e.radius * Math.sin(ang);
    joints.push([x, y]);
  }
  return joints;
}

/** The pen position: Σ over the first `count` circles of c e^(2πi·freq·t). */
export function penAt(cycles: readonly Epicycle[], count: number, t: number): Pt {
  const m = Math.max(0, Math.min(cycles.length, Math.floor(count)));
  let x = 0;
  let y = 0;
  for (let i = 0; i < m; i++) {
    const e = cycles[i];
    const ang = e.phase + 2 * Math.PI * e.freq * t;
    x += e.radius * Math.cos(ang);
    y += e.radius * Math.sin(ang);
  }
  return [x, y];
}

/** The whole traced curve with `count` circles, at `samples` times round one lap (closed). */
export function traceCurve(cycles: readonly Epicycle[], count: number, samples: number): Pt[] {
  const n = Math.max(2, Math.min(4000, Math.floor(samples)));
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) out.push(penAt(cycles, count, i / n));
  return out;
}

/** RMS distance between the samples and the curve traced by the first `count` circles, at t = j/N. */
export function rmsDistance(points: readonly Pt[], cycles: readonly Epicycle[], count: number): number {
  const n = points.length;
  if (!n) return 0;
  let s = 0;
  for (let j = 0; j < n; j++) {
    const [x, y] = penAt(cycles, count, j / n);
    s += (x - points[j][0]) ** 2 + (y - points[j][1]) ** 2;
  }
  return Math.sqrt(s / n);
}

/**
 * The same error for every count 0 … N at once, from Parseval: the mean square error with the
 * first m circles is the sum of |c|² over the circles left out.
 */
export function errorByCount(cycles: readonly Epicycle[]): Float64Array {
  const n = cycles.length;
  const out = new Float64Array(n + 1);
  let tail = 0;
  out[n] = 0;
  for (let m = n - 1; m >= 0; m--) {
    tail += cycles[m].radius ** 2;
    out[m] = Math.sqrt(tail);
  }
  return out;
}

/** The size of the drawing: the largest distance of a sample from the centre of mass. */
export function drawingRadius(points: readonly Pt[]): number {
  if (!points.length) return 0;
  let cx = 0;
  let cy = 0;
  for (const p of points) {
    cx += p[0];
    cy += p[1];
  }
  cx /= points.length;
  cy /= points.length;
  let r = 0;
  for (const p of points) r = Math.max(r, Math.hypot(p[0] - cx, p[1] - cy));
  return r;
}

/** Number of circles needed for the RMS error to fall below `fraction` of the drawing's size. */
export function circlesFor(errors: ArrayLike<number>, size: number, fraction: number): number {
  for (let m = 0; m < errors.length; m++) if (errors[m] <= fraction * size) return m;
  return errors.length - 1;
}

/**
 * Count of the places where the polygon crosses itself (pairs of non-adjacent segments that
 * properly intersect). Used to tell the reader a drawing is self-intersecting, which the
 * transform handles like any other curve.
 */
export function selfCrossings(points: readonly Pt[], cap = 400): number {
  const pts = points.length > cap ? resampleClosed(points, cap) : points;
  const n = pts.length;
  if (n < 4) return 0;
  const orient = (a: Pt, b: Pt, c: Pt) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let count = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue; // adjacent through the closing segment
      const c = pts[j];
      const d = pts[(j + 1) % n];
      const d1 = orient(a, b, c);
      const d2 = orient(a, b, d);
      const d3 = orient(c, d, a);
      const d4 = orient(c, d, b);
      if (d1 * d2 < 0 && d3 * d4 < 0) count++;
    }
  }
  return count;
}

/* Preset curves, in a box about [−1, 1]², traced anticlockwise unless noted. */

export type PresetId = 'heart' | 'star' | 'square' | 'figure-eight' | 'trefoil' | 'circle';

export const PRESETS: { id: PresetId; label: string }[] = [
  { id: 'heart', label: 'Heart' },
  { id: 'star', label: 'Star' },
  { id: 'square', label: 'Square' },
  { id: 'figure-eight', label: 'Figure-eight' },
  { id: 'trefoil', label: 'Three petals' },
  { id: 'circle', label: 'Circle' },
];

export function presetCurve(id: PresetId, count = 400): Pt[] {
  const pts: Pt[] = [];
  const n = Math.max(8, count);
  switch (id) {
    case 'circle':
      for (let i = 0; i < n; i++) {
        const t = (2 * Math.PI * i) / n;
        pts.push([0.8 * Math.cos(t), 0.8 * Math.sin(t)]);
      }
      return pts;
    case 'heart':
      // The classic heart curve x = 16 sin³t, y = 13 cos t − 5 cos 2t − 2 cos 3t − cos 4t, scaled.
      for (let i = 0; i < n; i++) {
        const t = (2 * Math.PI * i) / n;
        const x = 16 * Math.sin(t) ** 3;
        const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        pts.push([x / 18, y / 18 + 0.1]);
      }
      return pts;
    case 'figure-eight':
      // Lemniscate of Gerono, crossing itself once at the origin.
      for (let i = 0; i < n; i++) {
        const t = (2 * Math.PI * i) / n;
        pts.push([0.9 * Math.sin(t), 0.9 * Math.sin(t) * Math.cos(t)]);
      }
      return pts;
    case 'trefoil':
      // A three-petalled rose with three small inner loops: r = 0.35 + 0.55 cos 3t, which passes
      // through the origin six times (so selfCrossings counts its 15 pairs of strands there).
      for (let i = 0; i < n; i++) {
        const t = (2 * Math.PI * i) / n;
        const r = 0.35 + 0.55 * Math.cos(3 * t);
        pts.push([r * Math.cos(t), r * Math.sin(t)]);
      }
      return pts;
    case 'star': {
      const corners: Pt[] = [];
      for (let i = 0; i < 10; i++) {
        const a = Math.PI / 2 + (Math.PI * i) / 5;
        const r = i % 2 === 0 ? 0.95 : 0.38;
        corners.push([r * Math.cos(a), r * Math.sin(a)]);
      }
      return corners;
    }
    case 'square':
      return [
        [-0.75, -0.75],
        [0.75, -0.75],
        [0.75, 0.75],
        [-0.75, 0.75],
      ];
  }
}

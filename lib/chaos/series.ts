/** What a single string of readings gives away: a hidden shape, whether it is chaos or noise, and how chaotic. */
import { fftInPlace } from '@/lib/fourier/fft';
import type { Rng } from '@/lib/mechanics/numerics';

/** Average mutual information, in bits, between readings `lag` apart: how much one tells about the other. */
export function shared(v: ArrayLike<number>, lag: number, bins = 24): number {
  const n = v.length - lag;
  // Bins hold equal shares of the readings, so that no units are needed.
  const sorted = Float64Array.from(v).sort();
  const cuts = Array.from({ length: bins - 1 }, (_, i) => sorted[Math.floor(((i + 1) * v.length) / bins)]);
  const bin = Uint8Array.from(v, (x) => {
    let [a, b] = [0, bins - 1];
    while (a < b) {
      const m = (a + b) >> 1;
      if (x < cuts[m]) b = m;
      else a = m + 1;
    }
    return a;
  });
  const joint = new Float64Array(bins * bins);
  const [p, q] = [new Float64Array(bins), new Float64Array(bins)];
  for (let i = 0; i < n; i++) {
    joint[bin[i] * bins + bin[i + lag]]++;
    p[bin[i]]++;
    q[bin[i + lag]]++;
  }
  let sum = 0;
  for (let i = 0; i < bins; i++) for (let j = 0; j < bins; j++) if (joint[i * bins + j]) sum += (joint[i * bins + j] / n) * Math.log2((joint[i * bins + j] * n) / (p[i] * q[j]));
  return sum;
}
/** The first dip in the shared information, a common choice of delay (Fraser and Swinney, Phys. Rev. A 33, 1134, 1986). */
export function firstDip(v: ArrayLike<number>, most: number): number {
  let last = shared(v, 1);
  for (let k = 2; k <= most; k++) {
    const now = shared(v, k);
    if (now > last) return k - 1;
    last = now;
  }
  return most;
}
/** Rows of `dim` readings, each `lag` after the one before. */
export function delayed(v: ArrayLike<number>, dim: number, lag: number): Float64Array {
  const n = Math.max(0, v.length - (dim - 1) * lag);
  const out = new Float64Array(n * dim);
  for (let i = 0; i < n; i++) for (let d = 0; d < dim; d++) out[i * dim + d] = v[i + d * lag];
  return out;
}

export interface Near {
  index: number;
  distance: number;
}
/** Nearest row to row i, at least `apart` readings away in time. Largest coordinate difference is the distance. */
export function nearest(rows: Float64Array, dim: number, i: number, apart: number, end = rows.length / dim): Near {
  let best = Infinity;
  let index = -1;
  for (let j = 0; j < end; j++) {
    if (Math.abs(i - j) < apart) continue;
    let d = 0;
    for (let k = 0; k < dim && d < best; k++) d = Math.max(d, Math.abs(rows[i * dim + k] - rows[j * dim + k]));
    if (d < best) {
      best = d;
      index = j;
    }
  }
  return { index, distance: best };
}
/**
 * Share of points whose nearest neighbour is only near because the picture has too few dimensions
 * (Kennel, Brown and Abarbanel, Phys. Rev. A 45, 3403, 1992).
 */
export function falseNear(v: ArrayLike<number>, dim: number, lag: number, apart: number, samples = 400, ratio = 12): number {
  const rows = delayed(v, dim, lag);
  const n = v.length - dim * lag;
  let bad = 0;
  let all = 0;
  for (let s = 0; s < samples; s++) {
    const i = Math.floor((s * n) / samples);
    const near = nearest(rows, dim, i, apart, n);
    if (near.index < 0 || near.distance === 0) continue;
    all++;
    if (Math.abs(v[i + dim * lag] - v[near.index + dim * lag]) / near.distance > ratio) bad++;
  }
  return all ? bad / all : 0;
}

// ---------------------------------------------------------------------------
// Chaos or noise?
// ---------------------------------------------------------------------------

/** A series with the same readings and very nearly the same spectrum, but nothing else (Schreiber and Schmitz, Phys. Rev. Lett. 77, 635, 1996). */
export function lookalike(v: ArrayLike<number>, rng: Rng, rounds = 30): Float64Array {
  const n = v.length;
  const sorted = Float64Array.from(v).sort();
  const re = Float64Array.from(v);
  const im = new Float64Array(n);
  fftInPlace(re, im);
  const size = re.map((x, i) => Math.hypot(x, im[i]));
  let out = Float64Array.from(v);
  for (let i = n - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  for (let k = 0; k < rounds; k++) {
    const a = out.slice();
    const b = new Float64Array(n);
    fftInPlace(a, b);
    for (let i = 0; i < n; i++) {
      const m = Math.hypot(a[i], b[i]) || 1;
      a[i] *= size[i] / m;
      b[i] *= size[i] / m;
    }
    fftInPlace(a, b, true);
    const order = Array.from({ length: n }, (_, i) => i).sort((i, j) => a[i] - a[j]);
    out = new Float64Array(n);
    order.forEach((i, r) => (out[i] = sorted[r]));
  }
  return out;
}
/**
 * How badly the past foretells the next readings: find moments in the first half that looked like now, and guess
 * that things will go on as they did then. 0 is perfect, 1 is no better than always guessing the average.
 */
export function guessError(v: ArrayLike<number>, dim: number, ahead: number, neighbours = 4, samples = 300): number {
  const rows = delayed(v, dim, 1);
  const half = Math.floor(v.length / 2);
  const last = half - ahead;
  const first = half + dim;
  const room = v.length - ahead - dim + 1 - first;
  let mean = 0;
  for (let i = 0; i < v.length; i++) mean += v[i] / v.length;
  let miss = 0;
  let plain = 0;
  const m = Math.min(samples, room);
  for (let s = 0; s < m; s++) {
    const i = first + Math.floor((s * room) / m);
    const best: Near[] = [];
    for (let j = 0; j + dim - 1 < last; j++) {
      const worst = best.length < neighbours ? Infinity : best[neighbours - 1].distance;
      let d = 0;
      for (let k = 0; k < dim && d < worst; k++) d = Math.max(d, Math.abs(rows[i * dim + k] - rows[j * dim + k]));
      if (d < worst) {
        best.push({ index: j, distance: d });
        best.sort((a, b) => a.distance - b.distance);
        if (best.length > neighbours) best.pop();
      }
    }
    const guess = best.reduce((t, b) => t + v[b.index + dim - 1 + ahead], 0) / best.length;
    const truth = v[i + dim - 1 + ahead];
    miss += (guess - truth) ** 2;
    plain += (mean - truth) ** 2;
  }
  return plain ? Math.sqrt(miss / plain) : 0;
}

// ---------------------------------------------------------------------------
// An exponent from readings alone (Rosenstein, Collins and De Luca, Physica D 65, 117, 1993)
// ---------------------------------------------------------------------------

/** Average log distance between twins, 0, 1, 2, … readings after they were nearest. */
export function parting(v: ArrayLike<number>, dim: number, lag: number, apart: number, ahead: number, samples = 600): Float64Array {
  const rows = delayed(v, dim, lag);
  const n = rows.length / dim - ahead;
  const sum = new Float64Array(ahead + 1);
  const count = new Float64Array(ahead + 1);
  for (let s = 0; s < samples; s++) {
    const i = Math.floor((s * n) / samples);
    const { index: j } = nearest(rows, dim, i, apart, n);
    if (j < 0) continue;
    for (let k = 0; k <= ahead; k++) {
      let d = 0;
      for (let c = 0; c < dim; c++) d += (rows[(i + k) * dim + c] - rows[(j + k) * dim + c]) ** 2;
      if (d > 0) {
        sum[k] += 0.5 * Math.log(d);
        count[k]++;
      }
    }
  }
  return sum.map((x, k) => (count[k] ? x / count[k] : NaN));
}
/** Slope of a stretch of the parting curve, per reading. */
export function slopeOver(y: ArrayLike<number>, from: number, to: number): { slope: number; at: number } {
  const n = to - from + 1;
  let [sx, sy, xx, xy] = [0, 0, 0, 0];
  for (let i = from; i <= to; i++) {
    sx += i;
    sy += y[i];
    xx += i * i;
    xy += i * y[i];
  }
  const slope = (n * xy - sx * sy) / (n * xx - sx * sx);
  return { slope, at: (sy - slope * sx) / n };
}

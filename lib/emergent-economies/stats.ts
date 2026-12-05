import { mulberry32 } from '../supply-and-demand/markets';

/**
 * Shared pieces for the agent-based models: a seeded random source with the
 * few draws the models need, and the inequality measures (Gini coefficient,
 * Lorenz curve, log-binned histogram) that the yard-sale and Sugarscape
 * lessons both report.
 */

export interface Rng {
  /** uniform in [0, 1) */
  next: () => number;
  /** uniform integer in [0, n) */
  int: (n: number) => number;
}

export function makeRng(seed: number): Rng {
  const next = mulberry32(seed);
  return { next, int: (n) => Math.floor(next() * n) };
}

/** Fisher–Yates shuffle of the first `n` entries, in place. */
export function shuffle(a: Int32Array | number[], rng: Rng, n = a.length) {
  for (let i = n - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    const t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
}

/** Sorted ascending copy of the first `n` values. */
function sortedCopy(values: ArrayLike<number>, n = values.length): Float64Array {
  const s = new Float64Array(n);
  for (let i = 0; i < n; i++) s[i] = values[i];
  return s.sort();
}

/**
 * Gini coefficient: 0 when everyone holds the same, approaching 1 when one
 * holder has everything. Computed from the sorted values as
 * G = Σ (2i − n − 1) xᵢ / (n Σ xᵢ), i = 1…n.
 */
export function gini(values: ArrayLike<number>, n = values.length): number {
  if (n < 2) return 0;
  const s = sortedCopy(values, n);
  let total = 0;
  let weighted = 0;
  for (let i = 0; i < n; i++) {
    total += s[i];
    weighted += (2 * (i + 1) - n - 1) * s[i];
  }
  return total > 0 ? weighted / (n * total) : 0;
}

/**
 * Lorenz curve as `points + 1` pairs (share of people, share of wealth),
 * poorest first, from (0, 0) to (1, 1).
 */
export function lorenz(values: ArrayLike<number>, n = values.length, points = 100): [number, number][] {
  const s = sortedCopy(values, n);
  const cum = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) cum[i + 1] = cum[i] + s[i];
  const total = cum[n] || 1;
  const out: [number, number][] = [];
  for (let k = 0; k <= points; k++) {
    const x = (k / points) * n;
    const i = Math.floor(x);
    const y = i >= n ? cum[n] : cum[i] + (x - i) * s[i];
    out.push([k / points, y / total]);
  }
  return out;
}

/** Share of the total held by the richest `fraction` of holders. */
export function topShare(values: ArrayLike<number>, fraction: number, n = values.length): number {
  const s = sortedCopy(values, n);
  const k = Math.max(1, Math.round(n * fraction));
  let top = 0;
  let total = 0;
  for (let i = 0; i < n; i++) {
    total += s[i];
    if (i >= n - k) top += s[i];
  }
  return total > 0 ? top / total : 0;
}

/**
 * Counts of values in `bins` logarithmic bins between `lo` and `hi`; values
 * below `lo` (including zero) go in the first bin, values above `hi` in the
 * last, so nobody disappears from the picture.
 */
export function logHistogram(values: ArrayLike<number>, lo: number, hi: number, bins: number, n = values.length): Int32Array {
  const counts = new Int32Array(bins);
  const a = Math.log(lo);
  const span = Math.log(hi) - a;
  for (let i = 0; i < n; i++) {
    const v = values[i];
    const b = v <= lo ? 0 : Math.floor(((Math.log(v) - a) / span) * bins);
    counts[Math.max(0, Math.min(bins - 1, b))]++;
  }
  return counts;
}

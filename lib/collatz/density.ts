/**
 * Natural and logarithmic density, and why Tao's theorem uses the second.
 *
 * The natural density of a set A is the limit of #(A ∩ [1, x]) / x; the logarithmic density is the
 * limit of Σ_{n ∈ A, n ≤ x} 1/n divided by Σ_{n ≤ x} 1/n. If the first exists, so does the second,
 * with the same value; the converse fails. The numbers with leading digit 1 have no natural density
 * (the proportion swings between about 1/9 and 5/9) but have logarithmic density log₁₀ 2.
 *
 * Tao (Forum Math. Pi 10 (2022) e12, §1.1) chooses logarithmic density because it "has better
 * approximate multiplicative invariance properties": a Collatz orbit multiplies its start by a
 * random factor 3ⁿ/2^{a₁+…+aₙ}, and a logarithmically uniform sample on a wide window [y, y^α]
 * keeps its shape under such random rescaling (only its edges blur), whereas a uniform sample on
 * [1, x], with half its mass in [x/2, x], does not. `pushforward` measures this on real orbits.
 */

import { ONE, THREE, ZERO, log10Big } from './core';
import { logUniformBig, nu2 } from './syracuse';
import { mulberry32 } from '@/lib/rl/random';

export type DensitySet = 'leading-1' | 'leading-9' | 'even' | 'drops-fast';

export const DENSITY_SETS: readonly { id: DensitySet; label: string; description: string; logDensity: number; natural: number | null }[] = [
  { id: 'leading-1', label: 'Leading digit 1', description: 'n starts with the digit 1', logDensity: Math.log10(2), natural: null },
  { id: 'leading-9', label: 'Leading digit 9', description: 'n starts with the digit 9', logDensity: Math.log10(10 / 9), natural: null },
  { id: 'even', label: 'Even numbers', description: 'n is even', logDensity: 0.5, natural: 0.5 },
  {
    id: 'drops-fast',
    label: 'Drops below n within 3 steps',
    description: 'the Collatz orbit of n falls below n within three steps (n even, or n ≡ 1 mod 4 with n > 1)',
    logDensity: 0.75,
    natural: 0.75,
  },
];

/** Whether n (a positive safe integer) belongs to the set. */
export function inDensitySet(set: DensitySet, n: number): boolean {
  switch (set) {
    case 'leading-1':
    case 'leading-9': {
      let m = n;
      while (m >= 10) m = Math.floor(m / 10);
      return m === (set === 'leading-1' ? 1 : 9);
    }
    case 'even':
      return n % 2 === 0;
    case 'drops-fast': {
      // Run up to three Collatz steps and see whether the value falls below n.
      if (n <= 1) return false;
      let x = n;
      for (let k = 0; k < 3; k++) {
        x = x % 2 === 0 ? x / 2 : 3 * x + 1;
        if (x < n) return true;
      }
      return false;
    }
  }
}

export interface DensityRun {
  /** Last n counted. */
  n: number;
  count: number;
  logSum: number;
  harmonic: number;
  /** Checkpoints (x, natural, logarithmic), one per ~1/24 of a decade. */
  points: { x: number; natural: number; logarithmic: number }[];
  nextCheckpoint: number;
}

export function startDensityRun(): DensityRun {
  return { n: 0, count: 0, logSum: 0, harmonic: 0, points: [], nextCheckpoint: 10 };
}

/** Count n from run.n + 1 up to `until`, recording checkpoints. Returns a new run object. */
export function advanceDensityRun(run: DensityRun, set: DensitySet, until: number): DensityRun {
  let { n, count, logSum, harmonic, nextCheckpoint } = run;
  const points = run.points.slice();
  while (n < until) {
    n++;
    const w = 1 / n;
    harmonic += w;
    if (inDensitySet(set, n)) {
      count++;
      logSum += w;
    }
    if (n >= nextCheckpoint) {
      points.push({ x: n, natural: count / n, logarithmic: logSum / harmonic });
      nextCheckpoint = Math.max(n + 1, Math.round(nextCheckpoint * 10 ** (1 / 24)));
    }
  }
  return { n, count, logSum, harmonic, points, nextCheckpoint };
}

export type StartLaw = 'uniform' | 'logarithmic';

export interface PushforwardOptions {
  law: StartLaw;
  /** Window in decades: uniform on [1, 10^hi], or log-uniform on [10^lo, 10^hi]. */
  lo: number;
  hi: number;
  samples: number;
  /** Syracuse steps applied to each start. */
  steps: number;
  seed?: number;
  bins?: number;
}

/** A random odd start from the chosen law. */
function drawStart(law: StartLaw, lo: number, hi: number, rng: () => number): bigint {
  let n: bigint;
  if (law === 'logarithmic') n = logUniformBig(rng, lo, hi);
  else {
    // Uniform on [1, 10^hi]: a uniform mantissa in [0, 1) times 10^hi, built from random digits.
    const digits = Math.max(1, Math.round(hi));
    let s = '';
    while (s.length < digits) {
      const chunk = Math.min(9, digits - s.length);
      s += String(Math.floor(rng() * 10 ** chunk)).padStart(chunk, '0');
    }
    n = BigInt(s) + ONE;
  }
  return (n & ONE) === ZERO ? n + ONE : n;
}

/**
 * Histogram (over `bins` equal bins of log₁₀ on [0, hi]) of the starts and of their images after
 * `steps` Syracuse steps, and the total variation distance from each to the closest member of the
 * starting law's family (same law and width, any position). The family distance stays small for the
 * logarithmic law and grows for the uniform law: the measurable sense in which logarithmic density
 * is the one that survives the random rescaling of a Collatz orbit.
 */
export function pushforward({ law, lo, hi, samples, steps, seed = 1, bins = 48 }: PushforwardOptions): {
  before: number[];
  after: number[];
  fitBefore: { shift: number; distance: number; shape: number[] };
  fitAfter: { shift: number; distance: number; shape: number[] };
  meanShift: number;
} {
  const rng = mulberry32(seed);
  const top = hi;
  const histogram = (values: number[]) => {
    const h = new Array(bins).fill(0);
    for (const v of values) h[Math.min(bins - 1, Math.max(0, Math.floor((v / top) * bins)))]++;
    return h.map((c) => c / Math.max(1, values.length));
  };
  const startLogs: number[] = [];
  const endLogs: number[] = [];
  for (let i = 0; i < samples; i++) {
    let x = drawStart(law, lo, hi, rng);
    startLogs.push(log10Big(x));
    for (let k = 0; k < steps && x !== ONE; k++) {
      const m = THREE * x + ONE;
      x = m >> BigInt(nu2(m));
    }
    endLogs.push(log10Big(x));
  }
  const before = histogram(startLogs);
  const after = histogram(endLogs);
  const meanShift = endLogs.reduce((s, v, i) => s + v - startLogs[i], 0) / Math.max(1, samples);
  return { before, after, fitBefore: bestFit(before, law, lo, hi, bins), fitAfter: bestFit(after, law, lo, hi, bins), meanShift };
}

/** The ideal histogram of the law shifted by `shift` decades, over the same bins. */
export function lawShape(law: StartLaw, lo: number, hi: number, shift: number, bins: number): number[] {
  const width = hi / bins;
  const h = new Array(bins).fill(0);
  for (let i = 0; i < bins; i++) {
    const a = i * width;
    const b = a + width;
    if (law === 'logarithmic') {
      const L = lo + shift;
      const H = hi + shift;
      h[i] = Math.max(0, Math.min(b, H) - Math.max(a, L)) / (hi - lo);
    } else {
      // Uniform on [1, 10^H]: P(log₁₀ N ∈ [a, b)) = (10^b − 10^a)/10^H, clipped to [0, H].
      const H = hi + shift;
      const t = Math.min(b, H);
      const s = Math.max(a, 0);
      h[i] = t > s ? 10 ** (t - H) - 10 ** (s - H) : 0;
    }
  }
  // Mass beyond the axis ends falls into the end bins, as the data's does.
  const total = h.reduce((x, y) => x + y, 0);
  if (total < 1) h[0] += 1 - total;
  return h;
}

function bestFit(hist: number[], law: StartLaw, lo: number, hi: number, bins: number): { shift: number; distance: number; shape: number[] } {
  let best = { shift: 0, distance: Infinity, shape: hist };
  for (let shift = -hi; shift <= 0.5; shift += 0.02) {
    const shape = lawShape(law, lo, hi, shift, bins);
    let d = 0;
    for (let i = 0; i < bins; i++) d += Math.abs(hist[i] - shape[i]);
    d /= 2;
    if (d < best.distance) best = { shift, distance: d, shape };
  }
  return best;
}

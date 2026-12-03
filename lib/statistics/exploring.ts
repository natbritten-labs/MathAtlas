/**
 * Looking at data before computing anything from it.
 *
 *  - histograms with a chosen bin width and origin, and the classic rules
 *    for picking the width (Sturges, Scott, Freedman–Diaconis);
 *  - kernel density estimates;
 *  - simulated "worlds" with a known density to draw samples from;
 *  - how far one point can drag each summary statistic (influence curves),
 *    and Tukey's box plot;
 *  - a simulated-annealing search that moves a scatter of points towards a
 *    target shape while holding its means, standard deviations and
 *    correlation fixed to two decimal places — a simplified version of the
 *    method of Matejka and Fitzmaurice (2017).
 */

import { mad, mean, median, quantile, sd, sorted, trimmedMean } from './describe';
import { normalPdf } from './distributions';
import { mulberry32, normal, randn, type Rng } from './random';

// ---------------------------------------------------------------------------
// Histograms and bin-width rules
// ---------------------------------------------------------------------------

/** Sturges' rule: ⌈log₂ n⌉ + 1 bins. */
export function sturgesBins(n: number): number {
  return Math.ceil(Math.log2(n)) + 1;
}

/** Scott's rule: bin width 3.49 s n^(−1/3). */
export function scottWidth(xs: ArrayLike<number>): number {
  return (3.49 * sd(xs)) / Math.cbrt(xs.length);
}

/** The Freedman–Diaconis rule: bin width 2 · IQR · n^(−1/3). */
export function freedmanDiaconisWidth(xs: ArrayLike<number>): number {
  const s = sorted(xs);
  return (2 * (quantile(s, 0.75, true) - quantile(s, 0.25, true))) / Math.cbrt(xs.length);
}

/** How many bins of the given width it takes to span [lo, hi]. */
export function binsSpanning(lo: number, hi: number, width: number): number {
  return Math.max(1, Math.ceil((hi - lo) / width - 1e-9));
}

export interface DensityHistogram {
  /** Bin edges, length counts.length + 1. */
  edges: number[];
  counts: number[];
  /** counts / (n · width): the bars have total area 1. */
  density: number[];
  width: number;
}

/**
 * A histogram whose bin edges are anchor + k · width for whole numbers k,
 * covering [lo, hi]. Every value is counted in the bin that contains it
 * (left edge included), so moving the anchor changes the picture but never
 * loses a point.
 */
export function anchoredHistogram(
  xs: ArrayLike<number>,
  width: number,
  anchor: number,
  lo: number,
  hi: number,
): DensityHistogram {
  let kMin = Math.floor((lo - anchor) / width);
  let kMax = Math.ceil((hi - anchor) / width);
  const index = (x: number) => Math.floor((x - anchor) / width);
  for (let i = 0; i < xs.length; i++) {
    const k = index(xs[i]);
    if (k < kMin) kMin = k;
    if (k + 1 > kMax) kMax = k + 1;
  }
  const bins = Math.max(1, kMax - kMin);
  const counts = new Array<number>(bins).fill(0);
  for (let i = 0; i < xs.length; i++) counts[Math.min(bins - 1, index(xs[i]) - kMin)]++;
  const edges = Array.from({ length: bins + 1 }, (_, i) => anchor + (kMin + i) * width);
  const scale = xs.length > 0 ? 1 / (xs.length * width) : 0;
  return { edges, counts, density: counts.map((c) => c * scale), width };
}

/** The number of separate peaks in a row of bar heights (a flat top counts once). */
export function countPeaks(heights: readonly number[]): number {
  let peaks = 0;
  let rising = true;
  let previous = 0;
  for (const h of heights) {
    if (h > previous) rising = true;
    else if (h < previous) {
      if (rising) peaks++;
      rising = false;
    }
    previous = h;
  }
  if (rising && previous > 0) peaks++;
  return peaks;
}

/** The height of a histogram's bar above x (0 outside the bars). */
export function histogramHeightAt(h: DensityHistogram, x: number): number {
  const k = Math.floor((x - h.edges[0]) / h.width);
  return k >= 0 && k < h.density.length ? h.density[k] : 0;
}

/**
 * The integrated squared error ∫ (estimate − truth)² dx over [lo, hi], by the
 * midpoint rule: one number for how far a density estimate is from the
 * density the data really came from.
 */
export function integratedSquaredError(
  estimate: (x: number) => number,
  truth: (x: number) => number,
  lo: number,
  hi: number,
  steps = 800,
): number {
  const dx = (hi - lo) / steps;
  let total = 0;
  for (let i = 0; i < steps; i++) {
    const x = lo + (i + 0.5) * dx;
    total += (estimate(x) - truth(x)) ** 2 * dx;
  }
  return total;
}

// ---------------------------------------------------------------------------
// Kernel density estimates
// ---------------------------------------------------------------------------

/** The Gaussian kernel density estimate with bandwidth h, as a function. */
export function gaussianKde(xs: ArrayLike<number>, h: number): (x: number) => number {
  const n = xs.length;
  const c = 1 / (n * h * Math.sqrt(2 * Math.PI));
  return (x) => {
    let total = 0;
    for (let i = 0; i < n; i++) {
      const z = (x - xs[i]) / h;
      total += Math.exp(-0.5 * z * z);
    }
    return c * total;
  };
}

/**
 * The same estimate on an even grid of `points` values from lo to hi, fast
 * enough for thousands of data points: the data are first shared out between
 * neighbouring grid values (linear binning) and the kernel is then applied to
 * the grid. Returns [x, density] pairs.
 */
export function kdeOnGrid(xs: ArrayLike<number>, h: number, lo: number, hi: number, points = 256): [number, number][] {
  const n = xs.length;
  const step = (hi - lo) / (points - 1);
  const weights = new Float64Array(points);
  for (let i = 0; i < n; i++) {
    const t = Math.min(points - 1, Math.max(0, (xs[i] - lo) / step));
    const j = Math.min(points - 2, Math.floor(t));
    weights[j] += 1 - (t - j);
    weights[j + 1] += t - j;
  }
  const reach = Math.min(points - 1, Math.ceil((6 * h) / step));
  const kernel = new Float64Array(reach + 1);
  for (let d = 0; d <= reach; d++) kernel[d] = normalPdf(d * step, 0, h) / n;
  const out: [number, number][] = [];
  for (let j = 0; j < points; j++) {
    let total = 0;
    const from = Math.max(0, j - reach);
    const to = Math.min(points - 1, j + reach);
    for (let k = from; k <= to; k++) {
      if (weights[k] !== 0) total += weights[k] * kernel[Math.abs(j - k)];
    }
    out.push([lo + j * step, total]);
  }
  return out;
}

/** Silverman's rule-of-thumb bandwidth: 0.9 · min(s, IQR / 1.34) · n^(−1/5). */
export function silvermanBandwidth(xs: ArrayLike<number>): number {
  const s = sorted(xs);
  const iqr = quantile(s, 0.75, true) - quantile(s, 0.25, true);
  const spread = iqr > 0 ? Math.min(sd(xs), iqr / 1.34) : sd(xs);
  return 0.9 * spread * Math.pow(xs.length, -0.2);
}

// ---------------------------------------------------------------------------
// Simulated worlds with a known density
// ---------------------------------------------------------------------------

export type WorldId = 'two-humps' | 'skewed' | 'normal' | 'gap';

export interface World {
  id: WorldId;
  label: string;
  /** What the horizontal axis measures. */
  axis: string;
  lo: number;
  hi: number;
  /** The true density on [lo, hi]; integrates to 1. */
  density: (x: number) => number;
  /** One draw from that density. */
  draw: (rng: Rng) => number;
}

function makeWorld(
  spec: Omit<World, 'density' | 'draw'> & { raw: (x: number) => number; propose: (rng: Rng) => number },
): World {
  const { raw, propose, ...rest } = spec;
  // The share of the untruncated density that lies in [lo, hi], by the midpoint rule.
  let mass = 0;
  const steps = 20000;
  const dx = (rest.hi - rest.lo) / steps;
  for (let i = 0; i < steps; i++) mass += raw(rest.lo + (i + 0.5) * dx) * dx;
  return {
    ...rest,
    density: (x) => (x < rest.lo || x > rest.hi ? 0 : raw(x) / mass),
    draw: (rng) => {
      for (;;) {
        const x = propose(rng);
        if (x >= rest.lo && x <= rest.hi && raw(x) > 0) return x;
      }
    },
  };
}

const LOG_MEDIAN = Math.log(32);
const LOG_SD = 0.65;
const GAP: [number, number] = [56, 60];

/** Four simulated populations. None is real data. */
export const WORLDS: readonly World[] = [
  makeWorld({
    id: 'two-humps',
    label: 'Two humps',
    axis: 'waiting time, minutes (simulated)',
    lo: 35,
    hi: 105,
    raw: (x) => 0.35 * normalPdf(x, 54, 5.5) + 0.65 * normalPdf(x, 80, 6),
    propose: (rng) => (rng() < 0.35 ? normal(rng, 54, 5.5) : normal(rng, 80, 6)),
  }),
  makeWorld({
    id: 'skewed',
    label: 'Skewed right',
    axis: 'income, thousands a year (simulated)',
    lo: 0,
    hi: 160,
    raw: (x) => (x <= 0 ? 0 : normalPdf(Math.log(x), LOG_MEDIAN, LOG_SD) / x),
    propose: (rng) => Math.exp(normal(rng, LOG_MEDIAN, LOG_SD)),
  }),
  makeWorld({
    id: 'normal',
    label: 'Bell curve',
    axis: 'height, centimetres (simulated)',
    lo: 140,
    hi: 200,
    raw: (x) => normalPdf(x, 170, 8),
    propose: (rng) => normal(rng, 170, 8),
  }),
  makeWorld({
    id: 'gap',
    label: 'A gap',
    axis: 'score (simulated)',
    lo: 20,
    hi: 100,
    raw: (x) => (x >= GAP[0] && x < GAP[1] ? 0 : normalPdf(x, 60, 12)),
    propose: (rng) => normal(rng, 60, 12),
  }),
];

export function getWorld(id: WorldId): World {
  return WORLDS.find((w) => w.id === id) ?? WORLDS[0];
}

/** n seeded draws from a world. The first m of them are the same for any n ≥ m. */
export function drawWorldSample(id: WorldId, n: number, seed: number): number[] {
  const world = getWorld(id);
  const rng = mulberry32(seed);
  return Array.from({ length: n }, () => world.draw(rng));
}

// ---------------------------------------------------------------------------
// One point against the rest: influence and the box plot
// ---------------------------------------------------------------------------

export type SummaryId = 'mean' | 'median' | 'trimmed' | 'sd' | 'iqr' | 'mad';

/** The fraction cut from each end by the trimmed mean used throughout the lesson. */
export const TRIM = 0.2;

function interquartileRange(xs: ArrayLike<number>): number {
  const s = sorted(xs);
  return quantile(s, 0.75, true) - quantile(s, 0.25, true);
}

/** The summary statistics of the lesson, by name. */
export const SUMMARIES: Record<SummaryId, (xs: ArrayLike<number>) => number> = {
  mean,
  median,
  trimmed: (xs) => trimmedMean(xs, TRIM),
  sd: (xs) => sd(xs),
  iqr: interquartileRange,
  mad,
};

/** A copy of the data with point `index` moved to `value`. */
export function withPointAt(xs: readonly number[], index: number, value: number): number[] {
  const out = xs.slice();
  out[index] = value;
  return out;
}

/**
 * The value of a statistic as one point of the data is moved to each
 * position on a grid, the others staying put. Returns [position, statistic].
 */
export function influenceCurve(
  xs: readonly number[],
  index: number,
  positions: readonly number[],
  summary: SummaryId,
): [number, number][] {
  const f = SUMMARIES[summary];
  const moved = xs.slice();
  return positions.map((p) => {
    moved[index] = p;
    return [p, f(moved)];
  });
}

export interface BoxPlot {
  q1: number;
  median: number;
  q3: number;
  iqr: number;
  /** Q1 − 1.5 · IQR and Q3 + 1.5 · IQR. */
  lowerFence: number;
  upperFence: number;
  /** The most extreme data values still inside the fences. */
  whiskerLow: number;
  whiskerHigh: number;
  /** Indices of the points beyond the fences. */
  outliers: number[];
}

/** Tukey's box plot: quartiles, whiskers to the last point within 1.5 · IQR, and the points beyond. */
export function boxPlot(xs: readonly number[]): BoxPlot {
  const s = sorted(xs);
  const q1 = quantile(s, 0.25, true);
  const q3 = quantile(s, 0.75, true);
  const iqr = q3 - q1;
  const lowerFence = q1 - 1.5 * iqr;
  const upperFence = q3 + 1.5 * iqr;
  const inside = s.filter((x) => x >= lowerFence && x <= upperFence);
  const outliers: number[] = [];
  xs.forEach((x, i) => {
    if (x < lowerFence || x > upperFence) outliers.push(i);
  });
  return {
    q1,
    median: quantile(s, 0.5, true),
    q3,
    iqr,
    lowerFence,
    upperFence,
    whiskerLow: inside.length ? inside[0] : q1,
    whiskerHigh: inside.length ? inside[inside.length - 1] : q3,
    outliers,
  };
}

// ---------------------------------------------------------------------------
// Same statistics, any shape
// ---------------------------------------------------------------------------

export type Point = [number, number];
/** A line segment x0, y0, x1, y1. */
export type Segment = [number, number, number, number];

export interface CloudStats {
  meanX: number;
  meanY: number;
  sdX: number;
  sdY: number;
  r: number;
}

export const CLOUD_STAT_KEYS = ['meanX', 'meanY', 'sdX', 'sdY', 'r'] as const;

/** Means, sample standard deviations and correlation of a scatter. */
export function cloudStats(x: ArrayLike<number>, y: ArrayLike<number>): CloudStats {
  const n = x.length;
  let sx = 0;
  let sy = 0;
  for (let i = 0; i < n; i++) {
    sx += x[i];
    sy += y[i];
  }
  const mx = sx / n;
  const my = sy / n;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    sxx += (x[i] - mx) ** 2;
    syy += (y[i] - my) ** 2;
    sxy += (x[i] - mx) * (y[i] - my);
  }
  return { meanX: mx, meanY: my, sdX: Math.sqrt(sxx / (n - 1)), sdY: Math.sqrt(syy / (n - 1)), r: sxy / Math.sqrt(sxx * syy) };
}

/** A number cut off (not rounded) after two decimal places, as a whole number of hundredths. */
export function hundredths(v: number): number {
  return Math.trunc(v * 100);
}

/**
 * The statistics the search starts from and must keep. Each ends in a 5 in
 * the third decimal place, the middle of its two-decimal window, so there is
 * equal room to drift either way.
 */
export const START_STATS: CloudStats = { meanX: 52.505, meanY: 47.505, sdX: 18.005, sdY: 18.005, r: -0.065 };

/**
 * A shapeless cloud of n points with exactly the given means, standard
 * deviations and correlation: normal draws, standardised, made exactly
 * uncorrelated, then mixed and rescaled.
 */
export function startingCloud(n: number, seed: number, stats: CloudStats = START_STATS): { x: Float64Array; y: Float64Array } {
  const rng = mulberry32(seed);
  const draw = () => {
    for (;;) {
      const z = randn(rng);
      if (Math.abs(z) < 2.3) return z;
    }
  };
  const standardise = (v: number[]) => {
    const m = mean(v);
    const s = sd(v);
    return v.map((t) => (t - m) / s);
  };
  const a = standardise(Array.from({ length: n }, draw));
  const raw = standardise(Array.from({ length: n }, draw));
  let dot = 0;
  for (let i = 0; i < n; i++) dot += a[i] * raw[i];
  const b = standardise(raw.map((t, i) => t - (dot / (n - 1)) * a[i]));
  const x = new Float64Array(n);
  const y = new Float64Array(n);
  const mix = Math.sqrt(1 - stats.r * stats.r);
  for (let i = 0; i < n; i++) {
    x[i] = stats.meanX + stats.sdX * a[i];
    y[i] = stats.meanY + stats.sdY * (stats.r * a[i] + mix * b[i]);
  }
  return { x, y };
}

function polylinesToSegments(lines: readonly (readonly Point[])[]): Segment[] {
  const segments: Segment[] = [];
  for (const line of lines) {
    for (let i = 0; i + 1 < line.length; i++) {
      const [x0, y0] = line[i];
      const [x1, y1] = line[i + 1];
      if (x0 !== x1 || y0 !== y1) segments.push([x0, y0, x1, y1]);
    }
  }
  return segments;
}

/**
 * Move and resize a drawing (without stretching it) so that ink spread evenly
 * along its lines would have the given centre and, averaged over the two
 * axes, the given standard deviation. A shape placed this way is one the
 * points can reach without changing their statistics by much.
 */
export function fitShape(
  lines: readonly (readonly Point[])[],
  centreX: number,
  centreY: number,
  spread: number,
): Segment[] {
  const segments = polylinesToSegments(lines);
  let length = 0;
  let mx = 0;
  let my = 0;
  for (const [x0, y0, x1, y1] of segments) {
    const l = Math.hypot(x1 - x0, y1 - y0);
    length += l;
    mx += (l * (x0 + x1)) / 2;
    my += (l * (y0 + y1)) / 2;
  }
  if (length === 0) return [];
  mx /= length;
  my /= length;
  let second = 0;
  for (const [x0, y0, x1, y1] of segments) {
    const l = Math.hypot(x1 - x0, y1 - y0);
    const [a0, b0, a1, b1] = [x0 - mx, y0 - my, x1 - mx, y1 - my];
    // the average of u² along a segment from u0 to u1 is (u0² + u0·u1 + u1²) / 3
    second += (l * (a0 * a0 + a0 * a1 + a1 * a1 + b0 * b0 + b0 * b1 + b1 * b1)) / 3;
  }
  const rms = Math.sqrt(second / length / 2);
  const k = rms > 0 ? spread / rms : 1;
  return segments.map(([x0, y0, x1, y1]) => [
    centreX + k * (x0 - mx),
    centreY + k * (y0 - my),
    centreX + k * (x1 - mx),
    centreY + k * (y1 - my),
  ]);
}

/** Thin a hand-drawn stroke to at most `maxPoints` points evenly spaced along its length. */
export function resampleStroke(stroke: readonly Point[], maxPoints: number): Point[] {
  if (stroke.length <= 2) return stroke.slice();
  const cumulative = [0];
  for (let i = 1; i < stroke.length; i++) {
    cumulative.push(cumulative[i - 1] + Math.hypot(stroke[i][0] - stroke[i - 1][0], stroke[i][1] - stroke[i - 1][1]));
  }
  const total = cumulative[cumulative.length - 1];
  if (total === 0) return [stroke[0]];
  const out: Point[] = [];
  let j = 0;
  for (let k = 0; k < maxPoints; k++) {
    const target = (total * k) / (maxPoints - 1);
    while (j + 2 < stroke.length && cumulative[j + 1] < target) j++;
    const span = cumulative[j + 1] - cumulative[j];
    const t = span > 0 ? Math.min(1, Math.max(0, (target - cumulative[j]) / span)) : 0;
    out.push([stroke[j][0] + t * (stroke[j + 1][0] - stroke[j][0]), stroke[j][1] + t * (stroke[j + 1][1] - stroke[j][1])]);
  }
  return out;
}

function arc(cx: number, cy: number, radius: number, from: number, to: number, steps: number): Point[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = from + ((to - from) * i) / steps;
    return [cx + radius * Math.cos(t), cy + radius * Math.sin(t)] as Point;
  });
}

export type ShapeId = 'circle' | 'x' | 'star' | 'lines' | 'smiley';

/** The ready-made target shapes, as polylines in arbitrary units (y upwards); pass them through fitShape. */
export const SHAPES: Record<ShapeId, Point[][]> = {
  circle: [arc(0, 0, 1, 0, 2 * Math.PI, 72)],
  x: [
    [
      [-1, -1],
      [1, 1],
    ],
    [
      [-1, 1],
      [1, -1],
    ],
  ],
  star: [
    Array.from({ length: 11 }, (_, i) => {
      const radius = i % 2 === 0 ? 1 : 0.42;
      const t = Math.PI / 2 + (i * Math.PI) / 5;
      return [radius * Math.cos(t), radius * Math.sin(t)] as Point;
    }),
  ],
  // two lines whose length makes the horizontal spread equal the vertical one
  lines: [
    [
      [-Math.sqrt(3), 1],
      [Math.sqrt(3), 1],
    ],
    [
      [-Math.sqrt(3), -1],
      [Math.sqrt(3), -1],
    ],
  ],
  smiley: [
    arc(0, 0, 1, 0, 2 * Math.PI, 60),
    arc(-0.36, 0.32, 0.13, 0, 2 * Math.PI, 12),
    arc(0.36, 0.32, 0.13, 0, 2 * Math.PI, 12),
    arc(0, 0.02, 0.58, (200 * Math.PI) / 180, (340 * Math.PI) / 180, 16),
  ],
};

function distanceToSegments(segments: readonly Segment[], px: number, py: number): number {
  let best = Infinity;
  for (let s = 0; s < segments.length; s++) {
    const seg = segments[s];
    const dx = seg[2] - seg[0];
    const dy = seg[3] - seg[1];
    const len2 = dx * dx + dy * dy;
    let t = len2 > 0 ? ((px - seg[0]) * dx + (py - seg[1]) * dy) / len2 : 0;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
    const ex = px - seg[0] - t * dx;
    const ey = py - seg[1] - t * dy;
    const d2 = ex * ex + ey * ey;
    if (d2 < best) best = d2;
  }
  return Math.sqrt(best);
}

export interface AnnealOptions {
  /** Standard deviation of one proposed nudge, in data units. */
  shake?: number;
  /** Chance of accepting a move away from the shape, at the start and after cooling. */
  hot?: number;
  cold?: number;
  /** Iterations over which the temperature falls from hot to cold. */
  coolOver?: number;
  /** A point this close to the shape may wander freely along it. */
  near?: number;
  /** Points stay inside [lo, hi] in both coordinates. */
  lo?: number;
  hi?: number;
}

/**
 * Simulated annealing towards a target shape under fixed summary statistics.
 *
 * Each iteration nudges one random point. The nudge is kept if it brings the
 * point closer to the shape (or leaves it within `near` of the shape, or,
 * with a probability that cools over time, even if it does not) AND the two
 * means, two standard deviations and the correlation, cut off after two
 * decimal places, are all exactly what they were at the start. A simplified
 * re-implementation of Matejka and Fitzmaurice, "Same Stats, Different
 * Graphs" (2017).
 */
export class ShapeAnnealer {
  readonly x: Float64Array;
  readonly y: Float64Array;
  readonly n: number;
  /** The five statistics at the start, in hundredths, cut off: what every accepted move must reproduce. */
  readonly locked: readonly number[];
  iterations = 0;
  accepted = 0;
  /** Iterations since the target shape was last set; the temperature depends on it. */
  sinceTarget = 0;
  private segments: readonly Segment[] = [];
  private readonly dist: Float64Array;
  private distTotal = 0;
  private sx = 0;
  private sy = 0;
  private sxx = 0;
  private syy = 0;
  private sxy = 0;
  private readonly rng: Rng;
  private readonly opts: Required<AnnealOptions>;

  constructor(x: ArrayLike<number>, y: ArrayLike<number>, segments: readonly Segment[], seed: number, options: AnnealOptions = {}) {
    this.x = Float64Array.from(x);
    this.y = Float64Array.from(y);
    this.n = this.x.length;
    this.dist = new Float64Array(this.n);
    this.rng = mulberry32(seed);
    this.opts = { shake: 0.35, hot: 0.3, cold: 0.01, coolOver: 12000, near: 0.4, lo: 0, hi: 100, ...options };
    this.recount();
    const s = this.stats();
    this.locked = CLOUD_STAT_KEYS.map((k) => hundredths(s[k]));
    this.setTarget(segments);
  }

  /** Aim at a new shape, keeping the points where they are and reheating. */
  setTarget(segments: readonly Segment[]) {
    this.segments = segments;
    this.sinceTarget = 0;
    this.distTotal = 0;
    for (let i = 0; i < this.n; i++) {
      this.dist[i] = segments.length ? distanceToSegments(segments, this.x[i], this.y[i]) : 0;
      this.distTotal += this.dist[i];
    }
  }

  private recount() {
    this.sx = this.sy = this.sxx = this.syy = this.sxy = 0;
    for (let i = 0; i < this.n; i++) {
      this.sx += this.x[i];
      this.sy += this.y[i];
      this.sxx += this.x[i] * this.x[i];
      this.syy += this.y[i] * this.y[i];
      this.sxy += this.x[i] * this.y[i];
    }
  }

  private statsFrom(sx: number, sy: number, sxx: number, syy: number, sxy: number): CloudStats {
    const n = this.n;
    const cxx = sxx - (sx * sx) / n;
    const cyy = syy - (sy * sy) / n;
    const cxy = sxy - (sx * sy) / n;
    return {
      meanX: sx / n,
      meanY: sy / n,
      sdX: Math.sqrt(cxx / (n - 1)),
      sdY: Math.sqrt(cyy / (n - 1)),
      r: cxy / Math.sqrt(cxx * cyy),
    };
  }

  /** The current statistics, from running sums that are refreshed from the points every few thousand moves. */
  stats(): CloudStats {
    return this.statsFrom(this.sx, this.sy, this.sxx, this.syy, this.sxy);
  }

  /** Whether the current statistics still match the starting ones to two decimal places. */
  holds(): boolean {
    const s = cloudStats(this.x, this.y);
    return CLOUD_STAT_KEYS.every((k, i) => hundredths(s[k]) === this.locked[i]);
  }

  /** The average distance from a point to the nearest part of the target shape. */
  meanDistance(): number {
    return this.distTotal / this.n;
  }

  /** The chance, right now, of accepting a move that takes a point further from the shape. */
  temperature(): number {
    const { hot, cold, coolOver } = this.opts;
    const t = Math.min(1, this.sinceTarget / coolOver);
    return cold + (hot - cold) * (1 - t) * (1 - t);
  }

  /** Run `count` iterations. */
  step(count: number) {
    if (this.segments.length === 0) return;
    const { shake, near, lo, hi } = this.opts;
    const { x, y, dist, rng, n, locked } = this;
    for (let it = 0; it < count; it++) {
      this.iterations++;
      this.sinceTarget++;
      if (this.iterations % 4096 === 0) this.recount();
      const i = Math.floor(rng() * n);
      const nx = x[i] + shake * randn(rng);
      const ny = y[i] + shake * randn(rng);
      if (nx < lo || nx > hi || ny < lo || ny > hi) continue;
      const d = distanceToSegments(this.segments, nx, ny);
      if (!(d < dist[i] || d < near || rng() < this.temperature())) continue;
      const sx = this.sx + nx - x[i];
      const sy = this.sy + ny - y[i];
      const sxx = this.sxx + nx * nx - x[i] * x[i];
      const syy = this.syy + ny * ny - y[i] * y[i];
      const sxy = this.sxy + nx * ny - x[i] * y[i];
      const s = this.statsFrom(sx, sy, sxx, syy, sxy);
      if (
        hundredths(s.meanX) !== locked[0] ||
        hundredths(s.meanY) !== locked[1] ||
        hundredths(s.sdX) !== locked[2] ||
        hundredths(s.sdY) !== locked[3] ||
        hundredths(s.r) !== locked[4]
      ) {
        continue;
      }
      this.sx = sx;
      this.sy = sy;
      this.sxx = sxx;
      this.syy = syy;
      this.sxy = sxy;
      this.distTotal += d - dist[i];
      dist[i] = d;
      x[i] = nx;
      y[i] = ny;
      this.accepted++;
    }
  }
}

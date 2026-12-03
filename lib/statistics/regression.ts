/**
 * Straight-line regression for the Regression lesson: what "best line" can
 * mean, the two regression lines of a cloud and regression to the mean,
 * bands around a fitted line, and the diagnostics that say how much one
 * point is deciding the answer.
 */

import { correlation, fitLine, mean, median, sd, type LineFit } from './describe';
import { tQuantile } from './distributions';
import { correlatedNormals, randn, type Rng } from './random';

/** The line y = intercept + slope · x. */
export interface Line {
  slope: number;
  intercept: number;
}

/**
 * What a line is asked to make small:
 *  - vertical:   the sum of squared vertical distances (regression of y on x)
 *  - horizontal: the sum of squared horizontal distances (regression of x on y)
 *  - absolute:   the sum of absolute vertical distances (least absolute deviations)
 */
export type Criterion = 'vertical' | 'horizontal' | 'absolute';

/** The total a line scores under a criterion; smaller is better. */
export function lineLoss(
  xs: ArrayLike<number>,
  ys: ArrayLike<number>,
  line: Line,
  criterion: Criterion = 'vertical',
): number {
  let total = 0;
  for (let i = 0; i < xs.length; i++) {
    const e = ys[i] - line.intercept - line.slope * xs[i];
    total += criterion === 'absolute' ? Math.abs(e) : e * e;
  }
  // A horizontal miss is the vertical miss divided by the slope.
  return criterion === 'horizontal' ? total / (line.slope * line.slope) : total;
}

/** The sum of squared vertical residuals of the data about any line. */
export function sumOfSquares(xs: ArrayLike<number>, ys: ArrayLike<number>, line: Line): number {
  return lineLoss(xs, ys, line, 'vertical');
}

/** The sum of squared deviations of the values from their own mean. */
export function totalSquares(values: ArrayLike<number>): number {
  const m = mean(values);
  let total = 0;
  for (let i = 0; i < values.length; i++) total += (values[i] - m) ** 2;
  return total;
}

/**
 * The least-absolute-deviations line, found exactly: some best line passes
 * through two of the data points, so every pair is tried. Cubic in n, which
 * is fine for the few dozen points of a hand-made scatter.
 */
export function ladLine(xs: ArrayLike<number>, ys: ArrayLike<number>): Line {
  const n = xs.length;
  let best: Line = { slope: 0, intercept: median(ys) };
  let bestLoss = lineLoss(xs, ys, best, 'absolute');
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (xs[i] === xs[j]) continue;
      const slope = (ys[j] - ys[i]) / (xs[j] - xs[i]);
      const candidate = { slope, intercept: ys[i] - slope * xs[i] };
      const loss = lineLoss(xs, ys, candidate, 'absolute');
      if (loss < bestLoss - 1e-12) {
        best = candidate;
        bestLoss = loss;
      }
    }
  }
  return best;
}

/** The line that minimises the chosen criterion, written as y against x. */
export function bestLine(xs: ArrayLike<number>, ys: ArrayLike<number>, criterion: Criterion = 'vertical'): Line {
  if (criterion === 'absolute') return ladLine(xs, ys);
  if (criterion === 'horizontal') {
    // Fit x = c + d·y, then turn it round.
    const f = fitLine(ys, xs);
    return { slope: 1 / f.slope, intercept: -f.intercept / f.slope };
  }
  const f = fitLine(xs, ys);
  return { slope: f.slope, intercept: f.intercept };
}

export interface RegressionLines {
  meanX: number;
  meanY: number;
  sdX: number;
  sdY: number;
  r: number;
  /** Predicting y from x: y = intercept + slope · x, with slope r · sdY / sdX. */
  yOnX: Line;
  /** Predicting x from y: x = intercept + slope · y, with slope r · sdX / sdY. */
  xOnY: Line;
  /** The SD line through the centre, y against x, with slope ± sdY / sdX. */
  sdLine: Line;
}

/** The three lines through the centre of a cloud: both regressions and the SD line. */
export function regressionLines(xs: ArrayLike<number>, ys: ArrayLike<number>): RegressionLines {
  const meanX = mean(xs);
  const meanY = mean(ys);
  const sdX = sd(xs);
  const sdY = sd(ys);
  const r = correlation(xs, ys);
  const through = (slope: number, cx: number, cy: number): Line => ({ slope, intercept: cy - slope * cx });
  return {
    meanX,
    meanY,
    sdX,
    sdY,
    r,
    yOnX: through((r * sdY) / sdX, meanX, meanY),
    xOnY: through((r * sdX) / sdY, meanY, meanX),
    sdLine: through(((r < 0 ? -1 : 1) * sdY) / sdX, meanX, meanY),
  };
}

// ---------------------------------------------------------------------------
// Regression to the mean
// ---------------------------------------------------------------------------

export interface HeightPopulation {
  parent: number[];
  child: number[];
}

/**
 * Simulated parent and adult-child heights: bivariate normal, the same mean
 * and standard deviation in both generations, correlation r. In the spirit
 * of Galton's 1886 table, but not his data.
 */
export function heightPopulation(rng: Rng, n: number, r: number, centre = 170, spread = 7): HeightPopulation {
  const parent = new Array<number>(n);
  const child = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const [a, b] = correlatedNormals(rng, r);
    parent[i] = centre + spread * a;
    child[i] = centre + spread * b;
  }
  return { parent, child };
}

export interface Strip {
  count: number;
  /** Mean of the selecting variable among those selected. */
  meanSelected: number;
  /** Mean of the other variable among those selected. */
  meanOther: number;
  /** The other variable's values for those selected. */
  others: number[];
}

/** Everyone whose `select` value lies in [lo, hi], and what their `other` values look like. */
export function strip(select: ArrayLike<number>, other: ArrayLike<number>, lo: number, hi: number): Strip {
  const others: number[] = [];
  let total = 0;
  for (let i = 0; i < select.length; i++) {
    if (select[i] >= lo && select[i] <= hi) {
      others.push(other[i]);
      total += select[i];
    }
  }
  return { count: others.length, meanSelected: total / others.length, meanOther: mean(others), others };
}

export interface TestRetest {
  skill: number[];
  test1: number[];
  test2: number[];
}

/**
 * Two sittings of a test. Each score is a lasting skill plus luck that is
 * drawn afresh at each sitting; `skillShare` is the fraction of the score
 * variance that is skill. Scores have the given mean and standard deviation
 * at both sittings, and nothing happens between them.
 */
export function testRetest(rng: Rng, n: number, skillShare: number, centre = 100, spread = 15): TestRetest {
  const a = Math.sqrt(skillShare);
  const b = Math.sqrt(1 - skillShare);
  const skill = new Array<number>(n);
  const test1 = new Array<number>(n);
  const test2 = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const s = a * randn(rng);
    skill[i] = centre + spread * s;
    test1[i] = centre + spread * (s + b * randn(rng));
    test2[i] = centre + spread * (s + b * randn(rng));
  }
  return { skill, test1, test2 };
}

/** Indices of the top or bottom `fraction` of the scores. */
export function tail(scores: ArrayLike<number>, fraction: number, end: 'top' | 'bottom'): number[] {
  const order = Array.from({ length: scores.length }, (_, i) => i).sort((i, j) => scores[i] - scores[j]);
  const k = Math.max(1, Math.round(fraction * scores.length));
  return end === 'bottom' ? order.slice(0, k) : order.slice(order.length - k);
}

/** The mean of the values at the given indices. */
export function meanAt(values: ArrayLike<number>, indices: readonly number[]): number {
  let total = 0;
  for (const i of indices) total += values[i];
  return total / indices.length;
}

// ---------------------------------------------------------------------------
// Bands
// ---------------------------------------------------------------------------

export interface Band {
  fitted: number;
  /** Confidence interval for the mean response at this x. */
  meanLow: number;
  meanHigh: number;
  /** Prediction interval for one new observation at this x. */
  newLow: number;
  newHigh: number;
}

/**
 * Fit the least-squares line and return a function giving, at any x, the
 * fitted value with the confidence interval for the line's height there and
 * the wider prediction interval for a new observation.
 */
export function lineBands(xs: ArrayLike<number>, ys: ArrayLike<number>, level = 0.95): (x: number) => Band {
  const fit = fitLine(xs, ys);
  const n = fit.n;
  const mx = mean(xs);
  const sxx = totalSquares(xs);
  const t = tQuantile(1 - (1 - level) / 2, n - 2);
  return (x) => {
    const fitted = fit.intercept + fit.slope * x;
    const h = 1 / n + (x - mx) ** 2 / sxx;
    const halfMean = t * fit.sigma * Math.sqrt(h);
    const halfNew = t * fit.sigma * Math.sqrt(1 + h);
    return {
      fitted,
      meanLow: fitted - halfMean,
      meanHigh: fitted + halfMean,
      newLow: fitted - halfNew,
      newHigh: fitted + halfNew,
    };
  };
}

// ---------------------------------------------------------------------------
// Leverage and influence
// ---------------------------------------------------------------------------

export interface Diagnostics {
  fit: LineFit;
  /** h: how far each x is from the mean of x, on a scale from 1/n to 1. */
  leverage: number[];
  /**
   * Externally studentised residuals: each residual divided by its standard
   * error, with the noise level estimated from the other points. NaN for a
   * point with leverage 1, whose residual is zero whatever its y.
   */
  studentised: number[];
  /** Cook's distance. Infinity for a point with leverage 1. */
  cook: number[];
}

/** Leverage, studentised residuals and Cook's distance for every point of a straight-line fit. */
export function diagnostics(xs: ArrayLike<number>, ys: ArrayLike<number>): Diagnostics {
  const fit = fitLine(xs, ys);
  const n = fit.n;
  const s2 = fit.sigma * fit.sigma;
  const studentised = new Array<number>(n);
  const cook = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const h = fit.leverage[i];
    if (1 - h < 1e-9) {
      studentised[i] = NaN;
      cook[i] = Infinity;
      continue;
    }
    const e = fit.residuals[i];
    // Internally standardised residual, then the deleted-variance version.
    const internal2 = (e * e) / (s2 * (1 - h));
    cook[i] = (internal2 / 2) * (h / (1 - h));
    studentised[i] = Math.sign(e) * Math.sqrt((internal2 * (n - 3)) / Math.max(1e-12, n - 2 - internal2));
  }
  return { fit, leverage: fit.leverage, studentised, cook };
}

/** The least-squares line with point i left out; null if the remaining x values are all equal. */
export function lineWithout(xs: ArrayLike<number>, ys: ArrayLike<number>, i: number): Line | null {
  const rx: number[] = [];
  const ry: number[] = [];
  for (let j = 0; j < xs.length; j++) {
    if (j === i) continue;
    rx.push(xs[j]);
    ry.push(ys[j]);
  }
  if (rx.length < 2 || totalSquares(rx) < 1e-12) return null;
  const f = fitLine(rx, ry);
  return { slope: f.slope, intercept: f.intercept };
}

/**
 * The Theil–Sen line: the slope is the median of the slopes between every
 * pair of points, the intercept the median of y − slope · x. Up to about 29%
 * of the points can be moved anywhere without carrying the line away.
 */
export function theilSen(xs: ArrayLike<number>, ys: ArrayLike<number>): Line {
  const slopes: number[] = [];
  for (let i = 0; i < xs.length; i++) {
    for (let j = i + 1; j < xs.length; j++) {
      if (xs[i] !== xs[j]) slopes.push((ys[j] - ys[i]) / (xs[j] - xs[i]));
    }
  }
  const slope = slopes.length ? median(slopes) : 0;
  const offsets = Array.from({ length: xs.length }, (_, i) => ys[i] - slope * xs[i]);
  return { slope, intercept: median(offsets) };
}

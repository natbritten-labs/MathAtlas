/**
 * Monetary policy: the market for reserves and the Fed's administered
 * rates, the Taylor rule against the actual federal funds rate, and a
 * small estimated model of the US economy (after Rudebusch and Svensson,
 * 1999) in which a different rule can be replayed against history's shocks.
 */

import { POTENTIAL_GDP_Q, REAL_GDP_Q, GDP_DEFLATOR_Q } from './data/national-accounts';
import { CORE_PCE_PRICE_Q, CPI_Q, PCE_PRICE_Q } from './data/prices';
import { FED_FUNDS_Q } from './data/money';
import { combine, leastSquares, percentChange, startYear, timeAt, valueAt, type Series } from './series';

/* ---------------- the market for reserves ---------------- */

export interface CorridorSettings {
  /** Interest on reserve balances, percent. */
  iorb: number;
  /** Overnight reverse repo rate (the floor for non-banks), percent. */
  rrp: number;
  /** Discount window (primary credit) rate, percent: the ceiling. */
  discount: number;
  /** Reserves banks need before they stop paying up for more, $bn (the "scarcity" scale). */
  scale: number;
}

/**
 * The overnight rate banks pay for reserves when the Fed supplies `reserves`
 * ($bn). With scarce reserves banks bid the rate up toward the discount
 * rate; with ample reserves nobody lends below what the Fed pays, so the rate
 * settles a little under interest on reserves, held up by the reverse repo
 * floor.
 */
export function fundsRate(reserves: number, s: CorridorSettings): number {
  const floor = Math.max(s.rrp, s.iorb - 0.07);
  const ceiling = Math.max(s.discount, floor);
  const R = Math.max(0, reserves);
  return floor + (ceiling - floor) * Math.exp(-R / Math.max(1, s.scale));
}

/** Reserves at which the demand curve has flattened to within `tol` of the floor: where "ample" begins. */
export function ampleThreshold(s: CorridorSettings, tol = 0.05): number {
  const floor = Math.max(s.rrp, s.iorb - 0.07);
  const gap = Math.max(s.discount, floor) - floor;
  return gap > tol ? s.scale * Math.log(gap / tol) : 0;
}

/* ---------------- the Taylor rule ---------------- */

export type InflationMeasure = 'corePce' | 'pce' | 'cpi' | 'deflator';

const PRICE_INDEX: Record<InflationMeasure, Series> = {
  corePce: CORE_PCE_PRICE_Q,
  pce: PCE_PRICE_Q,
  cpi: CPI_Q,
  deflator: GDP_DEFLATOR_Q,
};

/** Four-quarter inflation, percent, for a measure. */
export function inflation4q(measure: InflationMeasure): Series {
  return percentChange(PRICE_INDEX[measure], 4);
}

/** The output gap: real GDP relative to CBO potential, percent. */
export function outputGap(): Series {
  return combine(REAL_GDP_Q, POTENTIAL_GDP_Q, (y, p) => (100 * (y - p)) / p);
}

export interface TaylorParams {
  /** Neutral real rate, percent. */
  rStar: number;
  /** Inflation target, percent. */
  piStar: number;
  /** Weight on the inflation gap (Taylor: 0.5). */
  a: number;
  /** Weight on the output gap (Taylor: 0.5). */
  b: number;
  /** Smoothing: weight on last quarter's rate (0 = none). */
  inertia?: number;
  /** Floor the prescription at zero. */
  zlb?: boolean;
}

/** The rule's prescription for given inflation and output gap. */
export function taylorRate(pi: number, gap: number, p: TaylorParams): number {
  return p.rStar + pi + p.a * (pi - p.piStar) + p.b * gap;
}

/** Taylor's 1993 settings. */
export const TAYLOR_1993: TaylorParams = { rStar: 2, piStar: 2, a: 0.5, b: 0.5 };

export interface TaylorComparison {
  t: number[];
  rule: number[];
  actual: number[];
  inflation: number[];
  gap: number[];
  /** Root-mean-square gap between rule and actual, points. */
  rmse: number;
  /** Mean of rule − actual: positive means policy was looser than the rule. */
  meanGap: number;
}

/** The rule against the actual quarterly federal funds rate over [from, to). */
export function compareTaylor(p: TaylorParams, measure: InflationMeasure, from: number, to: number): TaylorComparison {
  const pi = inflation4q(measure);
  const gap = outputGap();
  const out: TaylorComparison = { t: [], rule: [], actual: [], inflation: [], gap: [], rmse: 0, meanGap: 0 };
  let prev: number | null = null;
  for (let t = from; t < to - 1e-9; t += 0.25) {
    const x = valueAt(pi, t);
    const g = valueAt(gap, t);
    const ff = valueAt(FED_FUNDS_Q, t);
    if (x === null || g === null || ff === null) continue;
    let r = taylorRate(x, g, p);
    const rho = p.inertia ?? 0;
    if (rho > 0) r = rho * (prev ?? ff) + (1 - rho) * r;
    if (p.zlb) r = Math.max(0, r);
    prev = r;
    out.t.push(t);
    out.rule.push(r);
    out.actual.push(ff);
    out.inflation.push(x);
    out.gap.push(g);
  }
  const n = out.t.length;
  if (n) {
    let ss = 0;
    let s = 0;
    for (let i = 0; i < n; i++) {
      ss += (out.rule[i] - out.actual[i]) ** 2;
      s += out.rule[i] - out.actual[i];
    }
    out.rmse = Math.sqrt(ss / n);
    out.meanGap = s / n;
  }
  return out;
}

/* ---------------- a small model of the economy ---------------- */

export interface ModelData {
  t: number[];
  /** Quarterly core PCE inflation, annualised, percent. */
  pi: number[];
  /** Output gap, percent. */
  y: number[];
  /** Federal funds rate, quarterly average, percent. */
  i: number[];
}

/** Aligned quarterly model data: inflation, output gap and funds rate where all exist. */
export function modelData(): ModelData {
  const p = CORE_PCE_PRICE_Q;
  const gap = outputGap();
  const out: ModelData = { t: [], pi: [], y: [], i: [] };
  const t0 = Math.max(startYear(p) + 0.25, startYear(gap), startYear(FED_FUNDS_Q));
  for (let t = t0; ; t += 0.25) {
    const p1 = valueAt(p, t);
    const p0 = valueAt(p, t - 0.25);
    const g = valueAt(gap, t);
    const ff = valueAt(FED_FUNDS_Q, t);
    if (p1 === null || p0 === null || g === null || ff === null) {
      if (t > timeAt(p, p.values.length - 1)) break;
      if (out.t.length) break;
      continue;
    }
    out.t.push(t);
    out.pi.push(400 * Math.log(p1 / p0));
    out.y.push(g);
    out.i.push(ff);
  }
  return out;
}

export interface ModelCoefficients {
  /** Phillips curve: weights on inflation in the last four quarters (sum to 1) and on the output gap. */
  a: [number, number, number, number];
  b: number;
  /** IS curve: constant, two lags of the gap and the real-rate effect. */
  c0: number;
  c1: number;
  c2: number;
  d: number;
  /** Neutral real rate implied by the IS curve's constant: c0/d. */
  rStar: number;
}

const avg4 = (xs: readonly number[], k: number) => (xs[k] + xs[k - 1] + xs[k - 2] + xs[k - 3]) / 4;

/**
 * Estimate the model by least squares over quarters whose start lies in
 * [from, to):
 *   π(t+1) = a1 π(t) + a2 π(t−1) + a3 π(t−2) + a4 π(t−3) + b y(t),  a1+…+a4 = 1
 *   y(t+1) = c0 + c1 y(t) + c2 y(t−1) − d (ī(t) − π̄(t))
 * where bars are four-quarter averages, as in Rudebusch and Svensson (1999).
 */
export function estimateModel(data: ModelData, from = 1962, to = 2020): ModelCoefficients {
  const Xp: number[][] = [];
  const yp: number[] = [];
  const Xy: number[][] = [];
  const yy: number[] = [];
  for (let k = 3; k < data.t.length - 1; k++) {
    if (data.t[k] < from || data.t[k] >= to) continue;
    const { pi, y, i } = data;
    Xp.push([pi[k] - pi[k - 3], pi[k - 1] - pi[k - 3], pi[k - 2] - pi[k - 3], y[k]]);
    yp.push(pi[k + 1] - pi[k - 3]);
    Xy.push([1, y[k], y[k - 1], -(avg4(i, k) - avg4(pi, k))]);
    yy.push(y[k + 1]);
  }
  const P = leastSquares(Xp, yp).beta;
  const I = leastSquares(Xy, yy).beta;
  const a: [number, number, number, number] = [P[0], P[1], P[2], 1 - P[0] - P[1] - P[2]];
  return { a, b: P[3], c0: I[0], c1: I[1], c2: I[2], d: I[3], rStar: I[3] !== 0 ? I[0] / I[3] : NaN };
}

function predictPi(c: ModelCoefficients, pi: readonly number[], y: readonly number[], k: number) {
  return c.a[0] * pi[k] + c.a[1] * pi[k - 1] + c.a[2] * pi[k - 2] + c.a[3] * pi[k - 3] + c.b * y[k];
}

function predictY(c: ModelCoefficients, pi: readonly number[], y: readonly number[], i: readonly number[], k: number) {
  return c.c0 + c.c1 * y[k] + c.c2 * y[k - 1] - c.d * (avg4(i, k) - avg4(pi, k));
}

export interface Counterfactual {
  t: number[];
  actual: { i: number[]; pi4: number[]; y: number[] };
  rule: { i: number[]; pi4: number[]; y: number[] };
  /** True if the replay ran away (inflation or the gap beyond ±40). */
  diverged: boolean;
}

const LIMIT = 40;

/**
 * Replay history from `start` with the funds rate set by a Taylor rule,
 * feeding the model the same shocks (its residuals) that the actual economy
 * received. Before `start`, everything is actual. Returns four-quarter
 * inflation, the gap and the rate on both paths over [start − 2, end).
 */
export function counterfactual(
  data: ModelData,
  coef: ModelCoefficients,
  p: TaylorParams,
  start: number,
  end: number
): Counterfactual {
  const n = data.t.length;
  const pi = [...data.pi];
  const y = [...data.y];
  const i = [...data.i];
  let diverged = false;
  const first = data.t.findIndex((t) => t >= start - 1e-9);
  const k0 = first < 0 ? n : Math.max(4, first);
  for (let k = k0; k < n; k++) {
    if (data.t[k] >= end) break;
    // this quarter's rate responds to this quarter's (counterfactual) conditions
    const pi4 = avg4(pi, k);
    let r = taylorRate(pi4, y[k], p);
    const rho = p.inertia ?? 0;
    if (rho > 0) r = rho * i[k - 1] + (1 - rho) * r;
    if (p.zlb) r = Math.max(0.1, r);
    i[k] = Math.max(-LIMIT, Math.min(LIMIT, r));
    if (k + 1 < n) {
      const shockPi = data.pi[k + 1] - predictPi(coef, data.pi, data.y, k);
      const shockY = data.y[k + 1] - predictY(coef, data.pi, data.y, data.i, k);
      pi[k + 1] = predictPi(coef, pi, y, k) + shockPi;
      y[k + 1] = predictY(coef, pi, y, i, k) + shockY;
      if (Math.abs(pi[k + 1]) > LIMIT || Math.abs(y[k + 1]) > LIMIT) {
        diverged = true;
        pi[k + 1] = Math.max(-LIMIT, Math.min(LIMIT, pi[k + 1]));
        y[k + 1] = Math.max(-LIMIT, Math.min(LIMIT, y[k + 1]));
      }
    }
  }
  const out: Counterfactual = { t: [], actual: { i: [], pi4: [], y: [] }, rule: { i: [], pi4: [], y: [] }, diverged };
  for (let k = 3; k < n; k++) {
    if (data.t[k] < start - 2 || data.t[k] >= end) continue;
    out.t.push(data.t[k]);
    out.actual.i.push(data.i[k]);
    out.actual.pi4.push(avg4(data.pi, k));
    out.actual.y.push(data.y[k]);
    out.rule.i.push(i[k]);
    out.rule.pi4.push(avg4(pi, k));
    out.rule.y.push(y[k]);
  }
  return out;
}

/** Mean squared deviation of inflation from target plus λ times the gap squared: a central banker's scorecard. */
export function policyLoss(pi4: readonly number[], gap: readonly number[], piStar: number, lambda = 1): number {
  const n = Math.min(pi4.length, gap.length);
  if (!n) return 0;
  let s = 0;
  for (let k = 0; k < n; k++) s += (pi4[k] - piStar) ** 2 + lambda * gap[k] ** 2;
  return s / n;
}

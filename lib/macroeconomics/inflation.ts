/**
 * Inflation: the quantity equation MV = PY on US data, the velocity of
 * money and what moves it, and Phillip Cagan's model of hyperinflation.
 */

import { M2_M, TBILL_3M_M } from './data/money';
import { GDP_A, GDP_DEFLATOR_Q, NOMINAL_GDP_Q, REAL_GDP_A } from './data/national-accounts';
import { annualAverage, combine, ols, quarterlyAverage, valueAt, type Fit, type Series } from './series';

const M2_A = annualAverage(M2_M);
const DEFLATOR_A = annualAverage(GDP_DEFLATOR_Q);

/** First and last years with annual M2, nominal and real GDP, and the deflator. */
export function quantityYears(): { first: number; last: number } {
  let first = 1900;
  while (first < 2100 && (valueAt(M2_A, first) === null || valueAt(DEFLATOR_A, first) === null)) first++;
  let last = 2100;
  while (last > first && (valueAt(M2_A, last) === null || valueAt(GDP_A, last) === null || valueAt(DEFLATOR_A, last) === null)) last--;
  return { first, last };
}

export interface QuantityWindow {
  from: number;
  to: number;
  /** Average annual growth, percent, of money, velocity, prices and real output. */
  money: number;
  velocity: number;
  prices: number;
  output: number;
}

const growth = (s: Series, a: number, b: number) => {
  const x = valueAt(s, a);
  const y = valueAt(s, b);
  return x && y ? (Math.pow(y / x, 1 / (b - a)) - 1) * 100 : NaN;
};

/**
 * Average growth of each term of MV = PY between two years. In log growth
 * rates the identity is exact: m + v = p + y. With compound rates, as here,
 * (1+m)(1+v) = (1+p)(1+y).
 */
export function quantityWindow(from: number, to: number): QuantityWindow {
  const velocityA = combine(GDP_A, M2_A, (y, m) => y / m);
  return {
    from,
    to,
    money: growth(M2_A, from, to),
    velocity: growth(velocityA, from, to),
    prices: growth(DEFLATOR_A, from, to),
    output: growth(REAL_GDP_A, from, to),
  };
}

/** Consecutive windows of `length` years ending at the last year. */
export function quantityWindows(length: number): QuantityWindow[] {
  const { first, last } = quantityYears();
  const out: QuantityWindow[] = [];
  for (let end = last; end - length >= first; end -= length) out.unshift(quantityWindow(end - length, end));
  return out;
}

/** Quarterly M2 velocity: nominal GDP over M2. */
export function velocityQ(): Series {
  return combine(NOMINAL_GDP_Q, quarterlyAverage(M2_M), (y, m) => y / m);
}

/**
 * Velocity against the opportunity cost of holding money (the 3-month
 * Treasury bill rate), quarter by quarter between two years. Returns the
 * points and a fit of velocity on the rate.
 */
export function velocityVsRate(from: number, to: number): { points: { t: number; rate: number; v: number }[]; fit: Fit } {
  const v = velocityQ();
  const r = quarterlyAverage(TBILL_3M_M);
  const pts: { t: number; rate: number; v: number }[] = [];
  for (let t = from; t < to; t += 0.25) {
    const a = valueAt(v, t);
    const b = valueAt(r, t);
    if (a !== null && b !== null) pts.push({ t, rate: b, v: a });
  }
  return {
    points: pts,
    fit: ols(
      pts.map((p) => p.rate),
      pts.map((p) => p.v)
    ),
  };
}

/* ---------------- hyperinflation ---------------- */

/** Equivalent daily rate (percent) of a monthly rate, compounding over a 30-day month (Hanke and Krus's convention). */
export function dailyRate(monthlyPercent: number): number {
  return (Math.pow(1 + monthlyPercent / 100, 1 / 30) - 1) * 100;
}

/** Days for prices to double at a monthly rate, with the average month of 30.4 days (Hanke and Krus's convention). */
export function doublingDays(monthlyPercent: number): number {
  const g = Math.log(1 + monthlyPercent / 100);
  return g > 0 ? (30.4 * Math.LN2) / g : Infinity;
}

export interface CaganSettings {
  /** Monthly money growth, percent. */
  moneyGrowth: number;
  /** Semi-elasticity of real money demand to expected inflation (per unit of monthly inflation, as a fraction). */
  alpha: number;
  /** Speed at which expectations adapt each month (0–1). */
  beta: number;
  /** Month at which money growth switches on (before it, zero). */
  onset?: number;
  /** Month at which a stabilisation stops money growth (none if undefined). */
  stopAt?: number;
}

export interface CaganPath {
  month: number[];
  /** Actual monthly inflation, percent. */
  inflation: number[];
  /** Expected monthly inflation, percent. */
  expected: number[];
  /** Real money balances relative to the start (1 = unchanged). */
  realMoney: number[];
  /** Real seigniorage: money growth times real balances, percent of the starting real money stock per month. */
  seigniorage: number[];
  /** Did inflation run away (beyond 10⁶ % a month)? */
  explosive: boolean;
}

/**
 * Cagan (1956) with adaptive expectations, in discrete months:
 *   log(M/P) = −α·πᵉ                (demand for real money)
 *   πᵉ(t+1) = πᵉ(t) + β(π(t) − πᵉ(t))
 * Money grows at μ, so π(t) = μ(t) + α(πᵉ(t) − πᵉ(t−1)). Expected inflation
 * then follows πᵉ(t+1) = (1 − β + αβ)πᵉ(t) − αβ·πᵉ(t−1) + βμ(t), which is
 * stable only when αβ < 1: Cagan's condition. Past it, a burst of money
 * growth sets off inflation that feeds on its own expectations.
 */
export function caganPath(s: CaganSettings, months: number): CaganPath {
  const alpha = Math.max(0, s.alpha);
  const beta = Math.min(1, Math.max(0, s.beta));
  const out: CaganPath = { month: [], inflation: [], expected: [], realMoney: [], seigniorage: [], explosive: false };
  const cap = Math.log(1e4);
  let pe = 0; // expected inflation this month, log rate
  let pePrev = 0;
  for (let t = 0; t <= months; t++) {
    const on = t >= (s.onset ?? 0) && (s.stopAt === undefined || t < s.stopAt);
    const mu = on ? Math.log(1 + Math.max(0, s.moneyGrowth) / 100) : 0;
    const pi = mu + alpha * (pe - pePrev);
    const real = Math.exp(-alpha * pe);
    out.month.push(t);
    out.inflation.push((Math.exp(Math.max(-cap, Math.min(cap, pi))) - 1) * 100);
    out.expected.push((Math.exp(Math.max(-cap, Math.min(cap, pe))) - 1) * 100);
    out.realMoney.push(real);
    out.seigniorage.push((Math.exp(mu) - 1) * real * 100);
    if (!Number.isFinite(pi) || Math.abs(pi) > cap) {
      out.explosive = true;
      break;
    }
    pePrev = pe;
    pe = pe + beta * (pi - pe);
  }
  return out;
}

/**
 * Steady-state seigniorage when money grows at μ (log rate per month) and
 * inflation has caught up: μ·exp(−αμ). It peaks at μ = 1/α, so printing
 * faster than that raises less real revenue: the inflation-tax Laffer curve.
 */
export function steadySeigniorage(muLog: number, alpha: number): number {
  return muLog * Math.exp(-alpha * muLog);
}

/** The revenue-maximising monthly money growth rate, percent: exp(1/α) − 1. */
export function revenueMaximisingGrowth(alpha: number): number {
  return alpha > 0 ? (Math.exp(1 / alpha) - 1) * 100 : Infinity;
}

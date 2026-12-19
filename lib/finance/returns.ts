/** Statistics of returns, daily data decoding, and seeded return simulations. */
import { mulberry32, randn } from '@/lib/rl/random';
import { normalCdf } from '@/lib/statistics/distributions';
import { STOCK_FUND_GAPS, STOCK_FUND_PRICES, STOCK_FUND_START } from './data/stock-fund-daily';
import { SWISS_FRANC_GAPS, SWISS_FRANC_RATES, SWISS_FRANC_START } from './data/swiss-franc-daily';

export function average(xs: readonly number[]): number {
  return xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0;
}

/** Sample standard deviation (n − 1). */
export function stdev(xs: readonly number[]): number {
  if (xs.length < 2) return 0;
  const m = average(xs);
  return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / (xs.length - 1));
}

/** Compound average return; −1 once anything has lost everything. */
export function geometricMean(returns: readonly number[]): number {
  if (!returns.length) return 0;
  let logs = 0;
  for (const r of returns) {
    if (r <= -1) return -1;
    logs += Math.log1p(r);
  }
  return Math.expm1(logs / returns.length);
}

export function covariance(a: readonly number[], b: readonly number[]): number {
  const n = Math.min(a.length, b.length);
  if (n < 2) return 0;
  const ma = average(a.slice(0, n));
  const mb = average(b.slice(0, n));
  let s = 0;
  for (let i = 0; i < n; i++) s += (a[i] - ma) * (b[i] - mb);
  return s / (n - 1);
}

export function correlation(a: readonly number[], b: readonly number[]): number {
  const d = stdev(a) * stdev(b);
  return d > 0 ? covariance(a, b) / d : 0;
}

/** Simple returns between consecutive prices. */
export function simpleReturns(prices: readonly number[]): number[] {
  return prices.slice(1).map((p, i) => p / prices[i] - 1);
}

/** Wealth from 1, after each return. */
export function wealthPath(returns: readonly number[], start = 1): number[] {
  const out = [start];
  for (const r of returns) out.push(out[out.length - 1] * Math.max(0, 1 + r));
  return out;
}

/** The deepest fall from a previous high, as a positive fraction, with the indices it ran between. */
export function maxDrawdown(path: readonly number[]): { depth: number; from: number; to: number } {
  let peak = 0;
  let best = { depth: 0, from: 0, to: 0 };
  for (let i = 1; i < path.length; i++) {
    if (path[i] > path[peak]) peak = i;
    const depth = path[peak] > 0 ? 1 - path[i] / path[peak] : 0;
    if (depth > best.depth) best = { depth, from: peak, to: i };
  }
  return best;
}

/** Kurtosis (3 for a normal distribution). */
export function kurtosis(xs: readonly number[]): number {
  const m = average(xs);
  let m2 = 0;
  let m4 = 0;
  for (const x of xs) {
    const d = (x - m) ** 2;
    m2 += d;
    m4 += d * d;
  }
  return m2 > 0 ? (m4 * xs.length) / (m2 * m2) : 3;
}

/** Autocorrelation at a lag. */
export function autocorrelation(xs: readonly number[], lag: number): number {
  const m = average(xs);
  let num = 0;
  let den = 0;
  for (let i = 0; i < xs.length; i++) {
    den += (xs[i] - m) ** 2;
    if (i >= lag) num += (xs[i] - m) * (xs[i - lag] - m);
  }
  return den > 0 ? num / den : 0;
}

export interface DailySeries {
  /** Decimal years, one per price. */
  times: number[];
  /** ISO dates, one per price. */
  dates: string[];
  prices: readonly number[];
}

function decode(start: string, gaps: string, prices: readonly number[]): DailySeries {
  let day = Date.parse(`${start}T00:00:00Z`);
  const dates = [start];
  for (const g of gaps) {
    day += +g * 86400000;
    dates.push(new Date(day).toISOString().slice(0, 10));
  }
  const times = dates.map((d) => {
    const y = +d.slice(0, 4);
    const y0 = Date.UTC(y, 0, 1);
    return y + (Date.parse(`${d}T00:00:00Z`) - y0) / (Date.UTC(y + 1, 0, 1) - y0);
  });
  return { times, dates, prices };
}

/** The US stock fund, daily from 2003 to April 2023. */
export const STOCK_FUND: DailySeries = decode(STOCK_FUND_START, STOCK_FUND_GAPS, STOCK_FUND_PRICES);

/** What one Swiss franc costs in US dollars, daily from 2003. */
export const SWISS_FRANC: DailySeries = decode(
  SWISS_FRANC_START,
  SWISS_FRANC_GAPS,
  SWISS_FRANC_RATES.map((r) => 1 / r)
);

/** Yearly log returns of a lognormal model: mean simple growth `mu`, volatility `sigma`. */
export function lognormalReturns(mu: number, sigma: number, n: number, seed: number): number[] {
  const rng = mulberry32(seed);
  const drift = Math.log1p(mu) - (sigma * sigma) / 2;
  return Array.from({ length: n }, () => Math.expm1(drift + sigma * randn(rng)));
}

export interface HorizonSpread {
  /** Wealth from 1 at the 5th, 25th, 50th, 75th and 95th percentiles. */
  quantiles: [number, number, number, number, number];
  mean: number;
  /** Chance of ending below where you started. */
  loss: number;
}

const Z = [-1.6448536269514722, -0.6744897501960817, 0, 0.6744897501960817, 1.6448536269514722];

/** Where wealth from 1 can be after t years in the lognormal model, in closed form. */
export function lognormalHorizon(mu: number, sigma: number, t: number): HorizonSpread {
  const drift = (Math.log1p(mu) - (sigma * sigma) / 2) * t;
  const s = sigma * Math.sqrt(t);
  const quantiles = Z.map((z) => Math.exp(drift + z * s)) as HorizonSpread['quantiles'];
  return { quantiles, mean: Math.pow(1 + mu, t), loss: s > 0 ? normalCdf(-drift / s) : drift < 0 ? 1 : 0 };
}

/**
 * Wealth when a fixed sum is taken out at the start of every year and the rest earns that year's
 * return. Stops at zero when the money runs out.
 */
export function withdrawalPath(start: number, yearly: number, returns: readonly number[]): number[] {
  const out = [start];
  for (const r of returns) out.push(Math.max(0, out[out.length - 1] - yearly) * Math.max(0, 1 + r));
  return out;
}

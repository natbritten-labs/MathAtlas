/** Portfolios: mean and variance, the efficient frontier, beta and the market. */
import { FUND_PRICES, FUNDS_START, type FundKey } from './data/funds-monthly';
import { average, correlation, covariance, simpleReturns } from './returns';

export interface Asset {
  /** Expected return a year. */
  mean: number;
  /** Standard deviation of return a year. */
  sd: number;
}

export interface Point {
  sd: number;
  mean: number;
}

/** Mean and risk of a share w in a and 1 − w in b, at correlation rho. */
export function mixTwo(a: Asset, b: Asset, rho: number, w: number): Point {
  const x = w * a.sd;
  const y = (1 - w) * b.sd;
  return { mean: w * a.mean + (1 - w) * b.mean, sd: Math.sqrt(Math.max(0, x * x + y * y + 2 * rho * x * y)) };
}

/** The share of a that gives the least risk, kept between 0 and 1. */
export function leastRiskShare(a: Asset, b: Asset, rho: number): number {
  const c = rho * a.sd * b.sd;
  const d = a.sd ** 2 + b.sd ** 2 - 2 * c;
  if (d < 1e-12) return a.sd <= b.sd ? 1 : 0;
  return Math.max(0, Math.min(1, (b.sd ** 2 - c) / d));
}

/**
 * Risk of n equally weighted shares, each with volatility sd and every pair correlated at rho. As n
 * grows it falls to sd·√rho, the part no amount of spreading removes.
 */
export function equalWeightRisk(sd: number, rho: number, n: number): number {
  return sd * Math.sqrt(rho + (1 - rho) / n);
}

export function portfolioPoint(weights: readonly number[], means: readonly number[], cov: readonly (readonly number[])[]): Point {
  let mean = 0;
  let v = 0;
  for (let i = 0; i < weights.length; i++) {
    mean += weights[i] * means[i];
    for (let j = 0; j < weights.length; j++) v += weights[i] * weights[j] * cov[i][j];
  }
  return { mean, sd: Math.sqrt(Math.max(0, v)) };
}

/** Solve A x = b by Gaussian elimination with pivoting; null when A is singular. */
export function solve(A: readonly (readonly number[])[], b: readonly number[]): number[] | null {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-14) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((row, i) => row[n] / row[i]);
}

const dot = (a: readonly number[], b: readonly number[]) => a.reduce((s, x, i) => s + x * b[i], 0);

/**
 * The least-risk weights for a target mean when any asset may be sold short: the closed form from
 * the two Lagrange conditions (weights sum to one, mean equals the target). When every mean is the
 * same the target is either out of reach or no constraint at all, and the least-risk mix answers it.
 */
export function frontierWeights(target: number, means: readonly number[], cov: readonly (readonly number[])[]): number[] | null {
  const ones = means.map(() => 1);
  const u = solve(cov, ones);
  const v = solve(cov, means);
  if (!u || !v) return null;
  const A = dot(ones, u);
  const B = dot(ones, v);
  const C = dot(means, v);
  if (Math.max(...means) - Math.min(...means) < 1e-9) return Math.abs(means[0] - target) < 1e-9 ? u.map((x) => x / A) : null;
  const D = A * C - B * B;
  if (Math.abs(D) < 1e-14) return null;
  const l = (C - B * target) / D;
  const m = (A * target - B) / D;
  return u.map((x, i) => l * x + m * v[i]);
}

/** Least-risk weights for a target mean with no short sales, by trying every subset of assets held. */
export function longOnlyWeights(target: number, means: readonly number[], cov: readonly (readonly number[])[]): number[] | null {
  const n = means.length;
  let best: number[] | null = null;
  let bestSd = Infinity;
  for (let mask = 1; mask < 1 << n; mask++) {
    const held = means.map((_, i) => i).filter((i) => mask & (1 << i));
    let w: number[] | null;
    if (held.length === 1) w = Math.abs(means[held[0]] - target) < 1e-9 ? [1] : null;
    else w = frontierWeights(target, held.map((i) => means[i]), held.map((i) => held.map((j) => cov[i][j])));
    if (!w || w.some((x) => !Number.isFinite(x) || x < -1e-9)) continue;
    const full = new Array<number>(n).fill(0);
    held.forEach((i, k) => (full[i] = Math.max(0, w[k])));
    const { sd } = portfolioPoint(full, means, cov);
    if (sd < bestSd - 1e-12) {
      best = full;
      bestSd = sd;
    }
  }
  return best;
}

/** The long-only frontier from the lowest mean to the highest. */
export function longOnlyFrontier(means: readonly number[], cov: readonly (readonly number[])[], steps = 60): (Point & { weights: number[] })[] {
  const lo = Math.min(...means);
  const hi = Math.max(...means);
  const out: (Point & { weights: number[] })[] = [];
  for (let i = 0; i <= steps; i++) {
    const weights = longOnlyWeights(lo + ((hi - lo) * i) / steps, means, cov);
    if (weights) out.push({ ...portfolioPoint(weights, means, cov), weights });
  }
  return out;
}

/** Best return for risk along a set of points: the highest excess mean per unit of risk. */
export function tangency<T extends Point>(points: readonly T[], riskFree: number): T {
  return points.reduce((best, p) => ((p.mean - riskFree) / p.sd > (best.mean - riskFree) / best.sd ? p : best));
}

/** Beta: how much an asset moves, on average, for each 1% the market does. */
export function beta(asset: readonly number[], market: readonly number[]): number {
  return covariance(asset, market) / covariance(market, market);
}

export interface Regression {
  beta: number;
  /** Intercept a month. */
  alpha: number;
  r2: number;
}

/** Regress an asset's returns above cash on the market's. */
export function marketRegression(asset: readonly number[], market: readonly number[], cash: readonly number[]): Regression {
  const a = asset.map((r, i) => r - cash[i]);
  const m = market.map((r, i) => r - cash[i]);
  const b = beta(a, m);
  return { beta: b, alpha: average(a) - b * average(m), r2: correlation(a, m) ** 2 };
}

/** Monthly returns of the five real funds, June 2003 to March 2023. */
export const FUND_RETURNS = Object.fromEntries(
  (Object.keys(FUND_PRICES) as FundKey[]).map((k) => [k, simpleReturns(FUND_PRICES[k])])
) as Record<FundKey, number[]>;

/** Decimal year at which monthly return i ends. */
export function fundTime(i: number): number {
  return +FUNDS_START.slice(0, 4) + (+FUNDS_START.slice(5) + 1 + i) / 12;
}

/** Annualised means and covariances of a set of the real funds. */
export function fundMoments(keys: readonly FundKey[]): { means: number[]; cov: number[][] } {
  return {
    means: keys.map((k) => average(FUND_RETURNS[k]) * 12),
    cov: keys.map((a) => keys.map((b) => covariance(FUND_RETURNS[a], FUND_RETURNS[b]) * 12)),
  };
}

/** Correlation over a trailing window, one value per position where the window is full. */
export function rollingCorrelation(a: readonly number[], b: readonly number[], window: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = window; i <= a.length; i++) out.push([i - 1, correlation(a.slice(i - window, i), b.slice(i - window, i))]);
  return out;
}

/**
 * Ten portfolios of US stocks sorted by beta, 1926–2012: realised beta, average return above bills
 * in percent a month, and volatility in percent a year. From Table 3 of Andrea Frazzini and Lasse
 * Heje Pedersen, "Betting against beta", Journal of Financial Economics 111 (2014), 1–25.
 */
export const BETA_PORTFOLIOS = [
  { beta: 0.67, excess: 0.91, vol: 15.7, alpha: 0.52 },
  { beta: 0.87, excess: 0.98, vol: 18.7, alpha: 0.48 },
  { beta: 1.0, excess: 1.0, vol: 21.11, alpha: 0.42 },
  { beta: 1.1, excess: 1.03, vol: 23.1, alpha: 0.39 },
  { beta: 1.22, excess: 1.05, vol: 25.56, alpha: 0.34 },
  { beta: 1.32, excess: 1.1, vol: 27.58, alpha: 0.34 },
  { beta: 1.42, excess: 1.05, vol: 29.81, alpha: 0.22 },
  { beta: 1.51, excess: 1.08, vol: 31.58, alpha: 0.21 },
  { beta: 1.66, excess: 1.06, vol: 35.52, alpha: 0.1 },
  { beta: 1.85, excess: 0.97, vol: 41.68, alpha: -0.1 },
] as const;

/**
 * The market's average excess return that the paper's own alphas imply: each portfolio's excess
 * return less its alpha is beta times the market's. Averaged over the ten.
 */
export function impliedMarketPremium(): number {
  return average(BETA_PORTFOLIOS.map((p) => (p.excess - p.alpha) / p.beta));
}

/** What 1 becomes after fees taken yearly from the balance. */
export function afterFees(grossReturn: number, fee: number, years: number): number {
  return Math.pow((1 + grossReturn) * (1 - fee), years);
}

/**
 * Sharpe's arithmetic: the market is passive plus active money, so active money as a whole earns
 * the market's return before costs. Returns each side's average after costs.
 */
export function activeArithmetic(market: number, passiveShare: number, passiveFee: number, activeFee: number) {
  const passive = market - passiveFee;
  const activeGross = passiveShare < 1 ? (market - passiveShare * market) / (1 - passiveShare) : market;
  return { passive, activeGross, active: activeGross - activeFee };
}

/**
 * Government debt dynamics. With debt b as a share of GDP, interest rate r,
 * nominal growth g and primary balance pb (surplus positive, all as
 * fractions):
 *   b(t+1) = b(t)·(1 + r)/(1 + g) − pb
 * Debt stabilises when pb = b(r − g)/(1 + g). When r < g, a country can run
 * a small primary deficit forever with a stable debt ratio.
 */

import { mulberry32, randn } from '@/lib/rl/random';
import { DEBT_HELD_BY_PUBLIC_PCT_GDP_A, FEDERAL_SURPLUS_PCT_GDP_A } from './data/fiscal';
import { GDP_A } from './data/national-accounts';
import { TREASURY_10Y_M } from './data/money';
import { annualAverage, valueAt } from './series';

export interface DebtSettings {
  /** Starting debt, percent of GDP. */
  debt0: number;
  /** Average interest rate on the debt, percent. */
  r: number;
  /** Nominal GDP growth, percent. */
  g: number;
  /** Primary balance (surplus +), percent of GDP. */
  primary: number;
  years: number;
  /** Standard deviation of yearly shocks to r and g, points (0 = none). */
  volatility?: number;
  seed?: number;
  /** Does the interest rate rise by this many points for every 10 points of debt above 100%? */
  riskPremium?: number;
}

export interface DebtPath {
  year: number[];
  debt: number[];
  r: number[];
  g: number[];
  /** Interest paid, percent of GDP. */
  interest: number[];
  /** True if debt passed 1,000% of GDP and the run stopped. */
  exploded: boolean;
}

/** Project debt as a share of GDP. */
export function debtPath(s: DebtSettings): DebtPath {
  const rng = mulberry32(s.seed ?? 1);
  const vol = Math.max(0, s.volatility ?? 0);
  const out: DebtPath = { year: [0], debt: [s.debt0], r: [s.r], g: [s.g], interest: [(s.debt0 * s.r) / 100], exploded: false };
  let b = s.debt0;
  for (let t = 1; t <= s.years; t++) {
    const premium = (s.riskPremium ?? 0) * Math.max(0, (b - 100) / 10);
    const r = Math.max(-5, s.r + premium + vol * randn(rng));
    const g = Math.max(-30, s.g + vol * randn(rng));
    b = (b * (1 + r / 100)) / (1 + g / 100) - s.primary;
    if (b > 1000) {
      out.exploded = true;
      b = 1000;
    }
    b = Math.max(-200, b);
    out.year.push(t);
    out.debt.push(b);
    out.r.push(r);
    out.g.push(g);
    out.interest.push((b * r) / 100);
    if (out.exploded) break;
  }
  return out;
}

/** The primary balance (percent of GDP) that holds debt steady at `debt` percent. */
export function stabilisingPrimary(debt: number, r: number, g: number): number {
  return (debt * (r - g)) / (100 + g);
}

/** The debt ratio the path converges to when r < g: pb·(1 + g)/(r − g) (negative pb means a deficit). */
export function steadyDebt(r: number, g: number, primary: number): number {
  if (r === g) return primary === 0 ? NaN : primary > 0 ? -Infinity : Infinity;
  return (-primary * (100 + g)) / (g - r);
}

/** Years for a debt path to reach `threshold` percent, or null if it never does. */
export function yearsTo(path: DebtPath, threshold: number): number | null {
  const k = path.debt.findIndex((b) => b >= threshold);
  return k >= 0 ? path.year[k] : null;
}

export interface DebtChange {
  year: number;
  debt: number;
  change: number;
  /** Contribution of the year's deficit (deficit positive), points of GDP. */
  deficit: number;
  /** Erosion of the existing debt by nominal GDP growth, points (negative when GDP grows). */
  growth: number;
  /** Everything else: timing, valuation, financial transactions. */
  other: number;
}

/**
 * Split each year's change in US federal debt held by the public (percent of
 * GDP) into the deficit, the erosion from nominal GDP growth, and a
 * residual. Uses fiscal-year debt and deficits with calendar-year GDP
 * growth, so the residual also absorbs the mismatch in timing.
 */
export function debtDecomposition(from = 1940, to = 2100): DebtChange[] {
  const out: DebtChange[] = [];
  for (let y = from; y <= to; y++) {
    const b1 = valueAt(DEBT_HELD_BY_PUBLIC_PCT_GDP_A, y);
    const b0 = valueAt(DEBT_HELD_BY_PUBLIC_PCT_GDP_A, y - 1);
    const surplus = valueAt(FEDERAL_SURPLUS_PCT_GDP_A, y);
    const y1 = valueAt(GDP_A, y);
    const y0 = valueAt(GDP_A, y - 1);
    if (b1 === null || b0 === null || surplus === null || y1 === null || y0 === null) continue;
    const g = y1 / y0 - 1;
    const growth = (-g / (1 + g)) * b0;
    const deficit = -surplus;
    out.push({ year: y, debt: b1, change: b1 - b0, deficit, growth, other: b1 - b0 - deficit - growth });
  }
  return out;
}

/** Each year's 10-year Treasury yield minus nominal GDP growth, percent. */
export function rMinusG(from = 1954, to = 2100): { year: number; r: number; g: number }[] {
  const r10 = annualAverage(TREASURY_10Y_M);
  const out: { year: number; r: number; g: number }[] = [];
  for (let y = from; y <= to; y++) {
    const r = valueAt(r10, y);
    const y1 = valueAt(GDP_A, y);
    const y0 = valueAt(GDP_A, y - 1);
    if (r === null || y1 === null || y0 === null) continue;
    out.push({ year: y, r, g: (y1 / y0 - 1) * 100 });
  }
  return out;
}

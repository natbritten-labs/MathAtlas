/** Inflation and real returns, from the BLS consumer price index and Treasury yields. */
import { CPI_NSA_M } from '@/lib/macroeconomics/data/prices';
import { TBILL_3M_M, TREASURY_10Y_M } from '@/lib/macroeconomics/data/money';
import { valueAt, type Series } from '@/lib/macroeconomics/series';
import { STOCK_FUND_ANNUAL } from './data/stock-fund-annual';
import { parBondReturn } from './bonds';

/** The Fisher relation, exactly: the growth of what your money buys. */
export function realRate(nominal: number, inflation: number): number {
  return (1 + nominal) / (1 + inflation) - 1;
}

/** The nominal rate that delivers a real rate at a given inflation. */
export function nominalRate(real: number, inflation: number): number {
  return (1 + real) * (1 + inflation) - 1;
}

/** Average of the index over calendar year y, or null if any month is missing. */
function cpiYear(y: number): number | null {
  let s = 0;
  for (let m = 0; m < 12; m++) {
    const v = valueAt(CPI_NSA_M, y + m / 12);
    if (v === null) return null;
    s += v;
  }
  return s / 12;
}

/** First and last calendar years with a full set of monthly CPI values (2025 lacks October). */
export const CPI_FIRST = 1913;
export const CPI_LAST = 2024;

/** Annual average CPI for CPI_FIRST … CPI_LAST. */
export const CPI_ANNUAL: readonly number[] = Array.from({ length: CPI_LAST - CPI_FIRST + 1 }, (_, i) => cpiYear(CPI_FIRST + i) ?? NaN);

export const cpiOf = (year: number) => CPI_ANNUAL[year - CPI_FIRST];

/** What `amount` dollars of year `from` would be in dollars of year `to`, at equal buying power. */
export function inDollarsOf(amount: number, from: number, to: number): number {
  return (amount * cpiOf(to)) / cpiOf(from);
}

/** Average inflation a year between two years (compound). */
export function averageInflation(from: number, to: number): number {
  return to === from ? 0 : Math.pow(cpiOf(to) / cpiOf(from), 1 / (to - from)) - 1;
}

/** The December value of a monthly series. */
const december = (s: Series, y: number) => valueAt(s, y + 11 / 12);

export interface AssetYear {
  year: number;
  /** December-to-December inflation. */
  inflation: number;
  /** Nominal total returns over the calendar year; stocks from 1989, when the fund's record starts. */
  stocks: number | null;
  bonds: number;
  bills: number;
}

export const ASSET_FIRST = 1954;
export const ASSET_LAST = 2025;
export const STOCKS_FIRST = STOCK_FUND_ANNUAL[0][0];

/**
 * Total returns by calendar year. Stocks are a government-run index fund of large US companies.
 * Bonds are a 10-year Treasury bought at par at the December average yield and repriced a year
 * later. Bills earn the average 3-month rate of each month.
 */
export const ASSET_YEARS: readonly AssetYear[] = Array.from({ length: ASSET_LAST - ASSET_FIRST + 1 }, (_, i) => {
  const year = ASSET_FIRST + i;
  let bills = 1;
  for (let m = 0; m < 12; m++) bills *= 1 + valueAt(TBILL_3M_M, year + m / 12)! / 1200;
  const stock = STOCK_FUND_ANNUAL.find(([y]) => y === year);
  return {
    year,
    inflation: december(CPI_NSA_M, year)! / december(CPI_NSA_M, year - 1)! - 1,
    stocks: stock ? stock[1] / 100 : null,
    bonds: parBondReturn(december(TREASURY_10Y_M, year - 1)! / 100, december(TREASURY_10Y_M, year)! / 100, 10),
    bills: bills - 1,
  };
});

export type AssetClass = 'stocks' | 'bonds' | 'bills' | 'cash';

/**
 * Value over time of 1 held in an asset from the start of year `from`, as [year, value] with the
 * value at the end of each year. Cash is banknotes: it earns nothing. `real` divides by prices.
 */
export function assetGrowth(asset: AssetClass, from: number, real = true): [number, number][] {
  let v = 1;
  const out: [number, number][] = [[from, 1]];
  for (const y of ASSET_YEARS) {
    if (y.year < from) continue;
    const r = asset === 'cash' ? 0 : y[asset];
    if (r === null) return [];
    v *= (1 + r) / (real ? 1 + y.inflation : 1);
    out.push([y.year + 1, v]);
  }
  return out;
}

/** Compound average growth a year of a path from assetGrowth. */
export function pathRate(path: readonly (readonly [number, number])[]): number {
  if (path.length < 2) return 0;
  const [t0, a] = path[0];
  const [t1, b] = path[path.length - 1];
  return Math.pow(b / a, 1 / (t1 - t0)) - 1;
}

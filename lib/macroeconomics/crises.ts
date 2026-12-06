/**
 * Three crises on the same axes: the Great Depression (peak August 1929),
 * the Great Recession (December 2007) and the pandemic recession (February
 * 2020), measured from each one's business-cycle peak. Plus Irving Fisher's
 * debt-deflation arithmetic.
 */

import { INDUSTRIAL_PRODUCTION_M } from './data/industrial-production';
import { CPI_NSA_M } from './data/prices';
import { PAYROLLS_M, UNEMPLOYMENT_M } from './data/labour';
import { indexAt, valueAt, type Series } from './series';

export type CrisisId = '1929' | '1937' | '1973' | '1981' | '2008' | '2020';

/** Each crisis's NBER peak month (decimal year at the start of the month). */
export const CRISES: Record<CrisisId, { label: string; peak: number }> = {
  '1929': { label: 'Great Depression (peak Aug 1929)', peak: 1929 + 7 / 12 },
  '1937': { label: '1937–38 (peak May 1937)', peak: 1937 + 4 / 12 },
  '1973': { label: '1973–75 (peak Nov 1973)', peak: 1973 + 10 / 12 },
  '1981': { label: '1981–82 (peak Jul 1981)', peak: 1981 + 6 / 12 },
  '2008': { label: 'Great Recession (peak Dec 2007)', peak: 2007 + 11 / 12 },
  '2020': { label: 'Pandemic (peak Feb 2020)', peak: 2020 + 1 / 12 },
};

export type CrisisMeasure = 'industry' | 'payrolls' | 'prices' | 'unemployment';

const MEASURE: Record<CrisisMeasure, Series> = {
  industry: INDUSTRIAL_PRODUCTION_M,
  payrolls: PAYROLLS_M,
  prices: CPI_NSA_M,
  unemployment: UNEMPLOYMENT_M,
};

/**
 * A monthly series over `months` months from a crisis peak. Levels are
 * indexed to 100 at the peak; the unemployment rate is shown as the change
 * in points since the peak. Months without data are null.
 */
export function fromPeak(id: CrisisId, measure: CrisisMeasure, months: number): (number | null)[] {
  const s = MEASURE[measure];
  const peak = CRISES[id].peak;
  const base = valueAt(s, peak);
  const out: (number | null)[] = [];
  for (let k = 0; k <= months; k++) {
    const v = valueAt(s, peak + k / 12);
    if (v === null || base === null) out.push(null);
    else out.push(measure === 'unemployment' ? v - base : (100 * v) / base);
  }
  return out;
}

export interface CrisisSummary {
  /** Lowest value (index, peak = 100) or highest rise for unemployment. */
  worst: number;
  /** Months from the peak to the worst point. */
  monthsToWorst: number;
  /** Months until the series first regains its peak (or unemployment returns to it), null if not within the data. */
  monthsToRecover: number | null;
}

/**
 * The worst point within `window` months of the peak (so that a later crisis
 * is not mistaken for this one's trough) and the months to recover, looking
 * up to `horizon` months ahead.
 */
export function summarise(id: CrisisId, measure: CrisisMeasure, horizon = 180, window = 72): CrisisSummary | null {
  const path = fromPeak(id, measure, horizon);
  if (path[0] === null) return null;
  const bad = (v: number) => (measure === 'unemployment' ? v : -v);
  const recovered = (v: number) => (measure === 'unemployment' ? v <= 0.05 : v >= 100);
  let worst = path[0];
  let monthsToWorst = 0;
  path.forEach((v, k) => {
    if (k <= window && v !== null && bad(v) > bad(worst as number)) {
      worst = v;
      monthsToWorst = k;
    }
  });
  let monthsToRecover: number | null = null;
  for (let k = monthsToWorst + 1; k < path.length; k++) {
    const v = path[k];
    if (v !== null && recovered(v)) {
      monthsToRecover = k;
      break;
    }
  }
  return { worst: worst as number, monthsToWorst, monthsToRecover };
}

/** Does a measure have data at a crisis's peak? (Payrolls begin in 1939, the unemployment rate in 1948.) */
export function hasData(id: CrisisId, measure: CrisisMeasure): boolean {
  const s = MEASURE[measure];
  const i = indexAt(s, CRISES[id].peak);
  return i >= 0 && i < s.values.length && s.values[i] !== null;
}

export interface DebtDeflation {
  year: number[];
  /** Price level, start = 100. */
  prices: number[];
  /** Real value of the debt (in starting-year prices), start = 100. */
  realDebt: number[];
  /** Debt relative to nominal income, percent. */
  debtToIncome: number[];
  /** Real interest rate, percent. */
  realRate: number[];
}

/**
 * Irving Fisher's debt deflation (1933): a borrower owes a fixed nominal
 * debt at nominal rate `nominal`, pays `repayment` percent of the original
 * principal a year, and has a nominal income that grows with prices plus real
 * growth. When prices fall the real burden of the debt rises even as it is
 * being repaid.
 */
export function debtDeflation(
  { inflation, nominal, realGrowth, repayment, debtToIncome0, years }: {
    inflation: number;
    nominal: number;
    realGrowth: number;
    repayment: number;
    debtToIncome0: number;
    years: number;
  }
): DebtDeflation {
  const out: DebtDeflation = { year: [], prices: [], realDebt: [], debtToIncome: [], realRate: [] };
  let debt = 100;
  let prices = 100;
  let income = (100 * 100) / Math.max(1, debtToIncome0);
  const pay = repayment;
  for (let t = 0; t <= years; t++) {
    out.year.push(t);
    out.prices.push(prices);
    out.realDebt.push((debt * 100) / prices);
    out.debtToIncome.push((100 * debt) / income);
    out.realRate.push(((1 + nominal / 100) / (1 + inflation / 100) - 1) * 100);
    debt = Math.max(0, debt * (1 + nominal / 100) - pay);
    prices *= Math.max(0.01, 1 + inflation / 100);
    income *= Math.max(0.01, (1 + inflation / 100) * (1 + realGrowth / 100));
  }
  return out;
}

/** Valuing shares from their dividends, and the record of US equities since 1946. */
import { US_EQUITIES } from './data/us-equities';

/**
 * The growing-dividend formula: next year's dividend d, growing at g for ever, discounted at r, is
 * worth d / (r − g). With g at or above r the sum has no finite value; rates that differ only by
 * rounding count as equal, or 0.07 − 0.06999… would give a value in the trillions.
 */
export function gordonValue(d: number, r: number, g: number): number {
  return r - g > 1e-9 ? d / (r - g) : Infinity;
}

/** The growth rate that makes the formula agree with a price. */
export function impliedGrowth(price: number, d: number, r: number): number {
  return r - d / price;
}

/** Present value of each of the first `years` dividends. */
export function dividendValues(d: number, r: number, g: number, years: number): number[] {
  return Array.from({ length: years }, (_, i) => (d * Math.pow(1 + g, i)) / Math.pow(1 + r, i + 1));
}

export interface TwoStage {
  /** Value of the dividends in the fast-growing years. */
  early: number;
  /** Present value of everything after them. */
  late: number;
  total: number;
}

/** Dividends growing at g1 for n years and at g2 for ever after. */
export function twoStageValue(d: number, r: number, g1: number, n: number, g2: number): TwoStage {
  const early = dividendValues(d, r, g1, n).reduce((s, v) => s + v, 0);
  const next = d * Math.pow(1 + g1, n - 1) * (1 + g2);
  const late = n === 0 ? gordonValue(d, r, g2) : gordonValue(next, r, g2) * Math.pow(1 + r, -n);
  return { early, late, total: early + late };
}

export interface EquityYear {
  year: number;
  /** Holding gains over the year as a fraction of the value at its start. */
  gain: number;
  /** Dividends over the year as a fraction of the value at its start. */
  income: number;
  total: number;
}

/** Returns on all US nonfinancial corporate equities by calendar year, 1946 on. */
export function equityYears(): EquityYear[] {
  const out: EquityYear[] = [];
  for (let i = 1; i < US_EQUITIES.length; i++) {
    const [year, , gains, dividends] = US_EQUITIES[i];
    const start = US_EQUITIES[i - 1][1];
    if (gains === null || dividends === null) continue;
    out.push({ year, gain: gains / start, income: dividends / start, total: (gains + dividends) / start });
  }
  return out;
}

export interface ShareYear {
  year: number;
  /** Price at year end of a share bought for 100 at the end of 1945. */
  price: number;
  /** Dividends that share was paid during the year. */
  dividend: number;
}

/** The same record per share: a price that follows holding gains, and the dividends it paid. */
export function shareHistory(): ShareYear[] {
  let price = 100;
  return equityYears().map((e) => {
    const dividend = price * e.income;
    price *= 1 + e.gain;
    return { year: e.year, price, dividend };
  });
}

/**
 * A company worth `value` in total with `cash` to spare and `shares` outstanding returns the cash
 * either as a dividend or by buying back its own shares, at what they are worth or at a premium.
 */
export function payoutChoice(value: number, cash: number, shares: number, premium = 0) {
  const before = value / shares;
  const paid = before * (1 + premium);
  const bought = cash / paid;
  return {
    before,
    dividend: { perShare: cash / shares, price: (value - cash) / shares, shares },
    buyback: { bought, paid, price: (value - cash) / (shares - bought), shares: shares - bought },
  };
}

/**
 * Shiller's comparison: what each year's share would have been worth to someone who knew all the
 * dividends to come, discounted at a constant real rate, with the final price standing in for
 * everything after the data ends. Works backwards: p*(t) = (p*(t+1) + d(t+1)) / (1 + r).
 */
export function perfectForesight(prices: readonly number[], dividends: readonly number[], r: number): number[] {
  const n = prices.length;
  const out = new Array<number>(n);
  out[n - 1] = prices[n - 1];
  for (let t = n - 2; t >= 0; t--) out[t] = (out[t + 1] + dividends[t + 1]) / (1 + r);
  return out;
}

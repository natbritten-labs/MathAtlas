/** Fat tails and leverage. */
import { mulberry32, randn } from '@/lib/rl/random';
import { average, stdev } from './returns';

/**
 * Chance that a standard normal exceeds z ≥ 0, accurate far into the tail (Hart's rational
 * approximation, then a continued fraction), where 1 − cdf would round to zero.
 */
export function normalTail(z: number): number {
  if (z > 38) return 0;
  const e = Math.exp((-z * z) / 2);
  if (z > 7.07) return e / ((z + 1 / (z + 2 / (z + 3 / (z + 4 / (z + 0.65))))) * 2.506628274631);
  const n = [3.52624965998911e-2, 0.700383064443688, 6.37396220353165, 33.912866078383, 112.079291497871, 221.213596169931, 220.206867912376];
  const d = [8.83883476483184e-2, 1.75566716318264, 16.064177579207, 86.7807322029461, 296.564248779674, 637.333633378831, 793.826512519948, 440.413735824752];
  const at = (c: number[]) => c.reduce((s, x) => s * z + x, 0);
  return (e * at(n)) / at(d);
}

export interface TailRow {
  /** Standard deviations from the mean. */
  k: number;
  observed: number;
  /** Days a normal distribution with the same mean and spread would be expected to give. */
  expected: number;
}

/** Days beyond k standard deviations either way, against a normal distribution. */
export function tailTable(returns: readonly number[], ks: readonly number[] = [1, 2, 3, 4, 5]): TailRow[] {
  const m = average(returns);
  const s = stdev(returns);
  return ks.map((k) => ({
    k,
    observed: returns.filter((r) => Math.abs(r - m) > k * s).length,
    expected: 2 * normalTail(k) * returns.length,
  }));
}

export interface Bin {
  from: number;
  to: number;
  count: number;
  /** What the normal distribution expects in the bin. */
  expected: number;
}

/** Histogram in standard deviations from the mean, from −range to range, ends gathering the rest. */
export function sigmaHistogram(returns: readonly number[], range = 12, width = 0.5): Bin[] {
  const m = average(returns);
  const s = stdev(returns) || 1;
  const n = Math.round((2 * range) / width);
  const bins: Bin[] = Array.from({ length: n }, (_, i) => {
    const from = -range + i * width;
    const near = Math.min(Math.abs(from), Math.abs(from + width));
    return { from, to: from + width, count: 0, expected: (normalTail(near) - normalTail(near + width)) * returns.length };
  });
  for (const r of returns) bins[Math.max(0, Math.min(n - 1, Math.floor(((r - m) / s + range) / width)))].count++;
  return bins;
}

/** Normal returns with the same mean, spread and number as a sample. */
export function normalTwin(returns: readonly number[], seed: number): number[] {
  const rng = mulberry32(seed);
  const m = average(returns);
  const s = stdev(returns);
  return returns.map(() => m + s * randn(rng));
}

export interface MarginPoint {
  /** The investor's own money. */
  equity: number;
  /** Assets over equity. */
  leverage: number;
}

export interface MarginRun {
  path: MarginPoint[];
  /** Index of each forced sale. */
  calls: number[];
  /** Index at which the equity was gone, or null. */
  wiped: number | null;
}

/**
 * Buy with borrowed money and hold. The loan grows with interest, and whenever equity falls below
 * `maintenance` of the position the broker sells assets until it is back at `restore` (the
 * starting ratio). Returns are per period, `interest` too.
 */
export function marginAccount(
  returns: readonly number[],
  leverage: number,
  { maintenance = 0.25, interest = 0, start = 1 }: { maintenance?: number; interest?: number; start?: number } = {}
): MarginRun {
  let assets = start * leverage;
  let debt = assets - start;
  const path: MarginPoint[] = [{ equity: start, leverage }];
  const calls: number[] = [];
  let wiped: number | null = null;
  returns.forEach((r, i) => {
    if (wiped !== null) {
      path.push({ equity: 0, leverage: 0 });
      return;
    }
    assets *= 1 + r;
    debt *= 1 + interest;
    let equity = assets - debt;
    if (equity <= 0) {
      wiped = i + 1;
      path.push({ equity: 0, leverage: 0 });
      return;
    }
    if (debt > 0 && equity / assets < maintenance) {
      assets = equity * Math.min(leverage, 1 / maintenance);
      debt = assets - equity;
      calls.push(i + 1);
    }
    equity = assets - debt;
    path.push({ equity, leverage: assets / equity });
  });
  return { path, calls, wiped };
}

/** Leverage reset to the same multiple every period, less interest on what is borrowed. */
export function dailyLeverage(returns: readonly number[], leverage: number, interest = 0): number[] {
  return returns.map((r) => Math.max(-1, leverage * r - (leverage - 1) * interest));
}

/** Equity left after assets fall by `loss`, from `equity` supporting `assets`; below zero is a debt. */
export function equityAfter(assets: number, equity: number, loss: number): number {
  return equity - assets * loss;
}

/**
 * Long-Term Capital Management's equity in billions of dollars, from the President's Working Group
 * on Financial Markets, "Hedge Funds, Leverage, and the Lessons of Long-Term Capital Management",
 * April 1999. Assets were over $125 billion at the end of August 1998.
 */
export const LTCM = {
  assets: 125,
  equity: [
    { date: '1 January 1998', equity: 4.8 },
    { date: '31 July 1998', equity: 4.1 },
    { date: '31 August 1998', equity: 2.3 },
  ],
  rescue: { date: '23 September 1998', invested: 3.6, stake: 0.9 },
} as const;

/** What the old owners' remaining stake was worth, going by what the rescuers paid for theirs. */
export function rescueResidual(): number {
  const { invested, stake } = LTCM.rescue;
  return (invested / stake) * (1 - stake);
}

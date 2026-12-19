/** Efficient markets: random walks, luck among many managers, and excess volatility. */
import { mulberry32, shuffle } from '@/lib/rl/random';
import { CPI_NSA_M } from '@/lib/macroeconomics/data/prices';
import { valueAt } from '@/lib/macroeconomics/series';
import { perfectForesight, shareHistory } from './stocks';
import { average, geometricMean } from './returns';

/** The same returns in a random order: every statistic kept except the order. */
export function shuffledReturns(returns: readonly number[], seed: number): number[] {
  return shuffle(mulberry32(seed), [...returns]);
}

/** Up or down by the same typical amount at the toss of a coin, with the same average. */
export function coinReturns(returns: readonly number[], seed: number): number[] {
  const rng = mulberry32(seed);
  const m = average(returns);
  const size = Math.sqrt(average(returns.map((r) => (r - m) ** 2)));
  return returns.map(() => m + (rng() < 0.5 ? size : -size));
}

/** Managers with no skill: each year each beats the market with probability p. Wins per manager. */
export function luckyManagers(n: number, years: number, p: number, seed: number): { wins: Uint8Array; perfect: number[] } {
  const rng = mulberry32(seed);
  const wins = new Uint8Array(n);
  const streak = new Uint8Array(n).fill(1);
  const perfect = [n];
  for (let y = 0; y < years; y++) {
    let left = 0;
    for (let i = 0; i < n; i++) {
      if (rng() < p) wins[i]++;
      else streak[i] = 0;
      left += streak[i];
    }
    perfect.push(left);
  }
  return { wins, perfect };
}

/** Chance that at least one of n managers beats the market k years running by luck. */
export function someoneIsPerfect(n: number, k: number, p = 0.5): number {
  return -Math.expm1(n * Math.log1p(-Math.pow(p, k)));
}

export interface ForesightYear {
  year: number;
  /** Real price, in dollars of the last year. */
  price: number;
  dividend: number;
  foresight: number;
}

/**
 * Shiller's 1981 test on the Federal Reserve's record of US equities: real prices against the
 * present value of the real dividends that were actually paid afterwards, at a constant rate.
 */
export function foresightHistory(rate: number): ForesightYear[] {
  const shares = shareHistory();
  const cpi = (y: number) => valueAt(CPI_NSA_M, y + 11 / 12)!;
  const last = cpi(shares[shares.length - 1].year);
  const price = shares.map((s) => (s.price * last) / cpi(s.year));
  const dividend = shares.map((s) => (s.dividend * last) / cpi(s.year));
  const star = perfectForesight(price, dividend, rate);
  return shares.map((s, i) => ({ year: s.year, price: price[i], dividend: dividend[i], foresight: star[i] }));
}

/**
 * The constant real rate at which buying in the first year, collecting every dividend and selling
 * at the end breaks even: the record's own average return.
 */
export function breakEvenRate(): number {
  const h = foresightHistory(0.05);
  return geometricMean(h.slice(1).map((x, i) => (x.price + x.dividend) / h[i].price - 1));
}

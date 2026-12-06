/**
 * The winner's curse in a common-value auction.
 *
 * The prize is worth the same unknown amount V to everyone (oil under a
 * tract, coins in a jar). Each of n bidders sees an unbiased estimate
 * s = V + ε with ε uniform on [−e, e]. Every estimate is right on average,
 * but the winner is the bidder with the highest estimate, and the expected
 * k-th highest of n uniform errors on [−e, e] is e(n + 1 − 2k)/(n + 1).
 * So the winning estimate overshoots by e(n−1)/(n+1) on average, and a
 * bidder who bids her estimate loses money exactly when she wins.
 *
 * If everyone bids s − d in a first-price auction, the winner's expected
 * profit is d − e(n−1)/(n+1). In a second-price auction the winner pays
 * the second estimate minus d, so it is d − e(n−3)/(n+1).
 * (Capen, Clapp & Campbell 1971; Wilson 1969, 1977.)
 */
import { mean, type Rand } from './random';

/** Expected k-th highest (k = 1 is the highest) of n errors uniform on [−e, e]. */
export function expectedOrderError(k: number, n: number, e: number): number {
  return (e * (n + 1 - 2 * k)) / (n + 1);
}

/** How far the winning (highest) estimate overshoots the true value on average. */
export function winnersCurseBias(n: number, e: number): number {
  return expectedOrderError(1, n, e);
}

/** Draw n estimates of `value` with uniform errors of half-width e. */
function drawEstimates(rand: Rand, n: number, value: number, e: number): number[] {
  return Array.from({ length: n }, () => value + (2 * rand() - 1) * e);
}

export interface JarRound {
  estimates: number[];
  /** index of the highest estimate */
  winner: number;
}

/** One jar of coins auctioned to n bidders who each bid their own estimate. */
export function jarRound(rand: Rand, n: number, value: number, e: number): JarRound {
  const estimates = drawEstimates(rand, n, value, e);
  let winner = 0;
  estimates.forEach((s, i) => {
    if (s > estimates[winner]) winner = i;
  });
  return { estimates, winner };
}

/** Exact expected profit of the winner when every bidder bids estimate − d. */
export function expectedWinnerProfit(format: 'first' | 'second', n: number, e: number, d: number): number {
  return d - expectedOrderError(format === 'first' ? 1 : 2, n, e);
}

/** The shading at which the winner breaks even on average. */
export function breakEvenShade(format: 'first' | 'second', n: number, e: number): number {
  return expectedOrderError(format === 'first' ? 1 : 2, n, e);
}

/** Monte Carlo average profit of the winner when everyone bids estimate − d. */
export function simulateWinnerProfit(rand: Rand, format: 'first' | 'second', n: number, e: number, d: number, trials: number): number {
  const profits: number[] = [];
  for (let t = 0; t < trials; t++) {
    const s = drawEstimates(rand, n, 0, e).sort((x, y) => y - x);
    const price = (format === 'first' ? s[0] : s[1] ?? s[0]) - d;
    profits.push(0 - price);
  }
  return mean(profits);
}

export interface ReaderLease {
  value: number;
  /** the reader's own estimate */
  signal: number;
  rivals: number[];
  /** rivals' bids (their estimate minus their shading) */
  rivalBids: number[];
}

/** One tract for the reader to bid on: the true value, her estimate, and the rivals' estimates and bids. */
export function drawLease(rand: Rand, rivals: number, lo: number, hi: number, e: number, rivalShade: number): ReaderLease {
  const value = lo + rand() * (hi - lo);
  const signal = value + (2 * rand() - 1) * e;
  const rs = drawEstimates(rand, rivals, value, e);
  return { value, signal, rivals: rs, rivalBids: rs.map((s) => s - rivalShade) };
}

/** First-price result of the reader's bid on a lease: did she win, and what did she make? */
export function settleLease(lease: ReaderLease, bid: number): { won: boolean; profit: number } {
  const top = Math.max(-Infinity, ...lease.rivalBids);
  const won = bid > top;
  return { won, profit: won ? lease.value - bid : 0 };
}

export interface JarTally {
  /** every estimate's error (estimate − value) */
  errors: number[];
  /** the winning (highest) estimate's error in each auction */
  winningErrors: number[];
}

/** Auction `jars` jars to n bidders who bid their estimates; collect all errors and the winners' errors. */
export function jarTally(rand: Rand, n: number, e: number, jars: number, into?: JarTally): JarTally {
  const t = into ?? { errors: [], winningErrors: [] };
  for (let j = 0; j < jars; j++) {
    const r = jarRound(rand, n, 0, e);
    for (const s of r.estimates) t.errors.push(s);
    t.winningErrors.push(r.estimates[r.winner]);
  }
  return t;
}

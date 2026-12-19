/** How much to bet: the Kelly criterion and what surrounds it. */
import { mulberry32, randn } from '@/lib/rl/random';

/** A bet won with probability p that pays `odds` for each 1 staked, and loses the stake otherwise. */
export interface Bet {
  p: number;
  odds: number;
}

/** Expected profit per 1 staked. */
export function edge({ p, odds }: Bet): number {
  return p * odds - (1 - p);
}

/** The fraction of wealth that makes it grow fastest: edge over odds, or nothing without an edge. */
export function kellyFraction(bet: Bet): number {
  return Math.max(0, edge(bet) / bet.odds);
}

/** Long-run growth rate a bet (the expected logarithm) when a fraction f is staked each time. */
export function growthRate({ p, odds }: Bet, f: number): number {
  if (f >= 1) return p < 1 ? -Infinity : Math.log1p(f * odds);
  return p * Math.log1p(f * odds) + (1 - p) * Math.log1p(-f);
}

/** The stake above which betting loses money in the long run, despite the edge. */
export function breakEvenFraction(bet: Bet): number {
  const k = kellyFraction(bet);
  if (k <= 0) return 0;
  let lo = k;
  let hi = 1;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (growthRate(bet, mid) > 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** The sequence of wins (true) and losses shared by every strategy in a race. */
export function betOutcomes(p: number, n: number, seed: number): boolean[] {
  const rng = mulberry32(seed);
  return Array.from({ length: n }, () => rng() < p);
}

/** Natural log of wealth after each bet, staking a fraction f each time. */
export function logWealth(outcomes: readonly boolean[], odds: number, f: number): number[] {
  const up = Math.log1p(f * odds);
  const down = f >= 1 ? -Infinity : Math.log1p(-f);
  const out = [0];
  for (const win of outcomes) out.push(out[out.length - 1] + (win ? up : down));
  return out;
}

/** Wealth after n bets with w wins. */
export function wealthAfter(bet: Bet, f: number, n: number, w: number): number {
  return Math.exp(w * Math.log1p(f * bet.odds) + (n - w) * (f >= 1 ? (n === w ? 0 : -Infinity) : Math.log1p(-f)));
}

/** Logarithms of binomial probabilities of w = 0 … n wins. */
export function binomialLogs(n: number, p: number): number[] {
  const out = [n * Math.log1p(-p)];
  for (let w = 1; w <= n; w++) out.push(out[w - 1] + Math.log((n - w + 1) / w) + Math.log(p) - Math.log1p(-p));
  return out;
}

export interface BetSpread {
  mean: number;
  median: number;
  /** Chance of finishing with less than you started. */
  loss: number;
  /** Chance of finishing with less than a tenth of it. */
  disaster: number;
  p5: number;
  p95: number;
}

/** The exact distribution of wealth after n bets at a fixed fraction, summed over the binomial. */
export function betSpread(bet: Bet, f: number, n: number): BetSpread {
  const probs = binomialLogs(n, bet.p).map(Math.exp);
  const quantile = (q: number) => {
    let c = 0;
    for (let w = 0; w <= n; w++) {
      c += probs[w];
      if (c >= q) return wealthAfter(bet, f, n, w);
    }
    return wealthAfter(bet, f, n, n);
  };
  let loss = 0;
  let disaster = 0;
  for (let w = 0; w <= n; w++) {
    const x = wealthAfter(bet, f, n, w);
    if (x < 1 - 1e-12) loss += probs[w];
    if (x < 0.1) disaster += probs[w];
  }
  return { mean: Math.pow(1 + f * edge(bet), n), median: quantile(0.5), loss, disaster, p5: quantile(0.05), p95: quantile(0.95) };
}

/**
 * The stake a person with constant relative risk aversion would choose: maximise the expected value
 * of W^(1−a)/(1−a). a = 1 is the logarithm, whose answer is Kelly's; a = 0 cares only for the
 * average and stakes everything.
 */
export function utilityFraction(bet: Bet, a: number): number {
  if (edge(bet) <= 0) return 0;
  if (a <= 0) return 1;
  const x = Math.pow((bet.p * bet.odds) / (1 - bet.p), 1 / a);
  return Math.min(1, Math.max(0, (x - 1) / (x + bet.odds)));
}

/** Continuous version: growth a year of holding f times your wealth in an asset with excess return mu. */
export function continuousGrowth(mu: number, sigma: number, f: number): number {
  return f * mu - (f * f * sigma * sigma) / 2;
}

/** The growth-maximising holding: excess return over variance. */
export function continuousKelly(mu: number, sigma: number): number {
  return mu / (sigma * sigma);
}

export interface GuessResult {
  guess: number;
  fraction: number;
  growth: number;
}

/**
 * Kelly with an estimated edge: guess mu from `years` of returns (the guess has standard error
 * sigma/√years), bet `share` of the Kelly amount for the guess, and earn what the true mu gives.
 */
export function kellyWithGuesses(mu: number, sigma: number, years: number, share: number, n: number, seed: number): GuessResult[] {
  const rng = mulberry32(seed);
  return Array.from({ length: n }, () => {
    const guess = mu + (sigma / Math.sqrt(years)) * randn(rng);
    const fraction = Math.max(0, share * continuousKelly(guess, sigma));
    return { guess, fraction, growth: continuousGrowth(mu, sigma, fraction) };
  });
}

/** Expected growth of kellyWithGuesses, ignoring the floor at zero: s(1 − s/2)·mu²/σ² − s²/(2T). */
export function expectedGuessGrowth(mu: number, sigma: number, years: number, share: number): number {
  return share * (1 - share / 2) * (mu * mu) / (sigma * sigma) - (share * share) / (2 * years);
}

/** The share of the estimated Kelly amount that maximises expectedGuessGrowth: S²/(S² + 1/T), S = mu/sigma. */
export function bestGuessShare(mu: number, sigma: number, years: number): number {
  const s2 = (mu / sigma) ** 2;
  return s2 / (s2 + 1 / years);
}

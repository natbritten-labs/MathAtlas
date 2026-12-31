/**
 * Many possible futures of one share price, for the loom at the top of the
 * Finance page. The price follows geometric Brownian motion: its logarithm
 * takes independent normal steps. Time runs from 0 to 1 year.
 *
 * What is kept for each thread is the plain random walk W, whose variance
 * after a time t is t. Prices follow from it for any volatility, so a change of
 * volatility bends the same threads and draws no new luck.
 */
import { normalPdf } from '@/lib/statistics/distributions';
import { randn, type Rng } from '@/lib/rl/random';
import { blackScholes, payoff, type Market } from './options';

/** The made-up share costs this today, and money earns this rate a year */
export const TODAY = 100;
export const RATE = 0.04;

export const marketAt = (vol: number): Market => ({ spot: TODAY, rate: RATE, vol, years: 1 });

/**
 * Write one walk into `into`, from place `at`: its value today, which is 0, and
 * at each of `steps` readings through the year. The readings are exact, however
 * far apart they are.
 */
export function weave(rng: Rng, into: Float32Array, at: number, steps: number): void {
  let w = 0;
  into[at] = 0;
  for (let k = 1; k <= steps; k++) {
    w += randn(rng) / Math.sqrt(steps);
    into[at + k] = w;
  }
}

/** The price at time t on a walk that has reached w. On average it grows at the interest rate. */
export const priceOn = (w: number, t: number, { spot, rate, vol }: Market): number =>
  spot * Math.exp((rate - (vol * vol) / 2) * t + vol * w);

/** How likely each final price is: the lognormal density */
export function endDensity(price: number, { spot, rate, vol, years }: Market): number {
  if (price <= 0) return 0;
  const sd = vol * Math.sqrt(years);
  return normalPdf(Math.log(price / spot), (rate - (vol * vol) / 2) * years, sd) / price;
}

/** The highest that density gets, at its most likely price */
export const peakDensity = (market: Market): number =>
  endDensity(market.spot * Math.exp((market.rate - 1.5 * market.vol ** 2) * market.years), market);

/** The price `z` typical spreads away from the middle one at time t. About two threads in three lie between −1 and 1. */
export const edgeAt = (t: number, z: number, market: Market): number => priceOn(z * Math.sqrt(t), t, market);

export interface Tally {
  threads: number;
  /** How many finish above the strike */
  above: number;
  /** Average payoff, brought back to today at the interest rate */
  price: number;
  /** Its standard error */
  error: number;
  /** What the Black–Scholes formula says */
  formula: number;
}

/** Price a call by counting threads: `ends` holds where each walk finished */
export function countThreads(ends: ArrayLike<number>, threads: number, market: Market, strike: number): Tally {
  let above = 0;
  let sum = 0;
  let squares = 0;
  for (let i = 0; i < threads; i++) {
    const pays = payoff('call', priceOn(ends[i], market.years, market), strike);
    if (pays > 0) above++;
    sum += pays;
    squares += pays * pays;
  }
  const mean = threads ? sum / threads : 0;
  const variance = threads > 1 ? Math.max(0, squares / threads - mean * mean) * (threads / (threads - 1)) : 0;
  const back = Math.exp(-market.rate * market.years);
  return { threads, above, price: back * mean, error: back * Math.sqrt(variance / Math.max(1, threads)), formula: blackScholes('call', market, strike).price };
}

/**
 * Lay the ends in rows, one row for each narrow range of prices. A thread's
 * place in its row, over the longest row expected, says how far out it goes, so
 * the heap takes the shape of the lognormal density.
 */
export function heap(prices: ArrayLike<number>, threads: number, row: number, market: Market): Float32Array {
  const filled = new Map<number, number>();
  const longest = threads * row * peakDensity(market);
  return Float32Array.from({ length: threads }, (_, i) => {
    const k = Math.floor(prices[i] / row);
    const before = filled.get(k) ?? 0;
    filled.set(k, before + 1);
    return (before + 0.5) / longest;
  });
}

export interface Story { highest: number; week: number; lowest: number; end: number }

/** What happened on one thread, going by its readings */
export function tellStory(walks: Float32Array, at: number, steps: number, market: Market): Story {
  const story: Story = { highest: 0, week: 0, lowest: Infinity, end: 0 };
  for (let k = 0; k <= steps; k++) {
    const price = priceOn(walks[at + k], k / steps, market);
    if (price > story.highest) { story.highest = price; story.week = Math.round((52 * k) / steps); }
    story.lowest = Math.min(story.lowest, price);
    story.end = price;
  }
  return story;
}

/** A made-up past, `days` trading days long, that ends at today's price. Same kind of walk, read once a day. */
export function makePast(rng: Rng, days: number, vol: number): number[] {
  const logs = [0];
  for (let i = 0; i < days; i++) logs.push(logs[i] + (vol * randn(rng)) / Math.sqrt(252));
  return logs.map((x) => TODAY * Math.exp(x - logs[days]));
}

/**
 * The four classic single-item auctions with independent private values.
 *
 * Values live on [0, 1] (the demos scale them to dollars). A bidder's value
 * is drawn from F(v) = v^a on [0, 1]: a = 1 is the uniform distribution, and
 * a larger a makes high values more common. Simulated bidders play the
 * symmetric equilibrium of each format:
 *  - English (ascending clock): stay in until the price reaches your value.
 *  - Second-price sealed bid (Vickrey 1961): bid your value.
 *  - First-price sealed bid and Dutch (descending clock): bid
 *    β(v) = v − ∫₀ᵛ F(x)ⁿ⁻¹ dx / F(v)ⁿ⁻¹, which for F(v) = v^a is
 *    v · a(n−1) / (a(n−1) + 1), and (n−1)/n · v for uniform values.
 */
import { integrate, type Rand } from './random';

export type AuctionFormat = 'english' | 'dutch' | 'first-price' | 'second-price';

export const FORMATS: readonly AuctionFormat[] = ['english', 'dutch', 'first-price', 'second-price'];

export const FORMAT_NAMES: Record<AuctionFormat, string> = {
  english: 'English',
  dutch: 'Dutch',
  'first-price': 'First-price sealed',
  'second-price': 'Second-price sealed',
};

/** A value drawn from F(v) = v^a on [0, 1] by inversion. */
export function drawValue(rand: Rand, a = 1): number {
  return rand() ** (1 / a);
}

export function drawValues(rand: Rand, n: number, a = 1): number[] {
  return Array.from({ length: n }, () => drawValue(rand, a));
}

/**
 * The symmetric equilibrium bid in a first-price (or Dutch) auction among n
 * bidders whose values follow F(v) = v^a. Closed form; see
 * `firstPriceBidNumeric` for the general integral it comes from.
 */
export function firstPriceBid(v: number, n: number, a = 1): number {
  if (n <= 1) return 0;
  const k = a * (n - 1);
  return (v * k) / (k + 1);
}

/** β(v) = v − ∫₀ᵛ F(x)ⁿ⁻¹ dx / F(v)ⁿ⁻¹ for any CDF F, by numerical integration. */
export function firstPriceBidNumeric(v: number, n: number, F: (x: number) => number): number {
  const Fv = F(v) ** (n - 1);
  if (Fv <= 0) return 0;
  return v - integrate((x) => F(x) ** (n - 1), 0, v, 800) / Fv;
}

export interface Outcome {
  /** index of the winning bidder, or −1 if nobody bid */
  winner: number;
  price: number;
}

/** Highest bid wins; ties go to the lowest index. */
function highest(bids: readonly number[]): { first: number; second: number; winner: number } {
  let winner = -1;
  let first = -Infinity;
  let second = -Infinity;
  bids.forEach((b, i) => {
    if (b > first) {
      second = first;
      first = b;
      winner = i;
    } else if (b > second) {
      second = b;
    }
  });
  return { first, second, winner };
}

/** Sealed-bid first-price: the highest bidder pays her own bid. */
export function firstPriceOutcome(bids: readonly number[], reserve = 0): Outcome {
  const { first, winner } = highest(bids);
  if (winner < 0 || first < reserve) return { winner: -1, price: 0 };
  return { winner, price: first };
}

/** Sealed-bid second-price: the highest bidder pays the larger of the second bid and the reserve. */
export function secondPriceOutcome(bids: readonly number[], reserve = 0): Outcome {
  const { first, second, winner } = highest(bids);
  if (winner < 0 || first < reserve) return { winner: -1, price: 0 };
  return { winner, price: Math.max(reserve, second === -Infinity ? 0 : second) };
}

export interface ClockEvent {
  price: number;
  bidder: number;
}

/**
 * An English clock auction: the price rises in steps of `increment` and each
 * bidder leaves when it passes her limit. Returns the order of drop-outs and
 * the result: the last bidder standing pays the price at which the
 * second-to-last left (the clock price when she became alone).
 */
export function englishClock(limits: readonly number[], increment = 0.01): { dropouts: ClockEvent[]; outcome: Outcome } {
  const n = limits.length;
  if (n === 0) return { dropouts: [], outcome: { winner: -1, price: 0 } };
  const active = new Set(limits.map((_, i) => i));
  const dropouts: ClockEvent[] = [];
  let price = 0;
  // never loop more steps than it takes to pass the highest limit
  const maxSteps = Math.ceil((Math.max(...limits) + increment) / increment) + 2;
  for (let step = 0; step < maxSteps && active.size > 1; step++) {
    price = step * increment;
    const leaving = [...active].filter((i) => limits[i] < price).sort((x, y) => limits[x] - limits[y]);
    for (const i of leaving) {
      if (active.size === 1) break;
      active.delete(i);
      dropouts.push({ price, bidder: i });
    }
  }
  const winner = [...active][0];
  const last = dropouts.at(-1);
  return { dropouts, outcome: { winner, price: last ? last.price : 0 } };
}

/**
 * A Dutch clock: the price falls from `start` in steps of `decrement` until
 * someone's stopping price is reached. Each bidder stops the clock at her
 * planned bid, so this is a first-price auction run in time.
 */
export function dutchClock(stops: readonly number[], start = 1, decrement = 0.01): Outcome {
  const steps = Math.ceil(start / decrement);
  for (let s = 0; s <= steps; s++) {
    const price = Math.max(0, start - s * decrement);
    const takers = stops.map((b, i) => (b >= price ? i : -1)).filter((i) => i >= 0);
    if (takers.length > 0) {
      const best = takers.reduce((x, y) => (stops[y] > stops[x] ? y : x));
      return { winner: best, price };
    }
  }
  return { winner: -1, price: 0 };
}

/**
 * The outcome of one auction of each format for the same values, every
 * bidder playing her equilibrium strategy (values follow v^a).
 */
export function runFormat(format: AuctionFormat, values: readonly number[], a = 1): Outcome {
  const n = values.length;
  switch (format) {
    case 'english':
    case 'second-price':
      return secondPriceOutcome(values);
    case 'dutch':
    case 'first-price':
      return firstPriceOutcome(values.map((v) => firstPriceBid(v, n, a)));
  }
}

/** Expected revenue of any standard auction with n uniform bidders: E[second-highest value] = (n−1)/(n+1). */
export function uniformExpectedRevenue(n: number): number {
  return n <= 1 ? 0 : (n - 1) / (n + 1);
}

/**
 * Your chance of winning a first-price auction with bid b when your n − 1
 * rivals have uniform values and bid (n−1)/n of them.
 */
export function firstPriceWinChance(b: number, n: number): number {
  if (n <= 1) return 1;
  const reach = Math.min(1, Math.max(0, (b * n) / (n - 1)));
  return reach ** (n - 1);
}

/** Expected profit (v − b) · P(win) of bidding b with value v against equilibrium first-price rivals. */
export function firstPriceExpectedProfit(v: number, b: number, n: number): number {
  return (v - b) * firstPriceWinChance(b, n);
}

/**
 * Expected profit of bidding b with value v in a second-price auction
 * against n − 1 truthful rivals with uniform values: E[(v − Y) 1{Y < b}],
 * where Y is the highest rival value: v·c^(n−1) − (n−1)/n · c^n with c = min(b, 1).
 */
export function secondPriceExpectedProfit(v: number, b: number, n: number): number {
  if (n <= 1) return v;
  const c = Math.min(1, Math.max(0, b));
  return v * c ** (n - 1) - ((n - 1) / n) * c ** n;
}

/** The best bid on a grid, for checking that the formulas' maxima sit where theory says. */
export function bestBidOnGrid(profit: (b: number) => number, lo = 0, hi = 1, steps = 2000): number {
  let best = lo;
  let bestValue = -Infinity;
  for (let i = 0; i <= steps; i++) {
    const b = lo + ((hi - lo) * i) / steps;
    const p = profit(b);
    if (p > bestValue + 1e-15) {
      bestValue = p;
      best = b;
    }
  }
  return best;
}

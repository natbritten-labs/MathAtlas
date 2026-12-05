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
function drawValue(rand: Rand, a = 1): number {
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

/** What an equilibrium rival with value v bids (or where she drops out / stops the clock) in each format. */
export function rivalBid(format: AuctionFormat, v: number, n: number, a = 1): number {
  return format === 'english' || format === 'second-price' ? v : firstPriceBid(v, n, a);
}

export interface ReaderResult {
  won: boolean;
  /** what the winner paid */
  price: number;
  /** the reader's profit: value − price if she won, else 0 */
  profit: number;
  /** index of the winner among [reader, ...rivals], −1 if nobody */
  winner: number;
  /** did the highest value (reader included) win? */
  efficient: boolean;
}

/**
 * Settle one auction between the reader (bidder 0) and equilibrium rivals.
 * `readerBid` is her sealed bid, her drop-out price in the English clock,
 * or the price at which she stops the Dutch clock. Ties go to the reader.
 */
export function settleReader(format: AuctionFormat, readerValue: number, readerBid: number, rivalValues: readonly number[], a = 1): ReaderResult {
  const n = rivalValues.length + 1;
  const bids = [readerBid, ...rivalValues.map((v) => rivalBid(format, v, n, a))];
  const out = format === 'english' || format === 'second-price' ? secondPriceOutcome(bids) : firstPriceOutcome(bids);
  const values = [readerValue, ...rivalValues];
  const top = values.indexOf(Math.max(...values));
  const won = out.winner === 0;
  return { won, price: out.price, profit: won ? readerValue - out.price : 0, winner: out.winner, efficient: out.winner === top };
}

export interface FormatTally {
  meanPrice: number;
  /** share of auctions won by the highest value */
  efficiency: number;
  /** average profit of the winner */
  winnerProfit: number;
}

/**
 * Many auctions of each format on the same values. A share `naive` of
 * bidders ignore strategy and bid their value in every format; the rest
 * play equilibrium. Bidding your value is already the equilibrium in the
 * English and second-price auctions, so naive bidders only change the
 * first-price and Dutch results, where they win too often and earn nothing.
 */
export function tallyFormats(rand: Rand, n: number, a: number, trials: number, naive: number): Record<AuctionFormat, FormatTally> {
  const sums = Object.fromEntries(FORMATS.map((f) => [f, { price: 0, eff: 0, profit: 0 }])) as Record<AuctionFormat, { price: number; eff: number; profit: number }>;
  const T = Math.max(1, Math.floor(trials));
  for (let t = 0; t < T; t++) {
    const values = drawValues(rand, n, a);
    const isNaive = values.map(() => rand() < naive);
    const top = values.indexOf(Math.max(...values));
    for (const f of FORMATS) {
      const bids = values.map((v, i) => (isNaive[i] ? v : rivalBid(f, v, n, a)));
      const out = f === 'english' || f === 'second-price' ? secondPriceOutcome(bids) : firstPriceOutcome(bids);
      sums[f].price += out.price;
      if (out.winner === top) sums[f].eff++;
      if (out.winner >= 0) sums[f].profit += values[out.winner] - out.price;
    }
  }
  return Object.fromEntries(FORMATS.map((f) => [f, { meanPrice: sums[f].price / T, efficiency: sums[f].eff / T, winnerProfit: sums[f].profit / T }])) as Record<AuctionFormat, FormatTally>;
}

/** The payoff of bidding b with value v in a second-price auction when the highest rival bid is r. */
export function secondPricePayoff(v: number, b: number, r: number): number {
  return b > r ? v - r : 0;
}

export type RivalBehaviour = 'truthful' | 'overbid' | 'shade';

/** CDF of one rival's bid when values are uniform on [0, 1] and she bids her value, 1.3× it, or 0.6× it. */
function rivalBidCdf(behaviour: RivalBehaviour, y: number): number {
  const scale = behaviour === 'truthful' ? 1 : behaviour === 'overbid' ? 1.3 : 0.6;
  return Math.min(1, Math.max(0, y / scale));
}

/**
 * Expected second-price profit of bidding b with value v against n − 1
 * rivals of a given behaviour: ∫₀ᵇ (v − y) dG(y), G the CDF of the highest
 * rival bid. The maximum sits at b = v whatever the rivals do.
 */
export function secondPriceProfitAgainst(v: number, b: number, n: number, behaviour: RivalBehaviour, steps = 600): number {
  if (n <= 1) return b >= 0 ? v : 0;
  const G = (y: number) => rivalBidCdf(behaviour, y) ** (n - 1);
  const top = Math.max(0, b);
  let s = 0;
  const h = top / steps;
  for (let i = 0; i < steps; i++) {
    const y0 = i * h;
    const y1 = y0 + h;
    s += (v - (y0 + y1) / 2) * (G(y1) - G(y0));
  }
  return s;
}

export interface ProxyEvent {
  /** order of arrival */
  step: number;
  bidder: number;
  /** the maximum this bidder has now entered */
  maxBid: number;
  /** the price shown after this bid */
  price: number;
  leader: number;
}

/**
 * eBay-style proxy bidding: each bidder enters a maximum; the system bids
 * for her, one increment above the next-highest maximum, never above her
 * own. The displayed price is min(highest max, second-highest max + increment),
 * and an earlier bidder keeps the lead on a tie. `bids` lists entries in
 * arrival order (a bidder may appear more than once, raising her max).
 */
export function proxyAuction(bids: readonly { bidder: number; max: number }[], increment: number, start = 0): ProxyEvent[] {
  const maxOf = new Map<number, number>();
  // when each bidder entered her current maximum: an earlier entry wins a tie
  const enteredAt = new Map<number, number>();
  const events: ProxyEvent[] = [];
  bids.forEach(({ bidder, max }, step) => {
    if (max < start || max <= (maxOf.get(bidder) ?? -Infinity)) return;
    maxOf.set(bidder, max);
    enteredAt.set(bidder, step);
    const ranked = [...maxOf.entries()].sort((x, y) => y[1] - x[1] || enteredAt.get(x[0])! - enteredAt.get(y[0])!);
    const [leader, top] = ranked[0];
    const price = ranked.length > 1 ? Math.min(top, ranked[1][1] + increment) : start;
    events.push({ step, bidder, maxBid: max, price, leader });
  });
  return events;
}

/**
 * Many first-price rounds in which the reader bids k × her value against
 * equilibrium rivals; returns her cumulative profit, and what the
 * equilibrium bid (n−1)/n · v would have earned on the same draws.
 */
export function shadingRuleRun(rand: Rand, n: number, k: number, rounds: number): { mine: number[]; equilibrium: number[] } {
  const mine: number[] = [];
  const equilibrium: number[] = [];
  let m = 0;
  let e = 0;
  for (let t = 0; t < rounds; t++) {
    const v = rand();
    const rivals = drawValues(rand, n - 1);
    m += settleReader('first-price', v, k * v, rivals).profit;
    e += settleReader('first-price', v, firstPriceBid(v, n), rivals).profit;
    mine.push(m);
    equilibrium.push(e);
  }
  return { mine, equilibrium };
}

/**
 * A proxy-bidding auction with the reader as bidder 0. Rivals enter their
 * maxima in the order given. In 'proxy' mode the reader enters her maximum
 * once, first; in 'incremental' mode she bids by hand, re-entering one
 * increment above the price each time she is outbid, until that would pass
 * her maximum. Both modes end with the same winner and almost the same
 * price: proxy bidding does the incremental bidding for her.
 */
export function proxyWithReader(
  rivals: readonly { bidder: number; max: number }[],
  readerMax: number,
  mode: 'proxy' | 'incremental',
  increment: number
): ProxyEvent[] {
  const entries: { bidder: number; max: number }[] = mode === 'proxy' ? [{ bidder: 0, max: readerMax }] : [];
  const respond = () => {
    if (mode !== 'incremental') return;
    for (let guard = 0; guard < 10000; guard++) {
      const ev = proxyAuction(entries, increment);
      const last = ev.at(-1);
      if (last && last.leader === 0) return;
      const ask = last ? last.price + increment : increment;
      if (ask > readerMax + 1e-12) return;
      entries.push({ bidder: 0, max: ask });
    }
  };
  respond();
  for (const r of rivals) {
    entries.push(r);
    respond();
  }
  return proxyAuction(entries, increment);
}

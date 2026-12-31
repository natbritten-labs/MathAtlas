/**
 * The flower hall that opens the module: a thousand tulips sold by a falling price and a thousand
 * by a rising one, and single sales in which the visitor bids. Values are private, independent and
 * uniform on [0, 1], and simulated bidders play the module's equilibrium strategies.
 */
import { drawValues, firstPriceBid, rivalBid, runFormat, settleReader, uniformExpectedRevenue, type Outcome } from './auctions';
import { mulberry32, type Rand } from './random';

export type Clock = 'falling' | 'rising';
const FORMAT = { falling: 'dutch', rising: 'english' } as const;

/** Flowers in each bed */
export const LOTS = 1000;
export const FEWEST = 2;
export const MOST = 12;

/**
 * One bed's lots. Everybody who might come has a value for every flower, and the first n of them
 * are in the hall. So another bidder joins the same sales instead of changing all of them.
 */
export function drawLots(rand: Rand, lots = LOTS): number[][] {
  return Array.from({ length: lots }, () => drawValues(rand, MOST));
}

/** The first tulip of the opening, wanted by four people. The seed was picked so that their values are easy to tell apart. */
export const openingLot = () => drawValues(mulberry32(186), 4);

export function sell(clock: Clock, values: readonly number[]): Outcome {
  return runFormat(FORMAT[clock], values);
}

/** What each lot of a bed fetches with n bidders in the hall */
export function sellBed(clock: Clock, lots: readonly number[][], n: number): number[] {
  return lots.map((values) => sell(clock, values.slice(0, n)).price);
}

/** The price at which a bidder with this value stops the falling clock, or leaves the rising one */
export function planOf(clock: Clock, value: number, n: number): number {
  return rivalBid(FORMAT[clock], value, n);
}

/** The average income of both clocks in the long run */
export const longRun = uniformExpectedRevenue;

export interface Verdict {
  won: boolean;
  price: number;
  /** What the visitor gained: value less price, or nothing */
  profit: number;
  /** The most the visitor could have gained, knowing everybody's value */
  best: number;
  /** The highest value among the others */
  rival: number;
  /** Where the first of the others would have stopped the clock, or the last of them left it */
  limit: number;
  /** Where the equilibrium strategy would have pressed */
  sensible: number;
}

/**
 * One sale with the visitor in it. `press` is the price at which they stopped the falling clock or
 * left the rising one, and null if they never pressed.
 */
export function judge(clock: Clock, mine: number, press: number | null, others: readonly number[]): Verdict {
  const n = others.length + 1;
  const never = clock === 'falling' ? -1 : 2; // below, or above, every price on the dial
  const { won, price, profit } = settleReader(FORMAT[clock], mine, press ?? never, others);
  const rival = Math.max(...others);
  const limit = planOf(clock, rival, n);
  const sensible = clock === 'falling' ? firstPriceBid(mine, n) : mine;
  return { won, price, profit, best: Math.max(0, mine - limit), rival, limit, sensible };
}

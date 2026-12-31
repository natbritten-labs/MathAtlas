import { countDemanded, countSupplied, discreteEquilibrium } from './markets';

/**
 * The floating market that opens the module. Every seller has one basket of
 * mangoes and a lowest price they would take; every buyer wants one basket and
 * has a highest price they would pay. All amounts are dollars, in steps of ten
 * cents, so the figures shown are the figures reckoned with.
 */

export interface Boats {
  /** the most each buyer would pay, highest first */
  values: number[];
  /** the least each seller would take, lowest first */
  costs: number[];
}

const FLEET: Boats = {
  values: [10.4, 9.9, 9.6, 9.0, 8.7, 8.1, 7.5, 7.2, 6.7, 6.0, 5.6, 5.3, 4.7, 4.1, 3.8, 3.2, 2.9, 2.4],
  costs: [2.2, 2.7, 3.0, 3.6, 3.9, 4.6, 5.0, 5.3, 5.9, 6.6, 7.0, 7.3, 8.0, 8.3, 8.9, 9.4, 9.8, 10.3],
};
/** Fewer boats, for a narrow screen */
const SMALL_FLEET: Boats = {
  values: [10.4, 9.5, 8.7, 7.6, 6.9, 5.8, 5.1, 4.2, 3.3, 2.5],
  costs: [2.2, 3.1, 3.8, 4.9, 5.7, 6.7, 7.5, 8.6, 9.3, 10.2],
};

/** The highest price on the chart, and the most anyone thinks of asking */
export const TOP_PRICE = 12.6;

export const dimes = (x: number) => Math.round(x * 10) / 10;

/** The market when every buyer would pay `more` dollars more than usual and every seller needs `dearer` dollars more */
export function fleet(small: boolean, more = 0, dearer = 0): Boats {
  const { values, costs } = small ? SMALL_FLEET : FLEET;
  return { values: values.map((v) => dimes(v + more)), costs: costs.map((c) => dimes(c + dearer)) };
}

export interface Crossing {
  /** baskets sold */
  q: number;
  /** every price from low to high clears the market */
  low: number;
  high: number;
  /** in the middle of that range, where the picture draws its price */
  price: number;
  /** what the first q pairs gain together */
  gain: number;
}

/** Where the two staircases cross. Null when no buyer would pay what any seller needs. */
export function crossing({ values, costs }: Boats): Crossing | null {
  const { q, pLow: low, pHigh: high } = discreteEquilibrium(values, costs);
  if (!q) return null;
  let gain = 0;
  for (let k = 0; k < q; k++) gain += values[k] - costs[k];
  return { q, low, high, price: (low + high) / 2, gain: dimes(gain) };
}

export interface Shortage {
  /** how many would buy at the cap, and how many would sell */
  wanted: number;
  offered: number;
  /** wanted − offered, or 0 when the cap is too high to matter */
  short: number;
}

export function underCap({ values, costs }: Boats, cap: number): Shortage {
  const wanted = countDemanded(values, cap);
  const offered = countSupplied(costs, cap);
  return { wanted, offered, short: Math.max(0, wanted - offered) };
}

export interface Deal {
  buyer: number;
  seller: number;
  price: number;
  /** how many prices had been called when it was struck */
  call: number;
}

/** What two boats gain from a deal, whatever its price */
export const gainOf = ({ values, costs }: Boats, deals: readonly Deal[]) => dimes(deals.reduce((sum, d) => sum + values[d.buyer] - costs[d.seller], 0));

/** How far from the last deal's price a call may be, and how many calls without a deal double that */
const REACH = 0.5;
const PATIENCE = 50;

/**
 * A morning's haggling: a continuous double auction. A boat picked at random
 * calls a price, a buyer never above their limit and a seller never below
 * theirs. The best bid and the best ask stand until a call meets one of them.
 * That is a deal at the standing price; both boats leave, and the calls start
 * afresh.
 *
 * Before the first deal a call is uniform over everything the boat's limit
 * allows, like the zero-intelligence traders of Gode and Sunder (Journal of
 * Political Economy, 1993). After it, these boats know one more thing: the
 * price of the last deal. They call within REACH of it, wider the longer
 * nobody has agreed, and stop at their own limit. Nobody is told the crossing.
 *
 * With a cap, no price above it may be called, so sellers who need more stay out.
 */
export function haggle({ values, costs }: Boats, rng: () => number, cap = Infinity): Deal[] {
  const buyers = values.map((_, i) => i);
  const sellers = costs.map((_, j) => j).filter((j) => costs[j] <= cap);
  const top = Math.min(cap, TOP_PRICE);
  const deals: Deal[] = [];
  let bid: { who: number; price: number } | null = null;
  let ask: { who: number; price: number } | null = null;
  let last: number | null = null;
  let quiet = 0;
  const strike = (buyer: number, seller: number, price: number, call: number) => {
    deals.push({ buyer, seller, price, call });
    buyers.splice(buyers.indexOf(buyer), 1);
    sellers.splice(sellers.indexOf(seller), 1);
    bid = ask = null;
    last = price;
    quiet = 0;
  };
  const open = () => buyers.length > 0 && sellers.length > 0
    && Math.max(...buyers.map((i) => values[i])) >= Math.min(...sellers.map((j) => costs[j]));

  for (let call = 1; open(); call++) {
    const reach = REACH * (1 + quiet++ / PATIENCE);
    const near = () => last! + reach * (2 * rng() - 1);
    if (rng() < 0.5) {
      const who = buyers[Math.floor(rng() * buyers.length)];
      const most = Math.min(values[who], cap);
      const price = dimes(Math.max(0, Math.min(most, last === null ? rng() * most : near())));
      if (ask && price >= ask.price) strike(who, ask.who, ask.price, call);
      else if (!bid || price > bid.price) bid = { who, price };
    } else {
      const who = sellers[Math.floor(rng() * sellers.length)];
      const least = costs[who];
      const price = dimes(Math.max(least, Math.min(top, last === null ? least + rng() * Math.max(0, top - least) : near())));
      if (bid && price <= bid.price) strike(bid.who, who, bid.price, call);
      else if (!ask || price < ask.price) ask = { who, price };
    }
  }
  return deals;
}

/** Under a cap with too few baskets, luck decides which of the willing buyers get one */
export function lottery(boats: Boats, cap: number, rng: () => number): Deal[] {
  const { wanted, offered } = underCap(boats, cap);
  const hat = Array.from({ length: wanted }, (_, i) => i);
  return Array.from({ length: Math.min(wanted, offered) }, (_, seller) => {
    const [buyer] = hat.splice(Math.floor(rng() * hat.length), 1);
    return { buyer, seller, price: cap, call: 0 };
  });
}

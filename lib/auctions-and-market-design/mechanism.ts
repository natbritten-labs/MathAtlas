/**
 * Mechanism design: the revelation principle and Myerson–Satterthwaite.
 *
 * Revelation principle (Gibbard 1973; Myerson 1979, 1981; Dasgupta,
 * Hammond & Maskin 1979): whatever outcome some mechanism reaches in
 * equilibrium, a direct mechanism that asks for types and plays the
 * equilibrium on each agent's behalf reaches it too, with truth-telling an
 * equilibrium. So a designer can restrict attention to truthful mechanisms.
 *
 * Bilateral trade: a seller's cost c and a buyer's value v are independent
 * and uniform on [0, 1], each known only to its owner. Myerson & Satterthwaite
 * (1983): no mechanism is at once efficient (trade exactly when v > c),
 * incentive compatible, individually rational and budget balanced. The
 * best a balanced mechanism can do here is trade when v ≥ c + 1/4, which the
 * Chatterjee–Samuelson (1983) split-the-difference double auction achieves
 * with linear strategies: expected gains 9/64 against the first-best 1/6.
 */

/** Expected gains from trade if trade happens exactly when v − c ≥ gap: 1/6 − gap²/2 + gap³/3. */
export function gainsWithGap(gap: number): number {
  const a = Math.min(1, Math.max(0, gap));
  return 1 / 6 - (a * a) / 2 + (a * a * a) / 3;
}

/** The first-best expected gains, E[(v − c)⁺] = 1/6. */
export const FIRST_BEST = 1 / 6;

/** The second-best (Myerson–Satterthwaite) gains, 9/64. */
export const SECOND_BEST = gainsWithGap(0.25);

/** Chance of trade when trade needs v − c ≥ gap: (1 − gap)²/2. */
export function tradeChanceWithGap(gap: number): number {
  const a = Math.min(1, Math.max(0, gap));
  return ((1 - a) * (1 - a)) / 2;
}

/** A posted price p: trade iff c ≤ p ≤ v. Expected gains p(1 − p)/2. */
export function postedPriceGains(p: number): number {
  const q = Math.min(1, Math.max(0, p));
  return (q * (1 - q)) / 2;
}

/**
 * Split-the-difference double auction: the seller asks a, the buyer bids b;
 * if b ≥ a they trade at (a + b)/2. The Chatterjee–Samuelson linear
 * equilibrium: a(c) = 2c/3 + 1/4, b(v) = 2v/3 + 1/12.
 */
export function csAsk(c: number): number {
  return (2 * c) / 3 + 1 / 4;
}

export function csBid(v: number): number {
  return (2 * v) / 3 + 1 / 12;
}

export interface TradeOutcome {
  trade: boolean;
  price: number;
  buyerGain: number;
  sellerGain: number;
}

export function doubleAuction(ask: number, bid: number, value: number, cost: number): TradeOutcome {
  if (bid < ask) return { trade: false, price: 0, buyerGain: 0, sellerGain: 0 };
  const price = (ask + bid) / 2;
  return { trade: true, price, buyerGain: value - price, sellerGain: price - cost };
}

/**
 * The buyer's expected gain from bidding b with value v against a seller
 * using the Chatterjee–Samuelson ask: the seller's ask is uniform on
 * [1/4, 11/12], trade happens when the ask ≤ b, at the midpoint.
 */
export function buyerExpectedGain(v: number, b: number, steps = 600): number {
  let s = 0;
  for (let i = 0; i < steps; i++) {
    const c = (i + 0.5) / steps;
    s += doubleAuction(csAsk(c), b, v, c).buyerGain;
  }
  return s / steps;
}

/**
 * The efficient, truthful VCG mechanism for bilateral trade: trade when
 * v > c, the buyer pays c and the seller receives v. Both report truthfully
 * and both gain, but the mechanism pays out v − c on every trade: an
 * expected deficit of 1/6, exactly the gains from trade.
 */
export function vcgTrade(value: number, cost: number): { trade: boolean; buyerPays: number; sellerGets: number; deficit: number } {
  if (value <= cost) return { trade: false, buyerPays: 0, sellerGets: 0, deficit: 0 };
  return { trade: true, buyerPays: cost, sellerGets: value, deficit: value - cost };
}

/**
 * The revelation principle at work on a first-price auction with n uniform
 * bidders. In the direct mechanism you report a value r and it bids
 * (n−1)/n · r for you. Your expected profit from reporting r with true
 * value v is (v − (n−1)r/n) · r^(n−1), maximised at r = v.
 */
export function directMechanismProfit(v: number, r: number, n: number): number {
  const rr = Math.min(1, Math.max(0, r));
  return (v - ((n - 1) * rr) / n) * rr ** (n - 1);
}

/**
 * A mechanism that is not truthful, for contrast: "report your value and
 * pay what you report if you win" (a first-price auction run as a direct
 * mechanism without bidding for you). Against truthful rivals the profit of
 * reporting r is (v − r) r^(n−1), maximised at r = (n−1)v/n: shading pays.
 */
export function naiveDirectProfit(v: number, r: number, n: number): number {
  const rr = Math.min(1, Math.max(0, r));
  return (v - rr) * rr ** (n - 1);
}

export type TradeMechanism = 'first-best' | 'posted-price' | 'double-auction';

/** Does the mechanism trade at (cost, value)? Posted price uses p; the double auction uses the Chatterjee–Samuelson strategies. */
export function trades(mech: TradeMechanism, cost: number, value: number, p = 0.5): boolean {
  if (mech === 'first-best') return value > cost;
  if (mech === 'posted-price') return cost <= p && p <= value;
  return csBid(value) >= csAsk(cost);
}

/** Exact expected gains from trade of each mechanism. */
export function expectedGains(mech: TradeMechanism, p = 0.5): number {
  if (mech === 'first-best') return FIRST_BEST;
  if (mech === 'posted-price') return postedPriceGains(p);
  return SECOND_BEST;
}

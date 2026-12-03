/**
 * Monopoly: one seller facing the whole market's downward-sloping demand.
 * With inverse demand P = a − bQ, total revenue is TR = aQ − bQ², so
 * marginal revenue MR = a − 2bQ falls twice as fast as price: to sell one
 * more unit the monopolist must cut the price on every unit, not just the
 * last. Marginal cost is linear, MC = c + dQ (d = 0 for a constant cost).
 * The monopolist produces where MR = MC and charges what demand will bear
 * at that quantity; the units between that and the competitive quantity
 * (where P = MC) are never traded, and their lost surplus is the
 * deadweight loss of market power.
 */

export interface MonopolyMarket {
  /** demand intercept a (the choke price) */
  a: number;
  /** demand slope b, in price per unit */
  b: number;
  /** marginal cost intercept c */
  c: number;
  /** marginal cost slope d (0 for constant marginal cost) */
  d: number;
}

export const MONOPOLY_EXAMPLE: MonopolyMarket = { a: 100, b: 1, c: 20, d: 0 };

export function demandPrice(m: MonopolyMarket, q: number): number {
  return m.a - m.b * q;
}

export function totalRevenue(m: MonopolyMarket, q: number): number {
  return demandPrice(m, q) * q;
}

export function marginalRevenue(m: MonopolyMarket, q: number): number {
  return m.a - 2 * m.b * q;
}

export function monopolyMarginalCost(m: MonopolyMarket, q: number): number {
  return m.c + m.d * q;
}

/** Variable cost: the area under MC, cq + dq²/2 (no fixed cost). */
export function monopolyCost(m: MonopolyMarket, q: number): number {
  return m.c * q + (m.d * q * q) / 2;
}

export function monopolyProfit(m: MonopolyMarket, q: number): number {
  return totalRevenue(m, q) - monopolyCost(m, q);
}

/**
 * Point price elasticity of demand at quantity q, as a positive number:
 * |dQ/dP · P/Q| = P/(bQ). Revenue rises with output while it exceeds 1.
 */
export function elasticity(m: MonopolyMarket, q: number): number {
  return demandPrice(m, q) / (m.b * q);
}

export interface MarketOutcome {
  quantity: number;
  price: number;
  consumerSurplus: number;
  producerSurplus: number;
  deadweightLoss: number;
}

/** MR = MC: Q = (a − c)/(2b + d). */
export function monopolyOutcome(m: MonopolyMarket): MarketOutcome {
  const q = Math.max(0, (m.a - m.c) / (2 * m.b + m.d));
  return outcomeAtQuantity(m, q, demandPrice(m, q));
}

/** P = MC: Q = (a − c)/(b + d). */
export function competitiveOutcome(m: MonopolyMarket): MarketOutcome {
  const q = Math.max(0, (m.a - m.c) / (m.b + m.d));
  return outcomeAtQuantity(m, q, demandPrice(m, q));
}

/**
 * Surpluses when q units sell at a single price p (on or below the demand
 * curve at q). Both curves are straight lines, so every area is a triangle
 * or a trapezoid.
 */
function outcomeAtQuantity(m: MonopolyMarket, q: number, p: number): MarketOutcome {
  const qc = Math.max(0, (m.a - m.c) / (m.b + m.d));
  // triangle under demand down to the demand price at q, plus a rectangle if p is below it
  const consumerSurplus = 0.5 * (m.a - demandPrice(m, q)) * q + (demandPrice(m, q) - p) * q;
  const producerSurplus = p * q - monopolyCost(m, q);
  // lost gains from trade between q and the competitive quantity
  const gap = (x: number) => demandPrice(m, x) - monopolyMarginalCost(m, x);
  const deadweightLoss = q < qc ? 0.5 * (qc - q) * gap(q) : 0;
  return { quantity: q, price: p, consumerSurplus, producerSurplus, deadweightLoss };
}

/**
 * Perfect (first-degree) price discrimination: every buyer pays exactly
 * their willingness to pay. The seller keeps going until the last buyer's
 * value equals marginal cost, so output is the competitive quantity, there
 * is no deadweight loss — and no consumer surplus either.
 */
export function perfectDiscrimination(m: MonopolyMarket): MarketOutcome {
  const q = Math.max(0, (m.a - m.c) / (m.b + m.d));
  // area between demand and MC from 0 to q
  const producerSurplus = (m.a - m.c) * q - ((m.b + m.d) * q * q) / 2;
  return { quantity: q, price: demandPrice(m, q), consumerSurplus: 0, producerSurplus, deadweightLoss: 0 };
}

/**
 * The Lerner index (P − MC)/P measures market power: 0 under perfect
 * competition, and at a monopoly optimum it equals 1/elasticity.
 */
export function lernerIndex(price: number, mc: number): number {
  return (price - mc) / price;
}

/**
 * A market of individual buyers, each wanting one unit and willing to pay at
 * most their value: airline passengers, say, for one seat each.
 */
export interface Buyer {
  value: number;
  /** a group label for two-price discrimination, e.g. business vs leisure */
  group: 'A' | 'B';
}

export interface PricingResult {
  /** the price each buyer pays, or null if they do not buy */
  paid: (number | null)[];
  revenue: number;
  profit: number;
  consumerSurplus: number;
  /** surplus lost from buyers who value the good above cost but do not buy */
  deadweightLoss: number;
}

/** The outcome of charging everyone the same price p, with constant unit cost mc. */
export function uniformPricing(buyers: readonly Buyer[], price: number, mc: number): PricingResult {
  return pricing(buyers, mc, () => price);
}

/** The profit-maximising single price: always one of the buyers' values. */
export function bestUniformPrice(buyers: readonly Buyer[], mc: number, filter: (b: Buyer) => boolean = () => true): number {
  let best = Infinity;
  let bestProfit = -Infinity;
  const pool = buyers.filter(filter);
  for (const { value } of pool) {
    const profit = pool.filter((b) => b.value >= value).length * (value - mc);
    // ties go to the lower price, which serves more buyers
    if (profit > bestProfit + 1e-9 || (Math.abs(profit - bestProfit) <= 1e-9 && value < best)) {
      bestProfit = profit;
      best = value;
    }
  }
  return best;
}

/** Third-degree discrimination: a separate best price for each group. */
export function groupPricing(buyers: readonly Buyer[], mc: number): PricingResult & { prices: Record<Buyer['group'], number> } {
  const prices = {
    A: bestUniformPrice(buyers, mc, (b) => b.group === 'A'),
    B: bestUniformPrice(buyers, mc, (b) => b.group === 'B'),
  };
  return { ...pricing(buyers, mc, (b) => prices[b.group]), prices };
}

/** First-degree discrimination: each buyer with value at least mc pays their value. */
export function perfectPricing(buyers: readonly Buyer[], mc: number): PricingResult {
  return pricing(buyers, mc, (b) => (b.value >= mc ? b.value : Infinity));
}

function pricing(buyers: readonly Buyer[], mc: number, priceFor: (b: Buyer) => number): PricingResult {
  let revenue = 0;
  let sold = 0;
  let consumerSurplus = 0;
  let deadweightLoss = 0;
  const paid = buyers.map((b) => {
    const p = priceFor(b);
    if (b.value >= p) {
      revenue += p;
      sold++;
      consumerSurplus += b.value - p;
      return p;
    }
    if (b.value > mc) deadweightLoss += b.value - mc;
    return null;
  });
  return { paid, revenue, profit: revenue - sold * mc, consumerSurplus, deadweightLoss };
}

import {
  bisect,
  minAverageTotalCost,
  minAverageVariableCost,
  outputWhereMarginalCostIs,
  totalCost,
  type CubicCost,
} from './costs';

/**
 * Perfect competition: many firms selling an identical product, none big
 * enough to move the price. Each takes the market price P as given, so every
 * extra unit brings in exactly P (marginal revenue = price), and the firm
 * produces where P = MC on the rising part of its marginal cost curve —
 * unless P is below the lowest average variable cost, when it is cheaper to
 * shut down and lose only the fixed cost.
 */

export interface PriceTakerChoice {
  /** output that maximises profit (0 if shut down) */
  quantity: number;
  revenue: number;
  cost: number;
  profit: number;
  /** true when price is below minimum AVC */
  shutDown: boolean;
}

export function profitAt(k: CubicCost, price: number, q: number): number {
  return price * q - totalCost(k, q);
}

/** The profit-maximising choice of a price taker with cost function k. */
export function priceTakerChoice(k: CubicCost, price: number): PriceTakerChoice {
  const shutdown = minAverageVariableCost(k);
  const q = price >= shutdown.cost ? outputWhereMarginalCostIs(k, price) : null;
  if (q === null) {
    return { quantity: 0, revenue: 0, cost: k.fixed, profit: -k.fixed, shutDown: true };
  }
  return { quantity: q, revenue: price * q, cost: totalCost(k, q), profit: profitAt(k, price, q), shutDown: false };
}

/** The short-run supply curve of one firm: 0 below the shutdown price, then MC. */
export function firmSupply(k: CubicCost, price: number): number {
  return priceTakerChoice(k, price).quantity;
}

/** Shutdown price (min AVC) and break-even price (min ATC). */
export function keyPrices(k: CubicCost): { shutdown: number; breakEven: number; shutdownQ: number; breakEvenQ: number } {
  const s = minAverageVariableCost(k);
  const b = minAverageTotalCost(k);
  return { shutdown: s.cost, breakEven: b.cost, shutdownQ: s.q, breakEvenQ: b.q };
}

/** A linear market demand curve Q = intercept − slope·P. */
export interface LinearDemand {
  intercept: number;
  slope: number;
}

function quantityDemanded(d: LinearDemand, price: number): number {
  return Math.max(0, d.intercept - d.slope * price);
}

/** The highest price anyone pays (where demand hits zero). */
function chokePrice(d: LinearDemand): number {
  return d.intercept / d.slope;
}

/**
 * Short-run market equilibrium with n identical firms: the price at which
 * n·q(P) = Q_d(P). Supply jumps at the shutdown price, so if demand falls
 * in that gap the price settles at the shutdown price with the firms
 * indifferent; the quantity then is whatever demand takes.
 */
export function marketEquilibrium(k: CubicCost, n: number, d: LinearDemand): { price: number; quantity: number; perFirm: number } {
  const excess = (p: number) => n * firmSupply(k, p) - quantityDemanded(d, p);
  const { shutdown } = keyPrices(k);
  const top = chokePrice(d);
  if (n <= 0 || top <= shutdown) return { price: top, quantity: 0, perFirm: 0 };
  // at the shutdown price, supply jumps from 0 to n·q_s
  if (excess(shutdown) >= 0) {
    const quantity = quantityDemanded(d, shutdown);
    return { price: shutdown, quantity, perFirm: quantity / n };
  }
  const price = bisect(excess, shutdown, top);
  const perFirm = firmSupply(k, price);
  return { price, quantity: n * perFirm, perFirm };
}

/** Profit of each of n identical firms at the short-run equilibrium. */
export function profitPerFirm(k: CubicCost, n: number, d: LinearDemand): number {
  const eq = marketEquilibrium(k, n, d);
  return eq.price * eq.perFirm - totalCost(k, eq.perFirm);
}

/**
 * One step of long-run adjustment. Profit draws a new firm in as long as the
 * newcomer would not make a loss; losses push one firm out. The rule settles
 * at the largest n whose firms break even or better.
 */
export function entryExitStep(k: CubicCost, n: number, d: LinearDemand): number {
  if (profitPerFirm(k, n, d) < -1e-9 && n > 1) return n - 1;
  if (profitPerFirm(k, n + 1, d) >= -1e-9) return n + 1;
  return n;
}

/**
 * The long-run outcome with free entry: price = min ATC, every firm produces
 * at its efficient scale, and the market quantity at that price is shared
 * among as many firms as it takes (possibly fractional in this formula).
 */
export function longRunEquilibrium(k: CubicCost, d: LinearDemand): { price: number; perFirm: number; quantity: number; firms: number } {
  const { q, cost } = minAverageTotalCost(k);
  const quantity = quantityDemanded(d, cost);
  return { price: cost, perFirm: q, quantity, firms: quantity / q };
}

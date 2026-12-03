import {
  averageTotalCost,
  bisect,
  marginalCost,
  minAverageTotalCost,
  minAverageVariableCost,
  totalCost,
  type CubicCost,
} from './costs';

/**
 * Monopolistic competition (Chamberlin and Robinson, 1933): many firms, free
 * entry, but each sells a slightly different product — a coffee shop with
 * its own location, recipe and regulars. Each faces its own downward-sloping
 * demand P = A − Bq, so it sets MR = MC like a small monopolist. Profit
 * draws in new shops, each new shop takes some customers from the others,
 * and the intercept A falls until the demand curve just touches the average
 * cost curve: zero profit, but price above marginal cost and output below
 * the efficient scale (excess capacity).
 */

export interface FirmDemand {
  /** intercept A: the most any customer pays */
  intercept: number;
  /** slope B: how fast customers drift away as the price rises (flatter = less distinctive) */
  slope: number;
}

export function firmDemandPrice(d: FirmDemand, q: number): number {
  return d.intercept - d.slope * q;
}

export function firmMarginalRevenue(d: FirmDemand, q: number): number {
  return d.intercept - 2 * d.slope * q;
}

export interface DifferentiatedChoice {
  quantity: number;
  price: number;
  marginalCost: number;
  averageTotalCost: number;
  profit: number;
  /** price − MC, the markup over marginal cost */
  markup: number;
  shutDown: boolean;
}

/**
 * The profit-maximising choice for a firm with demand d and cubic cost k:
 * MR = MC on the rising part of MC, i.e. the larger root of
 * 3cq² + 2(B − b)q + (a − A) = 0; shut down if price would not cover AVC.
 */
export function differentiatedChoice(k: CubicCost, d: FirmDemand): DifferentiatedChoice {
  const qa = 3 * k.c;
  const qb = 2 * (d.slope - k.b);
  const qc = k.a - d.intercept;
  const disc = qb * qb - 4 * qa * qc;
  const q = disc >= 0 ? Math.max(0, (-qb + Math.sqrt(disc)) / (2 * qa)) : 0;
  const price = firmDemandPrice(d, q);
  const avc = q > 0 ? (totalCost(k, q) - k.fixed) / q : Infinity;
  if (q <= 0 || price < avc) {
    const { q: qs } = minAverageVariableCost(k);
    return {
      quantity: 0, price: d.intercept, marginalCost: marginalCost(k, 0), averageTotalCost: averageTotalCost(k, qs),
      profit: -k.fixed, markup: 0, shutDown: true,
    };
  }
  const mc = marginalCost(k, q);
  return {
    quantity: q,
    price,
    marginalCost: mc,
    averageTotalCost: averageTotalCost(k, q),
    profit: price * q - totalCost(k, q),
    markup: price - mc,
    shutDown: false,
  };
}

/**
 * The long-run tangency: the demand intercept at which the best a firm can
 * do is break even. The line of slope −B touches ATC where ATC′(q) = −B,
 * i.e. −F/q² − b + 2cq = −B, to the left of minimum ATC.
 */
export function longRunTangency(k: CubicCost, slope: number): { quantity: number; price: number; intercept: number } {
  const { q: efficient } = minAverageTotalCost(k);
  const atcSlope = (q: number) => -k.fixed / (q * q) - k.b + 2 * k.c * q;
  const q = bisect((x) => atcSlope(x) + slope, 1e-6, efficient);
  const price = averageTotalCost(k, q);
  return { quantity: q, price, intercept: price + slope * q };
}

/**
 * How entry shrinks each firm's demand: with n firms sharing the market,
 * each firm's demand intercept is base + spread/n. ARTISAN_BAKERIES is a
 * town of bakeries, each with its own signature loaf and the cost curves
 * of the Costs lesson.
 */
export interface DifferentiatedMarket {
  base: number;
  spread: number;
  slope: number;
}

export const ARTISAN_BAKERIES: DifferentiatedMarket = { base: 40, spread: 400, slope: 4 };

export function demandWithFirms(m: DifferentiatedMarket, n: number): FirmDemand {
  return { intercept: m.base + m.spread / n, slope: m.slope };
}

/** One step of entry and exit: the same rule as in perfect competition. */
export function differentiatedEntryStep(k: CubicCost, m: DifferentiatedMarket, n: number): number {
  const profit = (count: number) => differentiatedChoice(k, demandWithFirms(m, count)).profit;
  if (profit(n) < -1e-9 && n > 1) return n - 1;
  if (profit(n + 1) >= -1e-9) return n + 1;
  return n;
}

/**
 * Salop's circular city (1979): L customers spread evenly round a ring of
 * circumference 1, n shops evenly spaced, each customer buying one cup
 * from the shop with the lowest price plus travel cost t per unit of
 * distance. In the symmetric equilibrium P = c + t/n and each shop serves
 * L/n customers, so profit is tL/n² − F. Free entry pushes n to √(tL/F),
 * twice the number that minimises total fixed plus travel costs.
 */
export interface CircularCity {
  customers: number;
  travelCost: number;
  marginalCost: number;
  fixedCost: number;
}

export const LAKESIDE: CircularCity = { customers: 1000, travelCost: 20, marginalCost: 1.5, fixedCost: 200 };

export function salopPrice(city: CircularCity, n: number): number {
  return city.marginalCost + city.travelCost / n;
}

export function salopProfit(city: CircularCity, n: number): number {
  return (salopPrice(city, n) - city.marginalCost) * (city.customers / n) - city.fixedCost;
}

/** Average customer travel cost: the average distance to the nearest of n evenly spaced shops is 1/(4n). */
export function salopTravelCost(city: CircularCity, n: number): number {
  return city.travelCost / (4 * n);
}

export function salopFreeEntry(city: CircularCity): number {
  return Math.sqrt((city.travelCost * city.customers) / city.fixedCost);
}

export function salopOptimum(city: CircularCity): number {
  return salopFreeEntry(city) / 2;
}

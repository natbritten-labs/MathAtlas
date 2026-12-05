import { marginalProduct, averageProduct, totalProduct, type ProductionFunction } from './production';

/**
 * Short-run cost curves from a cubic cost function
 *
 *   TC(q) = F + aq − bq² + cq³,
 *
 * whose fixed cost F is paid whatever the output and whose variable cost
 * VC(q) = aq − bq² + cq³ mirrors the production function: cheap extra units
 * while workers specialise, dear ones once they crowd the fixed equipment.
 * Every per-unit curve follows: AFC = F/q, AVC = VC/q, ATC = TC/q, and the
 * marginal cost MC = dTC/dq = a − 2bq + 3cq², which cuts AVC and ATC at
 * their lowest points.
 */

export interface CubicCost {
  fixed: number;
  a: number;
  b: number;
  c: number;
}

/**
 * The bakery's costs (output q in trays per day, money in dollars):
 * TC = 256 + 60q − 12q² + q³. Chosen so the landmarks are whole numbers:
 * MC bottoms out at q = 4 ($12), AVC at q = 6 ($24), ATC at q = 8 ($60).
 */
export const BAKERY_COST: CubicCost = { fixed: 256, a: 60, b: 12, c: 1 };

export function variableCost(k: CubicCost, q: number): number {
  return k.a * q - k.b * q * q + k.c * q * q * q;
}

export function totalCost(k: CubicCost, q: number): number {
  return k.fixed + variableCost(k, q);
}

export function marginalCost(k: CubicCost, q: number): number {
  return k.a - 2 * k.b * q + 3 * k.c * q * q;
}

export function averageFixedCost(k: CubicCost, q: number): number {
  return k.fixed / q;
}

export function averageVariableCost(k: CubicCost, q: number): number {
  return k.a - k.b * q + k.c * q * q;
}

export function averageTotalCost(k: CubicCost, q: number): number {
  return k.fixed / q + averageVariableCost(k, q);
}

/** Where marginal cost is lowest, q = b/(3c), the mirror of peak marginal product. */
export function minMarginalCost(k: CubicCost): { q: number; cost: number } {
  const q = k.b / (3 * k.c);
  return { q, cost: marginalCost(k, q) };
}

/** Lowest average variable cost, at q = b/(2c): the shutdown point of a price taker. */
export function minAverageVariableCost(k: CubicCost): { q: number; cost: number } {
  const q = k.b / (2 * k.c);
  return { q, cost: averageVariableCost(k, q) };
}

/**
 * Lowest average total cost: where MC = ATC, i.e. 2cq³ − bq² − F = 0. For
 * F > 0 the cubic has exactly one positive root (beyond b/(2c)), found by
 * bisection; with no fixed cost ATC is AVC, so its minimum is AVC's.
 */
export function minAverageTotalCost(k: CubicCost): { q: number; cost: number } {
  if (k.fixed <= 0) {
    const q = k.b / (2 * k.c);
    return { q, cost: averageTotalCost(k, q) };
  }
  const g = (q: number) => 2 * k.c * q * q * q - k.b * q * q - k.fixed;
  const lo = k.b / (2 * k.c);
  let hi = Math.max(1, 2 * lo);
  while (g(hi) < 0) hi *= 2;
  const q = bisect(g, lo, hi);
  return { q, cost: averageTotalCost(k, q) };
}

/** The root of a continuous function that changes sign on [lo, hi]. */
export function bisect(g: (x: number) => number, lo: number, hi: number, steps = 80): number {
  let gLo = g(lo);
  for (let i = 0; i < steps; i++) {
    const mid = (lo + hi) / 2;
    const gMid = g(mid);
    if (gMid === 0) return mid;
    if ((gMid < 0) === (gLo < 0)) {
      lo = mid;
      gLo = gMid;
    } else {
      hi = mid;
    }
  }
  return (lo + hi) / 2;
}

/**
 * The output at which marginal cost equals `level` on its rising branch:
 * the larger root of 3cq² − 2bq + (a − level) = 0, or null below the
 * minimum of MC.
 */
export function outputWhereMarginalCostIs(k: CubicCost, level: number): number | null {
  const disc = 4 * k.b * k.b - 12 * k.c * (k.a - level);
  if (disc < 0) return null;
  return (2 * k.b + Math.sqrt(disc)) / (6 * k.c);
}

/**
 * Costs built directly from a production function: each worker costs a wage
 * w and the workshop a fixed rent. Hiring the L-th worker adds MP(L) units
 * for w dollars, so those units cost MC = w / MP(L) each, and AVC = w / AP(L).
 * Rising marginal product means falling marginal cost, and vice versa.
 */
export interface CostFromLabour {
  workers: number;
  output: number;
  totalCost: number;
  marginalCost: number;
  averageVariableCost: number;
}

export function costsFromProduction(
  f: ProductionFunction,
  wage: number,
  rent: number,
  maxWorkers: number
): CostFromLabour[] {
  const rows: CostFromLabour[] = [];
  for (let L = 1; L <= maxWorkers; L++) {
    const mp = marginalProduct(f, L);
    rows.push({
      workers: L,
      output: totalProduct(f, L),
      totalCost: rent + wage * L,
      marginalCost: mp > 0 ? wage / mp : Infinity,
      averageVariableCost: wage / averageProduct(f, L),
    });
  }
  return rows;
}

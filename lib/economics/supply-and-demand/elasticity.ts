import { quantityDemanded, type LinearDemand, type LinearSupply } from './curves';

/**
 * Price elasticity: the percentage change in quantity per percentage change
 * in price. Demand elasticities are negative (price up, quantity down), and
 * are classified by their magnitude: above 1 elastic, below 1 inelastic.
 */

export type ElasticityClass = 'perfectly inelastic' | 'inelastic' | 'unit elastic' | 'elastic';

/**
 * Point elasticity of linear demand at price p: (dQ/dP)·(P/Q) = −p/(a − p).
 * It does not depend on the slope b, only on how far p is up the line: −1 at
 * the midpoint, near 0 at the bottom and −∞ at the choke price.
 */
export function demandElasticity(D: LinearDemand, p: number): number {
  if (p >= D.a) return -Infinity;
  return -p / (D.a - p);
}

/** Point elasticity of linear supply at price p: p/(p − c), infinite where supply starts. */
export function supplyElasticity(S: LinearSupply, p: number): number {
  if (p <= S.c) return Infinity;
  return p / (p - S.c);
}

/**
 * Arc (midpoint) elasticity between two points on a curve: each change is
 * measured against the average of its endpoints, so the answer is the same
 * whichever way you travel.
 */
export function arcElasticity(q1: number, p1: number, q2: number, p2: number): number {
  const dq = (q2 - q1) / ((q1 + q2) / 2);
  const dp = (p2 - p1) / ((p1 + p2) / 2);
  return dq / dp;
}

/** The fractional change from `from` to `to` (0.1 is a 10% rise). */
export function percentChange(from: number, to: number): number {
  return (to - from) / from;
}

export function classifyElasticity(e: number, tolerance = 0.02): ElasticityClass {
  const m = Math.abs(e);
  if (m < 1e-9) return 'perfectly inelastic';
  if (Math.abs(m - 1) <= tolerance) return 'unit elastic';
  return m < 1 ? 'inelastic' : 'elastic';
}

/** Total revenue P × Q: what buyers spend and sellers take in at price p. */
export function totalRevenue(D: LinearDemand, p: number): number {
  return p * quantityDemanded(D, p);
}

/** Revenue on linear demand peaks at half the choke price, exactly where demand is unit elastic. */
export function revenueMaximizingPrice(D: LinearDemand): number {
  return D.a / 2;
}

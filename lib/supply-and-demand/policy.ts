import {
  demandPrice,
  equilibrium,
  quantityDemanded,
  quantitySupplied,
  supplyPrice,
  type LinearDemand,
  type LinearSupply,
} from './curves';
import { consumerSurplus, maxSurplus, producerSurplus, randomRationingConsumerSurplus } from './welfare';

/**
 * What happens when a government sets the price or drives a wedge into it.
 * Every outcome reports the quantity traded, the price buyers pay and the
 * price sellers keep, how the gains are split, and the deadweight loss: the
 * surplus that the free market would have created and that now nobody gets.
 */

export interface MarketOutcome {
  /** quantity bought and sold */
  q: number;
  /** price per unit paid by buyers */
  buyerPrice: number;
  /** price per unit kept by sellers */
  sellerPrice: number;
  consumerSurplus: number;
  producerSurplus: number;
  /** tax revenue (positive) or spending on subsidies and purchases (negative) */
  government: number;
  deadweightLoss: number;
}

function outcome(
  D: LinearDemand,
  S: LinearSupply,
  o: Omit<MarketOutcome, 'deadweightLoss'>
): MarketOutcome {
  const total = o.consumerSurplus + o.producerSurplus + o.government;
  return { ...o, deadweightLoss: Math.max(0, maxSurplus(D, S) - total) };
}

/** The free-market outcome, for comparison. */
export function freeMarket(D: LinearDemand, S: LinearSupply): MarketOutcome {
  const { q, p } = equilibrium(D, S);
  return outcome(D, S, {
    q,
    buyerPrice: p,
    sellerPrice: p,
    consumerSurplus: consumerSurplus(D, p, q),
    producerSurplus: producerSurplus(S, p, q),
    government: 0,
  });
}

export type Rationing = 'efficient' | 'random';

export interface CeilingOutcome extends MarketOutcome {
  binding: boolean;
  quantityDemanded: number;
  quantitySupplied: number;
  /** quantity demanded minus quantity supplied at the ceiling */
  shortage: number;
  /**
   * The price at which buyers would want only the quantity on offer, D(Qs).
   * If buyers compete by queueing or searching, the money price plus the cost
   * of the wait rises towards this "full price".
   */
  fullPrice: number;
}

/**
 * A legal maximum price. Below the equilibrium it binds: sellers offer less,
 * buyers want more, and only the quantity supplied changes hands. With
 * `efficient` rationing those units still reach the buyers who value them
 * most; with `random` rationing (a lottery, or luck in the queue) they go to
 * a random selection of the willing buyers, which loses more surplus.
 */
export function priceCeiling(
  D: LinearDemand,
  S: LinearSupply,
  ceiling: number,
  rationing: Rationing = 'efficient'
): CeilingOutcome {
  const eq = equilibrium(D, S);
  if (ceiling >= eq.p) {
    return {
      ...freeMarket(D, S),
      binding: false,
      quantityDemanded: eq.q,
      quantitySupplied: eq.q,
      shortage: 0,
      fullPrice: eq.p,
    };
  }
  const qd = quantityDemanded(D, ceiling);
  const qs = quantitySupplied(S, ceiling);
  const cs = rationing === 'efficient' ? consumerSurplus(D, ceiling, qs) : randomRationingConsumerSurplus(D, ceiling, qs);
  return {
    ...outcome(D, S, {
      q: qs,
      buyerPrice: ceiling,
      sellerPrice: ceiling,
      consumerSurplus: cs,
      producerSurplus: producerSurplus(S, ceiling, qs),
      government: 0,
    }),
    binding: true,
    quantityDemanded: qd,
    quantitySupplied: qs,
    shortage: qd - qs,
    fullPrice: demandPrice(D, qs),
  };
}

/**
 * The surplus burnt by queueing under a binding ceiling, if buyers keep
 * waiting until the cost of the wait closes the gap between the ceiling and
 * the full price: (full price − ceiling) × quantity supplied.
 */
export function queueCost(D: LinearDemand, S: LinearSupply, ceiling: number): number {
  const c = priceCeiling(D, S, ceiling);
  return c.binding ? (c.fullPrice - ceiling) * c.quantitySupplied : 0;
}

export interface FloorOutcome extends MarketOutcome {
  binding: boolean;
  quantityDemanded: number;
  quantitySupplied: number;
  /** quantity supplied minus quantity demanded at the floor */
  glut: number;
  /** units bought up by the government (zero unless it buys the glut) */
  governmentPurchases: number;
}

/**
 * A legal minimum price. Above the equilibrium it binds and sellers offer
 * more than buyers take. Without support only the quantity demanded sells,
 * and we assume the lowest-cost sellers make those sales. If the government
 * buys the glut at the floor (as with farm price supports), everything
 * offered is produced and sold, the bill is floor × glut, and the purchased
 * stock is counted as worth nothing to anyone.
 */
export function priceFloor(
  D: LinearDemand,
  S: LinearSupply,
  floor: number,
  { governmentBuys = false } = {}
): FloorOutcome {
  const eq = equilibrium(D, S);
  if (floor <= eq.p) {
    return {
      ...freeMarket(D, S),
      binding: false,
      quantityDemanded: eq.q,
      quantitySupplied: eq.q,
      glut: 0,
      governmentPurchases: 0,
    };
  }
  const qd = quantityDemanded(D, floor);
  const qs = quantitySupplied(S, floor);
  const sold = governmentBuys ? qs : qd;
  const purchases = governmentBuys ? qs - qd : 0;
  return {
    ...outcome(D, S, {
      q: sold,
      buyerPrice: floor,
      sellerPrice: floor,
      consumerSurplus: consumerSurplus(D, floor, qd),
      producerSurplus: producerSurplus(S, floor, sold),
      government: -floor * purchases,
    }),
    binding: true,
    quantityDemanded: qd,
    quantitySupplied: qs,
    glut: qs - qd,
    governmentPurchases: purchases,
  };
}

/**
 * A per-unit tax t (or, with t < 0, a per-unit subsidy of −t). Buyers pay
 * Pb, sellers keep Ps = Pb − t, and the quantity is where demand at Pb meets
 * supply at Ps. Who writes the cheque to the government makes no difference.
 */
export function perUnitTax(D: LinearDemand, S: LinearSupply, t: number): MarketOutcome {
  const q = Math.max(0, (D.a - S.c - t) / (D.b + S.d));
  const buyerPrice = q > 0 ? demandPrice(D, q) : D.a;
  const sellerPrice = q > 0 ? supplyPrice(S, q) : D.a - t;
  return outcome(D, S, {
    q,
    buyerPrice,
    sellerPrice,
    consumerSurplus: consumerSurplus(D, buyerPrice, q),
    producerSurplus: producerSurplus(S, sellerPrice, q),
    government: t * q,
  });
}

/**
 * The share of a small tax borne by buyers, b/(b + d): in elasticity terms
 * Es/(Es + |Ed|). The less elastic side of the market pays more.
 */
export function buyerShareOfTax(D: LinearDemand, S: LinearSupply): number {
  return D.b / (D.b + S.d);
}

/** Tax revenue t(a − c − t)/(b + d) peaks at t = (a − c)/2: the top of the Laffer curve. */
export function revenueMaximizingTax(D: LinearDemand, S: LinearSupply): number {
  return (D.a - S.c) / 2;
}

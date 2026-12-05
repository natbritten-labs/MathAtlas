import { equilibrium, type LinearDemand, type LinearSupply } from './curves';

/**
 * Surplus is the gain from trade measured in money. A buyer who would pay
 * $5 and pays $3 gains $2 (consumer surplus); a seller whose cost is $1 and
 * who receives $3 gains $2 (producer surplus). Added up over a linear market
 * they become the triangles and trapezoids between the curves and the price.
 */

/**
 * Consumer surplus when q units sell at price p and go to the buyers who
 * value them most: ∫₀^q (a − bx − p) dx = (a − p)q − bq²/2.
 */
export function consumerSurplus(D: LinearDemand, p: number, q: number): number {
  return (D.a - p) * q - (D.b * q * q) / 2;
}

/**
 * Producer surplus when q units sell at price p and are made by the
 * lowest-cost sellers: ∫₀^q (p − c − dx) dx = (p − c)q − dq²/2.
 */
export function producerSurplus(S: LinearSupply, p: number, q: number): number {
  return (p - S.c) * q - (S.d * q * q) / 2;
}

/**
 * Total gains from trading q units, the area between demand and supply from
 * 0 to q. The price only splits it between buyers and sellers.
 */
export function gainsFromTrade(D: LinearDemand, S: LinearSupply, q: number): number {
  return (D.a - S.c) * q - ((D.b + S.d) * q * q) / 2;
}

/** The largest possible gains from trade, reached at the equilibrium quantity. */
export function maxSurplus(D: LinearDemand, S: LinearSupply): number {
  return gainsFromTrade(D, S, equilibrium(D, S).q);
}

/**
 * Deadweight loss of trading q instead of the equilibrium quantity q*: the
 * triangle between the curves from q to q*, (b + d)(q* − q)²/2. Too little and
 * too much trade both lose surplus.
 */
export function deadweightLoss(D: LinearDemand, S: LinearSupply, q: number): number {
  const qStar = equilibrium(D, S).q;
  return ((D.b + S.d) * (qStar - q) ** 2) / 2;
}

/**
 * Expected consumer surplus when q units at price p go to a random q of the
 * buyers who want one at that price (a lottery or first come, first served),
 * rather than to the keenest ones. Each of the Qd = (a − p)/b willing buyers
 * gets a unit with chance q/Qd, and their average gain is (a − p)/2, so the
 * total is q(a − p)/2.
 */
export function randomRationingConsumerSurplus(D: LinearDemand, p: number, q: number): number {
  return (q * (D.a - p)) / 2;
}

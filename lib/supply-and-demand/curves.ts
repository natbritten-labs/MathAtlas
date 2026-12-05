/**
 * Linear demand and supply curves, written the way economists draw them:
 * price on the vertical axis as a function of quantity. Demand P = a − bQ
 * starts at the choke price a, the most anyone would pay, and falls; supply
 * P = c + dQ starts at c, the lowest cost at which anyone will sell, and rises.
 * Read sideways, the same lines give the quantity demanded or supplied at a
 * price, which is never negative.
 */

/** Inverse demand P = a − bQ with b > 0. */
export interface LinearDemand {
  a: number;
  b: number;
}

/** Inverse supply P = c + dQ with d > 0. */
export interface LinearSupply {
  c: number;
  d: number;
}

export interface Equilibrium {
  q: number;
  p: number;
}

/** The highest price at which the q-th unit would still find a buyer. */
export function demandPrice(D: LinearDemand, q: number): number {
  return D.a - D.b * q;
}

/** The lowest price at which the q-th unit would be offered: its marginal cost. */
export function supplyPrice(S: LinearSupply, q: number): number {
  return S.c + S.d * q;
}

/** How much buyers want at price p. */
export function quantityDemanded(D: LinearDemand, p: number): number {
  return Math.max(0, (D.a - p) / D.b);
}

/** How much sellers offer at price p. */
export function quantitySupplied(S: LinearSupply, p: number): number {
  return Math.max(0, (p - S.c) / S.d);
}

/** Quantity demanded minus quantity supplied: positive is a shortage, negative a surplus (glut). */
export function excessDemand(D: LinearDemand, S: LinearSupply, p: number): number {
  return quantityDemanded(D, p) - quantitySupplied(S, p);
}

/**
 * Where the curves cross. When even the keenest buyer values the good below
 * the cheapest seller's cost (a ≤ c) nothing trades, and the price is NaN.
 */
export function equilibrium(D: LinearDemand, S: LinearSupply): Equilibrium {
  if (D.a <= S.c) return { q: 0, p: NaN };
  const q = (D.a - S.c) / (D.b + S.d);
  return { q, p: demandPrice(D, q) };
}

/** Shift demand sideways: buyers want `dq` more (or, if negative, less) at every price. */
export function shiftDemand(D: LinearDemand, dq: number): LinearDemand {
  return { a: D.a + D.b * dq, b: D.b };
}

/** Shift supply sideways: sellers offer `dq` more (or less) at every price. */
export function shiftSupply(S: LinearSupply, dq: number): LinearSupply {
  return { c: S.c - S.d * dq, d: S.d };
}

/**
 * The linear demand curve through (q0, p0) whose price elasticity there has
 * magnitude `e`. Turning `e` rotates the curve about that point: small e is
 * steep (inelastic), large e is flat (elastic).
 */
export function demandThrough(q0: number, p0: number, e: number): LinearDemand {
  const b = p0 / (e * q0);
  return { a: p0 + b * q0, b };
}

/** The linear supply curve through (q0, p0) with price elasticity `e` there. */
export function supplyThrough(q0: number, p0: number, e: number): LinearSupply {
  const d = p0 / (e * q0);
  return { c: p0 - d * q0, d };
}

/** Constant-elasticity demand Q = A·p^(−e), the usual shape for empirical work. */
export function constantElasticityQuantity(A: number, e: number, p: number): number {
  return A * Math.pow(p, -e);
}

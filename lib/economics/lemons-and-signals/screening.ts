/**
 * Rothschild and Stiglitz’s insurance market. Every customer has wealth W
 * and may suffer a loss L; high-risk customers with probability pHigh,
 * low-risk with pLow. Utility is logarithmic (risk-averse). A contract is a
 * point in the insurance plane: wealth if no accident (c1) and wealth after
 * an accident (c2). Not buying leaves the customer at the endowment
 * (W, W − L); full insurance lies on the 45° line c1 = c2.
 *
 * Coverage q bought at price π per dollar gives c1 = W − πq and
 * c2 = W − L + (1 − π)q; at the fair price π = p the insurer breaks even.
 */

export interface InsuranceMarket {
  wealth: number;
  loss: number;
  pHigh: number;
  pLow: number;
  /** share of customers who are high-risk */
  shareHigh: number;
}

export interface Contract {
  /** wealth if no accident */
  c1: number;
  /** wealth after an accident */
  c2: number;
}

export function endowment(m: InsuranceMarket): Contract {
  return { c1: m.wealth, c2: m.wealth - m.loss };
}

/** Coverage q at a price of `price` per dollar of cover. */
export function contractAt(m: InsuranceMarket, price: number, q: number): Contract {
  return { c1: m.wealth - price * q, c2: m.wealth - m.loss + (1 - price) * q };
}

/** Coverage implied by a contract: the payout after an accident. */
export function coverage(m: InsuranceMarket, k: Contract): number {
  return k.c2 - k.c1 + m.loss;
}

export function expectedUtility(p: number, k: Contract): number {
  if (k.c1 <= 0 || k.c2 <= 0) return -Infinity;
  return (1 - p) * Math.log(k.c1) + p * Math.log(k.c2);
}

/** The sure wealth a customer would swap the contract for. */
export function certaintyEquivalent(p: number, k: Contract): number {
  return Math.exp(expectedUtility(p, k));
}

/** Insurer’s expected profit from selling contract k to a customer with accident probability p. */
export function profit(m: InsuranceMarket, p: number, k: Contract): number {
  return (1 - p) * m.wealth + p * (m.wealth - m.loss) - ((1 - p) * k.c1 + p * k.c2);
}

/** Full insurance at the fair price for accident probability p. */
export function fairFullInsurance(m: InsuranceMarket, p: number): Contract {
  const c = m.wealth - p * m.loss;
  return { c1: c, c2: c };
}

/**
 * The coverage a customer with accident probability `p` would choose at
 * `price` per dollar, from the first-order condition for log utility,
 * clamped to [0, L]. At a fair price (price = p) that is full cover.
 */
export function preferredCoverage(m: InsuranceMarket, p: number, price: number): number {
  const q = (p * (1 - price) * m.wealth - (1 - p) * price * (m.wealth - m.loss)) / (price * (1 - price));
  return Math.min(m.loss, Math.max(0, q));
}

/**
 * The Rothschild–Stiglitz separating menu: high-risk customers get full
 * insurance at their fair price; low-risk customers get the most cover at
 * their own fair price that high-risk customers do not envy.
 */
export function separatingMenu(m: InsuranceMarket): { high: Contract; low: Contract; lowCoverage: number } {
  const high = fairFullInsurance(m, m.pHigh);
  const target = expectedUtility(m.pHigh, high);
  // along the low-risk fair line, high-risk utility rises with coverage
  let a = 0;
  let b = m.loss;
  for (let i = 0; i < 80; i++) {
    const q = (a + b) / 2;
    if (expectedUtility(m.pHigh, contractAt(m, m.pLow, q)) < target) a = q;
    else b = q;
  }
  const q = (a + b) / 2;
  return { high, low: contractAt(m, m.pLow, q), lowCoverage: q };
}

/** The average accident probability across all customers. */
export function pooledProbability(m: InsuranceMarket): number {
  return m.shareHigh * m.pHigh + (1 - m.shareHigh) * m.pLow;
}

/** The pooling contract low-risk customers like best among those that break even on everyone. */
export function bestPoolingForLow(m: InsuranceMarket): Contract {
  const price = pooledProbability(m);
  return contractAt(m, price, preferredCoverage(m, m.pLow, price));
}

/**
 * A Rothschild–Stiglitz equilibrium exists only if no break-even pooling
 * contract tempts the low-risk customers away from their separating contract.
 * (High-risk customers would follow, since they envy the low-risk contract’s
 * terms already.) With few high-risk customers the pooled price is so close to
 * the low-risk price that such a contract exists, and there is no equilibrium.
 */
export function equilibriumExists(m: InsuranceMarket): boolean {
  const { low } = separatingMenu(m);
  return expectedUtility(m.pLow, bestPoolingForLow(m)) <= expectedUtility(m.pLow, low) + 1e-12;
}

/** The share of high-risk customers above which the separating equilibrium exists. */
export function existenceThreshold(m: InsuranceMarket): number {
  let a = 0;
  let b = 1;
  for (let i = 0; i < 60; i++) {
    const s = (a + b) / 2;
    if (equilibriumExists({ ...m, shareHigh: s })) b = s;
    else a = s;
  }
  return (a + b) / 2;
}

/**
 * Index of the option a customer picks from a menu, or −1 to stay uninsured.
 * Near-ties (within rounding) go to the earlier option, and to no insurance.
 */
export function chooseContract(m: InsuranceMarket, p: number, menu: readonly Contract[]): number {
  let best = -1;
  let bestU = expectedUtility(p, endowment(m));
  menu.forEach((k, i) => {
    const u = expectedUtility(p, k);
    if (u > bestU + 1e-9) {
      best = i;
      bestU = u;
    }
  });
  return best;
}

/** The indifference curve through k for accident probability p: c2 as a function of c1. */
export function indifferenceC2(p: number, k: Contract, c1: number): number {
  const u = expectedUtility(p, k);
  return Math.exp((u - (1 - p) * Math.log(c1)) / p);
}

/**
 * The cream-skimming reply to a pooling contract X: slide along the low-risk
 * indifference curve through X toward less coverage, then sweeten it a
 * little. Low-risk customers prefer the new contract, high-risk ones (who
 * value coverage more) stay with X, and X is left with only the bad risks.
 */
export function creamSkim(m: InsuranceMarket, x: Contract, step = 0.3, sweetener = 0.2): Contract {
  const c1 = x.c1 + step * (m.wealth - x.c1);
  return { c1, c2: indifferenceC2(m.pLow, x, c1) + sweetener };
}

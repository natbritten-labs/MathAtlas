/**
 * Oligopoly: a few firms, each big enough that its choices move the price
 * its rivals get. All models here share a linear inverse demand
 * P = a − bQ for an identical product and constant marginal costs.
 *
 * - Cournot (1838): firms choose quantities. Each picks the best response
 *   to its rivals' output; equilibrium is where every firm is on its best
 *   response at once.
 * - Bertrand (1883): firms choose prices. Buyers go to the cheapest seller,
 *   so any price above cost is undercut, and two firms are enough to drive
 *   the price down to marginal cost.
 * - Cartel: firms agree to produce the monopoly output between them, but
 *   each is tempted to cheat on its quota.
 */

export interface OligopolyMarket {
  a: number;
  b: number;
  /** marginal cost, the same for every firm unless given per firm */
  c: number;
}

export const OLIGOPOLY_EXAMPLE: OligopolyMarket = { a: 100, b: 1, c: 20 };

export function marketPrice(m: OligopolyMarket, totalQuantity: number): number {
  return Math.max(0, m.a - m.b * totalQuantity);
}

/** A firm's profit given its own quantity, its rivals' total, and its marginal cost. */
export function firmProfit(m: OligopolyMarket, own: number, rivals: number, cost = m.c): number {
  return (marketPrice(m, own + rivals) - cost) * own;
}

/**
 * Cournot best response: maximise (a − b(q + R) − c)q over q ≥ 0, giving
 * q = (a − c − bR)/(2b), or 0 if the rivals already flood the market.
 */
export function cournotBestResponse(m: OligopolyMarket, rivals: number, cost = m.c): number {
  return Math.max(0, (m.a - cost - m.b * rivals) / (2 * m.b));
}

/**
 * Symmetric Cournot equilibrium with n firms: each produces
 * q = (a − c)/(b(n + 1)), and the price P = (a + nc)/(n + 1) falls toward
 * marginal cost as n grows. n = 1 is monopoly.
 */
export function cournotEquilibrium(m: OligopolyMarket, n: number): { perFirm: number; total: number; price: number; profitPerFirm: number } {
  const perFirm = (m.a - m.c) / (m.b * (n + 1));
  const total = n * perFirm;
  const price = marketPrice(m, total);
  return { perFirm, total, price, profitPerFirm: (price - m.c) * perFirm };
}

/**
 * Cournot duopoly with different costs: q₁ = (a − 2c₁ + c₂)/(3b), and
 * symmetrically for q₂, as long as both are positive; otherwise the
 * low-cost firm is a monopolist.
 */
export function cournotDuopoly(m: OligopolyMarket, c1: number, c2: number): [number, number] {
  const q1 = (m.a - 2 * c1 + c2) / (3 * m.b);
  const q2 = (m.a - 2 * c2 + c1) / (3 * m.b);
  if (q1 <= 0) return [0, cournotBestResponse(m, 0, c2)];
  if (q2 <= 0) return [cournotBestResponse(m, 0, c1), 0];
  return [q1, q2];
}

/**
 * Alternating best-response dynamics from a starting point: firm 1 adjusts
 * to firm 2, then firm 2 to firm 1, and so on. Each step moves halfway
 * toward the equilibrium (best-response slopes are −½), so the path
 * zig-zags in. Returns every point visited, starting with `start`.
 */
export function cournotPath(
  m: OligopolyMarket,
  start: [number, number],
  steps: number,
  c1 = m.c,
  c2 = m.c
): [number, number][] {
  const path: [number, number][] = [start];
  let [q1, q2] = start;
  for (let i = 0; i < steps; i++) {
    if (i % 2 === 0) q1 = cournotBestResponse(m, q2, c1);
    else q2 = cournotBestResponse(m, q1, c2);
    path.push([q1, q2]);
  }
  return path;
}

/** Monopoly benchmark for the same market: Q = (a − c)/(2b). */
export function monopolyQuantity(m: OligopolyMarket): number {
  return (m.a - m.c) / (2 * m.b);
}

/**
 * Bertrand best response to a rival's price, when prices move in steps of
 * `tick` (cents, say): undercut by one tick while that is still above cost,
 * never go above the monopoly price, and stop at cost.
 */
export function bertrandBestResponse(m: OligopolyMarket, rivalPrice: number, tick: number, cost = m.c): number {
  const monopolyPrice = (m.a + cost) / 2;
  if (rivalPrice > monopolyPrice) return monopolyPrice;
  if (rivalPrice - tick > cost) return rivalPrice - tick;
  return cost;
}

/**
 * Bertrand equilibrium with identical goods: with equal costs the price is
 * marginal cost and profits are zero; with unequal costs the cheaper firm
 * prices just under its rival's cost (or at its own monopoly price, if that
 * is lower) and takes the whole market.
 */
export function bertrandEquilibrium(m: OligopolyMarket, c1: number, c2: number): { price: number; winner: 0 | 1 | 2 } {
  if (c1 === c2) return { price: c1, winner: 0 };
  const [low, high, winner] = c1 < c2 ? [c1, c2, 1 as const] : [c2, c1, 2 as const];
  return { price: Math.min(high, (m.a + low) / 2), winner };
}

/** A firm's two choices in a repeated cartel game. */
export type CartelMove = 'cooperate' | 'cheat';

/**
 * Two-firm cartel payoffs per round. Cooperating means producing half the
 * monopoly output; cheating means producing the Cournot output instead,
 * which is where the market ends up when the cartel breaks down. That makes
 * the one-round game a prisoner's dilemma:
 * temptation > reward > punishment > sucker.
 */
export function cartelPayoffs(m: OligopolyMarket): {
  quota: number;
  cheatQuantity: number;
  reward: number;
  temptation: number;
  sucker: number;
  punishment: number;
} {
  const quota = monopolyQuantity(m) / 2;
  const cheatQuantity = cournotEquilibrium(m, 2).perFirm;
  return {
    quota,
    cheatQuantity,
    reward: firmProfit(m, quota, quota),
    temptation: firmProfit(m, cheatQuantity, quota),
    sucker: firmProfit(m, quota, cheatQuantity),
    punishment: firmProfit(m, cheatQuantity, cheatQuantity),
  };
}

export function cartelPayoff(m: OligopolyMarket, own: CartelMove, rival: CartelMove): number {
  const p = cartelPayoffs(m);
  if (own === 'cooperate') return rival === 'cooperate' ? p.reward : p.sucker;
  return rival === 'cooperate' ? p.temptation : p.punishment;
}

/**
 * The single most profitable deviation from a cartel of n firms that share
 * the monopoly output equally: best-respond to the others' quotas.
 */
export function cartelCheat(m: OligopolyMarket, n: number): { quota: number; quotaProfit: number; cheatQuantity: number; cheatProfit: number } {
  const quota = monopolyQuantity(m) / n;
  const others = (n - 1) * quota;
  const cheatQuantity = cournotBestResponse(m, others);
  return {
    quota,
    quotaProfit: firmProfit(m, quota, others),
    cheatQuantity,
    cheatProfit: firmProfit(m, cheatQuantity, others),
  };
}

/**
 * The patience needed to sustain the cartel with a grim-trigger threat
 * (cheat once and the rival competes for ever): cooperation pays when the
 * discount factor δ ≥ (T − R)/(T − P).
 */
export function grimTriggerThreshold(m: OligopolyMarket): number {
  const { temptation: T, reward: R, punishment: P } = cartelPayoffs(m);
  return (T - R) / (T - P);
}

/** Strategies for the computer rival in the repeated cartel game. */
export type RivalStrategy = 'tit-for-tat' | 'grim-trigger' | 'always-cooperate' | 'always-cheat';

/** The rival's move this round given the player's previous moves. */
export function rivalMove(strategy: RivalStrategy, playerHistory: readonly CartelMove[]): CartelMove {
  switch (strategy) {
    case 'always-cooperate':
      return 'cooperate';
    case 'always-cheat':
      return 'cheat';
    case 'tit-for-tat':
      return playerHistory.length === 0 ? 'cooperate' : playerHistory[playerHistory.length - 1];
    case 'grim-trigger':
      return playerHistory.includes('cheat') ? 'cheat' : 'cooperate';
  }
}

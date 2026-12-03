import { makeRng, type Rng } from './stats';

/**
 * Kinetic wealth-exchange models. Agents meet in random pairs and trade.
 *
 * - The yard-sale model (Chakraborti 2002, analysed by Boghosian and
 *   colleagues from 2014): the pair bets a fraction f of the poorer agent's
 *   wealth on a fair coin. Every bet has zero expected gain, yet wealth
 *   condenses: in the long run one agent holds almost everything.
 * - Random reshuffling (the "Boltzmann" economy of Drăgulescu and Yakovenko
 *   2000): the pair pools its wealth and splits it at a uniformly random
 *   point. Wealth settles into an exponential distribution, like energy
 *   among gas molecules, unequal but stable.
 *
 * Redistribution follows Boghosian's affine wealth model: in each unit of
 * time (one trade per agent) everyone moves a share χ of the way toward the
 * mean, a flat wealth tax returned as an equal dividend.
 */

export type ExchangeRule = 'yard-sale' | 'reshuffle';

export interface ExchangeRules {
  rule: ExchangeRule;
  /** yard sale: fraction of the poorer agent's wealth at stake in each bet */
  fraction: number;
  /** share of the gap to the mean closed per unit of time (0 = no redistribution) */
  tax: number;
  /**
   * Wealth-attained advantage: the richer agent wins with probability
   * ½ + ½·ζ·(difference in wealth)/(mean wealth), clipped to [0, 1]. ζ = 0 is a fair coin.
   */
  advantage: number;
}

export const FAIR_YARD_SALE: ExchangeRules = { rule: 'yard-sale', fraction: 0.2, tax: 0, advantage: 0 };

export interface Economy {
  wealth: Float64Array;
  rng: Rng;
  /** trades so far */
  trades: number;
  /** trades since redistribution was last applied */
  sinceTax: number;
  /** mean wealth, fixed because trades and the tax both conserve the total */
  mean: number;
}

export function createEconomy(n: number, seed = 1, initial = 100): Economy {
  return { wealth: new Float64Array(n).fill(initial), rng: makeRng(seed), trades: 0, sinceTax: 0, mean: initial };
}

export function totalWealth(e: Economy): number {
  let s = 0;
  for (const w of e.wealth) s += w;
  return s;
}

export interface Trade {
  /** the agent who paid */
  from: number;
  /** the agent who was paid */
  to: number;
  amount: number;
}

/**
 * One trade between agents i and j (two distinct random agents if not given).
 * Returns who paid whom and how much.
 */
export function trade(e: Economy, rules: ExchangeRules, i = -1, j = -1): Trade {
  const { wealth: w, rng } = e;
  const n = w.length;
  if (i < 0) i = rng.int(n);
  if (j < 0) {
    j = rng.int(n - 1);
    if (j >= i) j++;
  }
  let result: Trade;
  if (rules.rule === 'reshuffle') {
    const pot = w[i] + w[j];
    const share = rng.next() * pot;
    // report the net transfer so the animation can show a coin moving
    result = share >= w[i] ? { from: j, to: i, amount: share - w[i] } : { from: i, to: j, amount: w[i] - share };
    w[i] = share;
    w[j] = pot - share;
  } else {
    const stake = rules.fraction * Math.min(w[i], w[j]);
    let pI = 0.5;
    if (rules.advantage) {
      pI = Math.min(1, Math.max(0, 0.5 + (0.5 * rules.advantage * (w[i] - w[j])) / e.mean));
    }
    result = rng.next() < pI ? { from: j, to: i, amount: stake } : { from: i, to: j, amount: stake };
    w[result.from] -= stake;
    w[result.to] += stake;
  }
  e.trades++;
  if (rules.tax > 0 && ++e.sinceTax >= n) {
    redistribute(e, rules.tax);
    e.sinceTax = 0;
  }
  return result;
}

/** Move everyone a share `tax` of the way toward the mean: a flat wealth tax paid back equally. */
function redistribute(e: Economy, tax: number) {
  const w = e.wealth;
  for (let k = 0; k < w.length; k++) w[k] += tax * (e.mean - w[k]);
}

/** Run `count` random trades. */
export function runTrades(e: Economy, rules: ExchangeRules, count: number) {
  for (let k = 0; k < count; k++) trade(e, rules);
}

/**
 * The poorer agent's view of the yard sale: each fair flip multiplies its
 * wealth by 1 + f or 1 − f. Returns `count` paths of `steps` flips, each
 * starting at 1, packed row by row (`steps + 1` values per path).
 */
export function fortunePaths(count: number, steps: number, f: number, seed = 1): Float64Array {
  const rng = makeRng(seed);
  const out = new Float64Array(count * (steps + 1));
  for (let p = 0; p < count; p++) {
    let w = 1;
    out[p * (steps + 1)] = 1;
    for (let s = 1; s <= steps; s++) {
      w *= rng.next() < 0.5 ? 1 + f : 1 - f;
      out[p * (steps + 1) + s] = w;
    }
  }
  return out;
}

/**
 * The typical (median) fortune after n fair multiplicative flips: half wins
 * and half losses give (1 + f)^(n/2)(1 − f)^(n/2) = (1 − f²)^(n/2), which
 * shrinks for every f > 0 even though the mean stays at 1.
 */
export function typicalFortune(f: number, n: number): number {
  return Math.pow(1 - f * f, n / 2);
}

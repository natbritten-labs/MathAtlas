import {
  demandPrice,
  excessDemand,
  quantityDemanded,
  quantitySupplied,
  type LinearDemand,
  type LinearSupply,
} from './curves';

/**
 * Markets made of individual people. Each buyer has a willingness to pay
 * (the most they would pay for one unit) and each seller a cost (the least
 * they would accept). Lined up, buyers from keenest down and sellers from
 * cheapest up, they draw demand and supply as staircases. This file also
 * holds the dynamic stories told about how a market finds its price.
 */

/** A small seeded random number generator (mulberry32), so demos are repeatable. */
export function mulberry32(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type ValueSpread = 'even' | 'clustered';

/**
 * Draw n values between lo and hi. `even` spreads them uniformly, which
 * makes the staircase approach a straight line; `clustered` averages three
 * draws, bunching values in the middle so the curve bends into an S.
 */
export function sampleValues(n: number, rng: () => number, lo: number, hi: number, spread: ValueSpread = 'even'): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const u = spread === 'even' ? rng() : (rng() + rng() + rng()) / 3;
    out.push(lo + (hi - lo) * u);
  }
  return out;
}

/** How many buyers would buy at price p: those whose willingness to pay is at least p. */
export function countDemanded(values: readonly number[], p: number): number {
  return values.reduce((n, v) => n + (v >= p ? 1 : 0), 0);
}

/** How many sellers would sell at price p: those whose cost is at most p. */
export function countSupplied(costs: readonly number[], p: number): number {
  return costs.reduce((n, c) => n + (c <= p ? 1 : 0), 0);
}

export interface DiscreteEquilibrium {
  /** number of trades */
  q: number;
  /** every price in [pLow, pHigh] clears the market */
  pLow: number;
  pHigh: number;
}

/**
 * Equilibrium of a market of single-unit buyers and sellers. With values
 * sorted down (v₁ ≥ v₂ ≥ …) and costs sorted up (c₁ ≤ c₂ ≤ …), q is the
 * largest k with v_k ≥ c_k, and any price from max(c_q, v_{q+1}) to
 * min(v_q, c_{q+1}) makes the q-th pair willing to trade and keeps the next
 * pair out.
 */
export function discreteEquilibrium(values: readonly number[], costs: readonly number[]): DiscreteEquilibrium {
  const v = [...values].sort((x, y) => y - x);
  const c = [...costs].sort((x, y) => x - y);
  let q = 0;
  while (q < v.length && q < c.length && v[q] >= c[q]) q++;
  if (q === 0) return { q: 0, pLow: NaN, pHigh: NaN };
  const pLow = Math.max(c[q - 1], q < v.length ? v[q] : -Infinity);
  const pHigh = Math.min(v[q - 1], q < c.length ? c[q] : Infinity);
  return { q, pLow, pHigh };
}

export interface DiscreteSurplus {
  q: number;
  consumerSurplus: number;
  producerSurplus: number;
}

/**
 * Surplus when everyone trades at price p: the short side of the market
 * sets the quantity, the keenest buyers buy and the cheapest sellers sell.
 */
export function discreteSurplus(values: readonly number[], costs: readonly number[], p: number): DiscreteSurplus {
  const v = [...values].sort((x, y) => y - x);
  const c = [...costs].sort((x, y) => x - y);
  const q = Math.min(countDemanded(v, p), countSupplied(c, p));
  let cs = 0;
  let ps = 0;
  for (let i = 0; i < q; i++) {
    cs += v[i] - p;
    ps += p - c[i];
  }
  return { q, consumerSurplus: cs, producerSurplus: ps };
}

/** The most surplus a single-unit market can create: every profitable pair trades. */
export function discreteMaxSurplus(values: readonly number[], costs: readonly number[]): number {
  const v = [...values].sort((x, y) => y - x);
  const c = [...costs].sort((x, y) => x - y);
  let total = 0;
  for (let i = 0; i < Math.min(v.length, c.length) && v[i] >= c[i]; i++) total += v[i] - c[i];
  return total;
}

/**
 * Walrasian price adjustment: each round the price rises in proportion to
 * the shortage, or falls in proportion to the glut, p ← p + k·(Qd − Qs).
 * Returns the prices visited, starting with p0.
 */
export function priceAdjustmentPath(D: LinearDemand, S: LinearSupply, p0: number, k: number, steps: number): number[] {
  const path = [p0];
  let p = p0;
  for (let i = 0; i < steps; i++) {
    p = Math.max(0, p + k * excessDemand(D, S, p));
    path.push(p);
  }
  return path;
}

export interface CobwebStep {
  /** last season's price, on which this season's planting was based */
  expectedPrice: number;
  /** quantity harvested this season */
  q: number;
  /** price that sells the harvest */
  p: number;
  /** true when the harvest was so large that buyers would only take it below $0, so the $0 floor set the price */
  floored: boolean;
}

/**
 * The cobweb model of a farm market. Farmers plant this season for the price
 * they saw last season, the harvest then has to sell for whatever buyers will
 * pay, and that price guides next season's planting. Deviations from
 * equilibrium are multiplied by −b/d each season, so they shrink when supply
 * is steeper than demand (d > b) and grow when it is flatter.
 *
 * Prices cannot fall below $0. Once a glut is big enough to hit that floor the
 * dynamics stop being linear: the swings stop growing, and the market locks
 * into a two-season cycle between $0 and the price that clears what farmers
 * plant when they expect $0. Each step is flagged `floored` when the floor
 * set its price.
 */
export function cobweb(D: LinearDemand, S: LinearSupply, p0: number, seasons: number): CobwebStep[] {
  const out: CobwebStep[] = [];
  let p = p0;
  for (let i = 0; i < seasons; i++) {
    const q = quantitySupplied(S, p);
    const clearing = demandPrice(D, q);
    const next = Math.max(0, clearing);
    out.push({ expectedPrice: p, q, p: next, floored: clearing < 0 });
    p = next;
  }
  return out;
}

/**
 * What a cobweb run has done so far. `inward`, `box` and `outward` are the
 * linear story, set by the gap multiplier b/d; `floored` means a shown season
 * hit the $0 price floor, after which that multiplier no longer describes
 * the path.
 */
export type CobwebRegime = 'inward' | 'box' | 'outward' | 'floored';

export function cobwebRegime(D: LinearDemand, S: LinearSupply, shown: readonly CobwebStep[]): CobwebRegime {
  if (shown.some((s) => s.floored)) return 'floored';
  const ratio = D.b / S.d;
  if (Math.abs(ratio - 1) < 0.03) return 'box';
  return ratio < 1 ? 'inward' : 'outward';
}

/**
 * The size of season i's gap from the equilibrium price pStar relative to
 * the season before's (for i = 0, relative to the starting price). In the
 * linear model this is always b/d; once the floor binds it is whatever the
 * path actually did. NaN when the earlier gap is zero.
 */
export function observedGapRatio(steps: readonly CobwebStep[], i: number, pStar: number): number {
  const before = i === 0 ? steps[0].expectedPrice : steps[i - 1].p;
  const gap = before - pStar;
  return gap === 0 ? NaN : Math.abs((steps[i].p - pStar) / gap);
}

/**
 * The cycle a floored cobweb falls into: from a $0 price farmers plant
 * `plantedAtZero`, which sells for `high`. When that harvest in turn floors
 * the next price, the market alternates between $0 and `high` for ever
 * (`locked`).
 */
export function cobwebFloorCycle(D: LinearDemand, S: LinearSupply): { plantedAtZero: number; high: number; locked: boolean } {
  const [lean, glut] = cobweb(D, S, 0, 2);
  return { plantedAtZero: lean.q, high: lean.p, locked: glut.floored };
}

/**
 * Axis limits that hold every point a cobweb can visit. Prices never exceed
 * the choke price a (a harvest is never negative) or the starting price, so
 * the highest price is max(a, pStartMax); the biggest harvest is what
 * farmers plant at that price. The quantity axis also reaches the demand
 * curve's own intercept a/b so both curves are drawn whole. Both are rounded
 * up to a multiple of `step`.
 */
export function cobwebChartBounds(D: LinearDemand, S: LinearSupply, pStartMax: number, step = 2): { qMax: number; pMax: number } {
  const up = (v: number) => Math.ceil(v / step - 1e-9) * step;
  const pTop = Math.max(D.a, pStartMax);
  return {
    qMax: up(Math.max(quantitySupplied(S, pTop), quantityDemanded(D, 0))),
    pMax: up(pTop),
  };
}

export interface Trade {
  buyer: number;
  seller: number;
  price: number;
}

export type AuctionEvent =
  | { kind: 'bid'; trader: number; price: number }
  | { kind: 'ask'; trader: number; price: number }
  | { kind: 'trade'; trade: Trade }
  | { kind: 'done' };

/**
 * A continuous double auction with "zero-intelligence" traders (Gode and
 * Sunder, 1993). At each step a random buyer bids a random amount up to her
 * value, or a random seller asks a random amount above his cost. A bid that
 * meets the standing ask (or an ask that meets the standing bid) trades at
 * the standing quote, both traders leave, and the book clears. No one trades
 * at a loss, but no one is clever either; the institution alone pushes the
 * outcome towards the efficient one.
 */
export class DoubleAuction {
  readonly trades: Trade[] = [];
  private readonly buyersLeft: number[];
  private readonly sellersLeft: number[];
  private bestBid: { trader: number; price: number } | null = null;
  private bestAsk: { trader: number; price: number } | null = null;

  constructor(
    readonly values: readonly number[],
    readonly costs: readonly number[],
    /** the highest ask anyone will make */
    readonly priceCap: number
  ) {
    this.buyersLeft = values.map((_, i) => i);
    this.sellersLeft = costs.map((_, i) => i);
  }

  get standingBid() {
    return this.bestBid;
  }

  get standingAsk() {
    return this.bestAsk;
  }

  /** True once no remaining buyer values the good above a remaining seller's cost. */
  get finished(): boolean {
    if (!this.buyersLeft.length || !this.sellersLeft.length) return true;
    const vMax = Math.max(...this.buyersLeft.map((i) => this.values[i]));
    const cMin = Math.min(...this.sellersLeft.map((j) => this.costs[j]));
    return vMax < cMin;
  }

  isActiveBuyer(i: number): boolean {
    return this.buyersLeft.includes(i);
  }

  isActiveSeller(j: number): boolean {
    return this.sellersLeft.includes(j);
  }

  step(rng: () => number): AuctionEvent {
    if (this.finished) return { kind: 'done' };
    if (rng() < 0.5) {
      const i = this.buyersLeft[Math.floor(rng() * this.buyersLeft.length)];
      const bid = rng() * this.values[i];
      if (this.bestAsk && bid >= this.bestAsk.price) return this.trade(i, this.bestAsk.trader, this.bestAsk.price);
      if (!this.bestBid || bid > this.bestBid.price) this.bestBid = { trader: i, price: bid };
      return { kind: 'bid', trader: i, price: bid };
    }
    const j = this.sellersLeft[Math.floor(rng() * this.sellersLeft.length)];
    const ask = this.costs[j] + rng() * Math.max(0, this.priceCap - this.costs[j]);
    if (this.bestBid && ask <= this.bestBid.price) return this.trade(this.bestBid.trader, j, this.bestBid.price);
    if (!this.bestAsk || ask < this.bestAsk.price) this.bestAsk = { trader: j, price: ask };
    return { kind: 'ask', trader: j, price: ask };
  }

  /** Run until no profitable trade is left or `maxSteps` steps have passed. */
  run(rng: () => number, maxSteps = 100_000): Trade[] {
    for (let s = 0; s < maxSteps && !this.finished; s++) this.step(rng);
    return this.trades;
  }

  /** Surplus realised so far, as a fraction of the most the market could create. */
  efficiency(): number {
    const best = discreteMaxSurplus(this.values, this.costs);
    const got = this.trades.reduce((sum, t) => sum + this.values[t.buyer] - this.costs[t.seller], 0);
    return best > 0 ? got / best : 1;
  }

  private trade(buyer: number, seller: number, price: number): AuctionEvent {
    const trade = { buyer, seller, price };
    this.trades.push(trade);
    this.buyersLeft.splice(this.buyersLeft.indexOf(buyer), 1);
    this.sellersLeft.splice(this.sellersLeft.indexOf(seller), 1);
    this.bestBid = null;
    this.bestAsk = null;
    return { kind: 'trade', trade };
  }
}

import { makeRng } from '../emergent-economies/stats';

/**
 * The MIT beer game: a four-stage supply chain (retailer, wholesaler,
 * distributor, factory) played week by week. Customers buy from the
 * retailer; each stage fills the orders that reach it from downstream out of
 * its inventory and orders more from upstream. Orders take `orderDelay`
 * weeks to reach the next stage up and beer takes `shipDelay` weeks to come
 * back down; the factory orders from a brewery that always has stock.
 * Unfilled orders are backlogged. Every case in stock costs $0.50 a week and
 * every backlogged case $1.00, the costs of the classroom game.
 *
 * Computer players follow Sterman's (1989) anchoring-and-adjustment rule:
 * order the demand they expect, plus a fraction αS of the gap between
 * desired and actual inventory, plus a fraction αSL of the gap between the
 * desired and actual supply line (beer ordered but not yet received).
 * Sterman found real players weigh the supply line far less than the
 * inventory gap (β = αSL/αS ≈ 0.34), and that is what makes them over-order.
 */

export const STAGES = ['Retailer', 'Wholesaler', 'Distributor', 'Factory'] as const;
export const STAGE_COUNT = STAGES.length;

const HOLDING_COST = 0.5;
const BACKLOG_COST = 1;

export interface OrderPolicy {
  /** weight on the latest incoming order when updating expected demand (θ) */
  theta: number;
  /** fraction of the inventory gap ordered each week (αS) */
  alphaS: number;
  /** supply-line weight relative to the inventory gap (β); 1 counts beer in transit fully */
  beta: number;
  /** desired net inventory, in cases */
  desiredInventory: number;
}

/** Sterman's mean estimates from MIT classroom games, with the classic starting inventory of 12 cases as the target. */
export const STERMAN_POLICY: OrderPolicy = { theta: 0.36, alphaS: 0.26, beta: 0.34, desiredInventory: 12 };

export interface BeerGameConfig {
  shipDelay: number;
  orderDelay: number;
  policy: OrderPolicy;
  /**
   * Point-of-sale sharing: every stage forecasts from customer demand rather
   * than the orders reaching it, and counts its whole supply line (β = 1).
   */
  shareInformation: boolean;
}

export const CLASSIC_CONFIG: BeerGameConfig = { shipDelay: 2, orderDelay: 2, policy: STERMAN_POLICY, shareInformation: false };

interface Stage {
  inventory: number;
  backlog: number;
  /** shipments on their way to this stage, the front arriving next */
  inbound: number[];
  /** orders on their way to this stage from downstream (unused by the retailer) */
  incomingOrders: number[];
  /** beer ordered and not yet received */
  supplyLine: number;
  expectedDemand: number;
  /** this week's arrivals, set by `receiveAndShip` */
  received: number;
  incoming: number;
  shipped: number;
  cost: number;
}

export interface BeerGame {
  config: BeerGameConfig;
  demand: readonly number[];
  week: number;
  /** true between `receiveAndShip` and `placeOrders` */
  awaitingOrders: boolean;
  stages: Stage[];
  /** the factory’s orders on their way to the brewery */
  breweryOrders: number[];
  /** per stage, the orders placed each week */
  orders: number[][];
  inventoryHistory: number[][];
  backlogHistory: number[][];
  costHistory: number[][];
  customerHistory: number[];
}

/** Four cases a week, then eight from week 5 on: the step in the classroom game. */
export function stepDemand(weeks: number, before = 4, after = 8, at = 5): number[] {
  return Array.from({ length: weeks }, (_, i) => (i + 1 < at ? before : after));
}

/** Demand jittering around a level, from a small seeded generator so a game can be replayed. */
export function noisyDemand(weeks: number, level = 8, spread = 3, seed = 1): number[] {
  const rng = makeRng(seed);
  return Array.from({ length: weeks }, (_, i) => (i < 4 ? 4 : Math.max(0, Math.round(level + (rng.next() * 2 - 1) * spread))));
}

/** A chain in steady state at four cases a week: 12 in stock everywhere and every pipe carrying 4. */
export function createBeerGame(config: BeerGameConfig, demand: readonly number[]): BeerGame {
  const base = 4;
  const lead = config.shipDelay + config.orderDelay;
  const stages: Stage[] = STAGES.map(() => ({
    inventory: config.policy.desiredInventory,
    backlog: 0,
    inbound: Array(config.shipDelay).fill(base),
    incomingOrders: Array(config.orderDelay).fill(base),
    supplyLine: base * lead,
    expectedDemand: base,
    received: 0,
    incoming: 0,
    shipped: 0,
    cost: 0,
  }));
  return {
    config,
    demand,
    week: 0,
    awaitingOrders: false,
    stages,
    breweryOrders: Array(config.orderDelay).fill(base),
    orders: STAGES.map(() => []),
    inventoryHistory: STAGES.map(() => []),
    backlogHistory: STAGES.map(() => []),
    costHistory: STAGES.map(() => []),
    customerHistory: [],
  };
}

/**
 * The first half of a week: beer arrives, orders arrive, and every stage
 * ships what it can of its new orders plus backlog. Holding and backlog
 * costs are charged on what is left.
 */
export function receiveAndShip(game: BeerGame) {
  if (game.awaitingOrders) return;
  const { stages } = game;
  const customer = game.demand[Math.min(game.week, game.demand.length - 1)] ?? 0;
  for (const s of stages) {
    s.received = s.inbound.shift() ?? 0;
    s.inventory += s.received;
    s.supplyLine -= s.received;
  }
  // the brewery fills the factory's order in full
  const brewed = game.breweryOrders.shift() ?? 0;
  for (let k = 0; k < STAGE_COUNT; k++) {
    const s = stages[k];
    s.incoming = k === 0 ? customer : (s.incomingOrders.shift() ?? 0);
    const owed = s.incoming + s.backlog;
    s.shipped = Math.min(s.inventory, owed);
    s.inventory -= s.shipped;
    s.backlog = owed - s.shipped;
    if (k > 0) stages[k - 1].inbound.push(s.shipped);
    const cost = HOLDING_COST * s.inventory + BACKLOG_COST * s.backlog;
    s.cost += cost;
    game.costHistory[k].push(cost);
    game.inventoryHistory[k].push(s.inventory);
    game.backlogHistory[k].push(s.backlog);
  }
  stages[STAGE_COUNT - 1].inbound.push(brewed);
  game.customerHistory.push(customer);
  game.awaitingOrders = true;
}

/** What a computer player at `stage` would order now, after `receiveAndShip`. */
export function suggestedOrder(game: BeerGame, stage: number): number {
  const s = game.stages[stage];
  const { policy, shareInformation } = game.config;
  const beta = shareInformation ? 1 : policy.beta;
  // beer that should be in the pipeline before this week's order: one week of expected demand per week of delay, less this one
  const pipeline = game.config.shipDelay + game.config.orderDelay - 1;
  const desiredSupplyLine = s.expectedDemand * pipeline;
  const net = s.inventory - s.backlog;
  const order = s.expectedDemand + policy.alphaS * (policy.desiredInventory - net) + policy.alphaS * beta * (desiredSupplyLine - s.supplyLine);
  return Math.max(0, Math.round(order));
}

/**
 * The second half of a week: expected demand is updated, every stage
 * orders, and orders start on their way upstream. `overrides[k]` replaces
 * the computer's order at stage k (the reader's stage).
 */
export function placeOrders(game: BeerGame, overrides: readonly (number | undefined)[] = []) {
  if (!game.awaitingOrders) return;
  const { stages, config } = game;
  const customer = game.customerHistory[game.customerHistory.length - 1];
  for (let k = 0; k < STAGE_COUNT; k++) {
    const s = stages[k];
    const signal = config.shareInformation ? customer : s.incoming;
    s.expectedDemand = config.policy.theta * signal + (1 - config.policy.theta) * s.expectedDemand;
  }
  for (let k = 0; k < STAGE_COUNT; k++) {
    const own = overrides[k];
    const order = own !== undefined ? Math.max(0, Math.round(own)) : suggestedOrder(game, k);
    stages[k].supplyLine += order;
    game.orders[k].push(order);
    if (k < STAGE_COUNT - 1) stages[k + 1].incomingOrders.push(order);
    else game.breweryOrders.push(order);
  }
  game.week++;
  game.awaitingOrders = false;
}

export function playWeek(game: BeerGame, overrides?: readonly (number | undefined)[]) {
  receiveAndShip(game);
  placeOrders(game, overrides);
}

/** Play `weeks` weeks with computer players everywhere. */
export function runBeerGame(config: BeerGameConfig, demand: readonly number[], weeks = demand.length): BeerGame {
  const game = createBeerGame(config, demand);
  for (let t = 0; t < weeks; t++) playWeek(game);
  return game;
}

export function variance(values: readonly number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  return values.reduce((a, v) => a + (v - mean) ** 2, 0) / values.length;
}

/**
 * The bullwhip ratio at each stage: the variance of the orders it placed
 * divided by the variance of customer demand over the same weeks.
 */
export function bullwhipRatios(game: BeerGame): number[] {
  const base = variance(game.customerHistory.slice(0, game.week));
  return game.orders.map((o) => (base > 0 ? variance(o) / base : NaN));
}

export function totalCost(game: BeerGame): number {
  return game.stages.reduce((a, s) => a + s.cost, 0);
}

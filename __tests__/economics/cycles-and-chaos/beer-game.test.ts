import { describe, expect, it } from 'vitest';
import {
  CLASSIC_CONFIG,
  STAGE_COUNT,
  bullwhipRatios,
  createBeerGame,
  noisyDemand,
  placeOrders,
  playWeek,
  receiveAndShip,
  runBeerGame,
  stepDemand,
  suggestedOrder,
  totalCost,
  variance,
  type BeerGame,
} from '@/lib/economics/cycles-and-chaos/beer-game';

const sum = (a: readonly number[]) => a.reduce((x, y) => x + y, 0);

/** Beer a stage has ordered and not yet received: in its inbound pipe, in the order pipe upstream, or backlogged upstream. */
function inTransit(game: BeerGame, k: number): number {
  const s = game.stages[k];
  if (k === STAGE_COUNT - 1) return sum(s.inbound) + sum(game.breweryOrders);
  const up = game.stages[k + 1];
  return sum(s.inbound) + sum(up.incomingOrders) + up.backlog;
}

describe('the beer game', () => {
  it('stays at rest when customers keep buying four cases a week', () => {
    const game = runBeerGame(CLASSIC_CONFIG, Array(20).fill(4));
    for (let k = 0; k < STAGE_COUNT; k++) {
      expect(game.orders[k].every((o) => o === 4)).toBe(true);
      expect(game.inventoryHistory[k].every((i) => i === 12)).toBe(true);
    }
    // 12 cases at $0.50 a week, four stages, twenty weeks
    expect(totalCost(game)).toBe(6 * 4 * 20);
  });

  it('follows the step in week 5 with Sterman’s rule', () => {
    const game = createBeerGame(CLASSIC_CONFIG, stepDemand(10));
    for (let t = 0; t < 4; t++) playWeek(game);
    receiveAndShip(game);
    // 12 in stock + 4 arriving − 8 shipped
    expect(game.stages[0].inventory).toBe(8);
    expect(game.stages[0].backlog).toBe(0);
    placeOrders(game);
    // expected demand 0.36·8 + 0.64·4 = 5.44; inventory gap 12 − 8 = 4; supply line 12 against 5.44·3 = 16.32
    // order = 5.44 + 0.26·4 + 0.26·0.34·4.32 = 6.862, rounded to 7
    expect(game.orders[0][4]).toBe(7);
    // the wholesaler has not heard about the step yet: orders take two weeks to arrive
    expect(game.orders[1][4]).toBe(4);
  });

  it('forecasts from customer demand and counts the whole supply line when information is shared', () => {
    const game = createBeerGame({ ...CLASSIC_CONFIG, shareInformation: true }, stepDemand(10));
    for (let t = 0; t < 4; t++) playWeek(game);
    receiveAndShip(game);
    placeOrders(game);
    // wholesaler: 5.44 + 0 + 0.26·(16.32 − 12) = 6.563, rounded to 7
    expect(game.orders[1][4]).toBe(7);
  });

  it('keeps the supply line equal to the beer actually in the pipeline', () => {
    const game = runBeerGame(CLASSIC_CONFIG, noisyDemand(40, 8, 4, 3));
    for (let k = 0; k < STAGE_COUNT; k++) expect(game.stages[k].supplyLine).toBe(inTransit(game, k));
  });

  it('lets a human override one stage and ignores negative orders', () => {
    const game = createBeerGame(CLASSIC_CONFIG, stepDemand(6));
    receiveAndShip(game);
    expect(suggestedOrder(game, 1)).toBe(4);
    placeOrders(game, [undefined, -3]);
    expect(game.orders[1][0]).toBe(0);
    expect(game.orders[0][0]).toBe(4);
  });

  it('amplifies a single step in demand up the chain: the bullwhip', () => {
    const game = runBeerGame(CLASSIC_CONFIG, stepDemand(36));
    const ratios = bullwhipRatios(game);
    for (let k = 1; k < STAGE_COUNT; k++) expect(ratios[k]).toBeGreaterThan(ratios[k - 1]);
    expect(ratios[0]).toBeGreaterThan(1);
    expect(ratios[3]).toBeGreaterThan(50);
    expect(Math.max(...game.orders[3])).toBeGreaterThan(30);
  });

  it('tames the bullwhip when stages share demand data or delays are shorter', () => {
    const d = stepDemand(36);
    const classic = bullwhipRatios(runBeerGame(CLASSIC_CONFIG, d))[3];
    const shared = bullwhipRatios(runBeerGame({ ...CLASSIC_CONFIG, shareInformation: true }, d))[3];
    const fast = bullwhipRatios(runBeerGame({ ...CLASSIC_CONFIG, shipDelay: 1, orderDelay: 1 }, d))[3];
    expect(shared).toBeLessThan(classic / 10);
    expect(fast).toBeLessThan(classic / 5);
    expect(totalCost(runBeerGame({ ...CLASSIC_CONFIG, shareInformation: true }, d))).toBeLessThan(totalCost(runBeerGame(CLASSIC_CONFIG, d)));
  });

  it('computes population variance', () => {
    expect(variance([1, 2, 3, 4])).toBeCloseTo(1.25, 12);
    expect(variance([5])).toBe(0);
  });
});

import { describe, expect, it } from 'vitest';
import { BAKERY_COST } from '@/lib/economics/firms-and-markets/costs';
import {
  entryExitStep,
  firmSupply,
  keyPrices,
  longRunEquilibrium,
  marketEquilibrium,
  priceTakerChoice,
  profitAt,
  profitPerFirm,
} from '@/lib/economics/firms-and-markets/competition';

const DEMAND = { intercept: 1200, slope: 10 };

describe('a price-taking firm', () => {
  it('shuts down below $24 and breaks even at $60', () => {
    const k = keyPrices(BAKERY_COST);
    expect(k.shutdown).toBe(24);
    expect(k.shutdownQ).toBe(6);
    expect(k.breakEven).toBeCloseTo(60, 10);
    expect(k.breakEvenQ).toBeCloseTo(8, 10);
  });

  it('produces where price equals marginal cost', () => {
    // P = 87: 3q² − 24q + 60 = 87 → q = 9; TC(9) = 256 + 540 − 972 + 729 = 553; profit = 783 − 553 = 230
    const c = priceTakerChoice(BAKERY_COST, 87);
    expect(c.quantity).toBeCloseTo(9, 12);
    expect(c.profit).toBeCloseTo(230, 10);
    expect(c.shutDown).toBe(false);
    // nearby outputs earn less
    expect(profitAt(BAKERY_COST, 87, 8.5)).toBeLessThan(c.profit);
    expect(profitAt(BAKERY_COST, 87, 9.5)).toBeLessThan(c.profit);
  });

  it('keeps producing at a loss between shutdown and break-even, since the loss is below the fixed cost', () => {
    // P = 39: q = 4 + √9 = 7; TC(7) = 256 + 420 − 588 + 343 = 431; profit = 273 − 431 = −158 > −256
    const c = priceTakerChoice(BAKERY_COST, 39);
    expect(c.quantity).toBeCloseTo(7, 12);
    expect(c.profit).toBeCloseTo(-158, 10);
  });

  it('shuts down below minimum AVC and loses exactly the fixed cost', () => {
    const c = priceTakerChoice(BAKERY_COST, 20);
    expect(c).toEqual({ quantity: 0, revenue: 0, cost: 256, profit: -256, shutDown: true });
    expect(firmSupply(BAKERY_COST, 23.99)).toBe(0);
    expect(firmSupply(BAKERY_COST, 24)).toBe(6);
  });
});

describe('market equilibrium and free entry', () => {
  it('clears the market with n firms', () => {
    // 75 firms at P = 60 each make 8: 600 = 1200 − 600
    const eq = marketEquilibrium(BAKERY_COST, 75, DEMAND);
    expect(eq.price).toBeCloseTo(60, 8);
    expect(eq.perFirm).toBeCloseTo(8, 8);
    expect(eq.quantity).toBeCloseTo(600, 6);
  });

  it('lets profit draw in firms until it is gone', () => {
    expect(profitPerFirm(BAKERY_COST, 40, DEMAND)).toBeGreaterThan(200);
    let n = 40;
    for (let i = 0; i < 100; i++) n = entryExitStep(BAKERY_COST, n, DEMAND);
    expect(n).toBe(75);
    expect(profitPerFirm(BAKERY_COST, 76, DEMAND)).toBeLessThan(0);
    // and losses push firms out
    let m = 110;
    for (let i = 0; i < 100; i++) m = entryExitStep(BAKERY_COST, m, DEMAND);
    expect(m).toBe(75);
  });

  it('ends at price = minimum ATC with each firm at efficient scale', () => {
    const lr = longRunEquilibrium(BAKERY_COST, DEMAND);
    expect(lr.price).toBeCloseTo(60, 10);
    expect(lr.perFirm).toBeCloseTo(8, 10);
    expect(lr.firms).toBeCloseTo(75, 8);
  });
});

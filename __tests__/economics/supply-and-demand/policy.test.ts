import { describe, expect, it } from 'vitest';
import {
  consumerSurplus,
  deadweightLoss,
  gainsFromTrade,
  maxSurplus,
  producerSurplus,
  randomRationingConsumerSurplus,
} from '@/lib/economics/supply-and-demand/welfare';
import {
  buyerShareOfTax,
  freeMarket,
  perUnitTax,
  priceCeiling,
  priceFloor,
  queueCost,
  revenueMaximizingTax,
} from '@/lib/economics/supply-and-demand/policy';

// Demand P = 10 − Q, supply P = 2 + Q: equilibrium Q = 4 at P = 6.
const D = { a: 10, b: 1 };
const S = { c: 2, d: 1 };

describe('surplus', () => {
  it('splits the 16 of gains from trade evenly at the equilibrium', () => {
    expect(consumerSurplus(D, 6, 4)).toBe(8);
    expect(producerSurplus(S, 6, 4)).toBe(8);
    expect(maxSurplus(D, S)).toBe(16);
    expect(gainsFromTrade(D, S, 3)).toBe(15);
  });

  it('loses a triangle for too little or too much trade', () => {
    expect(deadweightLoss(D, S, 4)).toBe(0);
    expect(deadweightLoss(D, S, 3)).toBe(1);
    expect(deadweightLoss(D, S, 6)).toBe(4);
    expect(maxSurplus(D, S) - gainsFromTrade(D, S, 6)).toBe(4);
  });

  it('loses more when scarce units are handed out at random', () => {
    // 3 units at $5: the 5 willing buyers value them evenly from $10 down to $5
    expect(randomRationingConsumerSurplus(D, 5, 3)).toBe(7.5);
    expect(consumerSurplus(D, 5, 3)).toBe(10.5);
  });
});

describe('price controls', () => {
  it('a ceiling above the equilibrium does nothing', () => {
    const c = priceCeiling(D, S, 7);
    expect(c.binding).toBe(false);
    expect(c.q).toBe(4);
    expect(c.deadweightLoss).toBe(0);
  });

  it('a binding ceiling creates a shortage and a deadweight loss', () => {
    const c = priceCeiling(D, S, 5);
    expect(c.binding).toBe(true);
    expect(c.quantityDemanded).toBe(5);
    expect(c.quantitySupplied).toBe(3);
    expect(c.shortage).toBe(2);
    expect(c.q).toBe(3);
    expect(c.consumerSurplus).toBe(10.5);
    expect(c.producerSurplus).toBe(4.5);
    expect(c.deadweightLoss).toBeCloseTo(1, 12);
    expect(c.fullPrice).toBe(7);
    expect(queueCost(D, S, 5)).toBe(6);
  });

  it('random rationing under a ceiling adds misallocation to the loss', () => {
    const c = priceCeiling(D, S, 5, 'random');
    expect(c.consumerSurplus).toBe(7.5);
    expect(c.deadweightLoss).toBeCloseTo(4, 12);
  });

  it('a binding floor creates a glut', () => {
    const f = priceFloor(D, S, 7);
    expect(f.binding).toBe(true);
    expect(f.glut).toBe(2);
    expect(f.q).toBe(3);
    expect(f.consumerSurplus).toBe(4.5);
    expect(f.producerSurplus).toBe(10.5);
    expect(f.deadweightLoss).toBeCloseTo(1, 12);
    expect(priceFloor(D, S, 5).binding).toBe(false);
  });

  it('buying up the glut is expensive', () => {
    const f = priceFloor(D, S, 7, { governmentBuys: true });
    expect(f.q).toBe(5);
    expect(f.governmentPurchases).toBe(2);
    expect(f.government).toBe(-14);
    expect(f.producerSurplus).toBe(12.5);
    // 16 − (4.5 + 12.5 − 14)
    expect(f.deadweightLoss).toBeCloseTo(13, 12);
  });
});

describe('taxes and subsidies', () => {
  it('a $2 tax: buyers pay 7, sellers keep 5, revenue 6, deadweight loss 1', () => {
    const t = perUnitTax(D, S, 2);
    expect(t.q).toBe(3);
    expect(t.buyerPrice).toBe(7);
    expect(t.sellerPrice).toBe(5);
    expect(t.government).toBe(6);
    expect(t.consumerSurplus).toBe(4.5);
    expect(t.producerSurplus).toBe(4.5);
    expect(t.deadweightLoss).toBeCloseTo(1, 12);
  });

  it('deadweight loss grows with the square of the tax: t²/(2(b + d))', () => {
    for (const t of [1, 2, 4]) expect(perUnitTax(D, S, t).deadweightLoss).toBeCloseTo((t * t) / 4, 12);
  });

  it('falls more on the less elastic side', () => {
    expect(buyerShareOfTax(D, S)).toBe(0.5);
    // steep demand (b = 3) against flat supply (d = 1): buyers bear three quarters
    const steep = { a: 18, b: 3 };
    expect(buyerShareOfTax(steep, S)).toBe(0.75);
    const free = freeMarket(steep, S);
    const t = perUnitTax(steep, S, 2);
    expect((t.buyerPrice - free.buyerPrice) / 2).toBeCloseTo(0.75, 12);
  });

  it('raises the most revenue at half of a − c, and nothing past a − c', () => {
    expect(revenueMaximizingTax(D, S)).toBe(4);
    expect(perUnitTax(D, S, 4).government).toBe(8);
    expect(perUnitTax(D, S, 3).government).toBeLessThan(8);
    expect(perUnitTax(D, S, 9).q).toBe(0);
    expect(perUnitTax(D, S, 9).government).toBe(0);
  });

  it('a $2 subsidy: overproduction, and it costs more than it gives', () => {
    const s = perUnitTax(D, S, -2);
    expect(s.q).toBe(5);
    expect(s.buyerPrice).toBe(5);
    expect(s.sellerPrice).toBe(7);
    expect(s.government).toBe(-10);
    // buyers gain 12.5 − 8, sellers gain 12.5 − 8: 9 of benefits for 10 of spending
    expect(s.consumerSurplus).toBe(12.5);
    expect(s.producerSurplus).toBe(12.5);
    expect(s.deadweightLoss).toBeCloseTo(1, 12);
  });
});

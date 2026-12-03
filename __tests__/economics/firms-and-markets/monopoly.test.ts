import { describe, expect, it } from 'vitest';
import {
  MONOPOLY_EXAMPLE as M,
  bestUniformPrice,
  competitiveOutcome,
  elasticity,
  groupPricing,
  lernerIndex,
  marginalRevenue,
  monopolyOutcome,
  monopolyProfit,
  perfectDiscrimination,
  perfectPricing,
  totalRevenue,
  uniformPricing,
  type Buyer,
} from '@/lib/economics/firms-and-markets/monopoly';

describe('monopoly with P = 100 − Q and MC = 20', () => {
  it('has marginal revenue below price', () => {
    expect(totalRevenue(M, 30)).toBe(2100);
    expect(marginalRevenue(M, 30)).toBe(40);
    expect(marginalRevenue(M, 50)).toBe(0);
    // revenue is largest where demand is unit elastic
    expect(elasticity(M, 50)).toBe(1);
  });

  it('sets MR = MC: Q = 40, P = 60, profit 1600', () => {
    const m = monopolyOutcome(M);
    expect(m.quantity).toBe(40);
    expect(m.price).toBe(60);
    expect(m.producerSurplus).toBe(1600);
    expect(monopolyProfit(M, 40)).toBe(1600);
    expect(m.consumerSurplus).toBe(800);
    expect(m.deadweightLoss).toBe(800);
  });

  it('compares with the competitive outcome: Q = 80, P = 20, no deadweight loss', () => {
    const c = competitiveOutcome(M);
    expect(c.quantity).toBe(80);
    expect(c.price).toBe(20);
    expect(c.consumerSurplus).toBe(3200);
    expect(c.producerSurplus).toBe(0);
    expect(c.deadweightLoss).toBe(0);
    // total surplus lost to monopoly is the DWL triangle
    const m = monopolyOutcome(M);
    expect(c.consumerSurplus + c.producerSurplus - m.consumerSurplus - m.producerSurplus).toBe(m.deadweightLoss);
  });

  it('handles rising marginal cost', () => {
    // MC = 20 + Q: MR = MC at 100 − 2Q = 20 + Q → Q = 80/3; P = 220/3
    const m = monopolyOutcome({ ...M, d: 1 });
    expect(m.quantity).toBeCloseTo(80 / 3, 12);
    expect(m.price).toBeCloseTo(220 / 3, 12);
    // competitive: 100 − Q = 20 + Q → Q = 40; DWL = ½·(40 − 80/3)·(P − MC at 80/3) = ½·(40/3)·(80/3)
    expect(m.deadweightLoss).toBeCloseTo(0.5 * (40 / 3) * (80 / 3), 10);
  });

  it('turns all surplus into profit under perfect discrimination', () => {
    const p = perfectDiscrimination(M);
    expect(p.quantity).toBe(80);
    expect(p.producerSurplus).toBe(3200);
    expect(p.consumerSurplus).toBe(0);
    expect(p.deadweightLoss).toBe(0);
  });

  it('has a Lerner index equal to one over the elasticity at the optimum', () => {
    expect(lernerIndex(60, 20)).toBeCloseTo(2 / 3, 12);
    expect(1 / elasticity(M, 40)).toBeCloseTo(2 / 3, 12);
  });
});

describe('pricing to individual buyers', () => {
  // six business travellers and six leisure travellers, one seat each, $50 per seat to fly
  const buyers: Buyer[] = [
    ...[400, 350, 300, 250, 220, 200].map((value) => ({ value, group: 'A' as const })),
    ...[180, 150, 120, 100, 80, 60].map((value) => ({ value, group: 'B' as const })),
  ];

  it('finds the best single price', () => {
    // profit at each candidate price: 400→350, 350→600, 300→750, 250→800, 220→850, 200→900,
    // 180→910, 150→800, 120→630, 100→500, 80→330, 60→120
    expect(bestUniformPrice(buyers, 50)).toBe(180);
    const r = uniformPricing(buyers, 180, 50);
    expect(r.profit).toBe(910);
    expect(r.consumerSurplus).toBe(220 + 170 + 120 + 70 + 40 + 20);
    expect(r.deadweightLoss).toBe(100 + 70 + 50 + 30 + 10);
  });

  it('earns more by charging each group its own price', () => {
    const g = groupPricing(buyers, 50);
    // group A: (200 − 50) × 6 = 900 beats (250 − 50) × 4 = 800;
    // group B: (120 − 50) × 3 = 210 beats (100 − 50) × 4 = 200 and (150 − 50) × 2 = 200
    expect(g.prices).toEqual({ A: 200, B: 120 });
    expect(g.profit).toBe(6 * 150 + 3 * 70);
  });

  it('captures every dollar of surplus with perfect discrimination', () => {
    const p = perfectPricing(buyers, 50);
    const total = buyers.reduce((s, b) => s + b.value - 50, 0);
    expect(p.profit).toBe(total);
    expect(p.consumerSurplus).toBe(0);
    expect(p.deadweightLoss).toBe(0);
  });
});

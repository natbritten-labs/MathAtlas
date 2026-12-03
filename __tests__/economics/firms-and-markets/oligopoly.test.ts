import { describe, expect, it } from 'vitest';
import {
  OLIGOPOLY_EXAMPLE as M,
  bertrandBestResponse,
  bertrandEquilibrium,
  cartelCheat,
  cartelPayoff,
  cartelPayoffs,
  cournotBestResponse,
  cournotDuopoly,
  cournotEquilibrium,
  cournotPath,
  grimTriggerThreshold,
  rivalMove,
} from '@/lib/economics/firms-and-markets/oligopoly';

describe('Cournot competition with P = 100 − Q and MC = 20', () => {
  it('has best responses q = (80 − q_rival)/2', () => {
    expect(cournotBestResponse(M, 0)).toBe(40);
    expect(cournotBestResponse(M, 20)).toBe(30);
    expect(cournotBestResponse(M, 100)).toBe(0);
  });

  it('has a duopoly equilibrium of 80/3 each at price 140/3', () => {
    const eq = cournotEquilibrium(M, 2);
    expect(eq.perFirm).toBeCloseTo(80 / 3, 12);
    expect(eq.price).toBeCloseTo(140 / 3, 12);
    expect(eq.profitPerFirm).toBeCloseTo(6400 / 9, 10);
    // each quantity is a best response to the other
    expect(cournotBestResponse(M, eq.perFirm)).toBeCloseTo(eq.perFirm, 12);
  });

  it('drives price toward marginal cost as firms are added: P = (100 + 20n)/(n + 1)', () => {
    expect(cournotEquilibrium(M, 1).price).toBe(60);
    expect(cournotEquilibrium(M, 3).price).toBe(40);
    expect(cournotEquilibrium(M, 9).price).toBe(28);
    expect(cournotEquilibrium(M, 1000).price).toBeCloseTo(20 + 80 / 1001, 12);
  });

  it('gives the low-cost firm the bigger share', () => {
    // c₁ = 10, c₂ = 25: q₁ = (100 − 20 + 25)/3 = 35, q₂ = (100 − 50 + 10)/3 = 20
    const [q1, q2] = cournotDuopoly(M, 10, 25);
    expect(q1).toBeCloseTo(35, 12);
    expect(q2).toBeCloseTo(20, 12);
    // a very high-cost rival is priced out
    expect(cournotDuopoly(M, 10, 80)).toEqual([45, 0]);
  });

  it('converges to equilibrium under alternating best responses', () => {
    const path = cournotPath(M, [0, 0], 40);
    expect(path[1]).toEqual([40, 0]);
    expect(path[2]).toEqual([40, 20]);
    expect(path[3]).toEqual([30, 20]);
    const [q1, q2] = path[path.length - 1];
    expect(q1).toBeCloseTo(80 / 3, 8);
    expect(q2).toBeCloseTo(80 / 3, 8);
  });
});

describe('Bertrand competition', () => {
  it('undercuts down to marginal cost', () => {
    expect(bertrandBestResponse(M, 90, 1)).toBe(60);
    expect(bertrandBestResponse(M, 45, 1)).toBe(44);
    expect(bertrandBestResponse(M, 20.5, 1)).toBe(20);
    expect(bertrandEquilibrium(M, 20, 20)).toEqual({ price: 20, winner: 0 });
  });

  it('lets the cheaper firm price at the rival’s cost', () => {
    expect(bertrandEquilibrium(M, 20, 30)).toEqual({ price: 30, winner: 1 });
    // unless its own monopoly price is lower
    expect(bertrandEquilibrium(M, 20, 90)).toEqual({ price: 60, winner: 1 });
  });
});

describe('cartels', () => {
  it('is a prisoner’s dilemma', () => {
    const p = cartelPayoffs(M);
    expect(p.quota).toBe(20);
    expect(p.reward).toBe(800);
    expect(p.temptation).toBeCloseTo(8000 / 9, 10); // 26⅔ × 33⅓
    expect(p.sucker).toBeCloseTo(2000 / 3, 10); // 20 × 33⅓
    expect(p.punishment).toBeCloseTo(6400 / 9, 10);
    expect(p.temptation).toBeGreaterThan(p.reward);
    expect(p.reward).toBeGreaterThan(p.punishment);
    expect(p.punishment).toBeGreaterThan(p.sucker);
    expect(cartelPayoff(M, 'cheat', 'cooperate')).toBe(p.temptation);
  });

  it('can be sustained by grim trigger when δ ≥ ½', () => {
    expect(grimTriggerThreshold(M)).toBeCloseTo(0.5, 12);
  });

  it('tempts each member more as the cartel grows', () => {
    // two firms: quota 20, best cheat 30 earns 900 against 800
    expect(cartelCheat(M, 2)).toEqual({ quota: 20, quotaProfit: 800, cheatQuantity: 30, cheatProfit: 900 });
    const four = cartelCheat(M, 4);
    expect(four.quota).toBe(10);
    expect(four.cheatQuantity).toBe(25);
    expect(four.cheatProfit / four.quotaProfit).toBeGreaterThan(900 / 800);
  });

  it('plays the rival strategies', () => {
    expect(rivalMove('tit-for-tat', [])).toBe('cooperate');
    expect(rivalMove('tit-for-tat', ['cheat'])).toBe('cheat');
    expect(rivalMove('tit-for-tat', ['cheat', 'cooperate'])).toBe('cooperate');
    expect(rivalMove('grim-trigger', ['cheat', 'cooperate'])).toBe('cheat');
  });
});

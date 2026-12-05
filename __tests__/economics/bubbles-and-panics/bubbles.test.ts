import { describe, expect, it } from 'vitest';
import {
  DEFAULT_MARKET,
  LAB_PERIODS,
  autocorrelation,
  createMarket,
  labMarket,
  labValue,
  moments,
  returns,
  stepMarket,
} from '@/lib/economics/bubbles-and-panics/bubbles';

function simulate(over = {}, days = 6000, seed = 1) {
  const market = createMarket({ ...DEFAULT_MARKET, ...over }, seed);
  for (let t = 0; t < days; t++) stepMarket(market);
  return market;
}

describe('statistics', () => {
  it('measure spread, tails and memory', () => {
    const m = moments([1, -1, 1, -1]);
    expect(m.mean).toBe(0);
    expect(m.sd).toBe(1);
    expect(m.kurtosis).toBe(1);
    // each of the five overlapping pairs is (1)(−1), averaged per pair
    expect(autocorrelation([1, -1, 1, -1, 1, -1], 1)).toBeCloseTo(-1, 12);
    expect(returns([0, 0.25, 0.75])).toEqual([0.25, 0.5]);
  });
});

describe('fundamentalists and chartists', () => {
  it('give normal returns when only fundamentalists trade', () => {
    const market = simulate({ a0: 50 });
    expect(market.nf.slice(2).every((n) => n > 0.999)).toBe(true);
    expect(Math.abs(moments(returns(market.p.slice(200))).kurtosis - 3)).toBeLessThan(0.2);
  });

  it('produce bubbles, fat tails and volatility clustering when traders switch', () => {
    const market = simulate();
    const r = returns(market.p.slice(200));
    const { mean, sd, kurtosis } = moments(r);
    expect(kurtosis).toBeGreaterThan(4);
    // far more days beyond four standard deviations than a bell curve's 6.3 in 100,000
    expect(r.filter((v) => Math.abs(v - mean) > 4 * sd).length).toBeGreaterThan(10 * r.length * 6.334e-5);
    expect(autocorrelation(r.map(Math.abs), 1)).toBeGreaterThan(0.1);
    // raw returns stay nearly unpredictable from one day to the next
    expect(Math.abs(autocorrelation(r, 1))).toBeLessThan(0.15);
    expect(Math.max(...market.p)).toBeGreaterThan(0.3);
    expect(Math.min(...market.nf)).toBeLessThan(0.2);
  });

  it('stays bounded at every reachable slider setting', () => {
    // BoomAndBust's sliders: trend chasing 0–160, switching intensity 0–2;
    // FatTails runs the defaults for 50,000 days
    for (const chi of [0, 100, 160]) {
      for (const beta of [0, 1, 2]) {
        for (let seed = 1; seed <= 30; seed++) {
          const market = createMarket({ ...DEFAULT_MARKET, chi, beta }, seed);
          let worst = 0;
          for (let t = 0; t < 60000; t++) {
            stepMarket(market);
            const p = market.p[market.p.length - 1];
            worst = Math.max(worst, Number.isFinite(p) ? Math.abs(p) : Infinity);
            // trim history as the demos do; nf is indexed alongside p
            if (market.p.length > 4000) {
              market.p.splice(0, 2000);
              market.nf.splice(0, 2000);
            }
          }
          // a log price of ±2 is a price between 14% and 740% of value
          expect(worst, `chi ${chi}, beta ${beta}, seed ${seed}`).toBeLessThan(2);
          if (beta > 0) expect(worst, `chi ${chi}, beta ${beta}, seed ${seed}`).toBeLessThan(1);
          expect(market.nf.every(Number.isFinite)).toBe(true);
        }
      }
    }
  }, 30000);

  it('is repeatable for a given seed', () => {
    expect(simulate({}, 300, 7).p).toEqual(simulate({}, 300, 7).p);
  });
});

describe('the laboratory market', () => {
  it('has a falling staircase of value', () => {
    expect(labValue(1)).toBeCloseTo(3.6, 12);
    expect(labValue(LAB_PERIODS)).toBeCloseTo(0.24, 12);
  });

  it('bubbles with novices and tracks value with experience', () => {
    const premium = (e: 0 | 1 | 2) => Math.max(...labMarket(e, 1).map((p, i) => p / labValue(i + 1)));
    expect(labMarket(0, 1)[0]).toBeLessThan(labValue(1));
    expect(premium(0)).toBeGreaterThan(1.3);
    expect(premium(2)).toBeLessThan(premium(1));
    expect(premium(1)).toBeLessThan(premium(0));
  });
});

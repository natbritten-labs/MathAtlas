import { describe, expect, it } from 'vitest';
import {
  PREDICTOR_POOL,
  attendanceSeries,
  createBar,
  createMinorityGame,
  forecast,
  minorityRound,
  minorityVolatility,
  playWeek,
  type Predictor,
} from '@/lib/economics/emergent-economies/el-farol';

const find = (label: string) => PREDICTOR_POOL.find((p) => p.label === label) as Predictor;

function run(opts: Parameters<typeof createBar>[0], weeks = 400) {
  const bar = createBar(opts);
  for (let k = 0; k < weeks; k++) playWeek(bar);
  const a = attendanceSeries(bar).slice(100);
  const mean = a.reduce((x, y) => x + y, 0) / a.length;
  const sd = Math.sqrt(a.reduce((x, y) => x + (y - mean) ** 2, 0) / a.length);
  return { mean, sd };
}

describe('predictors', () => {
  const history = [44, 78, 56, 15, 23, 67, 35];

  it('implement Arthur’s rules of thumb', () => {
    expect(forecast(find('same as last week'), history, 100)).toBe(35);
    expect(forecast(find('same as 2 weeks ago'), history, 100)).toBe(67);
    expect(forecast(find('mirror of last week'), history, 100)).toBe(65);
    expect(forecast(find('average of last 4 weeks'), history, 100)).toBe(35);
    // the least-squares line through 15, 23, 67, 35 is 19.4 + 10.4t; at t = 4 it gives 61
    expect(forecast(find('trend of last 4 weeks'), history, 100)).toBeCloseTo(61, 9);
  });

  it('keep trend forecasts between nobody and everybody', () => {
    expect(forecast(find('trend of last 3 weeks'), [0, 50, 100], 100)).toBe(100);
  });
});

describe('the El Farol bar', () => {
  it('hovers around capacity with nobody coordinating', () => {
    const { mean, sd } = run({});
    expect(mean).toBeGreaterThan(55);
    expect(mean).toBeLessThan(65);
    expect(sd).toBeLessThan(15);
  });

  it('tracks whatever the capacity is', () => {
    expect(Math.abs(run({ capacity: 40 }).mean - 40)).toBeLessThan(5);
  });

  it('swings between empty and packed when everyone thinks alike', () => {
    expect(run({ identical: true }).sd).toBeGreaterThan(35);
  });

  it('calms down as the variety of predictors grows', () => {
    expect(run({ mixes: 300 }).sd).toBeLessThan(run({ mixes: 0 }).sd - 10);
  });
});

describe('the minority game', () => {
  it('herds with short memories, beats chance near α ≈ ½, and looks random with long ones', () => {
    const vol = (m: number) => minorityVolatility(createMinorityGame(101, m, 2, 7), 2000, 500);
    expect(vol(2)).toBeGreaterThan(2);
    expect(vol(6)).toBeLessThan(0.5);
    expect(vol(12)).toBeGreaterThan(0.8);
    expect(vol(12)).toBeLessThan(1.2);
  });

  it('counts each player once per round and remembers the winning sides', () => {
    const g = createMinorityGame(11, 3);
    for (let r = 0; r < 50; r++) {
      const ones = minorityRound(g);
      expect(ones).toBeGreaterThanOrEqual(0);
      expect(ones).toBeLessThanOrEqual(11);
      // the newest bit of the history is the side that was in the minority
      expect(g.history & 1).toBe(ones * 2 < 11 ? 1 : 0);
    }
  });
});

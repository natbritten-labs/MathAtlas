import { describe, expect, it } from 'vitest';
import {
  countThreads, edgeAt, endDensity, heap, makePast, marketAt, peakDensity, priceOn, RATE, tellStory, TODAY, weave,
} from '@/lib/finance/loom';
import { blackScholes } from '@/lib/finance/options';
import { mulberry32 } from '@/lib/rl/random';

const N = 40000;
const STEPS = 26;
const READINGS = STEPS + 1;
const walks = new Float32Array(N * READINGS);
const rng = mulberry32(2026);
for (let i = 0; i < N; i++) weave(rng, walks, i * READINGS, STEPS);
const at = (week: number) => Array.from({ length: N }, (_, i) => walks[i * READINGS + week / 2]);
const ends = at(52);
const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;
const variance = (xs: number[]) => { const m = mean(xs); return xs.reduce((s, x) => s + (x - m) ** 2, 0) / (xs.length - 1); };

/** Simpson's rule over the final price, with the density written out afresh */
function integrate(f: (price: number) => number, vol: number, from: number, to: number) {
  const n = 40000;
  const h = (to - from) / n;
  const g = (s: number) => {
    if (s <= 0) return 0;
    const z = (Math.log(s / TODAY) - (RATE - vol ** 2 / 2)) / vol;
    return (f(s) * Math.exp(-0.5 * z * z)) / (s * vol * Math.sqrt(2 * Math.PI));
  };
  let sum = g(from) + g(to);
  for (let i = 1; i < n; i++) sum += (i % 2 ? 4 : 2) * g(from + i * h);
  return (sum * h) / 3;
}

describe('the threads', () => {
  it('log prices have the mean and variance of the model, all through the year', () => {
    const market = marketAt(0.3);
    for (const week of [12, 26, 40, 52]) {
      const t = week / 52;
      const logs = at(week).map((w) => Math.log(priceOn(w, t, market) / 100));
      const [m, v] = [(0.04 - 0.045) * t, 0.09 * t];
      expect(Math.abs(mean(logs) - m)).toBeLessThan(4 * Math.sqrt(v / N));
      expect(Math.abs(variance(logs) / v - 1)).toBeLessThan(4 * Math.sqrt(2 / N));
    }
  });
  it('steps are independent of what came before', () => {
    const [a, b] = [at(20), at(40).map((w, i) => w - walks[i * READINGS + 10])];
    const [ma, mb] = [mean(a), mean(b)];
    const r = mean(a.map((x, i) => (x - ma) * (b[i] - mb))) / Math.sqrt(variance(a) * variance(b));
    expect(Math.abs(r)).toBeLessThan(4 / Math.sqrt(N));
  });
  it('final prices have the quartiles of the lognormal', () => {
    for (const vol of [0.12, 0.3, 0.45]) {
      const prices = ends.map((w) => priceOn(w, 1, marketAt(vol))).sort((x, y) => x - y);
      // 0.67449 is the upper quartile of the bell curve
      for (const [share, z] of [[0.25, -0.67449], [0.5, 0], [0.75, 0.67449]]) {
        const exact = 100 * Math.exp(0.04 - vol ** 2 / 2 + z * vol);
        const below = prices.filter((p) => p < exact).length / N;
        expect(Math.abs(below - share)).toBeLessThan(4 * Math.sqrt((share * (1 - share)) / N));
      }
    }
  });
  it('spread twice as wide in log price after four times as long', () => {
    for (const week of [2, 6, 12]) {
      const ratio = Math.sqrt(variance(at(4 * week)) / variance(at(week)));
      expect(Math.abs(ratio - 2)).toBeLessThan(0.05);
    }
    // The brass markers: exact in log price, and close to it in price
    for (const vol of [0.12, 0.3, 0.45]) {
      const m = marketAt(vol);
      const wide = (t: number, f: (x: number) => number) => f(edgeAt(t, 1, m)) - f(edgeAt(t, -1, m));
      expect(wide(1, Math.log) / wide(0.25, Math.log)).toBeCloseTo(2, 10);
      expect(Math.abs(wide(1, (x) => x) / wide(0.25, (x) => x) - 2)).toBeLessThan(0.08);
      const inside = ends.filter((w) => { const p = priceOn(w, 1, m); return p > edgeAt(1, -1, m) && p < edgeAt(1, 1, m); }).length / N;
      expect(inside).toBeCloseTo(0.6827, 1);
    }
  });
  it('grow at the interest rate on average', () => {
    const prices = ends.map((w) => priceOn(w, 1, marketAt(0.3)));
    expect(Math.abs(mean(prices) - 100 * Math.exp(0.04))).toBeLessThan(4 * Math.sqrt(variance(prices) / N));
  });
});

describe('the heap of ends', () => {
  it('has the shape of the lognormal density', () => {
    const market = marketAt(0.3);
    const total = integrate(() => 1, 0.3, 0, 900);
    expect(total).toBeCloseTo(1, 8);
    let sum = 0;
    for (let s = 0.05; s < 900; s += 0.1) sum += endDensity(s, market) * 0.1;
    expect(sum).toBeCloseTo(1, 5);
    let top = 0;
    for (let s = 20; s < 300; s += 0.01) top = Math.max(top, endDensity(s, market));
    expect(peakDensity(market)).toBeCloseTo(top, 8);
    const prices = ends.map((w) => priceOn(w, 1, market));
    const out = heap(prices, N, 4, market);
    for (const row of [15, 20, 25, 30, 38]) {
      const longest = Math.max(...Array.from(out).filter((_, i) => Math.floor(prices[i] / 4) === row));
      const expected = (integrate(() => 1, 0.3, row * 4, row * 4 + 4) / 4) / top;
      const count = expected * N * 4 * top;
      expect(Math.abs(longest / expected - 1)).toBeLessThan(4 / Math.sqrt(count) + 1 / count);
    }
    // Lopsided: the long tail is on the high side
    expect(mean(prices)).toBeGreaterThan(prices.slice().sort((x, y) => x - y)[N / 2]);
  });
});

describe('the price of the option', () => {
  const strikes = [70, 90, 110, 130, 160];
  it('the formula agrees with adding up the payoffs by numerical integration, and with put–call parity', () => {
    for (const vol of [0.12, 0.3, 0.45]) for (const K of strikes) {
      const call = Math.exp(-0.04) * integrate((s) => s - K, vol, K, K + 2400);
      const put = Math.exp(-0.04) * integrate((s) => K - s, vol, 0, K);
      expect(blackScholes('call', marketAt(vol), K).price).toBeCloseTo(call, 4);
      expect(blackScholes('put', marketAt(vol), K).price).toBeCloseTo(put, 4);
      expect(call - put).toBeCloseTo(100 - K * Math.exp(-0.04), 4);
    }
  });
  it('counting threads comes within a few standard errors of the formula', () => {
    for (const vol of [0.12, 0.3, 0.45]) for (const K of strikes) {
      const tally = countThreads(ends, N, marketAt(vol), K);
      const odds = tally.above / N;
      if (tally.above < 50) continue;
      expect(Math.abs(tally.price - tally.formula)).toBeLessThan(4 * tally.error);
      const exact = integrate(() => 1, vol, K, K + 2400);
      expect(Math.abs(odds - exact)).toBeLessThan(4 * Math.sqrt((exact * (1 - exact)) / N));
    }
  });
  it('falls as the strike rises, and rises with volatility, on the same threads', () => {
    for (let K = 50; K < 200; K += 10) {
      const [low, high] = [K, K + 10].map((k) => countThreads(ends, 2400, marketAt(0.3), k));
      expect(high.price).toBeLessThan(low.price);
      expect(high.formula).toBeLessThan(low.formula);
    }
    for (const K of strikes) for (let vol = 0.12; vol < 0.45; vol += 0.03) {
      const [calm, wild] = [vol, vol + 0.03].map((v) => countThreads(ends, N, marketAt(v), K));
      expect(wild.formula).toBeGreaterThan(calm.formula);
      // Far below today's price an option gains less from volatility than the luck of the draw
      if (K >= 90) expect(wild.price).toBeGreaterThan(calm.price);
    }
  });
});

it('a thread tells its own story, and the past ends today', () => {
  const market = marketAt(0.3);
  const row = Float32Array.from({ length: READINGS }, (_, k) => (k === 5 ? 1 : k === 15 ? -1 : k === STEPS ? 0.5 : 0));
  const story = tellStory(row, 0, STEPS, market);
  expect(story.week).toBe(10);
  expect(story.highest).toBeCloseTo(priceOn(1, 10 / 52, market), 6);
  expect(story.lowest).toBeCloseTo(priceOn(-1, 30 / 52, market), 6);
  expect(story.end).toBeCloseTo(priceOn(0.5, 1, market), 6);
  const past = makePast(mulberry32(3), 252, 0.3);
  expect(past).toHaveLength(253);
  expect(past[252]).toBe(100);
  expect(Math.min(...past)).toBeGreaterThan(0);
});

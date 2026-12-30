import { describe, expect, it } from 'vitest';
import { breakPoint, FKV, shortRun } from '@/lib/economic-geography/core-periphery';
import { createEconomy, sheetTransform, type Economy } from '@/lib/economic-geography/many-towns';
import { COLS, createCountry, FINE, ROWS } from '@/lib/economic-geography/night-country';

// ---- what linear theory says, worked out apart from the simulation (Fujita, Krugman and Venables, chapters 5 and 6)
type Tastes = typeof FKV;
const around = (i: number, n: number) => Math.min(i, n - i);
/**
 * How fast a ripple in an otherwise even spread of workers grows: the change in log real wage per change in
 * log numbers, d ln ω / d ln λ. Z is how much of the effect of transport costs the ripple feels, from 0 (a
 * ripple far finer than the reach of trade) to 1 (one far wider). Two regions are a ripple with
 * Z = (1 − T^{1−σ}) / (1 + T^{1−σ}).
 */
function rippleGrowth(Z: number, { mu, sigma }: Tastes = FKV): number {
  const wage = (Z * (mu - Z)) / (sigma - mu * Z - (sigma - 1) * Z * Z);
  return wage * (1 - mu * Z) + (mu * Z) / (sigma - 1);
}

/** Below this Z a ripple grows, above it dies away */
function breakRipple({ mu, sigma }: Tastes = FKV): number {
  return (mu * (2 * sigma - 1)) / (sigma * (1 + mu * mu) - 1);
}

/** Z for the ripple that turns `turns` times across each side of a joined square sheet of n × n places */
function rippleReach(n: number, tau: number, turns: [number, number], sigma = FKV.sigma): number {
  let [wave, flat] = [0, 0];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const k = Math.exp(-(sigma - 1) * tau * Math.hypot(around(x, n), around(y, n)));
    flat += k;
    wave += k * Math.cos((2 * Math.PI * (x * turns[0] + y * turns[1])) / n);
  }
  return wave / flat;
}

/** The transport cost τ per cell at which an even spread of places stops being stable */
function evenBreakCost(n: number, tastes: Tastes = FKV): number {
  // The last ripple to be tamed is the finest there is, one place up and the next one down
  let [lo, hi] = [1e-3, 5];
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    if (rippleReach(n, mid, [n / 2, n / 2], tastes.sigma) < breakRipple(tastes)) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

const even = (n: number, tau: number) => createEconomy({ cols: n, rows: n, farmers: new Float64Array(n * n).fill(1), tau });
/** Places many times larger than an even share, and larger than their neighbours, with the distance to the nearest other one */
function towns({ share }: Economy, n: number) {
  const tops = [...share.keys()].filter((i) => {
    if (share[i] * n * n < 9) return false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (share[((Math.floor(i / n) + dy + n) % n) * n + ((i + dx + n) % n)] > share[i]) return false;
    }
    return true;
  });
  const apart = (a: number, b: number) => {
    const [x, y] = [Math.abs((a % n) - (b % n)), Math.abs(Math.floor(a / n) - Math.floor(b / n))];
    return Math.hypot(Math.min(x, n - x), Math.min(y, n - y));
  };
  const gaps = tops.map((a) => Math.min(...tops.filter((b) => b !== a).map((b) => apart(a, b))));
  return { count: tops.length, gap: gaps.reduce((s, g) => s + g, 0) / gaps.length };
}
/** Start almost even, then let workers move */
function history(n: number, tau: number, steps: number) {
  const e = even(n, tau);
  let r = 5;
  for (let i = 0; i < e.share.length; i++) { r = (r * 16807) % 2147483647; e.share[i] *= 1 + 0.02 * (r / 2147483647 - 0.5); }
  for (let i = 0; i < steps; i++) e.step(undefined, 2e-5);
  return e;
}

describe('the sheet transform', () => {
  it('matches the sum that defines it', () => {
    const [cols, rows] = [8, 4];
    const re = Float64Array.from({ length: 32 }, (_, i) => Math.sin(3 * i + 1));
    const im = Float64Array.from({ length: 32 }, (_, i) => Math.cos(5 * i));
    const [a, b] = [re.slice(), im.slice()];
    sheetTransform(cols, rows)(a, b);
    let [x, y] = [0, 0];
    for (let v = 0; v < rows; v++) for (let u = 0; u < cols; u++) {
      const t = -2 * Math.PI * ((3 * u) / cols + (1 * v) / rows);
      const i = v * cols + u;
      x += re[i] * Math.cos(t) - im[i] * Math.sin(t);
      y += re[i] * Math.sin(t) + im[i] * Math.cos(t);
    }
    expect(a[cols + 3]).toBeCloseTo(x, 10);
    expect(b[cols + 3]).toBeCloseTo(y, 10);
  });
});

describe('wages', () => {
  it('agree with the two-region model when there are two places', () => {
    const T = 1.7;
    const e = createEconomy({ cols: 2, rows: 1, farmers: [1, 1], tau: Math.log(T) });
    e.share.set([0.3, 0.7]);
    e.settle(1e-13);
    const two = shortRun({ ...FKV, T }, 0.3);
    // One region's farmers and workers are shares of the same whole in both models
    expect(e.real[0] / e.real[1]).toBeCloseTo(two.omega1 / two.omega2, 9);
    expect(e.real[0]).toBeCloseTo(two.omega1, 8);
  });
  it('respond to a small ripple as the linear theory says', () => {
    const [n, tau] = [32, 0.5];
    const e = even(n, tau);
    for (let i = 0; i < n * n; i++) e.share[i] *= 1 + 1e-4 * Math.cos((2 * Math.PI * (i % n)) / 4);
    e.settle(1e-13);
    const measured = Math.log(e.real[0] / e.real[2]) / Math.log(e.share[0] / e.share[2]);
    expect(measured).toBeCloseTo(rippleGrowth(rippleReach(n, tau, [n / 4, 0])), 6);
  });
  it('stay close to settled while workers move', () => {
    const e = history(32, 0.25, 200);
    const kept = e.real.slice();
    e.settle(1e-10);
    for (let i = 0; i < kept.length; i++) if (e.share[i] > 1e-3) expect(Math.abs(kept[i] / e.real[i] - 1)).toBeLessThan(0.02);
  });
});

describe('an even country', () => {
  it('has the two-region break point of the lessons as a special case', () => {
    const T = breakPoint(FKV);
    expect((1 - T ** -4) / (1 + T ** -4)).toBeCloseTo(breakRipple(), 12);
    expect(rippleGrowth(breakRipple())).toBeCloseTo(0, 12);
  });
  it('stays even when transport is dearer than the critical cost, and breaks up when it is cheaper', () => {
    const critical = evenBreakCost(16);
    const spread = (tau: number) => {
      const e = even(16, tau);
      for (let i = 0; i < 256; i++) e.share[i] *= 1 + 1e-3 * ((i + Math.floor(i / 16)) % 2 ? 1 : -1);
      const before = Math.max(...e.share) - Math.min(...e.share);
      for (let i = 0; i < 60; i++) e.step(0.8, 0, 8);
      return (Math.max(...e.share) - Math.min(...e.share)) / before;
    };
    expect(critical).toBeGreaterThan(0.8);
    expect(critical).toBeLessThan(0.9);
    expect(spread(critical * 1.05)).toBeLessThan(0.8);
    expect(spread(critical * 0.95)).toBeGreaterThan(1.2);
  });
});

describe('towns', () => {
  it('are fewer and farther apart when transport is cheaper', () => {
    const [dear, cheap] = [towns(history(64, 0.4, 400), 64), towns(history(64, 0.2, 400), 64)];
    expect(cheap.count).toBeLessThan(dear.count / 2);
    expect(cheap.gap).toBeGreaterThan(1.4 * dear.gap);
  });
  it('come back when transport gets dearer again', () => {
    const e = history(64, 0.15, 400);
    const few = towns(e, 64).count;
    for (let i = 0; i < 400; i++) { e.setCost(Math.min(0.4, 0.15 * 1.01 ** i)); e.step(undefined, 2e-5); }
    expect(towns(e, 64).count).toBeGreaterThan(2 * few);
  });
});

describe('a town that is moved', () => {
  it('keeps every worker, and does not leave two towns side by side for long', () => {
    const e = history(64, 0.2, 400);
    const from = e.share.indexOf(Math.max(...e.share));
    const to = from + 2 - (from % 64 > 60 ? 4 : 0);
    const size = e.share[from];
    e.move(from, to, 0.65);
    expect(e.share.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    for (let i = 0; i < 300; i++) e.step(undefined, 2e-5);
    expect(Math.min(e.share[from], e.share[to])).toBeLessThan(0.1 * size);
  });
});

describe('the country', () => {
  it('settles where every town pays nearly the same', () => {
    const sheet = new Float32Array(128 * 128);
    country.farmers.forEach((f, c) => { sheet[(Math.floor(c / COLS) + 24) * 128 + (c % COLS) + 8] = f; });
    const e = createEconomy({ cols: 128, rows: 128, farmers: sheet, tau: 0.5 });
    for (let i = 0; i < 380; i++) { e.setCost(Math.max(0.14, 0.5 * 0.985 ** i)); e.step(undefined, 2e-5); }
    e.settle(1e-6, 200);
    const pay = [...e.share.keys()].filter((i) => e.share[i] > 0.02).map((i) => e.real[i] / e.meanWage);
    expect(pay.length).toBeGreaterThan(8);
    expect(Math.min(...pay)).toBeGreaterThan(0.9);
    expect(Math.max(...pay)).toBeLessThan(1.04);
  });
  const country = createCountry(4);
  const height = (x: number, y: number) => country.heights[Math.floor(y * FINE) * COLS * FINE + Math.floor(x * FINE)];
  it('keeps its people on land, clear of the edge of the map', () => {
    let people = 0;
    for (let c = 0; c < COLS * ROWS; c++) {
      if (!country.farmers[c]) continue;
      people++;
      expect(height(country.villages[2 * c], country.villages[2 * c + 1])).toBeGreaterThan(0);
      expect(Math.min(c % COLS, COLS - 1 - (c % COLS), Math.floor(c / COLS), ROWS - 1 - Math.floor(c / COLS))).toBeGreaterThan(0);
    }
    expect(people).toBeGreaterThan(0.3 * COLS * ROWS);
  });
  it('sends every traveller to a town', () => {
    const places = [...country.farmers.keys()].filter((c) => country.farmers[c] > 0.8);
    const town = places[Math.floor(places.length / 2)];
    const { from, to, traffic } = country.roads;
    const busy = traffic([town], new Float32Array(COLS * ROWS));
    let arrive = 0;
    busy.forEach((b, e) => { if (from[e] === town || to[e] === town) arrive += b; });
    // All who can reach it overland, which is nearly everyone but islanders
    const all = country.farmers.reduce((n, f) => n + (f > 0 ? 1 : 0), 0);
    expect(arrive).toBeLessThan(all);
    expect(arrive).toBeGreaterThan(0.85 * all);
  });
});

import { describe, expect, it } from 'vitest';
import { bestCatch, CENSUS, curve1, emptyAfter, escapeTime, fallDistance, fallSpeed, fitLogistic, gap, harvestRests, leak, logistic, picard, powerLaw, remaining, remainingSteady, separate, stillPoints, YEAST } from '@/lib/diff-equations/one';
import { abs, bestBall, criticalCrowd, denHartog, drive, freeMotion, makeTower, pushed, response, settleTime, shake, swayGrowth, swings, withDamper, worstSway } from '@/lib/diff-equations/shake';
import { adaptive } from '@/lib/diff-equations/solve';

describe('laws for one number', () => {
  it('falling matches the solver, above and below terminal speed', () => {
    for (const [v0, V] of [[0, 55], [55, 5.5], [20, 55]]) {
      const s = adaptive((_t, y, o) => { o[0] = y[1]; o[1] = 9.81 * (1 - (y[1] / V) ** 2); }, 0, [0, v0], 8, { tol: 1e-10 });
      expect(fallSpeed(v0, V, 8)).toBeCloseTo(s.y.at(-1)![1], 6);
      expect(fallDistance(v0, V, 8)).toBeCloseTo(s.y.at(-1)![0], 5);
    }
  });
  it('medicine halves, alcohol runs out', () => {
    expect(remaining([{ at: 0, mg: 100 }, { at: 5, mg: 100 }], 5, 10)).toBeCloseTo(75, 10);
    expect(remainingSteady([{ at: 0, mg: 10 }, { at: 1, mg: 10 }], 7, 2)).toBeCloseTo(6, 10);
    expect(remainingSteady([{ at: 0, mg: 10 }, { at: 5, mg: 10 }], 7, 5.5)).toBeCloseTo(6.5, 10);
    expect(remainingSteady([], 7, 3)).toBe(0);
  });
  it('fits Carlson’s yeast, and the census to 1910 as Pearl and Reed did', () => {
    const y = fitLogistic(YEAST, [10, 0.5, 600]);
    expect(y.K).toBeGreaterThan(655);
    expect(y.K).toBeLessThan(672);
    expect(y.r).toBeCloseTo(0.55, 1);
    const early = CENSUS.filter(([t]) => t <= 1910);
    const c = fitLogistic(early, [4, 0.03, 150]);
    // They published 197.27 million and r = 0.0313.
    expect(c.K).toBeGreaterThan(185);
    expect(c.K).toBeLessThan(210);
    expect(c.r).toBeCloseTo(0.0313, 2);
    expect(curve1((_t, v) => 0.5 * v * (1 - v / 10), 0, 1, 7).at(-1)![1]).toBeCloseTo(logistic(1, 0.5, 10, 7), 5);
  });
  it('a catch above rK/4 leaves no rest point', () => {
    expect(bestCatch(0.4, 100)).toBeCloseTo(10);
    expect(harvestRests(0.4, 100, 10.01)).toEqual([]);
    for (const N of harvestRests(0.4, 100, 6)) expect(0.4 * N * (1 - N / 100)).toBeCloseTo(6, 9);
  });
  it('reads rest points off a drawn rule', () => {
    const v = Array.from({ length: 201 }, (_, i) => { const y = -1.5 + (3 * i) / 200; return y - y ** 3; });
    expect(stillPoints(v, -1.5, 1.5).map((s) => [Math.round(s.y * 100) / 100 + 0, s.kind])).toEqual([[-1, 'stable'], [0, 'unstable'], [1, 'stable']]);
    const half = Array.from({ length: 201 }, (_, i) => ((i - 100) / 100) ** 2);
    expect(stillPoints(half, -1, 1)).toEqual([{ y: 0, kind: 'half-stable' }]);
    expect(stillPoints([1, 2, 3], 0, 1)).toEqual([]);
    expect(stillPoints([0, 0, 0], 0, 1)).toEqual([]);
  });
  it('buckets empty in finite time', () => {
    const T = emptyAfter(0.25, 0.1);
    expect(T).toBeCloseTo(10);
    expect(leak(0.25, 0.1, T)).toBe(0);
    const e = 1e-5;
    expect((leak(0.25, 0.1, 4 + e) - leak(0.25, 0.1, 4 - e)) / (2 * e)).toBeCloseTo(-0.1 * Math.sqrt(leak(0.25, 0.1, 4)), 7);
  });
  it('Picard rounds close in on the solution, and get stuck where there are two', () => {
    let g: Float64Array = Float64Array.from({ length: 201 }, () => 3);
    for (let k = 0; k < 25; k++) g = picard((_t, y) => y, 1, g, 2);
    expect(gap(g, Array.from({ length: 201 }, (_, i) => Math.exp(i / 100)))).toBeLessThan(1e-3);
    const root = (_t: number, y: number) => 2 * Math.sqrt(Math.abs(y));
    let zero: Float64Array = new Float64Array(201);
    for (let k = 0; k < 10; k++) zero = picard(root, 0, zero, 2);
    expect(gap(zero, new Float64Array(201))).toBe(0);
    let up: Float64Array = Float64Array.from({ length: 201 }, () => 1);
    for (let k = 0; k < 40; k++) up = picard(root, 0, up, 2);
    expect(up[200]).toBeCloseTo(4, 1);
  });
  it('knows when a power law escapes', () => {
    expect(escapeTime(2, 2)).toBe(0.5);
    expect(escapeTime(2, 1)).toBe(Infinity);
    expect(powerLaw(1, 2, 0.5)).toBeCloseTo(2);
    expect(powerLaw(1, 3, 0.6)).toBe(Infinity);
    expect(powerLaw(4, 0.5, 2)).toBeCloseTo(9);
  });
  it('balances areas', () => {
    const grow = separate((x) => x, (y) => 1 / y, 1, 1.5, 0, 9)!;
    expect(grow.path.at(-1)![1]).toBeCloseTo(Math.exp(1.125), 3);
    // y′ = −x/y runs along a circle until it stands upright.
    const round = separate((x) => -x, (y) => y, 2, 4, -5, 5)!;
    expect(round.end).toBe('upright');
    expect(round.path.at(-1)![0]).toBeCloseTo(2, 1);
    expect(separate((x) => Math.cos(x), (y) => 1 / y ** 2, 2, 4, 0, 50)!.end).toBe('window');
  });
});
describe('things that shake', () => {
  it('drives the whole road even at walking pace', () => {
    const ride = drive(new Float64Array(301), 0.2, 10 / 3.6, 20000, 1500);
    expect((ride.road.length - 1) * ride.dt * (10 / 3.6)).toBeGreaterThan(59.9);
  });
  it('finds a setting of the ball at least as good as Den Hartog’s, and a true minimum', () => {
    for (const mu of [0.002, 0.01, 0.05]) {
      const best = bestBall(mu, 0.01);
      const d = denHartog(mu);
      expect(best.peak).toBeLessThanOrEqual(worstSway(mu, d.tune, d.share, 0.01));
      expect(best.peak).toBeGreaterThan(0.97 * worstSway(mu, d.tune, d.share, 0.01));
      for (const [a, b] of [[0.005, 0], [-0.005, 0], [0, 0.01], [0, -0.01]]) expect(worstSway(mu, best.tune + a, best.share + b, 0.01)).toBeGreaterThan(best.peak);
    }
  });
  it('free motion matches the solver on both sides of critical damping', () => {
    for (const a of [0, 0.3, 1, 1.0000001, 2.5, -0.2]) {
      const s = adaptive((_t, y, o) => { o[0] = y[1]; o[1] = -2 * a * y[1] - y[0]; }, 0, [1, -0.4], 5, { tol: 1e-11 }).y.at(-1)!;
      const [y, v] = freeMotion(a, 1, 1, -0.4, 5);
      expect(y).toBeCloseTo(s[0], 7);
      expect(v).toBeCloseTo(s[1], 7);
    }
  });
  it('a door shuts soonest with a little less than critical damping', () => {
    const t = (z: number) => settleTime(z, 0.05);
    expect(t(0.69)).toBeLessThan(t(1));
    expect(t(0.69)).toBeLessThan(t(0.3));
    expect(t(1)).toBeCloseTo(4.74, 1);
  });
  it('a car sits still on a flat road and rides a ramp to the top', () => {
    const flat = drive(new Float64Array(200), 0.25, 10, 20000, 1500);
    expect(Math.max(...flat.push.map(Math.abs))).toBeLessThan(1e-9);
    const ramp = drive(Float64Array.from({ length: 400 }, (_, i) => Math.min(0.2, Math.max(0, (i - 40) * 0.01))), 0.25, 10, 20000, 1500);
    expect(ramp.body.at(-1)).toBeCloseTo(0.2, 2);
    expect(ramp.aloft).toBe(0);
  });
  const tower = makeTower([300, 300, 300], [100, 100, 100]);
  it('natural swings solve the equal chain exactly', () => {
    swings(tower).forEach(({ w }, k) => expect(w).toBeCloseTo(2 * Math.sqrt(100 / 0.3) * Math.sin(((2 * k + 1) * Math.PI) / 14), 9));
  });
  it('the response formula agrees with a long simulation', () => {
    const w = 7;
    const top = abs(response(tower, w)[2]);
    let s: Float64Array = new Float64Array(6);
    let most = 0;
    for (let i = 0; i < 60000; i++) {
      s = shake(tower, s, (t) => -w * w * Math.cos(w * t), i * 0.002, 0.002);
      if (i > 55000) most = Math.max(most, Math.abs(s[2]));
    }
    expect(most / top).toBeCloseTo(1, 2);
  });
  it('a tuned damper lowers the peak as Den Hartog says', () => {
    const { tune, share, peak } = denHartog(0.05);
    let most = 0;
    for (let f = 0.5; f < 1.5; f += 0.0005) most = Math.max(most, pushed(f, 0.05, tune, share));
    expect(most / peak).toBeGreaterThan(0.99);
    expect(most / peak).toBeLessThan(1.02);
    expect(pushed(0.5, 0, 1, 0)).toBeCloseTo(4 / 3);
    const calm = withDamper(tower, 45, 1, 0.02);
    expect(calm.masses.length).toBe(4);
  });
  it('the footbridge tips over near two hundred walkers', () => {
    const n = criticalCrowd();
    expect(n).toBeCloseTo(195, 0);
    expect(swayGrowth(n)).toBeCloseTo(0, 12);
    expect(swayGrowth(n + 30)).toBeGreaterThan(0);
  });
});

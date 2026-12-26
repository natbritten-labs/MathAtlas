import { describe, expect, it } from 'vitest';
import { bell, bellLog, blur, cook, EGG, eggMeans, growthBack, holdEnds, newEgg, rounded, shellRadius, telegraph, waysBack } from '@/lib/pdes/heat';
import { clapHeard, erf, halves, layerEcho, newCavity, newRope, pebble, planeTail, stepCavity, stepRope } from '@/lib/pdes/waves';

const sum = (f: (x: number) => number, a: number, b: number, n = 4000) => {
  let s = 0;
  for (let i = 0; i < n; i++) s += f(a + ((i + 0.5) * (b - a)) / n);
  return (s * (b - a)) / n;
};

describe('heat', () => {
  it('spreads as a bell', () => {
    expect(sum((x) => bell(x, 0.3), -12, 12)).toBeCloseTo(1, 9);
    expect(10 ** bellLog(1.3, 0.3)).toBeCloseTo(bell(1.3, 0.3), 12);
    expect(bellLog(1000, 0.1)).toBeLessThan(-1e6);
  });
  it('never makes a new record while the ends are held, but may with a heater', () => {
    let u: Float64Array = Float64Array.from({ length: 41 }, (_, i) => Math.sin(i * 1.7) * 0.6);
    const top = Math.max(...u, 0.4);
    for (let k = 0; k < 50; k++) {
      u = holdEnds(u, 3, 0.4, -0.2);
      expect(Math.max(...u)).toBeLessThanOrEqual(top + 1e-12);
    }
    for (let k = 0; k < 400; k++) u = holdEnds(u, 3, 0.4, -0.2);
    u.forEach((v, i) => expect(v).toBeCloseTo(0.4 - (0.6 * i) / 40, 4));
    for (let k = 0; k < 50; k++) u = holdEnds(u, 3, 0.4, -0.2, (i) => (i === 20 ? 1 : 0));
    expect(Math.max(...u)).toBeGreaterThan(top);
  });
  it('the telegraph equation keeps all the heat inside its cone and becomes the bell', () => {
    for (const [t, tau] of [[0.2, 0.5], [1, 0.1], [3, 0.01]]) {
      const c = t / Math.sqrt(tau);
      const { front } = telegraph(0, t, tau);
      expect(sum((x) => telegraph(x, t, tau).body, -c, c) + 2 * front).toBeCloseTo(1, 4);
      expect(telegraph(1.001 * c, t, tau).body).toBe(0);
    }
    expect(telegraph(0.7, 3, 0.001).body / bell(0.7, 3)).toBeCloseTo(1, 2);
  });
  it('cooks an egg as the series for a ball says', () => {
    // One material throughout for the check.
    const keep = EGG.yolkRate;
    EGG.yolkRate = EGG.white;
    const e = newEgg();
    for (let k = 0; k < 600; k++) cook(e, 100, 0.5);
    let centre = 0;
    for (let n = 1; n < 30; n++) centre += 2 * (-1) ** (n + 1) * Math.exp((-(n * n) * Math.PI ** 2 * EGG.white * 300) / EGG.radius ** 2);
    expect(e.u[0]).toBeCloseTo(100 - 80 * centre, 0);
    EGG.yolkRate = keep;
  });
  it('holds the yolk near the average of two pots', () => {
    const e = newEgg();
    for (let k = 0; k < 32 * 60; k++) cook(e, Math.floor(k / 120) % 2 ? 30 : 100, 1);
    const m = eggMeans(e.most);
    expect(eggMeans(e.u).yolk).toBeGreaterThan(60);
    expect(eggMeans(e.u).yolk).toBeLessThan(70);
    expect(m.white).toBeGreaterThan(75);
    expect(shellRadius(59)).toBeLessThan(EGG.radius);
  });
  it('can be undone only as far as the digits last', () => {
    const n = 32;
    const p = Float64Array.from({ length: n * n }, (_, i) => (i % n > 10 && i % n < 20 && i > 300 && i < 700 ? 1 : 0));
    const t = 0.001;
    const back = (digits: number, keep?: number) => {
      const q = blur(rounded(blur(p, n, t), digits), n, -t, keep);
      return Math.sqrt(q.reduce((s, v, i) => s + (v - p[i]) ** 2, 0) / p.length);
    };
    expect(back(12)).toBeLessThan(0.01);
    expect(back(2)).toBeGreaterThan(5 * back(2, waysBack(2, t)));
    expect(growthBack(waysBack(3, t), t)).toBeCloseTo(1000, 3);
  });
});

describe('waves', () => {
  const start = Float64Array.from({ length: 201 }, (_, i) => Math.exp(-(((i - 70) / 12) ** 2)) * Math.sin((Math.PI * i) / 200));
  it('splits in two halves that solve the equation', () => {
    const u = (x: number, t: number) => halves(start, x, t)[0] + halves(start, x, t)[1];
    for (const t of [0, 0.4, 1.7]) expect(Math.abs(u(0, t)) + Math.abs(u(1, t))).toBeLessThan(1e-12);
    expect(u(0.35, 2)).toBeCloseTo(start[70], 9);
    expect(u(0.65, 1)).toBeCloseTo(-start[70], 9);
    const r = newRope(start);
    for (let k = 0; k < 60; k++) stepRope(r);
    for (const i of [40, 70, 100, 130]) expect(r.now[i]).toBeCloseTo(u(i / 200, 0.3), 6);
  });
  it('throws back what the formula for a layer says', () => {
    // A packet of short waves meets a string four times as heavy.
    const [n, k] = [2400, 0.12];
    const run = (weight: (i: number) => number) => {
      const r = newRope(new Float64Array(n), Float64Array.from({ length: n }, (_, i) => weight(i)), 1);
      const f = (x: number) => Math.exp(-(((x - 500) / 90) ** 2)) * Math.cos(k * (x - 500));
      for (let i = 0; i < n; i++) [r.now[i], r.before[i]] = [f(i), f(i + 1)];
      const energy = (a: number, b: number) => {
        let s = 0;
        for (let i = a; i < b; i++) s += r.weight[i] * (r.now[i] - r.before[i]) ** 2 + (r.now[i + 1] - r.now[i]) * (r.before[i + 1] - r.before[i]);
        return s;
      };
      const all = energy(0, n - 1);
      for (let s = 0; s < 1000; s++) stepRope(r);
      return energy(0, 1150) / all;
    };
    expect(run((i) => (i >= 1200 ? 4 : 1))).toBeCloseTo(1 / 9, 2);
    expect(layerEcho(k, 0, 4, 4)).toBeCloseTo(1 / 9, 9);
    const quarter = Math.PI / 2 / (k * Math.SQRT2);
    expect(layerEcho(k, quarter, 2, 4)).toBeCloseTo(0, 9);
    expect(run((i) => (i >= 1200 + Math.round(quarter) ? 4 : i >= 1200 ? 2 : 1))).toBeLessThan(0.01);
  });
  it('is over at once in space and lingers in the plane', () => {
    expect(erf(0.5)).toBeCloseTo(0.5204998778, 9);
    expect(clapHeard(3, 2, 3, 0.05)).toBeLessThan(1e-12);
    expect(clapHeard(2, 2, 3, 0.05)).toBeCloseTo(planeTail(2, 3), 3);
    expect(clapHeard(1, 2, 3, 0.05)).toBeCloseTo(0.5, 9);
    expect(clapHeard(2, 2, 1.5, 0.05)).toBeLessThan(1e-9);
  });
  it('comes back together when the tape is played backwards', () => {
    const posts: [number, number, number][] = [[60, 40, 4], [38, 62, 5], [70, 66, 4], [52, 80, 3]];
    const c = newCavity(110, posts, 90);
    pebble(c, 48, 50);
    for (let k = 0; k < 420; k++) stepCavity(c);
    c.now.fill(0);
    c.before.fill(0);
    let [best, at] = [0, 0];
    for (let k = 0; k < 420; k++) {
      stepCavity(c, 419 - k);
      if (k < 380) continue;
      for (let i = 0; i < c.now.length; i++) {
        const [x, y] = [i % 110, Math.floor(i / 110)];
        if (Math.hypot(x - 55, y - 55) < 36 && Math.abs(c.now[i]) > best) [best, at] = [Math.abs(c.now[i]), i];
      }
    }
    expect(Math.hypot((at % 110) - 48, Math.floor(at / 110) - 50)).toBeLessThan(3);
  });
});

import { describe, expect, it } from 'vitest';
import { border, entropyLoss, exactRoad, fan, firstShock, flow, newRoad, shockSpeed, staircase, stepRoad } from '@/lib/pdes/traffic';
import { chainEnergy, conserved, hiddenSolitons, kappaOf, kdvStepper, kink, newChain, PAIRS, phaseShift, soliton, stepChain, twoSolitons, type Canal } from '@/lib/pdes/kdv';
import { animalSkin, calmState, fateOf, growth, newStrip, peaks, skinStep, spacing, stepSkin, stepStrip, stripeGap, stripLength } from '@/lib/pdes/patterns';
import { nerveSpeed, newNerve, SQUID, stepNerve } from '@/lib/pdes/nerve';
import { makeRng } from '@/lib/mechanics/numerics';

describe('traffic', () => {
  const start = (n: number) => Float64Array.from({ length: n }, (_, i) => 0.3 + 0.25 * Math.sin((2 * Math.PI * (i + 0.5)) / n));
  it('loses no car and closes in on the exact answer, through the jam', () => {
    const miss = (n: number) => {
      const r = newRoad(start(n));
      const before = r.density.reduce((s, v) => s + v, 0);
      const t = 1.5;
      const steps = Math.round((t * n) / 0.9);
      for (let k = 0; k < steps; k++) stepRoad(r, (t * n) / steps);
      expect(r.density.reduce((s, v) => s + v, 0)).toBeCloseTo(before, 9);
      const fine = start(2000);
      let e = 0;
      for (let i = 0; i < n; i++) e += Math.abs(r.density[i] - exactRoad(fine, (i + 0.5) / n, t)) / n;
      return e;
    };
    const [a, b] = [miss(100), miss(200)];
    expect(b).toBeLessThan(0.012);
    expect(a / b).toBeGreaterThan(1.5);
  });
  it('knows when the jam starts', () => {
    expect(firstShock(start(4000))).toBeCloseTo(1 / (2 * 0.25 * 2 * Math.PI), 3);
    expect(firstShock(new Float64Array(10).fill(0.4))).toBe(Infinity);
  });
  it('stops at a red light', () => {
    const r = newRoad(new Float64Array(50).fill(0.3), false, 0.3);
    r.red.add(24);
    for (let k = 0; k < 40; k++) stepRoad(r, 0.9);
    expect(r.density[24]).toBeCloseTo(1, 3);
    expect(r.density[25]).toBeLessThan(0.01);
    expect(Math.max(...r.density)).toBeLessThanOrEqual(1 + 1e-12);
  });
  it('tells a jam from a jump that nobody would drive', () => {
    expect(shockSpeed(0.2, 0.8)).toBeCloseTo(0, 12);
    expect(shockSpeed(0, 1)).toBeCloseTo(0, 12);
    expect(entropyLoss(0.2, 0.7)).toBeGreaterThan(0);
    expect(entropyLoss(0.7, 0.2)).toBeLessThan(0);
    expect(border(0.9, 0.1)).toBe(0.25);
    for (let x = -0.9; x < 1; x += 0.17) expect(staircase(1, 0, 400, x, 1)).toBeCloseTo(fan(1, 0, x, 1), 2);
    // Every staircase carries the same number of cars past the light by time 1.
    for (const s of [1, 2, 5]) {
      let cars = 0;
      for (let x = 0.0005; x < 1; x += 0.001) cars += 0.001 * staircase(1, 0, s, x, 1);
      expect(cars).toBeCloseTo(s === 1 ? 0 : 0.25 * (s % 2 ? 1 - 1 / (s * s) : 1), 2);
    }
    expect(flow(0.5)).toBe(0.25);
  });
});

describe('solitons', () => {
  const run = (n: number, dt: number) => {
    const [k1, k2] = [1, 0.6];
    const L = 60;
    const f = (t: number) => Float64Array.from({ length: n }, (_, i) => twoSolitons(k1, k2, -14, -4, (i * L) / n - L / 2, t));
    const c: Canal = { u: f(0), length: L, time: 0 };
    const before = conserved(c);
    const step = kdvStepper(n, L, dt);
    for (let k = 0; k < Math.round(6 / dt); k++) step(c);
    const after = conserved(c);
    const end = f(6);
    return { miss: Math.max(...c.u.map((v, i) => Math.abs(v - end[i]))), before, after };
  };
  it('meet as the exact formula says', () => {
    const r = run(256, 0.004);
    expect(r.miss).toBeLessThan(2e-3);
    r.before.forEach((b, i) => expect(r.after[i] / b).toBeCloseTo(1, 4));
    expect(run(256, 0.008).miss / r.miss).toBeGreaterThan(4);
  }, 20000);
  it('have the formula right: alone before, shifted after', () => {
    const [k1, k2] = [1.1, 0.6];
    for (let x = -26; x < -14; x += 0.7) expect(twoSolitons(k1, k2, -20, 20, x, 0)).toBeCloseTo(soliton(k1, x + 20), 6);
    const [d1, d2] = phaseShift(k1, k2);
    const t = 40;
    expect(twoSolitons(k1, k2, -20, 20, -20 + 4 * k1 * k1 * t + d1, t)).toBeCloseTo(2 * k1 * k1, 6);
    expect(twoSolitons(k1, k2, -20, 20, 20 + 4 * k2 * k2 * t + d2, t)).toBeCloseTo(2 * k2 * k2, 6);
  });
  it('are counted by Schrödinger’s equation', () => {
    const h = 0.05;
    const well = (f: (x: number) => number) => hiddenSolitons(Float64Array.from({ length: 800 }, (_, i) => f((i - 400) * h)), h);
    // 6 sech² hides solitons of heights 8 and 2.
    const two = well((x) => 6 / Math.cosh(x) ** 2);
    expect(two[0]).toBeCloseTo(8, 1);
    expect(two[1]).toBeCloseTo(2, 1);
    expect(well((x) => soliton(kappaOf(3), x))[0]).toBeCloseTo(3, 1);
    expect(well((x) => -2 / Math.cosh(x) ** 2)).toEqual([]);
  });
  it('and a row of pendulums carries whole twists', () => {
    const [h, dt] = [0.2, 0.1];
    const c = newChain(400, h, (x, t) => kink(x + 20 - 0.6 * t, 0.6), dt);
    expect(chainEnergy(c, dt)).toBeCloseTo(8 / 0.8, 1);
    for (let k = 0; k < 500; k++) stepChain(c, dt);
    // Half-way through the twist at x = −20 + 0.6·50 = 10.
    expect(c.now[Math.round(10 / h + 199.5)]).toBeCloseTo(Math.PI, 0);
    expect(chainEnergy(c, dt)).toBeCloseTo(10, 1);
    for (const f of Object.values(PAIRS)) {
      const e = 1e-3;
      const [x, t] = [0.7, 23];
      const r = (f(x, t + e) + f(x, t - e) - f(x + e, t) - f(x - e, t)) / (e * e) + Math.sin(f(x, t));
      expect(Math.abs(r)).toBeLessThan(1e-3);
    }
  });
});

describe('patterns', () => {
  const m = { a: 0.1, b: 0.9, d: 20 };
  it('need one part to spread much faster than the other', () => {
    expect(fateOf(m).fate).toBe('pattern');
    expect(fateOf({ ...m, d: 1 }).fate).toBe('calm');
    expect(fateOf({ a: 0.02, b: 0.3, d: 20 }).fate).toBe('beating');
    const { k, rate, band } = fateOf(m);
    expect(rate).toBeGreaterThan(growth(m, k * 1.05));
    expect(growth(m, band[0])).toBeCloseTo(0, 9);
    const [u, v] = calmState(m);
    expect(m.a - u + u * u * v).toBeCloseTo(0, 12);
  });
  it('measures a spacing', () => {
    const p = Float64Array.from({ length: 128 * 64 }, (_, i) => 1 + 0.3 * Math.sin((2 * Math.PI * (i % 128)) / 16));
    expect(spacing(p, 128, 64).spacing).toBeCloseTo(16, 6);
  });
  it('fit more stripes into a longer skin', () => {
    for (const where of ['everywhere', 'tip'] as const) {
      const rng = makeRng(2);
      const s = newStrip(14, 0.5, m, rng.uniform);
      for (let k = 0; k < 15000; k++) stepStrip(s, m, 0.003, 0, where, 0.5);
      const first = peaks(s.u);
      for (let k = 0; k < 50000; k++) stepStrip(s, m, 0.003, 0.01, where, 0.5);
      expect(s.u.every(Number.isFinite)).toBe(true);
      expect(stripLength(s)).toBeGreaterThan(50);
      expect(peaks(s.u)).toBeGreaterThan(2 * first);
    }
  }, 30000);
  it('keeps the stripes of the demo between about 10 and 18 apart while the skin grows fivefold', () => {
    const s = newStrip(24, 0.5, m, makeRng(2).uniform);
    for (let k = 0; k < 16000; k++) stepStrip(s, m, 0.003, 0, 'everywhere', 0.5);
    expect(stripeGap(s)).toBeCloseTo(12, 0);
    while (stripLength(s) < 130) {
      for (let k = 0; k < 500; k++) stepStrip(s, m, 0.003, 0.012, 'everywhere', 0.5);
      expect(stripeGap(s)).toBeGreaterThan(8.5);
      expect(stripeGap(s)).toBeLessThan(21);
    }
  });
  it('lets the skin of the demo take steps of a useful length', () => {
    const s = animalSkin(0.055);
    expect(s.positions.length / 3 - s.triangles.length / 6).toBe(2);
    expect(skinStep(s, m, 0.045)).toBeGreaterThan(0.003);
    const slowed = Array.from({ length: s.start.length - 1 }, (_, i) => s.weight.slice(s.start[i], s.start[i + 1]).reduce((a, b) => a + b, 0)).filter((v) => v > 0.999 * s.stiffest);
    expect(slowed.length / s.start.length).toBeLessThan(0.02);
  });
  it('covers an animal with a sound skin', () => {
    const s = animalSkin(0.07);
    const n = s.positions.length / 3;
    const T = s.triangles.length / 3;
    // Closed and without a hole: points − edges + triangles = 2.
    expect(n - (3 * T) / 2 + T).toBe(2);
    let volume = 0;
    for (let q = 0; q < 3 * T; q += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => Array.from(s.positions.slice(3 * s.triangles[q + k], 3 * s.triangles[q + k] + 3)));
      volume += (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
    }
    expect(volume).toBeGreaterThan(0.5);
    const [u0, v0] = calmState(m);
    const rng = makeRng(4);
    let [u, v] = [Float32Array.from({ length: n }, () => u0 * (1 + 0.05 * rng.uniform())), new Float32Array(n).fill(v0)];
    let [p, q] = [new Float32Array(n), new Float32Array(n)];
    const dt = skinStep(s, m, 0.05);
    for (let k = 0; k < 40 / dt; k++) {
      stepSkin(s, u, v, p, q, m, 0.05, dt);
      [u, v, p, q] = [p, q, u, v];
    }
    expect(Math.max(...u) - Math.min(...u)).toBeGreaterThan(1);
  }, 30000);
});

describe('a nerve', () => {
  it('carries an impulse at the speed that Hodgkin and Huxley worked out by hand', () => {
    // They found 18.8 m/s for their fibre at 18.5 °C, against 21.2 m/s measured.
    const c = nerveSpeed(SQUID.radius, 18.5)!;
    expect(c).toBeGreaterThan(17.8);
    expect(c).toBeLessThan(19.6);
    expect(nerveSpeed(SQUID.radius / 4, 18.5)! / c).toBeCloseTo(0.5, 2);
  }, 30000);
  it('ignores a weak push', () => {
    const c = newNerve(201, 60);
    for (let k = 0; k < 400; k++) stepNerve(c, 0.02, c.time < 0.4 ? (i) => (i < 8 ? 40 : 0) : undefined);
    expect(Math.max(...c.v)).toBeLessThan(10);
  });
});

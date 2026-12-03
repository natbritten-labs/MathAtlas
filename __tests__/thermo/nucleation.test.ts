import { describe, expect, it, vi } from 'vitest';
import { makeRng } from '@/lib/mechanics/numerics';
import {
  MIX_SPINODAL,
  MIX_STEP,
  addSeed,
  champagneBubble,
  classicalWaitingTime,
  clusterBarrier,
  clusterEnergy,
  contactFactor,
  createMixture,
  criticalRadius,
  criticalSize,
  domainSize,
  fitLine,
  iceNucleus,
  joinRate,
  leaveRate,
  logWaitInDrop,
  nucleusBarrier,
  nucleusEnergy,
  oneSecondTemperature,
  plusFraction,
  safeSize,
  seedRadius,
  steamBubble,
  stepMixture,
  waitingTime,
  walkCluster,
  walkUntil,
  waterTension,
} from '@/lib/thermo/nucleation';

vi.setConfig({ testTimeout: 30_000 });

describe('the cost of a nucleus', () => {
  it('peaks at 2γ/Δg, at 16πγ³/3Δg²', () => {
    const r = criticalRadius(0.65, 0.5);
    expect(nucleusEnergy(r, 0.65, 0.5)).toBeCloseTo(nucleusBarrier(0.65, 0.5), 12);
    expect(nucleusEnergy(r * 1.01, 0.65, 0.5)).toBeLessThan(nucleusEnergy(r, 0.65, 0.5));
    expect(nucleusEnergy(r * 0.99, 0.65, 0.5)).toBeLessThan(nucleusEnergy(r, 0.65, 0.5));
  });

  it('is cut by a surface the nucleus likes: nothing left at 0°, half at 90°, all at 180°', () => {
    expect(contactFactor(0)).toBeCloseTo(0, 12);
    expect(contactFactor(Math.PI / 2)).toBeCloseTo(0.5, 12);
    expect(contactFactor(Math.PI)).toBeCloseTo(1, 12);
    const law = { g: 0.4, gamma: 0.6, seed: 1 };
    const half = { ...law, seed: 0.5 };
    const gap = (l: typeof law) => clusterBarrier(l) - clusterEnergy(0, l);
    // Measured from a size of nothing, both the barrier and the critical size fall by the factor.
    expect(gap(half) / gap(law)).toBeCloseTo(0.5, 10);
    expect(criticalSize(half) / criticalSize(law)).toBeCloseTo(0.5, 10);
  });

  it('agrees with the ball formula', () => {
    const law = { g: 0.5, gamma: 0.5, seed: 1 };
    const r = (3 * 40 / (4 * Math.PI)) ** (1 / 3);
    expect(clusterEnergy(40, law) - clusterEnergy(0, law)).toBeCloseTo(nucleusEnergy(r, 0.5, 0.5), 10);
    expect((4 / 3) * Math.PI * criticalRadius(0.5, 0.5) ** 3).toBeCloseTo(criticalSize(law), 8);
  });
});

describe('the random walk of a cluster', () => {
  const law = { g: 0.65, gamma: 0.5, seed: 1 };

  it('has rates in detailed balance', () => {
    for (const n of [2, 5, 15, 40]) {
      expect((joinRate(n - 1) * Math.exp(-clusterEnergy(n - 1, law))) / (leaveRate(n, law) * Math.exp(-clusterEnergy(n, law)))).toBeCloseTo(1, 12);
    }
    expect(leaveRate(1, law)).toBe(0);
    // Below the critical size it shrinks on average, above it grows.
    const top = criticalSize(law);
    expect(joinRate(Math.floor(top / 2))).toBeLessThan(leaveRate(Math.floor(top / 2), law));
    expect(joinRate(Math.ceil(top * 2))).toBeGreaterThan(leaveRate(Math.ceil(top * 2), law));
  });

  it('takes the exact mean time to get over the barrier', () => {
    for (const l of [law, { g: 0.8, gamma: 0.5, seed: 0.5 }, { g: 1.2, gamma: 0.3, seed: 1 }]) {
      const target = safeSize(l);
      const rng = makeRng(3);
      const times: number[] = [];
      for (let i = 0; i < 1200; i++) {
        const w = { n: 1, t: 0, born: 0 };
        while (!walkCluster(w, l, rng, target, 1000));
        times.push(w.t);
      }
      const mean = times.reduce((a, b) => a + b, 0) / times.length;
      const error = Math.sqrt(times.reduce((a, t) => a + (t - mean) ** 2, 0) / times.length / times.length);
      expect(Math.abs(mean - waitingTime(l, target))).toBeLessThan(4 * error);
    }
  });

  it('taken by the clock gives the same times', () => {
    const target = safeSize(law);
    const rng = makeRng(9);
    let sum = 0;
    for (let i = 0; i < 800; i++) {
      const w = { n: 1, t: 0, born: 0 };
      let until = 0;
      do until += 3;
      while (!walkUntil(w, law, rng, target, until));
      sum += w.t;
    }
    expect(Math.abs(sum / 800 / waitingTime(law, target) - 1)).toBeLessThan(0.14);
  });

  it('waits as e^{barrier} when the barrier is high', () => {
    for (const g of [0.3, 0.4, 0.5]) {
      const l = { g, gamma: 0.6, seed: 1 };
      expect(classicalWaitingTime(l) / waitingTime(l)).toBeGreaterThan(0.85);
      expect(classicalWaitingTime(l) / waitingTime(l)).toBeLessThan(1.15);
    }
    expect(classicalWaitingTime({ g: 1.2, gamma: 0.3, seed: 1 })).toBeNaN();
    expect(clusterBarrier({ g: 1.2, gamma: 0.3, seed: 1 })).toBe(0);
  });
});

describe('real barriers', () => {
  it('let fine drops of water be cooled to about −40 °C', () => {
    const at = oneSecondTemperature((c) => iceNucleus(c, 0.026), 20e-6, -80, -1)!;
    expect(at).toBeGreaterThan(-43);
    expect(at).toBeLessThan(-36);
    expect(Math.abs(logWaitInDrop(iceNucleus(at, 0.026), 20e-6))).toBeLessThan(1e-6);
    // A tenth more surface cost puts the rate out by many powers of ten.
    expect(logWaitInDrop(iceNucleus(-38, 0.0286), 20e-6) - logWaitInDrop(iceNucleus(-38, 0.026), 20e-6)).toBeGreaterThan(8);
    expect(iceNucleus(1, 0.026).barrier).toBe(Infinity);
    expect(iceNucleus(-38, 0.026).radius).toBeLessThan(2e-9);
  });

  it('let pure water be heated to about 300 °C, and never bubble in champagne', () => {
    const at = oneSecondTemperature(steamBubble, 1e-3, 101, 370)!;
    expect(at).toBeGreaterThan(295);
    expect(at).toBeLessThan(310);
    expect(steamBubble(99).barrier).toBe(Infinity);
    expect(waterTension(373.15)).toBeCloseTo(0.0589, 3);
    expect(champagneBubble(6e5).barrier).toBeGreaterThan(1e6);
    expect(champagneBubble(6e5).radius).toBeGreaterThan(1.5e-7);
    expect(champagneBubble(5e4).barrier).toBe(Infinity);
    expect(oneSecondTemperature(steamBubble, 1e-3, 101, 150)).toBeNull();
  });
});

describe('a mixture that separates', () => {
  it('keeps its total to rounding, with and without noise', () => {
    for (const noise of [0, 0.03]) {
      const m = createMixture(48, -0.2, noise, 2);
      stepMixture(m, 2000);
      expect(m.t).toBeCloseTo(2000 * MIX_STEP, 8);
      expect(m.c.reduce((a, b) => a + b, 0) / m.c.length).toBeCloseTo(-0.2, 10);
    }
  });

  it('comes apart at once inside the spinodal and not outside it', () => {
    expect(MIX_SPINODAL).toBeCloseTo(0.577, 3);
    const deep = createMixture(64, -0.3, 0, 4);
    stepMixture(deep, 5000);
    expect(plusFraction(deep)).toBeGreaterThan(0.25);
    const shallow = createMixture(64, -0.7, 0, 4);
    stepMixture(shallow, 5000);
    expect(plusFraction(shallow)).toBe(0);
    expect(domainSize(shallow)).toBe(Infinity);
  });

  it('grows a large seed and dissolves a small one', () => {
    const run = (r: number) => {
      const m = createMixture(96, -0.88, 0, 4, 0);
      const before = m.c.reduce((a, b) => a + b, 0);
      addSeed(m, 48, 48, r);
      expect(m.c.reduce((a, b) => a + b, 0)).toBeCloseTo(before, 8);
      const start = plusFraction(m);
      stepMixture(m, 4000);
      return plusFraction(m) / start;
    };
    expect(run(1.6)).toBe(0);
    expect(run(2.9)).toBeGreaterThan(1.3);
    expect(seedRadius(-0.88)).toBeGreaterThan(1.6);
    expect(seedRadius(-0.88)).toBeLessThan(3.6);
    expect(seedRadius(-0.95)).toBeGreaterThan(seedRadius(-0.88));
    expect(seedRadius(-0.3)).toBeNaN();
  });

  it('runs out of material for seeds, and never blows up', () => {
    const m = createMixture(64, -0.85, 0.05, 4);
    let planted = 0;
    for (let k = 0; k < 40; k++) {
      if (addSeed(m, (k * 23) % 64, (k * 37) % 64, 8)) planted++;
      stepMixture(m, 20);
    }
    stepMixture(m, 1000);
    expect(planted).toBeGreaterThan(0);
    expect(planted).toBeLessThan(20);
    expect(m.c.every((v) => Math.abs(v) < 3)).toBe(true);
  });

  it('coarsens as the cube root of time', () => {
    const points: [number, number][] = [];
    const m = createMixture(96, 0, 0, 5);
    for (const t of [40, 60, 90, 130, 200, 300]) {
      stepMixture(m, Math.round((t - m.t) / MIX_STEP));
      points.push([Math.log(t), Math.log(domainSize(m))]);
    }
    const { slope } = fitLine(points);
    expect(Math.abs(slope - 1 / 3)).toBeLessThan(0.06);
    expect(fitLine([[0, 1], [1, 3], [2, 5]]).slope).toBeCloseTo(2, 12);
    expect(fitLine([[0, 1]]).slope).toBeNaN();
  });
});

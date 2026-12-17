import { describe, expect, it } from 'vitest';
import {
  C_STEPS_PER_LOG,
  DRIFT,
  T_STEPS_PER_LOG,
  logOrbit,
  predictedHalvingShare,
  randomWalk,
  randomWithDigits,
  sampleMagnitude,
  sampleOddSteps,
  seededRandom,
  stepsToOne,
  twoAdicValuation,
} from '@/lib/collatz/heuristic';

describe('the coin-flip heuristic', () => {
  it('has drift ½ log(3/4) per T-step and predicts 6.95212 log n T-steps (Lagarias 2010)', () => {
    expect(DRIFT).toBeCloseTo(-0.14384, 5);
    expect(T_STEPS_PER_LOG).toBeCloseTo(6.95212, 5);
    expect(C_STEPS_PER_LOG).toBeCloseTo(1.5 * 6.95212, 4);
    expect([1, 2, 3].map(predictedHalvingShare)).toEqual([0.5, 0.25, 0.125]);
    expect(predictedHalvingShare(0)).toBe(0);
  });

  it('counts halvings after 3n + 1 with mean close to 2, giving a factor close to 3/4', () => {
    const s = sampleOddSteps(40, 20_000, 11);
    expect(s.samples).toBe(20_000);
    expect(s.counts[0]).toBe(0);
    expect(s.counts[1] / s.samples).toBeCloseTo(0.5, 1);
    expect(s.counts[2] / s.samples).toBeCloseTo(0.25, 1);
    expect(s.meanHalvings).toBeGreaterThan(1.95);
    expect(s.meanHalvings).toBeLessThan(2.05);
    expect(Math.abs(s.meanLogFactor - Math.log(3 / 4))).toBeLessThan(0.04);
    expect(twoAdicValuation(BigInt(3 * 27 + 1))).toBe(1);
    expect(twoAdicValuation(BigInt(16))).toBe(4);
    expect(twoAdicValuation(BigInt(0))).toBe(0);
  });

  it('is deterministic for a seed', () => {
    const a = seededRandom(42);
    const b = seededRandom(42);
    for (let i = 0; i < 100; i++) expect(a()).toBe(b());
    expect(randomWithDigits(30, seededRandom(1)).toString()).toHaveLength(30);
    expect(randomWithDigits(0, seededRandom(1)).toString()).toHaveLength(1);
    expect(randomWalk(10, seededRandom(3))).toEqual(randomWalk(10, seededRandom(3)));
  });

  it('runs random walks down to 0 at about the predicted rate', () => {
    const rand = seededRandom(5);
    let total = 0;
    for (let i = 0; i < 400; i++) {
      const w = randomWalk(100, rand);
      expect(w[w.length - 1]).toBe(0);
      total += w.length - 1;
    }
    expect(total / 400 / 100).toBeGreaterThan(6.5);
    expect(total / 400 / 100).toBeLessThan(7.5);
    expect(randomWalk(1e6, rand, 50)).toHaveLength(51);
  });

  it('follows real orbits under T: 27 takes 70 T-steps and 111 Collatz steps', () => {
    expect(stepsToOne(BigInt(27))).toEqual({ tSteps: 70, cSteps: 111 });
    expect(stepsToOne(BigInt(1))).toEqual({ tSteps: 0, cSteps: 0 });
    expect(stepsToOne(BigInt(27), 10)).toBeNull();
    const o = logOrbit(BigInt(27));
    expect(o.reachedOne).toBe(true);
    expect(o.logs).toHaveLength(71);
    expect(o.logs[o.logs.length - 1]).toBe(0);
    expect(logOrbit(BigInt(27), 5).reachedOne).toBe(false);
  });

  it('measures stopping times of large random starts within 10% of the prediction', () => {
    for (const digits of [50, 100]) {
      const s = sampleMagnitude(digits, 40, 1);
      expect(s.meanT / s.log / T_STEPS_PER_LOG).toBeGreaterThan(0.9);
      expect(s.meanT / s.log / T_STEPS_PER_LOG).toBeLessThan(1.1);
      expect(s.meanC / s.log / C_STEPS_PER_LOG).toBeGreaterThan(0.9);
      expect(s.meanC / s.log / C_STEPS_PER_LOG).toBeLessThan(1.1);
      expect(s.minT).toBeLessThanOrEqual(s.maxT);
    }
  });
});

import { describe, expect, it } from 'vitest';
import { agreement, agreementFor, CRITICAL as LORENTZ_CRITICAL, newOscillators } from '@/lib/chaos/together';
import { createStepper, CRITICAL, flash, middle, PACE, rhythms, settledAgreement, SPREAD } from '@/lib/diff-equations/fireflies';
import { makeRng } from '@/lib/mechanics/numerics';

const TURN = 2 * Math.PI;
const near = (a: number, b: number) => Math.abs(a - b - TURN * Math.round((a - b) / TURN));
const crowd = (n: number, seed: number) => {
  const rng = makeRng(seed);
  return { phase: Float64Array.from({ length: n }, () => TURN * rng.uniform()), own: rhythms(n) };
};
/** Agreement averaged over the second half of a long run */
const settled = (bank: { phase: Float64Array; own: Float64Array }, heed: number, seconds: number, dt = 0.05) => {
  const step = createStepper(bank.phase.length);
  let sum = 0;
  const steps = Math.round(seconds / dt);
  for (let k = 0; k < steps; k++) { step(bank, heed, dt); if (k >= steps / 2) sum += agreement(bank.phase, TURN); }
  return sum / (steps - Math.ceil(steps / 2));
};

describe('a bank of fireflies', () => {
  it('has rhythms with the stated middle, spread and shape', () => {
    const own = rhythms(4001);
    expect(own[2000]).toBeCloseTo(PACE, 9);
    const z = Array.from(own, (w) => (w - PACE) / SPREAD);
    expect(Math.sqrt(z.reduce((s, x) => s + x * x, 0) / 4001)).toBeCloseTo(1, 2);
    // Known quantiles of the normal distribution
    expect(z[Math.round(0.975 * 4001 - 0.5)]).toBeCloseTo(1.96, 2);
    expect(z[Math.round(0.8413 * 4001 - 0.5)]).toBeCloseTo(1, 2);
  });

  it('follows the equation: small steps of the plain double sum agree', () => {
    const [n, heed] = [24, 1.1];
    const bank = crowd(n, 3);
    let slow = Array.from(bank.phase);
    const step = createStepper(n);
    for (let k = 0; k < 120; k++) step(bank, heed, 1 / 30);
    // Midpoint steps of a thousandth of a second, with every pair written out
    const slope = (p: number[]) => p.map((a, i) => bank.own[i] + (heed / n) * p.reduce((s, b) => s + Math.sin(b - a), 0));
    for (let k = 0; k < 4000; k++) {
      const half = slope(slow);
      const full = slope(slow.map((a, i) => a + 0.0005 * half[i]));
      slow = slow.map((a, i) => a + 0.001 * full[i]);
    }
    slow.forEach((a, i) => expect(Math.abs(a - bank.phase[i])).toBeLessThan(1e-5));
  });

  it('locks two exactly when their rhythms differ by less than the pull, with the right gap', () => {
    const step = createStepper(2);
    for (const [difference, heed] of [[0.3, 0.32], [0.3, 0.9], [0.1, 0.6]]) {
      const pair = { phase: Float64Array.of(0, 2), own: Float64Array.of(PACE, PACE + difference) };
      for (let k = 0; k < 6000; k++) step(pair, heed, 1 / 30);
      expect(near(pair.phase[1] - pair.phase[0], Math.asin(difference / heed))).toBeLessThan(1e-6);
    }
    // Just too weak: the quicker one gains a turn every 2π / √(difference² − pull²) seconds
    const pair = { phase: Float64Array.of(0, 0), own: Float64Array.of(PACE, PACE + 0.3) };
    const seconds = (5 * TURN) / Math.sqrt(0.3 ** 2 - 0.28 ** 2);
    for (let k = 0; k < 6000; k++) step(pair, 0.28, seconds / 6000);
    expect(pair.phase[1] - pair.phase[0]).toBeCloseTo(5 * TURN, 4);
  });

  it('gives the known answer for Lorentz’s bell: threshold 2γ and agreement √(1 − Kc/K)', () => {
    for (const pull of [1.5, 2, 4]) {
      const c = newOscillators(4000, makeRng(9));
      // The fastest in the long tails need short steps
      const own = c.own.map((w) => Math.max(-60, Math.min(60, w)));
      expect(settled({ phase: c.angle, own }, pull, 60, 0.02)).toBeCloseTo(agreementFor(pull), 1);
      expect(agreementFor(pull)).toBeCloseTo(Math.sqrt(1 - LORENTZ_CRITICAL / pull), 12);
    }
    const c = newOscillators(4000, makeRng(9));
    expect(settled({ phase: c.angle, own: c.own.map((w) => Math.max(-60, Math.min(60, w))) }, 0.5, 60, 0.02)).toBeLessThan(0.05);
  });

  it('begins to agree at the marked strength, and not below it', () => {
    expect(CRITICAL).toBeCloseTo(2 / (Math.PI * (1 / (SPREAD * Math.sqrt(TURN)))), 12);
    expect(settled(crowd(4000, 5), 0.7 * CRITICAL, 200)).toBeLessThan(0.06);
    for (const times of [1.3, 2, 3]) {
      const heed = times * CRITICAL;
      expect(Math.abs(settled(crowd(4000, 5), heed, 200) - settledAgreement(heed))).toBeLessThan(0.02);
    }
    expect(settledAgreement(CRITICAL)).toBe(0);
    expect(settledAgreement(1.001 * CRITICAL)).toBeLessThan(0.1);
  });

  it('finds the middle of the crowd and flashes smoothly, once a cycle', () => {
    expect(near(middle([6.1, 0.1, 0.3]), 0.0723)).toBeLessThan(0.01);
    expect(flash(0)).toBe(1);
    expect(flash(-1e-9)).toBeCloseTo(1, 6);
    expect(flash(0.8 * TURN)).toBeCloseTo(0, 9);
    let steepest = 0;
    for (let i = 0; i < 1000; i++) steepest = Math.max(steepest, Math.abs(flash(((i + 1) * TURN) / 1000) - flash((i * TURN) / 1000)));
    expect(steepest).toBeLessThan(0.008);
    expect(TURN / PACE).toBeGreaterThan(1);
  });
});

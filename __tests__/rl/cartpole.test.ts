import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/rl/random';
import {
  CARTPOLE,
  actionForce,
  cartPoleFailed,
  cartPoleStep,
  mirrorState,
  normaliseObs,
  resetCartPole,
  type CartPoleState,
} from '@/lib/rl/cartpole';

describe('CartPole dynamics', () => {
  it('uses the standard Gym constants', () => {
    expect(CARTPOLE.gravity).toBe(9.8);
    expect(CARTPOLE.massCart).toBe(1.0);
    expect(CARTPOLE.massPole).toBe(0.1);
    expect(CARTPOLE.halfLength).toBe(0.5);
    expect(CARTPOLE.forceMag).toBe(10);
    expect(CARTPOLE.tau).toBe(0.02);
    expect(CARTPOLE.xLimit).toBe(2.4);
    expect(CARTPOLE.thetaLimit).toBeCloseTo((12 * Math.PI) / 180, 12);
    expect(CARTPOLE.maxSteps).toBe(500);
    expect(actionForce(1)).toBe(10);
    expect(actionForce(0)).toBe(-10);
  });

  it('matches a hand-computed Gym step', () => {
    // From rest with θ = 0 and a push right, only the cart accelerates on this step's
    // velocity update; the pole's angular acceleration is negative (it tips left).
    const s = cartPoleStep([0, 0, 0, 0], 10);
    const total = 1.1;
    const temp = 10 / total;
    const thetaAcc = -temp / (0.5 * (4 / 3 - 0.1 / total));
    const xAcc = temp - (0.05 * thetaAcc) / total;
    expect(s[0]).toBe(0);
    expect(s[1]).toBeCloseTo(0.02 * xAcc, 12);
    expect(s[2]).toBe(0);
    expect(s[3]).toBeCloseTo(0.02 * thetaAcc, 12);
  });

  it('lets an uncontrolled pole fall from a small angle, the way it leans', () => {
    let s: CartPoleState = [0, 0, 0.01, 0];
    let t = 0;
    while (!cartPoleFailed(s) && t < 1000) {
      s = cartPoleStep(s, 0);
      t++;
    }
    expect(t).toBeLessThan(100);
    expect(s[2]).toBeGreaterThan(CARTPOLE.thetaLimit);
  });

  it('a bang-bang push in one direction loses quickly', () => {
    const rng = mulberry32(2);
    for (let k = 0; k < 10; k++) {
      let s = resetCartPole(rng);
      let t = 0;
      while (!cartPoleFailed(s) && t < 500) {
        s = cartPoleStep(s, actionForce(1));
        t++;
      }
      expect(t).toBeLessThan(40);
    }
  });

  it('is left–right symmetric: a mirrored state and push give the mirrored next state', () => {
    const rng = mulberry32(5);
    for (let k = 0; k < 50; k++) {
      const s: CartPoleState = [rng() * 4 - 2, rng() * 2 - 1, rng() * 0.4 - 0.2, rng() * 2 - 1];
      const F = rng() < 0.5 ? 10 : -10;
      const a = mirrorState(cartPoleStep(s, F));
      const b = cartPoleStep(mirrorState(s), -F);
      for (let i = 0; i < 4; i++) expect(b[i]).toBeCloseTo(a[i], 12);
    }
  });

  it('nearly conserves horizontal momentum when no force is applied', () => {
    // p = (M + m) ẋ + m l θ̇ cos θ is conserved by the continuous dynamics with F = 0;
    // Euler steps keep it to first order over a short run.
    const { massCart: M, massPole: m, halfLength: l } = CARTPOLE;
    const p = (s: CartPoleState) => (M + m) * s[1] + m * l * s[3] * Math.cos(s[2]);
    let s: CartPoleState = [0, 0.3, 0.05, -0.2];
    const p0 = p(s);
    for (let t = 0; t < 10; t++) s = cartPoleStep(s, 0);
    expect(Math.abs(p(s) - p0)).toBeLessThan(2e-3);
  });

  it('fails exactly outside the track and the 12° wedge', () => {
    expect(cartPoleFailed([2.39, 0, 0, 0])).toBe(false);
    expect(cartPoleFailed([2.41, 0, 0, 0])).toBe(true);
    expect(cartPoleFailed([0, 0, 0.2, 0])).toBe(false);
    expect(cartPoleFailed([0, 0, -0.21, 0])).toBe(true);
  });

  it('starts near upright and normalises to unit scale at the limits', () => {
    const rng = mulberry32(1);
    for (let k = 0; k < 200; k++) for (const v of resetCartPole(rng)) expect(Math.abs(v)).toBeLessThanOrEqual(0.05);
    const o = normaliseObs([2.4, 0, CARTPOLE.thetaLimit, 0]);
    expect(o[0]).toBeCloseTo(1);
    expect(o[2]).toBeCloseTo(1);
  });
});

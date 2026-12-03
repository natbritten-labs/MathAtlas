import { describe, expect, it } from 'vitest';
import { findRoot, integrate, makeRng } from '@/lib/mechanics/numerics';
import {
  add2, cross2, dot2, length2, rotate2, scale2, sub2, unit2, vec2,
  add3, cross3, dot3, length3, scale3, sub3, unit3, vec3,
} from '@/lib/mechanics/vec';
import {
  G_EARTH, G_NEWTON, eulerStep, integrateAdaptive, rk4, rk4Step, secondOrder,
  symplecticEulerStep, verletStep,
} from '@/lib/mechanics/integrators';

describe('numerics and vectors', () => {
  it('integrates, finds roots and makes reproducible random numbers', () => {
    expect(integrate((x) => x * x, 0, 3, 100)).toBeCloseTo(9, 10);
    expect(findRoot((x) => x * x - 2, 1, 2)).toBeCloseTo(Math.SQRT2, 11);
    expect(makeRng(3).uniform()).toBe(makeRng(3).uniform());
    expect(makeRng(3).int(4)).toBeLessThan(4);
    expect(Number.isFinite(makeRng(3).gaussian())).toBe(true);
  });

  it('does plane vector algebra', () => {
    const a = vec2(3, 4);
    const b = vec2(-1, 2);
    expect(length2(a)).toBe(5);
    expect(add2(a, b)).toEqual({ x: 2, y: 6 });
    expect(sub2(a, b)).toEqual({ x: 4, y: 2 });
    expect(scale2(a, 2)).toEqual({ x: 6, y: 8 });
    expect(dot2(a, b)).toBe(5);
    expect(cross2(a, b)).toBe(10);
    expect(length2(unit2(a))).toBeCloseTo(1, 14);
    expect(unit2(vec2())).toEqual({ x: 0, y: 0 });
    const r = rotate2(vec2(1, 0), Math.PI / 2);
    expect(r.x).toBeCloseTo(0, 14);
    expect(r.y).toBeCloseTo(1, 14);
  });

  it('does space vector algebra', () => {
    const x = vec3(1, 0, 0);
    const y = vec3(0, 1, 0);
    expect(cross3(x, y)).toEqual({ x: 0, y: 0, z: 1 });
    expect(dot3(x, y)).toBe(0);
    expect(add3(x, y)).toEqual({ x: 1, y: 1, z: 0 });
    expect(sub3(x, y)).toEqual({ x: 1, y: -1, z: 0 });
    expect(length3(scale3(vec3(1, 2, 2), 2))).toBe(6);
    expect(length3(unit3(vec3(1, 2, 2)))).toBeCloseTo(1, 14);
    expect(unit3(vec3())).toEqual({ x: 0, y: 0, z: 0 });
  });
});

// A unit harmonic oscillator: energy ½(q² + v²), period 2π.
const oscillator = secondOrder((q, _v, _t, out) => {
  out[0] = -q[0];
}, 1);
const energy = (y: ArrayLike<number>) => 0.5 * (y[0] * y[0] + y[1] * y[1]);

describe('general-purpose steppers', () => {
  it('converge at their stated orders', () => {
    const exact = [Math.cos(1), -Math.sin(1)];
    const errorWith = (step: typeof rk4Step, n: number) => {
      let y = [1, 0];
      for (let i = 0; i < n; i++) y = step(oscillator, i / n, y, 1 / n);
      return Math.hypot(y[0] - exact[0], y[1] - exact[1]);
    };
    // Halving the step halves Euler's error and cuts RK4's by sixteen.
    expect(errorWith(eulerStep, 200) / errorWith(eulerStep, 400)).toBeCloseTo(2, 1);
    expect(errorWith(rk4Step, 20) / errorWith(rk4Step, 40)).toBeCloseTo(16, 0);
    const y = rk4(oscillator, 0, [1, 0], 2 * Math.PI, 400);
    expect(y[0]).toBeCloseTo(1, 8);
    expect(y[1]).toBeCloseTo(0, 8);
  });

  it('Euler gains energy on an oscillator, step after step', () => {
    let y = [1, 0];
    for (let i = 0; i < 1000; i++) y = eulerStep(oscillator, 0, y, 0.01);
    // Each step multiplies the energy by exactly 1 + h².
    expect(energy(y)).toBeCloseTo(0.5 * (1 + 1e-4) ** 1000, 10);
  });

  it('adapts its step to a tolerance', () => {
    const tight = integrateAdaptive(oscillator, 0, [1, 0], 20, { tolerance: 1e-10 });
    expect(tight.t).toBeCloseTo(20, 12);
    expect(tight.y[0]).toBeCloseTo(Math.cos(20), 8);
    expect(tight.y[1]).toBeCloseTo(-Math.sin(20), 8);
    const loose = integrateAdaptive(oscillator, 0, [1, 0], 20, { tolerance: 1e-4 });
    expect(loose.accepted).toBeLessThan(tight.accepted);
    // Backwards in time returns to the start.
    const back = integrateAdaptive(oscillator, 20, tight.y, 0, { tolerance: 1e-10 });
    expect(back.y[0]).toBeCloseTo(1, 7);
    // A step budget stops it early and reports where it got to.
    const partial = integrateAdaptive(oscillator, 0, [1, 0], 20, { tolerance: 1e-10, maxSteps: 5 });
    expect(partial.accepted).toBe(5);
    expect(partial.t).toBeLessThan(20);
    // A stiff patch forces rejections: a Kepler orbit of eccentricity 0.9.
    const kepler = secondOrder((q, _v, _t, out) => {
      const r3 = Math.hypot(q[0], q[1]) ** 3;
      out[0] = -q[0] / r3;
      out[1] = -q[1] / r3;
    }, 2);
    // Start at apoapsis of an ellipse with a = 1, e = 0.9; period 2π.
    const start = [1.9, 0, 0, Math.sqrt((1 - 0.9) / (1 + 0.9))];
    const orbit = integrateAdaptive(kepler, 0, start, 2 * Math.PI, { tolerance: 1e-10 });
    expect(orbit.y[0]).toBeCloseTo(1.9, 5);
    expect(orbit.y[1]).toBeCloseTo(0, 5);
  });
});

describe('symplectic steppers', () => {
  const pull = (q: ArrayLike<number>, out: number[]) => {
    out[0] = -q[0];
  };

  it('keep the energy error bounded for a million steps', () => {
    for (const step of [symplecticEulerStep, verletStep]) {
      const q = [1];
      const v = [0];
      let worst = 0;
      for (let i = 0; i < 1_000_000; i++) {
        step(pull, q, v, 0.05);
        if (i % 1000 === 0) worst = Math.max(worst, Math.abs(0.5 * (q[0] * q[0] + v[0] * v[0]) - 0.5));
      }
      expect(worst).toBeLessThan(step === verletStep ? 0.001 : 0.02);
    }
  });

  it('Verlet is second order and runs backwards exactly', () => {
    const errorWith = (n: number) => {
      const q = [1];
      const v = [0];
      for (let i = 0; i < n; i++) verletStep(pull, q, v, 1 / n);
      return Math.hypot(q[0] - Math.cos(1), v[0] + Math.sin(1));
    };
    expect(errorWith(100) / errorWith(200)).toBeCloseTo(4, 1);
    const q = [1];
    const v = [0.3];
    for (let i = 0; i < 500; i++) verletStep(pull, q, v, 0.01);
    for (let i = 0; i < 500; i++) verletStep(pull, q, v, -0.01);
    expect(q[0]).toBeCloseTo(1, 12);
    expect(v[0]).toBeCloseTo(0.3, 12);
  });

  it('conserves angular momentum exactly in a central force', () => {
    const central = (q: ArrayLike<number>, out: number[]) => {
      const r3 = Math.hypot(q[0], q[1]) ** 3;
      out[0] = -q[0] / r3;
      out[1] = -q[1] / r3;
    };
    const q = [1, 0];
    const v = [0, 0.8];
    const L0 = q[0] * v[1] - q[1] * v[0];
    for (let i = 0; i < 20000; i++) verletStep(central, q, v, 0.01);
    expect(q[0] * v[1] - q[1] * v[0]).toBeCloseTo(L0, 11);
  });

  it('has the constants of nature it claims', () => {
    expect(G_EARTH).toBe(9.80665);
    expect(G_NEWTON).toBeCloseTo(6.6743e-11, 15);
  });
});

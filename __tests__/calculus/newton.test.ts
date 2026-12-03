import { describe, expect, it } from 'vitest';
import {
  arctanThreshold,
  correctDigits,
  newtonBasin,
  newtonOrbit,
  newtonStepPower,
  newtonSteps,
  rootsOfUnity,
} from '@/lib/calculus/newton';

describe('Newton’s method on the real line', () => {
  it('roughly doubles the correct digits of √2 at each step', () => {
    const steps = newtonSteps((x) => x * x - 2, (x) => 2 * x, 1, 8);
    expect(steps[1].x).toBe(1.5);
    expect(steps[2].x).toBeCloseTo(17 / 12, 15);
    expect(steps[3].x).toBeCloseTo(577 / 408, 15);
    const digits = steps.map((s) => correctDigits(s.x, Math.SQRT2));
    // 0.4, 1.1, 2.5, 5.7, 11.8, then double precision runs out
    expect(digits[3] / digits[2]).toBeGreaterThan(1.8);
    expect(digits[4] / digits[3]).toBeGreaterThan(1.8);
    expect(digits[5]).toBeGreaterThan(15);
  });

  it('cycles 0 → 1 → 0 on x³ − 2x + 2', () => {
    const steps = newtonSteps((x) => x ** 3 - 2 * x + 2, (x) => 3 * x * x - 2, 0, 6);
    expect(steps.map((s) => s.x)).toEqual([0, 1, 0, 1, 0, 1, 0]);
  });

  it('diverges on arctan x from beyond x₀ ≈ 1.3917 and converges from inside', () => {
    const c = arctanThreshold();
    expect(c).toBeCloseTo(1.3917452002707, 10);
    const run = (x0: number) => newtonSteps(Math.atan, (x) => 1 / (1 + x * x), x0, 8).map((s) => s.x);
    const inside = run(c - 0.05);
    expect(Math.abs(inside[inside.length - 1])).toBeLessThan(1e-12);
    const outside = run(c + 0.05);
    expect(Math.abs(outside[4])).toBeGreaterThan(Math.abs(outside[2]));
    expect(Math.sign(outside[1])).toBe(-Math.sign(outside[0]));
  });
});

describe('Newton’s method for zⁿ − 1', () => {
  it('fixes every root of unity', () => {
    for (const n of [3, 4, 5, 6])
      for (const [r, i] of rootsOfUnity(n)) {
        const [a, b] = newtonStepPower(r, i, n);
        expect(a).toBeCloseTo(r, 12);
        expect(b).toBeCloseTo(i, 12);
      }
  });

  it('agrees with the real iteration on the real axis', () => {
    // z³ − 1 at z = 2: 2 − 7/12
    const [a, b] = newtonStepPower(2, 0, 3);
    expect(a).toBeCloseTo(2 - 7 / 12, 14);
    expect(b).toBe(0);
  });

  it('sends the positive real axis to 1 and points near a root to that root', () => {
    expect(newtonBasin(5, 0, 3).root).toBe(0);
    const [r, i] = rootsOfUnity(3)[1];
    expect(newtonBasin(r * 1.2 + 0.01, i * 1.2, 3).root).toBe(1);
    expect(newtonBasin(-2, 0.001, 4).root).toBe(2);
  });

  it('is symmetric under rotation by 2π/n', () => {
    const n = 5;
    const z: [number, number] = [0.31, -0.77];
    const w = 2 * Math.PI / n;
    const rotated: [number, number] = [z[0] * Math.cos(w) - z[1] * Math.sin(w), z[0] * Math.sin(w) + z[1] * Math.cos(w)];
    expect(newtonBasin(...rotated, n).root).toBe((newtonBasin(...z, n).root + 1) % n);
  });

  it('flags 0, where the tangent is flat', () => {
    expect(newtonBasin(0, 0, 3).root).toBe(-1);
    expect(newtonOrbit(0, 0, 3)).toHaveLength(1);
  });
});

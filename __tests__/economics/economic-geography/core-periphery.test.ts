import { describe, expect, it } from 'vitest';
import {
  FKV,
  breakPoint,
  equilibria,
  migrate,
  peripheryWage,
  shortRun,
  sustainPoint,
  wageGap,
} from '@/lib/economics/economic-geography/core-periphery';

describe('the short run', () => {
  it('gives equal wages of 1 at the even split', () => {
    const s = shortRun({ ...FKV, T: 1.7 }, 0.5);
    expect(s.w1).toBeCloseTo(1, 10);
    expect(s.w2).toBeCloseTo(1, 10);
    expect(wageGap({ ...FKV, T: 1.7 }, 0.5)).toBeCloseTo(0, 10);
  });

  it('solves the wage equations', () => {
    const { mu, sigma } = FKV;
    const T = 1.7;
    const lambda = 0.3;
    const s = shortRun({ mu, sigma, T }, lambda);
    const Y1 = mu * lambda * s.w1 + (1 - mu) / 2;
    const Y2 = mu * (1 - lambda) * s.w2 + (1 - mu) / 2;
    const e = 1 - sigma;
    expect(s.w1 ** sigma).toBeCloseTo(Y1 * s.G1 ** (sigma - 1) + Y2 * s.G2 ** (sigma - 1) * T ** e, 10);
    expect(s.w2 ** sigma).toBeCloseTo(Y1 * s.G1 ** (sigma - 1) * T ** e + Y2 * s.G2 ** (sigma - 1), 10);
    // income adds up to 1: all workers' wages plus the farmers'
    expect(Y1 + Y2).toBeCloseTo(1, 10);
  });

  it('pays the core a real wage of 1 when all industry is there', () => {
    const s = shortRun({ ...FKV, T: 1.7 }, 1);
    expect(s.w1).toBeCloseTo(1, 10);
    expect(s.omega1).toBeCloseTo(1, 10);
    // and matches the closed-form periphery wage
    expect(s.omega2).toBeCloseTo(peripheryWage({ ...FKV, T: 1.7 }), 8);
  });
});

describe('the tomahawk', () => {
  it('has a break point of 7^¼ ≈ 1.627 for σ = 5, μ = 0.4', () => {
    // ρ = 0.8: (1.2 × 1.4)/(0.4 × 0.6) = 7
    expect(breakPoint(FKV)).toBeCloseTo(Math.pow(7, 0.25), 12);
  });

  it('flips the slope of the wage gap at the even split at the break point', () => {
    const slope = (T: number) => wageGap({ ...FKV, T }, 0.51) - wageGap({ ...FKV, T }, 0.49);
    const tb = breakPoint(FKV);
    expect(slope(tb + 0.02)).toBeLessThan(0);
    expect(slope(tb - 0.02)).toBeGreaterThan(0);
  });

  it('has a sustain point near 1.81, where 0.7T⁻⁶ + 0.3T² = 1', () => {
    const ts = sustainPoint(FKV);
    expect(ts).toBeGreaterThan(1.8);
    expect(ts).toBeLessThan(1.82);
    // with σ = 5, μ = 0.4: ω₂⁵ = T⁻² (0.7 T⁻⁴ + 0.3 T⁴)
    expect(0.7 * ts ** -6 + 0.3 * ts ** 2).toBeCloseTo(1, 8);
    expect(peripheryWage({ ...FKV, T: ts })).toBeCloseTo(1, 8);
  });

  it('has only the even split at high transport costs', () => {
    const eq = equilibria({ ...FKV, T: 2.1 });
    expect(eq).toEqual([{ lambda: 0.5, stable: true }]);
  });

  it('has five equilibria between the break and sustain points (FKV’s T = 1.7)', () => {
    const eq = equilibria({ ...FKV, T: 1.7 });
    expect(eq.map((e) => e.stable)).toEqual([true, false, true, false, true]);
    expect(eq[0].lambda).toBe(0);
    expect(eq[2].lambda).toBe(0.5);
    expect(eq[1].lambda + eq[3].lambda).toBeCloseTo(1, 8);
    expect(Math.abs(wageGap({ ...FKV, T: 1.7 }, eq[1].lambda))).toBeLessThan(1e-9);
  });

  it('has only the cores as stable outcomes at low transport costs', () => {
    const eq = equilibria({ ...FKV, T: 1.5 });
    expect(eq.filter((e) => e.stable).map((e) => e.lambda)).toEqual([0, 1]);
  });
});

describe('migration', () => {
  it('runs away from a slightly uneven split once transport is cheap', () => {
    let lambda = 0.52;
    for (let i = 0; i < 400; i++) lambda = migrate({ ...FKV, T: 1.5 }, lambda, 0.05);
    expect(lambda).toBeGreaterThan(0.99);
  });

  it('returns to the even split when transport is dear', () => {
    let lambda = 0.7;
    for (let i = 0; i < 2000; i++) lambda = migrate({ ...FKV, T: 2.1 }, lambda, 0.05);
    expect(lambda).toBeCloseTo(0.5, 3);
  });
});

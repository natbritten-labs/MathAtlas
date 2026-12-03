import { describe, expect, it } from 'vitest';
import {
  breakEvenPremium,
  careShare,
  effort,
  expectedCrop,
  fireRate,
  fixedPay,
  landlordProfit,
  optimalShare,
  riskPremium,
  seasonOutcome,
  socialCost,
  surplus,
  weatherShocks,
} from '@/lib/economics/lemons-and-signals/moral-hazard';

const fire = { pCareless: 0.2, pCareful: 0.05, loss: 100, careCostMax: 20 };

describe('fire insurance', () => {
  it('erodes care as coverage rises', () => {
    // uninsured: care is worth 0.15 · 100 = 15, so three quarters take it
    expect(careShare(fire, 0)).toBeCloseTo(0.75, 12);
    expect(fireRate(fire, 0)).toBeCloseTo(0.0875, 12);
    expect(careShare(fire, 0.5)).toBeCloseTo(0.375, 12);
    expect(fireRate(fire, 0.5)).toBeCloseTo(0.14375, 12);
    expect(careShare(fire, 1)).toBe(0);
    expect(fireRate(fire, 1)).toBeCloseTo(0.2, 12);
  });

  it('prices cover for the behaviour it causes', () => {
    expect(breakEvenPremium(fire, 1)).toBeCloseTo(20, 12);
    expect(breakEvenPremium(fire, 0.5)).toBeCloseTo(7.1875, 12);
    // uninsured: 8.75 of fire damage plus care costs 15²/40 = 5.625
    expect(socialCost(fire, 0)).toBeCloseTo(14.375, 12);
    expect(socialCost(fire, 1)).toBeCloseTo(20, 12);
  });
});

describe('sharecropping', () => {
  const farm = { productivity: 1, effortCost: 1, noise: 1, riskAversion: 1, base: 0, outside: 0 };

  it('balances incentives against risk', () => {
    expect(effort(farm, 0.5)).toBe(0.5);
    expect(riskPremium(farm, 0.5)).toBe(0.125);
    // 0.5 − 0.125 − 0.125
    expect(surplus(farm, 0.5)).toBe(0.25);
    expect(optimalShare(farm)).toBe(0.5);
    expect(optimalShare({ ...farm, noise: 0 })).toBe(1);
    expect(optimalShare({ ...farm, riskAversion: 3 })).toBe(0.25);
  });

  it('sets the fixed pay so the farmer just breaks even', () => {
    // effort cost 0.125 + risk premium 0.125 − share of crop 0.25
    expect(fixedPay(farm, 0.5)).toBe(0);
    expect(fixedPay(farm, 0)).toBe(0);
    // an outside option of 2 raises the fixed pay and lowers the landlord’s profit one for one
    expect(fixedPay({ ...farm, outside: 2 }, 0.5)).toBe(2);
    expect(landlordProfit({ ...farm, outside: 2 }, 0.5)).toBe(-1.75);
    const s = seasonOutcome({ ...farm, base: 10 }, 0.5, 2);
    expect(expectedCrop({ ...farm, base: 10 }, 0.5)).toBe(10.5);
    expect(s.crop).toBe(12.5);
    expect(s.farmer + s.landlord).toBeCloseTo(12.5, 12);
  });

  it('draws standard normal weather', () => {
    const z = weatherShocks(20000, 3);
    const mean = z.reduce((a, b) => a + b, 0) / z.length;
    const sd = Math.sqrt(z.reduce((a, b) => a + (b - mean) ** 2, 0) / z.length);
    expect(Math.abs(mean)).toBeLessThan(0.03);
    expect(Math.abs(sd - 1)).toBeLessThan(0.03);
  });
});

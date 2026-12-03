import { describe, expect, it } from 'vitest';
import {
  US_CITIES_2020,
  fitZipf,
  growStep,
  normal,
  seededRandom,
  steadyStateExponent,
} from '@/lib/economics/economic-geography/zipf';

describe('random numbers', () => {
  it('replay from the same seed', () => {
    const a = seededRandom(7);
    const b = seededRandom(7);
    for (let i = 0; i < 5; i++) expect(a()).toBe(b());
  });

  it('give standard normals', () => {
    const r = seededRandom(1);
    const xs = Array.from({ length: 20000 }, () => normal(r));
    const mean = xs.reduce((s, v) => s + v, 0) / xs.length;
    const variance = xs.reduce((s, v) => s + (v - mean) ** 2, 0) / xs.length;
    expect(mean).toBeCloseTo(0, 1);
    expect(variance).toBeCloseTo(1, 1);
  });
});

describe('fitting Zipf’s law', () => {
  it('recovers ζ = 1 from sizes exactly proportional to 1/rank', () => {
    const sizes = Array.from({ length: 50 }, (_, i) => 1000 / (i + 1));
    expect(fitZipf(sizes, 50, 0).zeta).toBeCloseTo(1, 12);
  });

  it('recovers ζ = 2 from sizes proportional to 1/√rank', () => {
    const sizes = Array.from({ length: 50 }, (_, i) => 1 / Math.sqrt(i + 1));
    expect(fitZipf(sizes, 50, 0).zeta).toBeCloseTo(2, 12);
  });

  it('finds US cities close to Zipf', () => {
    const { zeta } = fitZipf(US_CITIES_2020.map(([, p]) => p));
    expect(zeta).toBeGreaterThan(0.9);
    expect(zeta).toBeLessThan(1.6);
  });
});

describe('growth processes', () => {
  it('keep the average size at 1', () => {
    const r = seededRandom(3);
    const sizes = new Array(500).fill(1);
    for (let t = 0; t < 50; t++) growStep(sizes, 'floor', r, 0.1, 0.2);
    expect(sizes.reduce((s, v) => s + v, 0) / sizes.length).toBeCloseTo(1, 1);
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(0.2);
  });

  it('settle into Gabaix’s power law ζ = 1/(1 − floor) with a floor', () => {
    expect(steadyStateExponent(0.2)).toBeCloseTo(1.25, 12);
    const r = seededRandom(11);
    const sizes = new Array(4000).fill(1);
    for (let t = 0; t < 1500; t++) growStep(sizes, 'floor', r, 0.15, 0.2);
    // fit the upper tail, well above the floor
    const { zeta } = fitZipf(sizes, 400);
    expect(zeta).toBeGreaterThan(1.05);
    expect(zeta).toBeLessThan(1.45);
  });

  it('give a thin tail with additive growth', () => {
    const r = seededRandom(5);
    const sizes = new Array(2000).fill(1);
    for (let t = 0; t < 400; t++) growStep(sizes, 'additive', r, 0.05);
    // a far steeper rank–size curve than Zipf: the biggest city is only a few times the average
    expect(Math.max(...sizes)).toBeLessThan(6);
    expect(fitZipf(sizes, 200).zeta).toBeGreaterThan(3);
  });
});

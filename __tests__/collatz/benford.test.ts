import { describe, expect, it } from 'vitest';
import {
  BENFORD,
  CHI2_8_CRITICAL,
  WALK,
  benfordDistance,
  chiSquared,
  digitCounts,
  discrepancy,
  ksNormal,
  leadingDigit,
  lsBound,
  mantissa,
  mantissaSequence,
  normalCdf,
  normalisedStoppingTime,
  shortcutOrbit,
  shortcutStoppingTime,
} from '@/lib/collatz/benford';
import { randomWithDigits } from '@/lib/collatz/syracuse';
import { orbit } from '@/lib/collatz/core';
import { mulberry32 } from '@/lib/rl/random';

const B = (n: number | string) => BigInt(n);

describe('Benford’s law', () => {
  it('has the expected frequencies, summing to 1', () => {
    expect(BENFORD[1]).toBeCloseTo(0.30103, 5);
    expect(BENFORD[9]).toBeCloseTo(0.045757, 5);
    expect(BENFORD.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
  });

  it('reads leading digits exactly, even for huge numbers', () => {
    expect(leadingDigit(B(9232))).toBe(9);
    expect(leadingDigit(B(10) ** B(300))).toBe(1);
    expect(leadingDigit(0.00731)).toBe(7);
    expect(() => leadingDigit(B(0))).toThrow();
    expect(mantissa(B(1000))).toBeCloseTo(0, 12);
  });

  it('powers of 2 follow Benford, and the integers up to 9999 do not', () => {
    const pow = digitCounts(Array.from({ length: 1000 }, (_, k) => B(2) ** B(k)));
    expect(chiSquared(pow)).toBeLessThan(CHI2_8_CRITICAL);
    const ints = digitCounts(Array.from({ length: 9999 }, (_, k) => k + 1));
    expect(chiSquared(ints)).toBeGreaterThan(1000);
    expect(benfordDistance(ints)).toBeGreaterThan(0.15);
  });

  it('the orbit of a large random start is close to Benford', () => {
    const start = randomWithDigits(mulberry32(4), 300);
    const values = shortcutOrbit(start);
    expect(values[values.length - 1]).toBe(B(1));
    expect(benfordDistance(digitCounts(values))).toBeLessThan(0.05);
    const d = discrepancy(values.map((v) => mantissa(v)));
    expect(d).toBeLessThan(0.08);
  });

  it('computes discrepancy correctly on small cases', () => {
    expect(discrepancy([0, 0.25, 0.5, 0.75])).toBeCloseTo(0.25, 12);
    expect(discrepancy([0.5, 0.5])).toBeCloseTo(1, 12);
    expect(discrepancy([])).toBe(0);
  });

  it('the Lagarias–Soundararajan bound only drops below 1 past N = 2³⁶', () => {
    expect(lsBound(2 ** 36)).toBeCloseTo(1, 12);
    expect(lsBound(1000)).toBeGreaterThan(1);
  });

  it('builds comparison sequences on the mantissa circle', () => {
    const rng = mulberry32(1);
    expect(mantissaSequence('powers-2', 10, B(1), rng)[3]).toBeCloseTo(Math.log10(8), 12);
    expect(mantissaSequence('integers', 5, B(1), rng)[4]).toBeCloseTo(Math.log10(5), 12);
    expect(mantissaSequence('orbit', 20, B(27), rng).length).toBe(20);
    expect(mantissaSequence('model', 30, B(27), rng).length).toBe(30);
  });
});

describe('stopping times and the random-walk model', () => {
  it('the model constants are 6.95212 and about 10.07', () => {
    expect(WALK.meanPerLog).toBeCloseTo(6.95212, 4);
    expect(WALK.sdPerRootLog).toBeCloseTo(10.069, 2);
  });

  it('shortcut stopping time = Collatz steps − odd steps (27: 111 − 41 = 70)', () => {
    const o = orbit(B(27));
    expect(shortcutStoppingTime(B(27))).toBe(o.steps - o.oddSteps);
    expect(shortcutStoppingTime(B(27))).toBe(70);
    expect(shortcutStoppingTime(B(1))).toBe(0);
    expect(shortcutStoppingTime(B(27), 10)).toBeNull();
  });

  it('normalised stopping times of random 100-digit starts look like N(0, 10.07²)', () => {
    const rng = mulberry32(11);
    const z: number[] = [];
    for (let i = 0; i < 300; i++) {
      const n = randomWithDigits(rng, 100);
      z.push(normalisedStoppingTime(n, shortcutStoppingTime(n)!));
    }
    const mean = z.reduce((a, b) => a + b, 0) / z.length;
    const sd = Math.sqrt(z.reduce((a, b) => a + (b - mean) ** 2, 0) / z.length);
    expect(Math.abs(mean)).toBeLessThan(2);
    expect(sd).toBeGreaterThan(8.5);
    expect(sd).toBeLessThan(11.5);
    expect(ksNormal(z, 0, WALK.sdPerRootLog)).toBeLessThan(0.1);
  });

  it('the normal CDF is accurate', () => {
    expect(normalCdf(0)).toBeCloseTo(0.5, 7);
    expect(normalCdf(1.959964)).toBeCloseTo(0.975, 6);
    expect(normalCdf(-1)).toBeCloseTo(0.158655, 6);
  });
});

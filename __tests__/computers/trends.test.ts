import { describe, expect, it } from 'vitest';
import { CHIPS, FREQUENCY_MHZ, POWER_WATTS } from '@/lib/computers/chip-data';
import { DEAN_2009, formatNs, humanScale } from '@/lib/computers/hierarchy';
import { amdahl, amdahlLimit, dennardScaling, fitExponential, fitValue } from '@/lib/computers/trends';

describe('exponential fits', () => {
  it('recovers an exact doubling time', () => {
    const pts = [1970, 1972, 1974, 1980].map((y) => [y, 1000 * 2 ** ((y - 1970) / 2)] as const);
    const f = fitExponential(pts)!;
    expect(f.doublingYears).toBeCloseTo(2, 10);
    expect(f.r2).toBeCloseTo(1, 10);
    expect(fitValue(f, 1976)).toBeCloseTo(8000, 6);
  });
  it('ignores bad points and needs two years', () => {
    expect(fitExponential([[1970, 5]])).toBeNull();
    expect(
      fitExponential([
        [1970, 5],
        [1970, 7],
      ]),
    ).toBeNull();
    expect(
      fitExponential([
        [1970, 1],
        [1971, 2],
        [1972, 0],
        [1973, Number.NaN],
      ])!.n,
    ).toBe(2);
  });
  it('CPU transistor counts double roughly every two years', () => {
    const f = fitExponential(CHIPS.filter((c) => c.kind === 'cpu').map((c) => [c.year, c.transistors] as const))!;
    expect(f.doublingYears).toBeGreaterThan(1.7);
    expect(f.doublingYears).toBeLessThan(2.4);
    expect(f.r2).toBeGreaterThan(0.95);
  });
  it('clock speeds rose quickly until about 2004 and then flattened', () => {
    const before = fitExponential(FREQUENCY_MHZ.filter(([y]) => y >= 1985 && y < 2004))!;
    const after = fitExponential(FREQUENCY_MHZ.filter(([y]) => y >= 2006))!;
    expect(before.doublingYears).toBeGreaterThan(1);
    expect(before.doublingYears).toBeLessThan(4);
    expect(Math.abs(after.slope)).toBeLessThan(0.05);
    expect(Math.max(...FREQUENCY_MHZ.map(([, f]) => f))).toBeLessThan(5000);
  });
  it('the data are well formed', () => {
    expect(CHIPS.every((c) => c.year >= 1971 && c.year <= 2026 && c.transistors > 1000)).toBe(true);
    expect(FREQUENCY_MHZ).toHaveLength(101);
    expect(POWER_WATTS).toHaveLength(101);
  });
});

describe('Amdahl and Dennard', () => {
  it('Amdahl speedups', () => {
    expect(amdahl(0.5, 2)).toBeCloseTo(4 / 3);
    expect(amdahl(0.95, 1e9)).toBeCloseTo(20, 5);
    expect(amdahl(1, 8)).toBe(8);
    expect(amdahl(0, 8)).toBe(1);
    expect(amdahlLimit(0.9)).toBeCloseTo(10);
    expect(amdahlLimit(1)).toBe(Infinity);
  });
  it('constant-field scaling keeps power density fixed; fixed voltage does not', () => {
    const d = dennardScaling(2, true);
    expect(d.density).toBe(4);
    expect(d.frequency).toBe(2);
    expect(d.powerPerTransistor).toBeCloseTo(0.25);
    expect(d.powerDensity).toBeCloseTo(1);
    expect(dennardScaling(2, false).powerDensity).toBeCloseTo(4);
    expect(dennardScaling(0.5, true).density).toBe(1);
  });
});

describe('latency ladder', () => {
  it('is in increasing order and formats', () => {
    for (let i = 1; i < DEAN_2009.length; i++) expect(DEAN_2009[i].ns).toBeGreaterThanOrEqual(DEAN_2009[i - 1].ns);
    expect(formatNs(0.5)).toBe('0.5 ns');
    expect(formatNs(250_000)).toBe('250 µs');
    expect(formatNs(150_000_000)).toBe('150 ms');
    expect(humanScale(100)).toBe(200);
  });
});

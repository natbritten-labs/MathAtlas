import { describe, expect, it } from 'vitest';
import { STOCK_FUND_PRICES } from '@/lib/finance/data/stock-fund-daily';
import { AIRWAY_DIAMETERS, AIRWAY_LENGTHS, airwaySection } from '@/lib/fractals/data/airways';
import { ATTRACTORS_2D, ATTRACTORS_3D } from '@/lib/fractals/attractors';
import { fitLine } from '@/lib/fractals/dimension';
import { fieldOf, kaplanYorke, lyapunovSpectrum, planeExponents, trajectory } from '@/lib/fractals/flows';
import { largestMove, logReturns, meanAndSpread, normalLike, runningSum, shuffled, sizeMemory } from '@/lib/fractals/prices';
import { randomDiscs } from '@/lib/fractals/random';
import { boxCounts } from '@/components/Fractals/World/NarrowRange';

describe('a false fractal', () => {
  const slope = (part: { size: number; count: number }[]) => fitLine(part.map((p) => Math.log(p.size)), part.map((p) => Math.log(p.count)))!;
  it.each([1, 2, 3, 4, 5])('fits a line well over 0.9 powers of ten, and bends over all of them (discs %i)', (seed) => {
    const counts = boxCounts(randomDiscs(400, 0.08, seed));
    const narrow = slope(counts.slice(3, 7));
    expect(narrow.r2).toBeGreaterThan(0.998);
    expect(-narrow.slope).toBeGreaterThan(1.1);
    expect(-narrow.slope).toBeLessThan(1.4);
    expect(-slope(counts.slice(0, 2)).slope).toBeGreaterThan(1.75);
    expect(-slope(counts.slice(-2)).slope).toBeGreaterThan(1.9);
    expect(slope(counts).r2).toBeLessThan(narrow.r2);
  });
});

describe('the airways', () => {
  it('has a diameter and a length for each of 24 generations, never widening', () => {
    expect(AIRWAY_DIAMETERS).toHaveLength(24);
    expect(AIRWAY_LENGTHS).toHaveLength(24);
    for (let g = 1; g < 24; g++) expect(AIRWAY_DIAMETERS[g]).toBeLessThanOrEqual(AIRWAY_DIAMETERS[g - 1]);
  });

  it('bears out what the page says about the cube-root rule', () => {
    const factor = (g: number) => (AIRWAY_DIAMETERS[g] / AIRWAY_DIAMETERS[0]) ** (1 / g);
    const rule = 2 ** (-1 / 3);
    for (let g = 1; g <= 6; g++) expect(factor(g)).toBeLessThan(rule);
    expect(factor(15)).toBeCloseTo(rule, 1);
    expect(Math.abs(Math.log(AIRWAY_DIAMETERS[15] / (AIRWAY_DIAMETERS[0] * rule ** 15)))).toBeLessThan(0.2);
    expect(AIRWAY_DIAMETERS[23] / (AIRWAY_DIAMETERS[0] * rule ** 23)).toBeGreaterThan(4);
  });

  it('opens from about 2.5 square centimetres to more than a square metre', () => {
    expect(airwaySection(0)).toBeCloseTo(2.54, 1);
    expect(airwaySection(23)).toBeGreaterThan(10000);
  });
});

describe('the price charts', () => {
  const real = logReturns(STOCK_FUND_PRICES);
  it('keeps every move when it shuffles', () => {
    const mixed = shuffled(real, 1);
    expect([...mixed].sort((a, b) => a - b)).toEqual([...real].sort((a, b) => a - b));
    expect(mixed).not.toEqual(real);
    expect(runningSum(mixed).at(-1)).toBeCloseTo(runningSum(real).at(-1)!, 9);
  });

  it.each([1, 2, 3, 4])('finds storms and large moves in the real prices only (seed %i)', (seed) => {
    const [mixed, tosses] = [shuffled(real, seed), normalLike(real, seed + 100)];
    for (const lag of [1, 5, 20]) {
      expect(sizeMemory(real, lag)).toBeGreaterThan(0.2);
      expect(Math.abs(sizeMemory(mixed, lag))).toBeLessThan(0.08);
      expect(Math.abs(sizeMemory(tosses, lag))).toBeLessThan(0.08);
    }
    expect(largestMove(real)).toBeGreaterThan(10);
    expect(largestMove(mixed)).toBeCloseTo(largestMove(real), 9);
    expect(largestMove(tosses)).toBeLessThan(6);
    expect(meanAndSpread(tosses).spread / meanAndSpread(real).spread).toBeCloseTo(1, 1);
  });
});

describe('exponents quoted on the pages', () => {
  it('gives 0.42 and a sum of ln 0.3 for the Hénon map, and so a dimension of 1.26', () => {
    const henon = ATTRACTORS_2D.find((m) => m.name.includes('Hénon'))!;
    const [a, b] = planeExponents((x, y) => henon.iterate(x, y, henon.params), [0.1, 0.1], 200000)!;
    expect(a).toBeCloseTo(0.419, 2);
    expect(a + b).toBeCloseTo(Math.log(0.3), 3);
    expect(1 + a / Math.abs(b)).toBeCloseTo(1.26, 2);
  });

  it('gives 0.9056 for the Lorenz equations, with volumes shrinking at the exact rate', () => {
    const lorenz = ATTRACTORS_3D.find((s) => s.name.includes('Lorenz'))!;
    const spectrum = lyapunovSpectrum(fieldOf(lorenz, lorenz.params), lorenz.start, 4000)!;
    expect(spectrum[0]).toBeGreaterThan(0.88);
    expect(spectrum[0]).toBeLessThan(0.93);
    expect(spectrum[0] + spectrum[1] + spectrum[2]).toBeCloseTo(-(10 + 1 + 8 / 3), 2);
    expect(kaplanYorke(spectrum)).toBeCloseTo(2.06, 1);
    // Each further digit of the start buys ln 10 / 0.9056, about 2.5 units of time.
    expect(Math.LN10 / 0.9056).toBeCloseTo(2.54, 2);
  });

  it('samples a trajectory from after the settling time', () => {
    const lorenz = ATTRACTORS_3D.find((s) => s.name.includes('Lorenz'))!;
    const path = trajectory(fieldOf(lorenz, lorenz.params), lorenz.start, 0.01, 500, 1000);
    const longer = trajectory(fieldOf(lorenz, lorenz.params), lorenz.start, 0.01, 1500);
    expect(path).toHaveLength(3 * 500);
    expect([...path]).toEqual([...longer.slice(3 * 1000)]);
  });
});

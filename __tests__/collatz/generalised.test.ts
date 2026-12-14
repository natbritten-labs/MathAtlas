import { describe, expect, it } from 'vitest';
import {
  CAPPED,
  ESCAPED,
  advanceCensus,
  canonicalCycle,
  censusRunning,
  measuredDrift,
  qnPlusC,
  runCensus,
  runOrbit,
  startCensus,
  stepBig,
  stepNumber,
  validateMap,
} from '@/lib/collatz/generalised';

const B = (n: number) => BigInt(n);
const list = (xs: readonly bigint[]) => xs.map(Number);

describe('generalised Collatz maps', () => {
  it('builds 3n + 1, its shortcut, 5n + 1 and 3n − 1', () => {
    const c = qnPlusC(3, 1, false);
    expect(validateMap(c)).toBeNull();
    expect(c.label).toBe('3n + 1');
    expect(stepBig(c, B(7))).toBe(B(22));
    expect(stepBig(qnPlusC(3, 1), B(7))).toBe(B(11));
    expect(stepNumber(qnPlusC(5, 1, false), 13)).toBe(66);
    expect(qnPlusC(3, -1, false).label).toBe('3n − 1');
    expect(stepBig(qnPlusC(3, -1, false), B(5))).toBe(B(14));
    // Negative numbers: −5 is odd, 3(−5) + 1 = −14.
    expect(stepBig(c, B(-5))).toBe(B(-14));
    expect(stepBig(c, B(-14))).toBe(B(-7));
  });

  it('rejects maps that do not give whole numbers', () => {
    expect(validateMap({ d: 2, branches: [{ a: 1, b: 0 }, { a: 3, b: 0 }], label: '' })).toMatch(/whole numbers/);
    expect(validateMap({ d: 3, branches: [{ a: 1, b: 0 }], label: '' })).toMatch(/one rule/);
    expect(validateMap({ d: 1, branches: [{ a: 1, b: 0 }], label: '' })).toMatch(/modulus/);
  });

  it('finds the 5n + 1 cycles through 1, 13 and 17', () => {
    const m = qnPlusC(5, 1, false);
    const a = runOrbit(m, B(13));
    expect(a.outcome).toBe('cycle');
    expect(list(a.cycle!.values)).toEqual([13, 66, 33, 166, 83, 416, 208, 104, 52, 26]);
    const b = runOrbit(m, B(17));
    expect(list(b.cycle!.values)).toEqual([17, 86, 43, 216, 108, 54, 27, 136, 68, 34]);
    expect(list(runOrbit(m, B(1)).cycle!.values)).toEqual([1, 6, 3, 16, 8, 4, 2]);
  });

  it('caps 5n + 1 orbits that keep growing, such as 7', () => {
    const o = runOrbit(qnPlusC(5, 1, false), B(7), { maxSteps: 50_000, maxBits: 300 });
    expect(o.outcome).toBe('escaped');
    expect(o.peak > B(2) ** B(299)).toBe(true);
    const capped = runOrbit(qnPlusC(5, 1, false), B(7), { maxSteps: 50, maxBits: 10_000 });
    expect(capped.outcome).toBe('capped');
    expect(capped.values.length).toBe(51);
  });

  it('finds the three cycles of 3n − 1, and the same cycles negated for 3n + 1 on negatives', () => {
    const m = qnPlusC(3, -1, false);
    const c = runCensus(m, 1, 1000);
    const cycles = c.cycles.map((cy) => list(cy.values));
    expect(cycles).toHaveLength(3);
    expect(cycles).toContainEqual([1, 2]);
    expect(cycles).toContainEqual([5, 14, 7, 20, 10]);
    const big = cycles.find((cy) => cy[0] === 17)!;
    expect(big).toHaveLength(18);
    expect(big.slice(0, 6)).toEqual([17, 50, 25, 74, 37, 110]);
    expect(c.escaped + c.capped).toBe(0);
    expect(c.counts.reduce((s, x) => s + x, 0)).toBe(1000);

    const neg = runCensus(qnPlusC(3, 1, false), -1000, -1);
    const negCycles = neg.cycles.map((cy) => cy.min).map(Number).sort((x, y) => x - y);
    expect(negCycles).toEqual([-272, -20, -2]);
    expect(neg.cycles.map((cy) => cy.values.length).sort((x, y) => x - y)).toEqual([2, 5, 18]);
  });

  it('classifies 5n + 1 starts into three cycles and escapes', () => {
    const c = runCensus(qnPlusC(5, 1, false), 1, 200, { maxSteps: 3000, maxValue: 1e12 });
    expect(c.cycles.map((cy) => Number(cy.min)).sort((x, y) => x - y)).toEqual([1, 13, 17]);
    expect(c.escaped).toBeGreaterThan(50);
    expect(c.outcome[7 - 1]).toBe(ESCAPED);
    // Every start has an outcome.
    expect(c.counts.reduce((s, x) => s + x, 0) + c.escaped + c.capped).toBe(200);
  });

  it('runs in chunks with the same result', () => {
    const m = qnPlusC(3, 1, false);
    const c = startCensus(m, 1, 5000);
    while (censusRunning(c)) advanceCensus(c, 333);
    expect(c.cycles).toHaveLength(1);
    expect(c.counts[0]).toBe(5000);
    // 27 takes 111 steps to reach 1 and first meets the cycle {1, 4, 2} at 4, two steps earlier.
    expect(c.steps[27 - 1]).toBe(109);
    expect(c.steps[8 - 1]).toBe(1);
  });

  it('marks orbits that run out of steps', () => {
    const c = runCensus(qnPlusC(5, 1, false), 7, 7, { maxSteps: 5, maxValue: 1e12 });
    expect(c.outcome[0]).toBe(CAPPED);
    expect(c.capped).toBe(1);
  });

  it('handles empty and reversed ranges, and huge coefficients stay exact', () => {
    expect(runCensus(qnPlusC(3, 1), 10, 1).to).toBe(10);
    const big = runCensus(qnPlusC(999, 1), 1, 50);
    expect(big.maxValue).toBeLessThanOrEqual(2 ** 45 / 1000);
    expect(big.counts.reduce((s, x) => s + x, 0) + big.escaped + big.capped).toBe(50);
  });

  it('measures the drift per odd step against ln(q/4)', () => {
    for (const q of [3, 5, 7]) {
      const { mean, samples } = measuredDrift(q, { starts: 300, steps: 40, seed: 7 });
      expect(samples).toBeGreaterThan(1000);
      expect(Math.abs(mean - Math.log(q / 4))).toBeLessThan(0.12);
    }
  });

  it('rotates cycles to their smallest element', () => {
    expect(list(canonicalCycle([B(4), B(2), B(1)]).values)).toEqual([1, 4, 2]);
  });
});

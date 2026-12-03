import { describe, expect, it } from 'vitest';
import { COST_FUNCTIONS, largestSolvable, largestSolvableIn, log2Factorial } from '@/lib/complexity/growth';

const cost = (id: string) => COST_FUNCTIONS.find((c) => c.id === id)!;
const B = Math.log2(1e9);

describe('growth', () => {
  it('log2 factorial matches exact values and Stirling joins smoothly', () => {
    expect(2 ** log2Factorial(12)).toBeCloseTo(479001600, -1);
    expect(2 ** log2Factorial(13)).toBeCloseTo(6227020800, -2);
    expect(log2Factorial(0)).toBe(0);
    expect(log2Factorial(257)).toBeCloseTo(log2Factorial(256) + Math.log2(257), 8);
  });

  it('reproduces the classic numbers for a billion steps', () => {
    expect(largestSolvable(cost('exp2').log2, B)).toBe(29);
    expect(largestSolvable(cost('n2').log2, B)).toBe(31622);
    expect(largestSolvable(cost('fact').log2, B)).toBe(12);
    expect(largestSolvable(cost('n').log2, B)).toBe(1e9);
    expect(largestSolvable(cost('n3').log2, B)).toBe(1000);
    // 1.307^77 ≈ 8.8e8 ≤ 1e9 < 1.307^78
    expect(largestSolvable(cost('ppsz').log2, B)).toBe(77);
    // n¹⁰ ≤ 1e9 ⇔ n ≤ 10^0.9 ≈ 7.94
    expect(largestSolvable(cost('n10').log2, B)).toBe(7);
  });

  it('handles n log₂ n by bisection', () => {
    const n = largestSolvable(cost('nlogn').log2, B);
    expect(n * Math.log2(n)).toBeLessThanOrEqual(1e9);
    expect((n + 1) * Math.log2(n + 1)).toBeGreaterThan(1e9);
    expect(n).toBeGreaterThan(3e7);
    expect(n).toBeLessThan(4e7);
  });

  it('is monotone in the budget for every cost function', () => {
    for (const c of COST_FUNCTIONS) {
      let prev = 0;
      for (let b = 0; b <= 120; b += 0.5) {
        const n = largestSolvable(c.log2, b);
        expect(n).toBeGreaterThanOrEqual(prev);
        prev = n;
      }
    }
  });

  it('returns 0 when nothing fits and never overflows on huge budgets', () => {
    expect(largestSolvable(cost('fact').log2, -1)).toBe(0);
    const huge = largestSolvable(cost('n').log2, 300);
    expect(Number.isFinite(huge)).toBe(true);
    expect(Math.log2(huge)).toBeCloseTo(300, 6);
  });

  it('shows the speed-up asymmetry: ×1000 multiplies n² by about 31.6 but adds about 10 to 2ⁿ', () => {
    const day = 86400;
    const n2a = largestSolvableIn(cost('n2'), day, 1e9);
    const n2b = largestSolvableIn(cost('n2'), day, 1e12);
    expect(n2b / n2a).toBeCloseTo(Math.sqrt(1000), 2);
    const e2a = largestSolvableIn(cost('exp2'), day, 1e9);
    const e2b = largestSolvableIn(cost('exp2'), day, 1e12);
    expect(e2b - e2a).toBeGreaterThanOrEqual(9);
    expect(e2b - e2a).toBeLessThanOrEqual(10);
  });
});

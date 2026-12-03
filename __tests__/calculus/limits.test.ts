import { describe, expect, it } from 'vitest';
import {
  autoRange,
  checkDelta,
  derivativeLimits,
  differenceQuotient,
  fillRemovable,
  largestDelta,
  oneSidedLimit,
  twoSidedLimit,
} from '@/lib/calculus/limits';

describe('one- and two-sided limits', () => {
  it('finds the limit at a removable hole and of sin x / x', () => {
    const hole = twoSidedLimit((x) => (x * x - 1) / (x - 1), 1);
    expect(hole.limit).toEqual({ kind: 'finite', value: 2 });
    const sinc = twoSidedLimit((x) => Math.sin(x) / x, 0);
    expect(sinc.limit).toEqual({ kind: 'finite', value: 1 });
  });

  it('separates the two sides of a jump', () => {
    const r = twoSidedLimit(Math.floor, 1);
    expect(r.left).toEqual({ kind: 'finite', value: 0 });
    expect(r.right).toEqual({ kind: 'finite', value: 1 });
    expect(r.limit).toBeNull();
  });

  it('recognises blow-ups, including slow ones', () => {
    expect(twoSidedLimit((x) => 1 / (x * x), 0).limit).toEqual({ kind: 'infinite', sign: 1 });
    const r = twoSidedLimit((x) => 1 / x, 0);
    expect(r.left).toEqual({ kind: 'infinite', sign: -1 });
    expect(r.right).toEqual({ kind: 'infinite', sign: 1 });
    expect(r.limit).toBeNull();
    expect(oneSidedLimit(Math.log, 0, 1)).toEqual({ kind: 'infinite', sign: -1 });
  });

  it('reports sin(1/x) as oscillating and √x from the left as undefined', () => {
    expect(oneSidedLimit((x) => Math.sin(1 / x), 0, 1).kind).toBe('oscillates');
    expect(oneSidedLimit((x) => Math.sin(1 / x), 0, -1).kind).toBe('oscillates');
    expect(oneSidedLimit(Math.sqrt, 0, -1).kind).toBe('undefined');
    expect(oneSidedLimit(Math.sqrt, 0, 1)).toEqual({ kind: 'finite', value: 0 });
  });
});

describe('derivatives as limits of difference quotients', () => {
  it('matches known derivatives', () => {
    expect(derivativeLimits((x) => x * x, 3).value).toBeCloseTo(6, 6);
    expect(derivativeLimits(Math.exp, 1).value).toBeCloseTo(Math.E, 5);
    expect(derivativeLimits(Math.sin, 0).value).toBeCloseTo(1, 6);
  });

  it('sees the corner of |x| and the wiggle of x sin(1/x)', () => {
    const corner = derivativeLimits(Math.abs, 0);
    expect(corner.left).toEqual({ kind: 'finite', value: -1 });
    expect(corner.right).toEqual({ kind: 'finite', value: 1 });
    expect(corner.value).toBeNull();
    const wiggle = derivativeLimits(fillRemovable((x) => x * Math.sin(1 / x)), 0);
    expect(wiggle.value).toBeNull();
    expect(wiggle.right.kind).toBe('oscillates');
  });

  it('finds f′(0) = 0 for x² sin(1/x), where the formula for f′ breaks down', () => {
    const f = fillRemovable((x) => x * x * Math.sin(1 / x));
    expect(f(0)).toBeCloseTo(0, 10);
    expect(derivativeLimits(f, 0).value).toBeCloseTo(0, 6);
  });

  it('has error proportional to h for the one-sided quotient', () => {
    // [(1 + h)² − 1]/h = 2 + h exactly
    expect(differenceQuotient((x) => x * x, 1, 0.1)).toBeCloseTo(2.1, 12);
    expect(differenceQuotient((x) => x * x, 1, -0.01)).toBeCloseTo(1.99, 12);
  });
});

describe('filling removable gaps', () => {
  it('fills holes with the limit and leaves poles alone', () => {
    expect(fillRemovable((x) => Math.sin(x) / x)(0)).toBe(1);
    expect(fillRemovable((x) => (x * x - 1) / (x - 1))(1)).toBe(2);
    expect(Math.abs(fillRemovable((x) => x * Math.sin(1 / x))(0))).toBe(0);
    expect(fillRemovable((x) => 1 / x)(0)).toBe(Infinity);
  });
});

describe('epsilon–delta', () => {
  it('gives δ = ε/2 for 2x + 1 at 1', () => {
    expect(largestDelta((x) => 2 * x + 1, 1, 3, 0.1).delta).toBeCloseTo(0.05, 8);
    expect(largestDelta((x) => 2 * x + 1, 1, 3, 0.01).delta).toBeCloseTo(0.005, 8);
  });

  it('gives δ = √(1 + ε) − 1 for x² at 1', () => {
    const r = largestDelta((x) => x * x, 1, 1, 0.5);
    expect(r.right).toBeCloseTo(Math.sqrt(1.5) - 1, 8);
    expect(r.left).toBeCloseTo(1 - Math.sqrt(0.5), 8);
    expect(r.delta).toBeCloseTo(Math.sqrt(1.5) - 1, 8);
  });

  it('caps δ at δ_max when ε is generous', () => {
    expect(largestDelta(Math.sin, 0, 0, 5, 2).delta).toBe(2);
  });

  it('finds no δ for a wrong limit or across a jump', () => {
    expect(largestDelta((x) => x * x, 1, 1.2, 0.1).delta).toBe(0);
    const step = (x: number) => (x < 0 ? 1 : 2);
    for (const L of [1, 1.5, 2]) expect(largestDelta(step, 0, L, 0.3).delta).toBe(0);
    expect(largestDelta(step, 0, 1.5, 0.6).delta).toBe(1);
  });

  it('ignores the value at a itself', () => {
    const holey = (x: number) => (x === 1 ? 100 : x + 1);
    expect(largestDelta(holey, 1, 2, 0.1).delta).toBeCloseTo(0.1, 8);
  });

  it('checks a proposed δ', () => {
    expect(checkDelta((x) => x * x, 1, 1, 0.5, 0.2).works).toBe(true);
    expect(checkDelta((x) => x * x, 1, 1, 0.5, 0.3).works).toBe(false);
  });
});

describe('autoRange', () => {
  it('is not flattened by a pole', () => {
    const [lo, hi] = autoRange((x) => 1 / x, -3, 3);
    expect(hi).toBeLessThan(40);
    expect(lo).toBeGreaterThan(-40);
  });
});

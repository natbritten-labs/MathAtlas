import { describe, it, expect } from 'vitest';
import {
  gcd,
  lcm,
  extendedEuclidean,
  euclideanSteps,
  divisors,
  properDivisors,
  isDivisible,
  hasseEdges,
} from '@/lib/number-theory/divisibility';

describe('gcd', () => {
  it('computes gcd of positive integers', () => {
    expect(gcd(12, 8)).toBe(4);
    expect(gcd(15, 10)).toBe(5);
    expect(gcd(7, 13)).toBe(1);
    expect(gcd(100, 75)).toBe(25);
  });

  it('handles zero', () => {
    expect(gcd(0, 5)).toBe(5);
    expect(gcd(5, 0)).toBe(5);
    expect(gcd(0, 0)).toBe(0);
  });

  it('handles negative inputs', () => {
    expect(gcd(-12, 8)).toBe(4);
    expect(gcd(12, -8)).toBe(4);
    expect(gcd(-12, -8)).toBe(4);
  });

  it('gcd(a, a) = a', () => {
    expect(gcd(7, 7)).toBe(7);
  });
});

describe('lcm', () => {
  it('computes lcm of positive integers', () => {
    expect(lcm(4, 6)).toBe(12);
    expect(lcm(3, 5)).toBe(15);
    expect(lcm(12, 18)).toBe(36);
  });

  it('returns 0 if either argument is 0', () => {
    expect(lcm(0, 5)).toBe(0);
    expect(lcm(5, 0)).toBe(0);
  });

  it('lcm(a, a) = a', () => {
    expect(lcm(7, 7)).toBe(7);
  });
});

describe('extendedEuclidean', () => {
  it('satisfies ax + by = gcd for (240, 46)', () => {
    const r = extendedEuclidean(240, 46);
    expect(r.gcd).toBe(2);
    expect(r.x * 240 + r.y * 46).toBe(2);
  });

  it('satisfies ax + by = gcd for (35, 15)', () => {
    const r = extendedEuclidean(35, 15);
    expect(r.gcd).toBe(5);
    expect(r.x * 35 + r.y * 15).toBe(5);
  });

  it('satisfies ax + by = gcd for (99, 78)', () => {
    const r = extendedEuclidean(99, 78);
    expect(r.gcd).toBe(3);
    expect(r.x * 99 + r.y * 78).toBe(3);
  });

  it('handles coprime inputs', () => {
    const r = extendedEuclidean(7, 13);
    expect(r.gcd).toBe(1);
    expect(r.x * 7 + r.y * 13).toBe(1);
  });

  it('handles zero inputs', () => {
    expect(extendedEuclidean(0, 0)).toEqual({ gcd: 0, x: 0, y: 0, steps: [] });
    expect(extendedEuclidean(5, 0).gcd).toBe(5);
    expect(extendedEuclidean(0, 5).gcd).toBe(5);
  });

  it('records steps during forward pass', () => {
    const r = extendedEuclidean(12, 8);
    expect(r.steps.length).toBeGreaterThan(0);
    expect(r.steps[0].a).toBe(12);
    expect(r.steps[0].b).toBe(8);
  });
});

describe('euclideanSteps', () => {
  it('returns correct steps for 12 and 8', () => {
    const steps = euclideanSteps(12, 8);
    expect(steps[0]).toEqual({ a: 12, b: 8, quotient: 1, remainder: 4 });
    expect(steps[1]).toEqual({ a: 8, b: 4, quotient: 2, remainder: 0 });
  });
});

describe('divisors', () => {
  it('returns divisors of 12 in ascending order', () => {
    expect(divisors(12)).toEqual([1, 2, 3, 4, 6, 12]);
  });

  it('returns [1] for n = 1', () => {
    expect(divisors(1)).toEqual([1]);
  });

  it('returns [] for n = 0', () => {
    expect(divisors(0)).toEqual([]);
  });

  it('returns [1, p] for prime p', () => {
    expect(divisors(13)).toEqual([1, 13]);
  });

  it('handles negative input', () => {
    expect(divisors(-12)).toEqual([1, 2, 3, 4, 6, 12]);
  });
});

describe('properDivisors', () => {
  it('excludes n itself', () => {
    expect(properDivisors(12)).toEqual([1, 2, 3, 4, 6]);
  });

  it('returns [] for 1', () => {
    expect(properDivisors(1)).toEqual([]);
  });
});

describe('isDivisible', () => {
  it('returns true when b divides a', () => {
    expect(isDivisible(12, 3)).toBe(true);
    expect(isDivisible(0, 5)).toBe(true);
  });

  it('returns false when b does not divide a', () => {
    expect(isDivisible(12, 5)).toBe(false);
  });

  it('returns false for division by zero', () => {
    expect(isDivisible(5, 0)).toBe(false);
  });
});

describe('hasseEdges', () => {
  it('computes edges for 12', () => {
    const edges = hasseEdges(12);
    // 1 -> 2, 1 -> 3, 2 -> 4, 2 -> 6, 3 -> 6, 4 -> 12, 6 -> 12
    expect(edges).toContainEqual({ from: 1, to: 2 });
    expect(edges).toContainEqual({ from: 1, to: 3 });
    expect(edges).toContainEqual({ from: 2, to: 4 });
    expect(edges).toContainEqual({ from: 2, to: 6 });
    expect(edges).toContainEqual({ from: 3, to: 6 });
    expect(edges).toContainEqual({ from: 4, to: 12 });
    expect(edges).toContainEqual({ from: 6, to: 12 });
    // Should NOT have 1 -> 4 (intermediate: 2)
    expect(edges).not.toContainEqual({ from: 1, to: 4 });
  });
});

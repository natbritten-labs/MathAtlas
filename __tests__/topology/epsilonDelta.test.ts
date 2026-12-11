import { describe, expect, it } from 'vitest';
import { arcPreimage, bestDelta, findFunction, inverseStretch, violations } from '@/lib/topology/epsilonDelta';

describe('ε–δ search', () => {
  it('finds δ = √(1 + ε) − 1 for x² at 1', () => {
    for (const eps of [0.5, 0.1, 0.01]) {
      const { delta } = bestDelta(findFunction('square'), 1, eps);
      expect(delta).toBeCloseTo(Math.sqrt(1 + eps) - 1, 6);
    }
  });

  it('finds δ = ε for |x| at 0 and δ = ε² for √|x| at 0', () => {
    expect(bestDelta(findFunction('abs'), 0, 0.3).delta).toBeCloseTo(0.3, 6);
    expect(bestDelta(findFunction('root'), 0, 0.3).delta).toBeCloseTo(0.09, 6);
  });

  it('finds no δ at a jump when ε is smaller than the jump', () => {
    const r = bestDelta(findFunction('jump'), 0, 0.5);
    expect(r.delta).toBe(0);
  });

  it('finds no δ for sin(1/x) at 0 but one for x sin(1/x)', () => {
    expect(bestDelta(findFunction('sin-inv'), 0, 0.5).delta).toBe(0);
    const r = bestDelta(findFunction('x-sin-inv'), 0, 0.05);
    // |x sin(1/x)| ≤ |x|, so δ = ε always works, and the first failure comes a little later.
    expect(r.delta).toBeGreaterThanOrEqual(0.05 - 1e-9);
    expect(r.delta).toBeLessThan(0.1);
  });

  it('lists the failures of a δ that is too big', () => {
    expect(violations(findFunction('square'), 1, 0.1, 0.5).length).toBeGreaterThan(0);
    expect(violations(findFunction('square'), 1, 0.1, 0.04).length).toBe(0);
  });
});

describe('[0, 1) onto the circle', () => {
  it('has an inverse that tears at the seam and nowhere else', () => {
    expect(inverseStretch('half-open', 0, 0.01)!).toBeGreaterThan(0.99);
    expect(inverseStretch('half-open', 0.3, 0.01)!).toBeLessThan(0.002);
    expect(inverseStretch('open', 0, 0.01)).toBeNull();
    expect(inverseStretch('open', 0.001, 0.001)!).toBeLessThan(0.001);
  });

  it('pulls a small arc around the seam back to two pieces', () => {
    expect(arcPreimage(0, 0.2).length).toBe(2);
    expect(arcPreimage(0.5, 0.2).length).toBe(1);
  });
});

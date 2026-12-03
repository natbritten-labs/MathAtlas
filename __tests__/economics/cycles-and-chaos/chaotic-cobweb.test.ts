import { describe, expect, it } from 'vitest';
import {
  COBWEB_DEFAULTS,
  attractor,
  bifurcation,
  clearingPrice,
  detectPeriod,
  lyapunov,
  mapSlope,
  nextExpectation,
  simulateMarket,
  steadyPrice,
  supply,
} from '@/lib/economics/cycles-and-chaos/chaotic-cobweb';

const at = (lambda: number) => ({ ...COBWEB_DEFAULTS, lambda });

describe('the chaotic cobweb', () => {
  it('clears the market on the demand curve', () => {
    // at the pivot price 3 supply is 1 for any λ, so p = (2.05 − 1)/0.25 = 4.2
    expect(supply(3, at(7))).toBe(1);
    expect(clearingPrice(3, at(7))).toBeCloseTo(4.2, 12);
    // expectations move a fifth of the way: 0.8·3 + 0.2·4.2
    expect(nextExpectation(3, at(7))).toBeCloseTo(3.24, 12);
    const [year] = simulateMarket(at(7), 1, 3.4);
    expect(COBWEB_DEFAULTS.a - COBWEB_DEFAULTS.b * year.price).toBeCloseTo(year.quantity, 12);
  });

  it('finds the steady price where expectations come true', () => {
    for (const lambda of [0.5, 3, 12]) {
      const p = steadyPrice(at(lambda));
      expect(clearingPrice(p, at(lambda))).toBeCloseTo(p, 9);
    }
  });

  it('loses stability by a flip: the map slope passes −1 between λ = 2.2 and 2.6', () => {
    expect(mapSlope(steadyPrice(at(2.2)), at(2.2))).toBeGreaterThan(-1);
    expect(mapSlope(steadyPrice(at(2.6)), at(2.6))).toBeLessThan(-1);
  });

  it('doubles its period on the way to chaos', () => {
    expect(detectPeriod(attractor(at(1.5)))).toBe(1);
    expect(detectPeriod(attractor(at(3)))).toBe(2);
    expect(detectPeriod(attractor(at(4.6)))).toBe(4);
    expect(detectPeriod(attractor(at(8.4)))).toBe(3);
    expect(detectPeriod(attractor(at(12)))).toBe(0);
  });

  it('has a negative Lyapunov exponent on cycles and a positive one in chaos', () => {
    expect(lyapunov(at(1.5))).toBeLessThan(0);
    expect(lyapunov(at(3))).toBeLessThan(0);
    expect(lyapunov(at(12))).toBeGreaterThan(0.2);
  });

  it('separates two nearly identical markets only when chaotic', () => {
    const gap = (lambda: number) => {
      const a = simulateMarket(at(lambda), 120, 3.3);
      const b = simulateMarket(at(lambda), 120, 3.3 + 1e-8);
      return Math.abs(a[119].price - b[119].price);
    };
    expect(gap(12)).toBeGreaterThan(0.05);
    expect(gap(3)).toBeLessThan(1e-9);
  });

  it('detects periods in a hand-made sequence', () => {
    expect(detectPeriod([1, 2, 1, 2, 1, 2, 1, 2])).toBe(2);
    expect(detectPeriod([5, 5, 5, 5])).toBe(1);
  });

  it('tabulates the bifurcation diagram', () => {
    const d = bifurcation(30, [0.5, 15], COBWEB_DEFAULTS, 50);
    expect(d.expected.length).toBe(30 * 50);
    expect(d.lambdas[0]).toBe(0.5);
    expect(d.lambdas[29]).toBe(15);
    // prices stay between (2.05 − 2)/0.25 = 0.2 and 2.05/0.25 = 8.2, and expectations average them
    expect(d.range[0]).toBeGreaterThan(0.2);
    expect(d.range[1]).toBeLessThan(8.2);
    // at λ = 0.5 the market rests at its steady price
    for (let k = 0; k < 50; k++) expect(d.expected[k]).toBeCloseTo(steadyPrice(at(0.5)), 6);
  });
});

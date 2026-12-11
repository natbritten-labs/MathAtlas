import { describe, expect, it } from 'vitest';
import { METRICS, innerRadius, metricById, padicBall, padicDistance, searchViolation, valuation } from '@/lib/topology/metrics';

describe('metrics in the plane', () => {
  it('finds no triangle inequality violation for the true metrics', () => {
    for (const m of METRICS.filter((x) => x.id !== 'squared' && x.id !== 'lp')) expect(searchViolation(m, 2).excess).toBeLessThanOrEqual(1e-12);
    expect(searchViolation(metricById('lp'), 3).excess).toBeLessThanOrEqual(1e-12);
  });

  it('finds violations for squared distance and for ℓᵖ with p < 1', () => {
    expect(searchViolation(metricById('squared'), 2).excess).toBeGreaterThan(0.5);
    const lp = searchViolation(metricById('lp'), 0.5);
    expect(lp.ratio).toBeGreaterThan(1.9);
    // The extreme ratio for ℓᵖ, p < 1, is 2^(1/p − 1).
    expect(lp.ratio).toBeLessThanOrEqual(2 ** (1 / 0.5 - 1) + 1e-9);
  });

  it('nests Euclidean and maximum balls with the constants 1/√2 and 1', () => {
    const e = metricById('euclidean');
    const mx = metricById('max');
    expect(innerRadius(e, mx, 2, [0.3, 0.2], 1)).toBeCloseTo(1 / Math.SQRT2, 3);
    expect(innerRadius(mx, e, 2, [0.3, 0.2], 1)).toBeCloseTo(1, 3);
  });

  it('fits no Euclidean ball inside a small discrete, British Rail or SNCF ball away from the hub', () => {
    const e = metricById('euclidean');
    for (const id of ['discrete', 'british-rail', 'sncf'] as const) expect(innerRadius(metricById(id), e, 2, [0.6, 0.4], 0.3)).toBe(0);
    // At the hub itself British Rail balls are round.
    expect(innerRadius(metricById('british-rail'), e, 2, [0, 0], 0.3)).toBeCloseTo(0.3, 6);
    // Every British Rail ball contains a Euclidean... the other way, a point: the discrete ball of radius 1/2.
    expect(innerRadius(e, metricById('discrete'), 2, [0.6, 0.4], 0.3)).toBe(1);
  });
});

describe('p-adic distance', () => {
  it('measures divisibility by p', () => {
    expect(valuation(48, 2)).toBe(4);
    expect(padicDistance(3, 51, 2)).toBe(1 / 16);
    expect(padicDistance(1, 2, 3)).toBe(1);
  });

  it('makes balls residue classes, with every point a centre', () => {
    const ball = padicBall(5, 1 / 4, 2, 64);
    expect(ball.every((n) => (n - 5) % 8 === 0)).toBe(true);
    expect(padicBall(13, 1 / 4, 2, 64)).toEqual(ball);
  });
});

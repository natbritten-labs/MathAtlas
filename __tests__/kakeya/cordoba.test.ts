import { describe, expect, it } from 'vitest';
import { unionArea } from '@/lib/kakeya/geometry';
import {
  MAX_TUBES,
  clampTubes,
  compressionDepth,
  crossingArea,
  evenDirections,
  logRate,
  overlapSums,
  stripCrossing,
  tubeFamily,
} from '@/lib/kakeya/cordoba';

describe('two crossing tubes', () => {
  it('meet in δ²/sin θ when the crossing fits inside both tubes', () => {
    for (const theta of [0.2, 0.5, 1, Math.PI / 2, 2.5]) {
      expect(crossingArea(theta, 0.01)).toBeCloseTo(stripCrossing(theta, 0.01), 12);
    }
  });

  it('meet in at most δ·length when nearly parallel', () => {
    expect(crossingArea(0, 0.05)).toBeCloseTo(0.05, 12);
    expect(crossingArea(1e-4, 0.05)).toBeLessThanOrEqual(0.05 + 1e-12);
    expect(stripCrossing(0, 0.05)).toBe(Infinity);
  });
});

describe('families of tubes', () => {
  it('uses N evenly spaced directions and clamps N', () => {
    expect(evenDirections(4).map((a) => a / Math.PI)).toEqual([0.125, 0.375, 0.625, 0.875]);
    expect(clampTubes(1e6)).toBe(MAX_TUBES);
    expect(clampTubes(0)).toBe(2);
    expect(clampTubes(Number.NaN)).toBe(8);
    expect(compressionDepth(128)).toBe(6);
  });

  it('gives every arrangement N tubes of width 1/N and length 1', () => {
    for (const kind of ['random', 'bush', 'compressed'] as const) {
      const f = tubeFamily(kind, 16);
      expect(f.tubes).toHaveLength(16);
      expect(f.delta).toBeCloseTo(1 / 16, 12);
      for (const [p, q] of f.axes) expect(Math.hypot(q[0] - p[0], q[1] - p[1])).toBeCloseTo(1, 12);
      // Each axis points in its assigned direction, up to reversal.
      f.axes.forEach(([p, q], i) => {
        const a = f.directions[i];
        expect(Math.abs(Math.cos(a) * (q[1] - p[1]) - Math.sin(a) * (q[0] - p[0]))).toBeLessThan(1e-9);
      });
    }
  });

  it('has a union at least the Cauchy–Schwarz bound, and the compressed family beats the random one', () => {
    for (const n of [8, 16, 32]) {
      const unions: Record<string, number> = {};
      for (const kind of ['random', 'bush', 'compressed'] as const) {
        const f = tubeFamily(kind, n);
        const o = overlapSums(f.tubes, f.directions, f.delta);
        const u = unionArea(f.tubes);
        unions[kind] = u;
        expect(u).toBeGreaterThanOrEqual(o.bound - 1e-12);
        // The angle estimate bounds every overlap, so its bound holds for every arrangement too.
        expect(o.bound).toBeGreaterThanOrEqual(o.anyPlacement - 1e-12);
        expect(u).toBeLessThanOrEqual(o.total + 1e-12);
        expect(o.total).toBeCloseTo(n * f.delta, 9);
      }
      expect(unions.compressed).toBeLessThan(unions.random);
    }
  });

  it('keeps the off-diagonal overlaps within the angle estimate', () => {
    for (const kind of ['random', 'bush', 'compressed'] as const) {
      const f = tubeFamily(kind, 32);
      const o = overlapSums(f.tubes, f.directions, f.delta);
      expect(o.pairSum - o.total).toBeLessThanOrEqual(o.angleEstimate + 1e-12);
    }
  });

  it('gives a bound for any placement that decays like 1/log(1/δ)', () => {
    const ratios = [16, 64, 128].map((n) => {
      const f = tubeFamily('bush', n);
      return overlapSums(f.tubes, f.directions, f.delta).anyPlacement / logRate(1 / n);
    });
    // The ratio stays within a fixed range rather than drifting like a power of δ.
    for (const r of ratios) {
      expect(r).toBeGreaterThan(0.3);
      expect(r).toBeLessThan(3);
    }
  });

  it('handles an empty family and bad δ', () => {
    const o = overlapSums([]);
    expect(o.bound).toBe(0);
    expect(Number.isNaN(o.angleEstimate)).toBe(true);
    expect(Number.isNaN(o.anyPlacement)).toBe(true);
    expect(Number.isNaN(logRate(0))).toBe(true);
    expect(Number.isNaN(logRate(1))).toBe(true);
    expect(logRate(Math.exp(-2))).toBeCloseTo(0.5, 12);
  });
});

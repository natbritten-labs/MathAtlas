import { describe, expect, it } from 'vitest';
import { polygonArea, tubePolygon, unionArea } from '@/lib/kakeya/geometry';
import {
  MAX_TUBE_DEPTH,
  cordobaBound,
  cordobaRate,
  directionNorm,
  downsampleMax,
  fanDirections,
  makeRaster,
  maximalAt,
  maximalTube,
  MaximalJob,
  multiplicityStats,
  overlapL2Squared,
  OverlapJob,
  pixelSet,
  planarFamily,
  rasterize,
  sampleAngles,
  testSetPolygons,
} from '@/lib/kakeya/maximal';

describe('tube families', () => {
  it('uses 2^k directions in the fan, at least δ apart', () => {
    for (const k of [2, 5, 9]) {
      const a = fanDirections(k);
      expect(a.length).toBe(2 ** k);
      for (const t of a) {
        expect(t).toBeGreaterThan(Math.PI / 4);
        expect(t).toBeLessThan((3 * Math.PI) / 4);
      }
      for (let i = 1; i < a.length; i++) expect(a[i] - a[i - 1]).toBeGreaterThanOrEqual(1 / a.length - 1e-12);
    }
  });

  it('clamps the depth', () => {
    expect(fanDirections(-3).length).toBe(4);
    expect(fanDirections(40).length).toBe(2 ** MAX_TUBE_DEPTH);
    expect(fanDirections(Number.NaN).length).toBe(4);
  });

  it('builds unit tubes of width δ = 1/N in each arrangement', () => {
    for (const kind of ['random', 'bush', 'perron'] as const) {
      const f = planarFamily(kind, 4);
      expect(f.tubes.length).toBe(16);
      expect(f.delta).toBeCloseTo(1 / 16, 14);
      for (const t of f.tubes) expect(Math.hypot(t.b[0] - t.a[0], t.b[1] - t.a[1])).toBeCloseTo(1, 12);
      for (const p of f.polygons) expect(polygonArea(p)).toBeCloseTo(1 / 16, 12);
    }
    const bush = planarFamily('bush', 3);
    for (const t of bush.tubes) {
      expect((t.a[0] + t.b[0]) / 2).toBeCloseTo(1, 12);
      expect((t.a[1] + t.b[1]) / 2).toBeCloseTo(0.5, 12);
    }
  });

  it('packs the Perron family into less area than the random one', () => {
    const p = unionArea(planarFamily('perron', 7).polygons);
    const r = unionArea(planarFamily('random', 7).polygons);
    expect(p).toBeLessThan(0.75 * r);
  });
});

describe('rasters', () => {
  it('measures a square and its multiplicity', () => {
    const sq = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ] as const;
    const r = rasterize([sq, sq], 0.01);
    const s = multiplicityStats(r);
    expect(s.unionArea).toBeCloseTo(1, 1);
    expect(s.maxMultiplicity).toBe(2);
    expect(s.l2Squared).toBeCloseTo(4, 1);
    expect(s.histogram[2]).toBe(s.covered);
  });

  it('handles an empty family and caps the pixel count', () => {
    const s = multiplicityStats(rasterize([], 0.01));
    expect(s.covered).toBe(0);
    expect(s.maxMultiplicity).toBe(0);
    const big = makeRaster([0, 100, 0, 100], 1e-4);
    expect(big.nx * big.ny).toBeLessThanOrEqual(4_100_000);
  });

  it('keeps thin tubes visible when downsampling', () => {
    const r = rasterize([tubePolygon([0.5, 0], [0.5, 1], 0.004)], 0.001);
    const d = downsampleMax(r, 50, 50);
    expect(Math.max(...d.values)).toBe(1);
  });

  it('agrees with the exact L² overlap to within a few per cent', () => {
    const f = planarFamily('bush', 5);
    const exact = overlapL2Squared(f.polygons);
    const raster = multiplicityStats(rasterize(f.polygons, f.delta / 6)).l2Squared;
    expect(Math.abs(raster - exact) / exact).toBeLessThan(0.05);
  });
});

describe('the L² overlap', () => {
  it('is |T| for one tube and adds 2δ² for a perpendicular crossing', () => {
    const d = 0.1;
    const t1 = tubePolygon([0, -0.5], [0, 0.5], d);
    const t2 = tubePolygon([-0.5, 0], [0.5, 0], d);
    expect(overlapL2Squared([t1])).toBeCloseTo(d, 12);
    expect(overlapL2Squared([t1, t2])).toBeCloseTo(2 * d + 2 * d * d, 12);
    expect(overlapL2Squared([])).toBe(0);
  });

  it('never exceeds Córdoba’s bound, and the bush comes close to it', () => {
    for (const k of [3, 5, 6]) {
      const angles = fanDirections(k);
      const bound = cordobaBound(angles, 2 ** -k);
      const values = (['random', 'bush', 'perron'] as const).map((kind) => overlapL2Squared(planarFamily(kind, k).polygons));
      for (const v of values) expect(v).toBeLessThanOrEqual(bound * (1 + 1e-9));
      expect(values[1]).toBeGreaterThan(0.7 * bound);
      expect(values[1]).toBeGreaterThan(values[0]);
    }
  });

  it('grows like log(1/δ) for the bush', () => {
    const v = [4, 6, 8].map((k) => overlapL2Squared(planarFamily('bush', k).polygons));
    // Each doubling of the depth adds about the same amount: logarithmic, not a power.
    expect(v[1] - v[0]).toBeGreaterThan(0.3);
    expect(Math.abs(v[2] - v[1] - (v[1] - v[0]))).toBeLessThan(0.3 * (v[1] - v[0]) + 0.1);
  });

  it('computes the same value in chunks', () => {
    const polys = planarFamily('random', 6).polygons;
    const job = new OverlapJob(polys);
    let guard = 0;
    while (job.step(0) && guard++ < 1e6);
    expect(job.done).toBe(true);
    expect(job.progress).toBe(1);
    expect(job.value).toBeCloseTo(overlapL2Squared(polys), 12);
  });
});

describe('the maximal function', () => {
  it('is about 1 in every direction for the disc of diameter 1', () => {
    const delta = 1 / 32;
    const set = pixelSet(testSetPolygons('disc', 5), delta / 4);
    expect(set.area).toBeCloseTo(Math.PI / 4, 2);
    for (const t of sampleAngles(12)) expect(maximalAt(set, t, delta)).toBeGreaterThan(0.9);
  });

  it('sees a vertical bundle only near the vertical', () => {
    const delta = 1 / 32;
    const set = pixelSet(testSetPolygons('bundle', 5), delta / 4);
    expect(maximalAt(set, Math.PI / 2, delta)).toBeGreaterThan(0.85);
    expect(maximalAt(set, 0, delta)).toBeLessThan(0.4);
  });

  it('is near 1 in every direction for the two Perron families, whose area is far below the disc’s', () => {
    const delta = 1 / 64;
    const set = pixelSet(testSetPolygons('perron', 6), delta / 4);
    expect(set.area).toBeLessThan(0.8 * (Math.PI / 4));
    const values = sampleAngles(24).map((t) => maximalAt(set, t, delta));
    expect(Math.min(...values)).toBeGreaterThan(0.6);
    expect(directionNorm(values) / Math.sqrt(set.area)).toBeGreaterThan(1.1);
  });

  it('is 0 for the empty set and never exceeds 1', () => {
    const empty = pixelSet([], 0.01);
    expect(maximalAt(empty, 1, 0.05)).toBe(0);
    expect(maximalAt(pixelSet(testSetPolygons('blobs', 4), 1 / 64), 0.3, 1 / 16)).toBeLessThanOrEqual(1);
  });

  it('locates the best tube on the bundle, and runs in chunks', () => {
    const delta = 1 / 32;
    const set = pixelSet(testSetPolygons('bundle', 5), delta / 4);
    const best = maximalTube(set, Math.PI / 2, delta);
    expect(best.centre).not.toBeNull();
    const [cx, cy] = best.centre as [number, number];
    expect(Math.abs(cx - 1)).toBeLessThan(0.3);
    expect(Math.abs(cy - 0.5)).toBeLessThan(0.1);
    expect(maximalTube(pixelSet([], 0.01), 0, 0.1).centre).toBeNull();
    const job = new MaximalJob(set, delta, 12);
    let guard = 0;
    while (job.step(0) && guard++ < 100);
    expect(job.done).toBe(true);
    expect(job.values.length).toBe(12);
  });

  it('norms and rates', () => {
    expect(directionNorm([1, 1, 1])).toBeCloseTo(1, 14);
    expect(directionNorm([3, 4], 2)).toBeCloseTo(Math.sqrt(12.5), 14);
    expect(directionNorm([])).toBeNaN();
    expect(cordobaRate(Math.exp(-4))).toBeCloseTo(2, 12);
    expect(cordobaRate(1)).toBeNaN();
  });
});

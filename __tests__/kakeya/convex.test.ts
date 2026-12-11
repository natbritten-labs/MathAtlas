import { describe, expect, it } from 'vitest';
import { type Point, polygonArea, longestChord } from '@/lib/kakeya/geometry';
import { PAL_AREA, palTriangle } from '@/lib/kakeya/needle';
import {
  ConvexSearch,
  REULEAUX_AREA,
  centroid,
  chordProfile,
  fitArea,
  minLongestChord,
  minWidth,
  randomConvex,
  regularPolygon,
  reuleauxPolygon,
  scaledToFit,
  seeded,
  shapeCatalogue,
} from '@/lib/kakeya/convex';

const square: Point[] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];

describe('least width and longest chords', () => {
  it('measures the unit square and Pál’s triangle exactly', () => {
    expect(minWidth(square).width).toBeCloseTo(1, 12);
    expect(minWidth(palTriangle()).width).toBeCloseTo(1, 12);
    expect(polygonArea(palTriangle())).toBeCloseTo(PAL_AREA, 12);
    expect(fitArea(palTriangle())).toBeCloseTo(PAL_AREA, 12);
  });

  it('finds that the shortest longest chord equals the least width on random convex polygons', () => {
    const rand = seeded(11);
    for (let i = 0; i < 25; i++) {
      const p = randomConvex(rand, 3 + (i % 9));
      expect(minLongestChord(p).chord).toBeCloseTo(minWidth(p).width, 6);
    }
  });

  it('scales a shape to have a unit chord in every direction and no more', () => {
    const p = scaledToFit(regularPolygon(7, 3))!;
    expect(minWidth(p).width).toBeCloseTo(1, 10);
    const profile = chordProfile(p, 720);
    expect(Math.min(...profile.map((d) => d.chord))).toBeGreaterThan(1 - 1e-4);
    // The polygon keeps its centroid when scaled.
    const c = centroid(p);
    expect(Math.hypot(c[0], c[1])).toBeLessThan(1e-9);
  });

  it('gives the chord profile of a square: 1 along the sides, √2 along the diagonal', () => {
    const profile = chordProfile(square, 8);
    expect(profile[0].chord).toBeCloseTo(1, 12);
    expect(profile[2].chord).toBeCloseTo(Math.SQRT2, 12);
    expect(longestChord(square, Math.PI / 2)).toBeCloseTo(1, 12);
  });

  it('handles degenerate input', () => {
    expect(minWidth([]).width).toBe(0);
    expect(minWidth([[0, 0]]).width).toBe(0);
    expect(minWidth([
      [0, 0],
      [1, 1],
      [2, 2],
    ]).width).toBe(0);
    expect(scaledToFit([
      [0, 0],
      [1, 0],
    ])).toBeNull();
    expect(fitArea([
      [0, 0],
      [1, 0],
      [2, 0],
    ])).toBe(Infinity);
    expect(chordProfile([], 4).every((d) => d.chord === 0)).toBe(true);
  });
});

describe('the shapes compared', () => {
  it('recovers the known areas at width 1', () => {
    const shapes = Object.fromEntries(shapeCatalogue(5, 1200).map((s) => [s.id, s]));
    expect(shapes.disc.area).toBeCloseTo(Math.PI / 4, 4);
    expect(shapes.square.area).toBeCloseTo(1, 12);
    expect(shapes.hexagon.area).toBeCloseTo(Math.sqrt(3) / 2, 12);
    expect(shapes.pal.area).toBeCloseTo(PAL_AREA, 12);
    expect(shapes.reuleaux.area).toBeCloseTo(REULEAUX_AREA, 4);
    expect(polygonArea(reuleauxPolygon(1, 2000))).toBeCloseTo(REULEAUX_AREA, 5);
  });

  it('never beats Pál’s triangle, and the triangle comes first', () => {
    for (const n of [3, 4, 5, 9, 60]) {
      const shapes = shapeCatalogue(n);
      const least = shapes.reduce((a, b) => (b.area < a.area ? b : a));
      expect(least.area).toBeGreaterThanOrEqual(PAL_AREA - 1e-12);
      for (const s of shapes) expect(minWidth(s.polygon).width).toBeCloseTo(1, 9);
    }
  });

  it('clamps the number of sides', () => {
    expect(shapeCatalogue(1).find((s) => s.id === 'ngon')!.name).toBe('Regular 3-gon');
    expect(shapeCatalogue(1e9).find((s) => s.id === 'ngon')!.name).toBe('Regular 60-gon');
  });
});

describe('the random search', () => {
  it('creeps down towards 1/√3 and never below it', () => {
    const search = new ConvexSearch(3, 8);
    for (let i = 0; i < 30; i++) search.run(500);
    expect(search.bestArea).toBeGreaterThanOrEqual(PAL_AREA - 1e-9);
    expect(search.bestArea).toBeLessThan(PAL_AREA + 0.02);
    expect(search.history.length).toBe(30);
    for (let i = 1; i < search.history.length; i++) expect(search.history[i]).toBeLessThanOrEqual(search.history[i - 1]);
  });

  it('copes with zero and absurd trial counts', () => {
    const search = new ConvexSearch(1, 3);
    search.run(0);
    search.run(-5);
    search.run(Number.NaN);
    expect(Number.isFinite(search.bestArea)).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import {
  areaPerTown,
  hierarchyCounts,
  latticePoint,
  levelGeometry,
  marketAreas,
  marketHexagon,
  meanDistanceToCentre,
  nearestSite,
  placeLevel,
} from '@/lib/economics/economic-geography/central-places';

describe('Christaller lattices', () => {
  it('place the origin at the top of every hierarchy', () => {
    expect(placeLevel(0, 0, 3, 3)).toBe(3);
    expect(placeLevel(0, 0, 7, 2)).toBe(2);
  });

  it('pick out one point in K as a higher-order centre', () => {
    for (const k of [3, 4, 7] as const) {
      let centres = 0;
      // a K-periodic window: count over a big square and compare densities
      for (let a = -42; a < 42; a++) for (let b = -42; b < 42; b++) if (placeLevel(a, b, k, 1) >= 1) centres++;
      expect(centres / (84 * 84)).toBeCloseTo(1 / k, 2);
    }
  });

  it('find the K = 3 town at 1 + ρ, K = 4 at 2 and K = 7 at 2 + ρ', () => {
    expect(placeLevel(1, 1, 3, 2)).toBe(1);
    expect(placeLevel(1, 0, 3, 2)).toBe(0);
    expect(placeLevel(2, 0, 4, 2)).toBe(1);
    expect(placeLevel(4, 0, 4, 2)).toBe(2);
    expect(placeLevel(2, 1, 7, 2)).toBe(1);
    // (2 + ρ)² = 4 + 4ρ + ρ² = 3 + 5ρ
    expect(placeLevel(3, 5, 7, 2)).toBe(2);
  });

  it('space centres √K farther apart per level, turning K = 3 by 30°', () => {
    const g = levelGeometry(3, 1);
    expect(g.spacing).toBeCloseTo(Math.sqrt(3), 12);
    expect(g.rotation).toBeCloseTo(Math.PI / 6, 12);
    expect(levelGeometry(4, 2).spacing).toBeCloseTo(4, 12);
    expect(levelGeometry(4, 2).rotation).toBe(0);
    expect(levelGeometry(7, 1).rotation).toBeCloseTo(Math.atan(Math.sqrt(3) / 5), 12);
    const [x, y] = latticePoint(1, 1);
    expect(Math.hypot(x, y)).toBeCloseTo(Math.sqrt(3), 12);
  });

  it('draws hexagons whose area is the area per centre', () => {
    const hex = marketHexagon(0, 0, 2, 0.3);
    let area = 0;
    for (let i = 0; i < 6; i++) {
      const [x0, y0] = hex[i];
      const [x1, y1] = hex[(i + 1) % 6];
      area += (x0 * y1 - x1 * y0) / 2;
    }
    // a triangular lattice of spacing s has (√3/2)s² per point
    expect(area).toBeCloseTo((Math.sqrt(3) / 2) * 4, 12);
  });

  it('counts the classic 1, 2, 6, 18 places for K = 3', () => {
    expect(hierarchyCounts(3, 3)).toEqual([1, 2, 6, 18]);
    expect(hierarchyCounts(4, 2)).toEqual([1, 3, 12]);
    expect(hierarchyCounts(7, 2)).toEqual([1, 6, 42]);
    // the counts add up to K^levels market areas of the lowest order
    expect(hierarchyCounts(7, 2).reduce((s, v) => s + v, 0)).toBe(49);
  });
});

describe('why hexagons', () => {
  it('give mean distances 0.4036, 0.3826, 0.3772 for unit-area triangle, square and hexagon', () => {
    expect(meanDistanceToCentre(3)).toBeCloseTo(0.40365, 4);
    expect(meanDistanceToCentre(4)).toBeCloseTo((Math.SQRT2 + Math.log(1 + Math.SQRT2)) / 6, 12);
    expect(meanDistanceToCentre(6)).toBeCloseTo(0.37721, 4);
    // and approach the circle's 2/(3√π) with many sides
    expect(meanDistanceToCentre(400)).toBeCloseTo(2 / (3 * Math.sqrt(Math.PI)), 5);
  });

  it('scale with the square root of area', () => {
    expect(meanDistanceToCentre(6, 4)).toBeCloseTo(2 * meanDistanceToCentre(6), 12);
  });

  it('serve the most land per town for a given range', () => {
    expect(areaPerTown(6, 1)).toBeCloseTo((3 * Math.sqrt(3)) / 2, 12);
    expect(areaPerTown(4, 1)).toBeCloseTo(2, 12);
    expect(areaPerTown(3, 1)).toBeCloseTo((3 * Math.sqrt(3)) / 4, 12);
  });
});

describe('market areas and relaxation', () => {
  it('finds the nearest town', () => {
    expect(nearestSite([[0, 0], [10, 0]], 6, 1)).toBe(1);
    expect(nearestSite([], 0, 0)).toBe(-1);
  });

  it('splits a square evenly between two symmetric towns', () => {
    const { share, centroids, unservedShare } = marketAreas([[0.25, 0.5], [0.75, 0.5]], 1, 1, 40);
    expect(share[0]).toBeCloseTo(0.5, 12);
    expect(unservedShare).toBe(0);
    expect(centroids[0][0]).toBeCloseTo(0.25, 12);
    expect(centroids[0][1]).toBeCloseTo(0.5, 12);
  });

  it('moves a town toward the middle of its customers', () => {
    const { centroids } = marketAreas([[0.05, 0.5], [0.9, 0.5]], 1, 1, 60);
    // town 0 serves x < 0.475, so its customers' centre is near 0.2375
    expect(centroids[0][0]).toBeCloseTo(0.2375, 2);
  });

  it('leaves customers beyond the range unserved', () => {
    const { unservedShare } = marketAreas([[0.5, 0.5]], 1, 1, 200, 0.25);
    expect(unservedShare).toBeCloseTo(1 - Math.PI / 16, 2);
  });
});

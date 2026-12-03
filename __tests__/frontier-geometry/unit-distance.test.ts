import { describe, it, expect } from 'vitest';
import {
  bestGridDistance,
  gridPairCount,
  gridPairs,
  latticeVectors,
  minkowskiWindow,
  r2,
  unitPairs,
} from '@/lib/frontier-geometry/unit-distance';

describe('distances in the square grid', () => {
  it('counts representations as sums of two squares', () => {
    expect(r2(1)).toBe(4);
    expect(r2(5)).toBe(8);
    expect(r2(25)).toBe(12);
    expect(r2(65)).toBe(16);
    expect(r2(3)).toBe(0);
  });

  it('agrees between the formula and the explicit pair list', () => {
    for (const [L, m] of [
      [6, 1],
      [9, 5],
      [12, 25],
      [15, 65],
    ]) {
      expect(gridPairs(L, m)).toHaveLength(gridPairCount(L, m));
      for (const [i, j] of gridPairs(L, m)) {
        const dx = (j % L) - (i % L);
        const dy = Math.floor(j / L) - Math.floor(i / L);
        expect(dx * dx + dy * dy).toBe(m);
      }
    }
  });

  it('counts nearest neighbours in a grid as 2L(L − 1)', () => {
    expect(gridPairCount(10, 1)).toBe(180);
  });

  it('finds that a distance with many representations beats distance 1', () => {
    const best = bestGridDistance(30, 200);
    expect(best.pairs).toBeGreaterThan(gridPairCount(30, 1));
    expect(latticeVectors(best.m).length).toBeGreaterThan(4);
  });
});

describe('sums of unit vectors', () => {
  it('gives k·2^(k−1) unit pairs on 2^k points in general position', () => {
    const angles = [0.1, 0.83, 1.37, 2.41, 2.9];
    const pts = minkowskiWindow(angles, 2);
    expect(pts).toHaveLength(32);
    expect(unitPairs(pts)).toHaveLength(5 * 16);
  });

  it('merges coincident points when the directions are related, raising the ratio', () => {
    const hex = minkowskiWindow([0, Math.PI / 3, (2 * Math.PI) / 3], 3);
    const generic = minkowskiWindow([0.1, 0.83, 1.37], 3);
    expect(hex.length).toBeLessThan(generic.length);
    expect(unitPairs(hex).length / hex.length).toBeGreaterThan(unitPairs(generic).length / generic.length);
  });
});

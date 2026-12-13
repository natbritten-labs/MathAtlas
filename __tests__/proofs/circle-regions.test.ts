import { describe, expect, it } from 'vitest';
import { circlePoints, countRegions, genericRegions } from '@/lib/proofs/circle-regions';

describe('Regions of a circle cut by chords', () => {
  it('matches OEIS A000127 for points in general position, counted from the geometry', () => {
    const a000127 = [1, 2, 4, 8, 16, 31, 57, 99, 163, 256, 386, 562];
    for (let n = 1; n <= 12; n++) {
      expect(genericRegions(n)).toBe(a000127[n - 1]);
      expect(countRegions(circlePoints(n, 'random', 7)).regions).toBe(a000127[n - 1]);
    }
  });

  it('loses regions when three chords meet at a point: the regular hexagon gives 30', () => {
    const hex = countRegions(circlePoints(6, 'even'));
    expect(hex.regions).toBe(30);
    expect(hex.crossings.some((c) => c.chords === 3)).toBe(true);
    expect(countRegions(circlePoints(5, 'even')).regions).toBe(16);
  });

  it('handles no points and caps the count', () => {
    expect(countRegions(circlePoints(0, 'even')).regions).toBe(1);
    expect(circlePoints(100, 'random').length).toBe(16);
  });
});

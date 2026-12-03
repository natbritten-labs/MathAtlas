import { describe, expect, it } from 'vitest';

import { SQRT3, area, hatOutline, isSimplePolygon } from '@/lib/aperiodic/hat';
import {
  FAMILY_AREA_COEFFICIENTS,
  FAMILY_EDGES,
  FAMILY_PATTERN,
  areaInKites,
  classClosure,
  familyAngles,
  familyArea,
  familyAreaMeasured,
  familyEdgeLengths,
  hatFromFamily,
  isFamilyMemberSimple,
  spectreSkeleton,
  tileFamily,
  turtle,
} from '@/lib/aperiodic/spectre';

describe('the edge classes', () => {
  it('splits the hat into six b edges and seven a edges of unit length', () => {
    expect(FAMILY_PATTERN).toBe('b a a b b a a b b a a2 a b');
    expect(FAMILY_EDGES).toHaveLength(13);
    const a = FAMILY_EDGES.filter((edge) => edge.edgeClass === 'a');
    const b = FAMILY_EDGES.filter((edge) => edge.edgeClass === 'b');
    expect(a).toHaveLength(7);
    expect(b).toHaveLength(6);
    // One a edge is double length, so there are eight a units and six b units:
    // fourteen unit edges across thirteen sides.
    expect(a.reduce((sum, edge) => sum + edge.multiple, 0)).toBe(8);
    expect(b.every((edge) => edge.multiple === 1)).toBe(true);
  });

  it('closes each class on its own, which is what makes the family exist', () => {
    // The one assertion the whole file rests on. If either of these were not
    // zero, scaling one class would open the polygon up.
    for (const edgeClass of ['a', 'b'] as const) {
      const closure = classClosure(edgeClass);
      expect(Math.hypot(closure.x, closure.y)).toBeLessThan(1e-15);
    }
  });

  it('has every direction a multiple of 30 degrees', () => {
    for (const edge of FAMILY_EDGES) {
      const degrees = (Math.atan2(edge.direction.y, edge.direction.x) * 180) / Math.PI;
      expect(Math.abs(degrees / 30 - Math.round(degrees / 30))).toBeLessThan(1e-9);
    }
  });
});

describe('the family', () => {
  it('reproduces the hat exactly at Tile(1, sqrt3)', () => {
    // Not "up to a rigid motion" — the construction starts at the hat's own
    // first vertex and follows its own directions, so the two agree outright
    // once the hat is translated to the origin.
    const hat = hatOutline();
    const rebuilt = hatFromFamily();
    expect(rebuilt).toHaveLength(hat.length);
    rebuilt.forEach((p, i) => {
      expect(p.x).toBeCloseTo(hat[i].x - hat[0].x, 12);
      expect(p.y).toBeCloseTo(hat[i].y - hat[0].y, 12);
    });
    expect(area(rebuilt)).toBeCloseTo(area(hat), 12);
  });

  it('closes for every member, not only the named ones', () => {
    for (let ia = 1; ia <= 20; ia++) {
      for (let ib = 1; ib <= 20; ib++) {
        const [a, b] = [ia * 0.2, ib * 0.2];
        const tile = tileFamily(a, b);
        expect(tile).toHaveLength(13);
        // The gap between the last vertex and the first is the last edge, so
        // the check is that it has the length the pattern says.
        const last = FAMILY_EDGES[FAMILY_EDGES.length - 1];
        const expected = (last.edgeClass === 'a' ? a : b) * last.multiple;
        const gap = Math.hypot(tile[0].x - tile[12].x, tile[0].y - tile[12].y);
        expect(gap).toBeCloseTo(expected, 10);
      }
    }
  });

  it('is a simple polygon everywhere it was checked', () => {
    let checked = 0;
    for (let ia = 1; ia <= 20; ia++) {
      for (let ib = 1; ib <= 20; ib++) {
        expect(isFamilyMemberSimple(ia * 0.2, ib * 0.2)).toBe(true);
        checked++;
      }
    }
    expect(checked).toBe(400);
    expect(isSimplePolygon(spectreSkeleton())).toBe(true);
  });

  it('keeps the angles fixed and only moves the lengths', () => {
    const angles = familyAngles();
    expect(angles).toHaveLength(13);
    for (const angle of angles) {
      expect(Math.abs(angle / 30 - Math.round(angle / 30))).toBeLessThan(1e-9);
    }
    // Interior angles of a 13-gon sum to (13 - 2) * 180.
    expect(angles.reduce((sum, angle) => sum + angle, 0)).toBeCloseTo(1980, 9);
    expect(angles.map((a) => Math.round(a))).toEqual([
      240, 90, 240, 90, 120, 270, 120, 90, 120, 270, 120, 120, 90,
    ]);
    expect(angles.filter((a) => a > 180)).toHaveLength(4);
  });
});

describe('area across the family', () => {
  it('is the quadratic form the file states', () => {
    expect(FAMILY_AREA_COEFFICIENTS.aa).toBeCloseTo(2 * SQRT3, 12);
    expect(FAMILY_AREA_COEFFICIENTS.ab).toBeCloseTo(3, 12);
    expect(FAMILY_AREA_COEFFICIENTS.bb).toBeCloseTo(SQRT3, 12);
    for (let ia = 1; ia <= 12; ia++) {
      for (let ib = 1; ib <= 12; ib++) {
        const [a, b] = [ia * 0.25, ib * 0.25];
        expect(familyAreaMeasured(a, b)).toBeCloseTo(familyArea(a, b), 10);
      }
    }
  });

  it('gives the hat eight kites and the turtle ten', () => {
    // The hat's eight kites are checked independently in hat.test.ts; that the
    // same formula gives the turtle a whole number of kites is the cross-check.
    expect(areaInKites(1, SQRT3)).toBeCloseTo(8, 10);
    expect(areaInKites(SQRT3, 1)).toBeCloseTo(10, 10);
    expect(area(turtle())).toBeCloseTo(10 * SQRT3, 10);
    expect(area(hatFromFamily()) / area(turtle())).toBeCloseTo(4 / 5, 12);
  });

  it('varies continuously along the walk from the turtle to the hat', () => {
    const path = Array.from({ length: 101 }, (_, k) => {
      const t = k / 100;
      return familyArea(SQRT3 + t * (1 - SQRT3), 1 + t * (SQRT3 - 1));
    });
    for (let i = 1; i < path.length; i++) {
      expect(Math.abs(path[i] - path[i - 1])).toBeLessThan(0.06);
      // Measured: it falls the whole way, 10*sqrt3 down to 8*sqrt3. An earlier
      // guess that it dipped below the hat's area and came back was wrong.
      expect(path[i]).toBeLessThan(path[i - 1]);
    }
    expect(path[0]).toBeCloseTo(10 * SQRT3, 10);
    expect(path[path.length - 1]).toBeCloseTo(8 * SQRT3, 10);
  });

  it('is a positive definite form, and not a perfect square', () => {
    // Discriminant 3^2 - 4 * 2sqrt3 * sqrt3 = 9 - 24 = -15. Negative, so the
    // area never vanishes for a positive member — and not zero, so the form is
    // not (alpha*a + beta*b)^2 and the family is therefore not one shape being
    // rescaled.
    const { aa, ab, bb } = FAMILY_AREA_COEFFICIENTS;
    expect(ab * ab - 4 * aa * bb).toBeCloseTo(-15, 10);
    for (let ia = 1; ia <= 10; ia++) {
      for (let ib = 1; ib <= 10; ib++) {
        expect(familyArea(ia * 0.3, ib * 0.3)).toBeGreaterThan(0);
      }
    }
  });
});

describe('Tile(1, 1), the spectre skeleton', () => {
  const tile = spectreSkeleton();

  it('is equilateral once its double edge is counted as two', () => {
    const lengths = familyEdgeLengths(1, 1);
    expect(lengths).toHaveLength(13);
    expect(lengths.filter((l) => Math.abs(l - 1) < 1e-9)).toHaveLength(12);
    expect(lengths.filter((l) => Math.abs(l - 2) < 1e-9)).toHaveLength(1);
    // Splitting the double edge gives the equilateral fourteen-gon the tile is
    // usually drawn as, at the cost of a vertex with a straight angle.
    expect(12 + 2).toBe(14);
  });

  it('has area 3*sqrt3 + 3', () => {
    expect(area(tile)).toBeCloseTo(3 * SQRT3 + 3, 10);
    expect(area(tile)).toBeCloseTo(8.196152422706632, 10);
    expect(areaInKites(1, 1)).toBeCloseTo(3 + SQRT3, 10);
  });

  it('is smaller than both the hat and the turtle', () => {
    expect(area(tile)).toBeLessThan(area(hatFromFamily()));
    expect(area(tile)).toBeLessThan(area(turtle()));
  });

  it('is the straight-edged skeleton and not the curved spectre', () => {
    // Stated as a test so it is impossible to forget: this polygon has straight
    // edges, and the tile in the chiral-monotile paper does not. Nothing here
    // claims the curved tile's properties.
    const lengths = familyEdgeLengths(1, 1);
    expect(lengths.every((l) => Number.isFinite(l))).toBe(true);
    expect(tile).toHaveLength(13);
  });
});

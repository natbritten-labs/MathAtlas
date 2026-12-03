import { describe, it, expect } from 'vitest';
import {
  hatOutline,
  hatArea,
  referenceKite,
  KITE_AREA,
  SQRT3,
  area,
  signedArea,
  edgeLengths,
  isSimplePolygon,
  place,
  centroid,
  containsPoint,
  bounds,
} from '@/lib/aperiodic/hat';

describe('the kite', () => {
  it('has the angles that define it: 60, 90, 120, 90', () => {
    const kite = referenceKite();
    const interior = kite.map((p, i) => {
      const prev = kite[(i + kite.length - 1) % kite.length];
      const next = kite[(i + 1) % kite.length];
      const a = Math.atan2(prev.y - p.y, prev.x - p.x);
      const b = Math.atan2(next.y - p.y, next.x - p.x);
      let angle = ((a - b) * 180) / Math.PI;
      while (angle < 0) angle += 360;
      while (angle > 360) angle -= 360;
      return Math.min(angle, 360 - angle);
    });
    const sorted = [...interior].sort((x, y) => x - y);
    expect(sorted[0]).toBeCloseTo(60, 6);
    expect(sorted[1]).toBeCloseTo(90, 6);
    expect(sorted[2]).toBeCloseTo(90, 6);
    expect(sorted[3]).toBeCloseTo(120, 6);
    // Interior angles of a quadrilateral sum to 360.
    expect(interior.reduce((s, x) => s + x, 0)).toBeCloseTo(360, 6);
  });

  it('has edges in the ratio 1 to sqrt(3)', () => {
    const lengths = edgeLengths(referenceKite()).map((l) => Math.round(l * 1e9) / 1e9);
    const short = lengths.filter((l) => Math.abs(l - 1) < 1e-6);
    const long = lengths.filter((l) => Math.abs(l - SQRT3) < 1e-6);
    expect(short).toHaveLength(2);
    expect(long).toHaveLength(2);
  });

  it('has area exactly sqrt(3)', () => {
    expect(area(referenceKite())).toBeCloseTo(SQRT3, 10);
    expect(KITE_AREA).toBeCloseTo(SQRT3, 12);
  });
});

describe('the hat', () => {
  const outline = hatOutline();

  it('has thirteen sides', () => {
    expect(outline).toHaveLength(13);
  });

  it('does not cross itself', () => {
    expect(isSimplePolygon(outline)).toBe(true);
  });

  it('has area of exactly eight kites', () => {
    // The defining property of a polykite made of eight kites, and the
    // strongest single check that the outline is the real tile.
    expect(hatArea()).toBeCloseTo(8 * KITE_AREA, 6);
    expect(hatArea() / KITE_AREA).toBeCloseTo(8, 6);
  });

  it('has edges of only three lengths: 1, sqrt(3), and one of 2', () => {
    // Six short, six long, and a single edge of length 2 where two collinear
    // kite edges merge — which is why eight quadrilaterals give thirteen sides
    // rather than more.
    const lengths = edgeLengths(outline);
    const ones = lengths.filter((l) => Math.abs(l - 1) < 1e-5).length;
    const roots = lengths.filter((l) => Math.abs(l - SQRT3) < 1e-5).length;
    const twos = lengths.filter((l) => Math.abs(l - 2) < 1e-5).length;
    expect(ones).toBe(6);
    expect(roots).toBe(6);
    expect(twos).toBe(1);
    expect(ones + roots + twos).toBe(13);
  });

  it('has every vertex on the kite grid', () => {
    // Coordinates are integer combinations of 1/2 horizontally and sqrt(3)/2
    // vertically. Anything else would mean the outline had drifted off the
    // grid the tile is built from.
    for (const p of outline) {
      expect(Math.abs(p.x * 2 - Math.round(p.x * 2))).toBeLessThan(1e-9);
      const yUnits = (p.y * 2) / SQRT3;
      expect(Math.abs(yUnits - Math.round(yUnits))).toBeLessThan(1e-9);
    }
  });

  it('is wound consistently', () => {
    expect(signedArea(outline)).not.toBe(0);
  });
});

describe('placing tiles', () => {
  const outline = hatOutline();

  it('preserves area under rotation and translation', () => {
    const moved = place(outline, { x: 3.7, y: -2.1, angle: 0.9, reflected: false });
    expect(area(moved)).toBeCloseTo(hatArea(), 8);
    expect(isSimplePolygon(moved)).toBe(true);
  });

  it('preserves area under reflection but flips orientation', () => {
    const mirrored = place(outline, { x: 0, y: 0, angle: 0, reflected: true });
    expect(area(mirrored)).toBeCloseTo(hatArea(), 8);
    expect(Math.sign(signedArea(mirrored))).toBe(-Math.sign(signedArea(outline)));
  });

  it('preserves edge lengths', () => {
    const before = edgeLengths(outline).sort((a, b) => a - b);
    const after = edgeLengths(
      place(outline, { x: -5, y: 2, angle: 2.2, reflected: true }),
    ).sort((a, b) => a - b);
    for (let i = 0; i < before.length; i++) {
      expect(after[i]).toBeCloseTo(before[i], 8);
    }
  });

  it('moves the centroid with the tile', () => {
    const shifted = place(outline, { x: 10, y: -4, angle: 0, reflected: false });
    const before = centroid(outline);
    const after = centroid(shifted);
    expect(after.x).toBeCloseTo(before.x + 10, 8);
    expect(after.y).toBeCloseTo(before.y - 4, 8);
  });
});

describe('geometry helpers', () => {
  it('puts the centroid inside the hat', () => {
    // Not automatic — the hat is non-convex.
    expect(containsPoint(hatOutline(), centroid(hatOutline()))).toBe(true);
  });

  it('detects a self-crossing polygon', () => {
    const bowtie = [
      { x: 0, y: 0 },
      { x: 2, y: 2 },
      { x: 2, y: 0 },
      { x: 0, y: 2 },
    ];
    expect(isSimplePolygon(bowtie)).toBe(false);
  });

  it('bounds a set of polygons', () => {
    const b = bounds([hatOutline()]);
    expect(b.minX).toBeLessThan(b.maxX);
    expect(b.minY).toBeLessThan(b.maxY);
    for (const p of hatOutline()) {
      expect(p.x).toBeGreaterThanOrEqual(b.minX);
      expect(p.x).toBeLessThanOrEqual(b.maxX);
    }
  });

  it('computes area with a known square', () => {
    const square = [
      { x: 0, y: 0 },
      { x: 3, y: 0 },
      { x: 3, y: 3 },
      { x: 0, y: 3 },
    ];
    expect(area(square)).toBeCloseTo(9, 12);
    expect(containsPoint(square, { x: 1.5, y: 1.5 })).toBe(true);
    expect(containsPoint(square, { x: 4, y: 1.5 })).toBe(false);
  });
});

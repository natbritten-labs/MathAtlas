import { describe, expect, it } from 'vitest';
import {
  type Point,
  clipConvex,
  convexHull,
  intersectionArea,
  isConvex,
  longestChord,
  polygonArea,
  rotate,
  signedArea,
  tubePolygon,
  unionArea,
  UnionAreaJob,
  widthAcross,
} from '@/lib/kakeya/geometry';
import {
  MAX_PERRON_DEPTH,
  bestBoundAlpha,
  elementaryTriangles,
  fanAngles,
  perronBound,
  perronTriangles,
  piecesArea,
  segmentInDirection,
} from '@/lib/kakeya/perron';

const square = (x: number, y: number, s: number): Point[] => [
  [x, y],
  [x + s, y],
  [x + s, y + s],
  [x, y + s],
];

describe('polygon basics', () => {
  it('measures areas with the right sign', () => {
    expect(signedArea(square(0, 0, 2))).toBeCloseTo(4, 14);
    expect(signedArea([...square(0, 0, 2)].reverse())).toBeCloseTo(-4, 14);
    expect(polygonArea([[0, 0], [1, 0], [0, 1]])).toBeCloseTo(0.5, 14);
  });

  it('finds convex hulls without collinear points', () => {
    const hull = convexHull([[0, 0], [1, 0], [2, 0], [2, 2], [0, 2], [1, 1], [1, 2]]);
    expect(hull.length).toBe(4);
    expect(polygonArea(hull)).toBeCloseTo(4, 14);
    expect(isConvex(hull)).toBe(true);
    expect(isConvex([[0, 0], [2, 0], [1, 0.5], [2, 2], [0, 2]])).toBe(false);
  });

  it('clips convex polygons, including touching and disjoint cases', () => {
    expect(intersectionArea(square(0, 0, 2), square(1, 1, 2))).toBeCloseTo(1, 14);
    expect(intersectionArea(square(0, 0, 1), square(2, 2, 1))).toBe(0);
    expect(intersectionArea(square(0, 0, 1), square(1, 0, 1))).toBeCloseTo(0, 14);
    expect(polygonArea(clipConvex(square(0, 0, 1), [...square(0, 0, 1)].reverse()))).toBeCloseTo(1, 14);
  });

  it('measures the longest chord and width in every direction', () => {
    const s = square(0, 0, 1);
    expect(longestChord(s, 0)).toBeCloseTo(1, 12);
    expect(longestChord(s, Math.PI / 4)).toBeCloseTo(Math.SQRT2, 12);
    expect(widthAcross(s, 0)).toBeCloseTo(1, 12);
    // Pál's triangle: height 1, so the shortest longest-chord is the altitude.
    const side = 2 / Math.sqrt(3);
    const tri: Point[] = [[0, 0], [side, 0], [side / 2, 1]];
    let min = Infinity;
    for (let i = 0; i < 720; i++) min = Math.min(min, longestChord(tri, (Math.PI * i) / 720));
    expect(min).toBeCloseTo(1, 4);
    expect(polygonArea(tri)).toBeCloseTo(1 / Math.sqrt(3), 14);
  });

  it('rotates points', () => {
    const [x, y] = rotate([1, 0], Math.PI / 2);
    expect(x).toBeCloseTo(0, 14);
    expect(y).toBeCloseTo(1, 14);
  });
});

describe('exact union area', () => {
  it('handles disjoint, nested, overlapping and identical squares', () => {
    expect(unionArea([square(0, 0, 1), square(3, 0, 1)])).toBeCloseTo(2, 12);
    expect(unionArea([square(0, 0, 3), square(1, 1, 1)])).toBeCloseTo(9, 12);
    expect(unionArea([square(0, 0, 2), square(1, 1, 2)])).toBeCloseTo(7, 12);
    expect(unionArea([square(0, 0, 1), square(0, 0, 1), square(0, 0, 1)])).toBeCloseTo(1, 12);
  });

  it('handles rotated and collinear configurations', () => {
    const diamond: Point[] = [[1, 0], [2, 1], [1, 2], [0, 1]];
    // The diamond inscribed in the 2 × 2 square: union is the square.
    expect(unionArea([square(0, 0, 2), diamond])).toBeCloseTo(4, 12);
    // Squares sharing an edge, and a degenerate sliver with zero area.
    expect(unionArea([square(0, 0, 1), square(1, 0, 1), [[0, 0], [2, 0], [1, 0]]])).toBeCloseTo(2, 12);
    expect(unionArea([])).toBe(0);
    expect(unionArea([[[0, 0], [1, 1], [2, 2]]])).toBe(0);
  });

  it('agrees with inclusion–exclusion for two tubes at an angle', () => {
    const delta = 0.05;
    for (const theta of [0.2, 0.7, 1.3]) {
      const a = tubePolygon([-0.5, 0], [0.5, 0], delta);
      const b = tubePolygon([-0.5 * Math.cos(theta), -0.5 * Math.sin(theta)], [0.5 * Math.cos(theta), 0.5 * Math.sin(theta)], delta);
      const expected = 2 * delta - intersectionArea(a, b);
      expect(unionArea([a, b])).toBeCloseTo(expected, 12);
      // The overlap of two long tubes crossing in the middle is a rhombus of area δ²/sin θ.
      expect(intersectionArea(a, b)).toBeCloseTo((delta * delta) / Math.sin(theta), 12);
    }
  });

  it('runs in chunks to the same answer', () => {
    const tris = perronTriangles({ k: 5, alpha: 0.8 });
    const job = new UnionAreaJob(tris);
    let steps = 0;
    while (job.step(0)) steps++;
    expect(steps).toBeGreaterThan(1);
    expect(job.progress).toBe(1);
    expect(job.area).toBeCloseTo(unionArea(tris), 12);
  });

  it('ignores polygons with non-finite coordinates', () => {
    expect(unionArea([square(0, 0, 1), [[NaN, 0], [1, 0], [0, 1]]])).toBeCloseTo(1, 12);
  });
});

describe('Perron trees', () => {
  it('slices the triangle into 2^k pieces of total area equal to the triangle', () => {
    for (const k of [0, 1, 4, 8]) {
      const tris = elementaryTriangles(k);
      expect(tris.length).toBe(2 ** k);
      expect(piecesArea(tris)).toBeCloseTo(1, 12);
      expect(unionArea(tris)).toBeCloseTo(1, 12);
    }
  });

  it('matches the one-step lemma exactly: α² + 2(1 − α)²', () => {
    for (const a of [0.55, 0.6, 0.75, 0.9]) {
      expect(unionArea(perronTriangles({ k: 1, alpha: a }))).toBeCloseTo(a * a + 2 * (1 - a) ** 2, 12);
    }
  });

  it('stays below the bound α^(2k) + 2(1 − α) and shrinks with depth', () => {
    let prev = Infinity;
    for (let k = 1; k <= 7; k++) {
      const a = bestBoundAlpha(k);
      const area = unionArea(perronTriangles({ k, alpha: a }));
      expect(area).toBeLessThan(perronBound(k, a));
      expect(area).toBeLessThan(prev);
      prev = area;
    }
    expect(prev).toBeLessThan(0.26);
  });

  it('keeps a unit segment in every direction of the fan', () => {
    const tris = perronTriangles({ k: 6, alpha: 0.85 });
    const [a0, a1] = fanAngles();
    expect(a0).toBeCloseTo(Math.PI / 4, 12);
    expect(a1).toBeCloseTo((3 * Math.PI) / 4, 12);
    for (let i = 0; i <= 200; i++) {
      const angle = a0 + ((a1 - a0) * i) / 200;
      const seg = segmentInDirection(tris, angle);
      expect(seg, `angle ${angle}`).not.toBeNull();
      const [[x0, y0], [x1, y1]] = seg!;
      expect(Math.hypot(x1 - x0, y1 - y0)).toBeCloseTo(1, 12);
      // The segment lies inside some triangle of the tree: its lower end is above the base.
      expect(y0).toBeGreaterThanOrEqual(-1e-12);
    }
    expect(segmentInDirection(tris, 0.1)).toBeNull();
  });

  it('clamps the depth and α at the extremes', () => {
    expect(perronTriangles({ k: 99, alpha: 0.8 }).length).toBe(2 ** MAX_PERRON_DEPTH);
    expect(perronTriangles({ k: -3, alpha: 0.8 }).length).toBe(1);
    const tris = perronTriangles({ k: 3, alpha: 2 });
    for (const t of tris) for (const [x, y] of t) expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
    expect(bestBoundAlpha(1)).toBe(0.5);
  });
});

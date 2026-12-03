import { describe, expect, it } from 'vitest';

import {
  METATILES,
  METATILE_EDGE_LABELS,
  METATILE_OUTLINES,
  METATILE_TRIANGLE_AREA,
  ROTATIONS,
  UNIT_TRIANGLE_AREA,
  halfCornerIndices,
  latticeArea2,
  metatileArea,
  metatileOutline,
  metatilePolygon,
  placePoints,
  rotateV,
  toCartesian,
  triangleKey,
  unitTriangles,
  type Metatile,
  type Rotation,
  type VPoint,
} from '@/lib/aperiodic/metatiles';
import { area, isSimplePolygon } from '@/lib/aperiodic/hat';

describe('the vertex coordinate system', () => {
  it('matches the paper’s \\vcoords macro', () => {
    // \vcoords{a}{b} = sqrt(0.75)*(a,0) + 0.5*(0,a) + (0,b)
    for (const [a, b] of [
      [0, 0],
      [3, 0],
      [1, -1],
      [-6, 6],
    ] as VPoint[]) {
      const p = toCartesian([a, b]);
      expect(p.x).toBeCloseTo(Math.sqrt(0.75) * a, 12);
      expect(p.y).toBeCloseTo(0.5 * a + b, 12);
    }
  });

  it('has two unit basis vectors 60 degrees apart', () => {
    const e1 = toCartesian([1, 0]);
    const e2 = toCartesian([0, 1]);
    expect(Math.hypot(e1.x, e1.y)).toBeCloseTo(1, 12);
    expect(Math.hypot(e2.x, e2.y)).toBeCloseTo(1, 12);
    expect(e1.x * e2.x + e1.y * e2.y).toBeCloseTo(0.5, 12); // cos 60
  });
});

describe('rotations', () => {
  it('are integer matrices of determinant 1', () => {
    for (const m of ROTATIONS) {
      for (const entry of m) expect(Number.isInteger(entry)).toBe(true);
      expect(m[0] * m[3] - m[1] * m[2]).toBe(1);
    }
  });

  it('form a cyclic group of order 6 and preserve length', () => {
    const p: VPoint = [3, -2];
    let q = p;
    for (let i = 0; i < 6; i++) q = rotateV(1, q);
    expect(q).toEqual(p);

    const len = (v: VPoint) => {
      const c = toCartesian(v);
      return Math.hypot(c.x, c.y);
    };
    for (let r = 0; r < 6; r++) {
      expect(len(rotateV(r as Rotation, p))).toBeCloseTo(len(p), 12);
    }
  });

  it('rotate by exactly 60 degrees per step', () => {
    const before = toCartesian([1, 0]);
    const after = toCartesian(rotateV(1, [1, 0]));
    const angle = Math.atan2(after.y, after.x) - Math.atan2(before.y, before.x);
    expect((angle * 180) / Math.PI).toBeCloseTo(60, 10);
  });
});

describe('the four metatile outlines', () => {
  it('are simple closed polygons with the expected vertex counts', () => {
    const expected: Record<Metatile, number> = { H: 9, T: 3, P: 8, F: 9 };
    for (const type of METATILES) {
      expect(METATILE_OUTLINES[type]).toHaveLength(expected[type]);
      expect(isSimplePolygon(metatilePolygon({ type, rotation: 0, a: 0, b: 0 }))).toBe(true);
    }
  });

  it('are wound counterclockwise', () => {
    for (const type of METATILES) {
      const poly = METATILE_OUTLINES[type];
      let signed = 0;
      for (let i = 0; i < poly.length; i++) {
        const p = poly[i];
        const q = poly[(i + 1) % poly.length];
        signed += p[0] * q[1] - q[0] * p[1];
      }
      expect(signed).toBeGreaterThan(0);
    }
  });

  it('have one edge label per edge', () => {
    for (const type of METATILES) {
      expect(METATILE_EDGE_LABELS[type]).toHaveLength(METATILE_OUTLINES[type].length);
    }
  });

  it('use only the three lattice directions for every edge', () => {
    // Every side runs along e1, e2 or e1 - e2, which is why the tiles decompose
    // exactly into unit triangles.
    const directions = new Set(['1,0', '0,1', '1,-1']);
    for (const type of METATILES) {
      const poly = METATILE_OUTLINES[type];
      for (let i = 0; i < poly.length; i++) {
        const p = poly[i];
        const q = poly[(i + 1) % poly.length];
        const d = [q[0] - p[0], q[1] - p[1]];
        const g = Math.abs(gcd(d[0], d[1]));
        const unit = [d[0] / g, d[1] / g];
        const key = unit[0] < 0 || (unit[0] === 0 && unit[1] < 0) ? [-unit[0], -unit[1]] : unit;
        expect(directions.has(`${key[0]},${key[1]}`)).toBe(true);
      }
    }
  });

  it('have exactly the areas the outlines imply', () => {
    // In unit lattice triangles, computed two independent ways: the shoelace
    // formula and an actual enumeration of the triangles covered.
    expect(METATILE_TRIANGLE_AREA).toEqual({ H: 33, T: 9, P: 16, F: 15 });
    for (const type of METATILES) {
      expect(unitTriangles(METATILE_OUTLINES[type])).toHaveLength(METATILE_TRIANGLE_AREA[type]);
      expect(new Set(unitTriangles(METATILE_OUTLINES[type])).size).toBe(
        METATILE_TRIANGLE_AREA[type],
      );
    }
  });

  it('agrees with the Cartesian shoelace area', () => {
    for (const type of METATILES) {
      expect(metatileArea(type)).toBeCloseTo(
        area(metatilePolygon({ type, rotation: 0, a: 0, b: 0 })),
        10,
      );
      expect(metatileArea(type)).toBeCloseTo(
        METATILE_TRIANGLE_AREA[type] * UNIT_TRIANGLE_AREA,
        12,
      );
    }
  });

  it('is invariant under placement', () => {
    for (const type of METATILES) {
      for (let r = 0; r < 6; r++) {
        const outline = metatileOutline({ type, rotation: r as Rotation, a: 7, b: -4 });
        expect(latticeArea2(outline)).toBe(METATILE_TRIANGLE_AREA[type]);
        expect(outline.every(([a, b]) => Number.isInteger(a) && Number.isInteger(b))).toBe(true);
      }
    }
  });
});

describe('the bisection of P and F', () => {
  it('splits each tile into two pieces that use only its own corners', () => {
    for (const type of ['P', 'F'] as Metatile[]) {
      for (const half of ['upper', 'lower'] as const) {
        const indices = halfCornerIndices(type, half);
        expect(indices.length).toBeGreaterThan(2);
        for (const i of indices) {
          expect(i).toBeGreaterThanOrEqual(0);
          expect(i).toBeLessThan(METATILE_OUTLINES[type].length);
        }
      }
    }
  });

  it('gives two halves that exactly partition the whole tile', () => {
    // P+ is 8 triangles and P- is 8; F+ is 8 and F- is 7.
    const expected: Record<string, [number, number]> = { P: [8, 8], F: [8, 7] };
    for (const type of ['P', 'F'] as Metatile[]) {
      const whole = METATILE_OUTLINES[type];
      const pieces = (['upper', 'lower'] as const).map((h) =>
        halfCornerIndices(type, h).map((i) => whole[i]),
      );
      const sizes = pieces.map((p) => unitTriangles(p).length) as [number, number];
      expect(sizes).toEqual(expected[type]);
      expect(sizes[0] + sizes[1]).toBe(METATILE_TRIANGLE_AREA[type]);

      const claimed = new Set<number>();
      for (const piece of pieces) {
        for (const key of unitTriangles(piece)) {
          expect(claimed.has(key)).toBe(false); // halves must not overlap
          claimed.add(key);
        }
      }
      // and together they are exactly the whole tile
      expect(claimed).toEqual(new Set(unitTriangles(whole)));
    }
  });
});

describe('unit triangle decomposition', () => {
  it('gives distinct keys for distinct triangles', () => {
    expect(triangleKey(0, 0, 0)).not.toBe(triangleKey(0, 0, 1));
    expect(triangleKey(1, 0, 0)).not.toBe(triangleKey(0, 1, 0));
    expect(triangleKey(-5, 3, 1)).toBe(triangleKey(-5, 3, 1));
    expect(Number.isSafeInteger(triangleKey(-5000, 5000, 1))).toBe(true);
  });

  it('is exact under rotation and translation', () => {
    for (const type of METATILES) {
      for (let r = 0; r < 6; r++) {
        const moved = placePoints(METATILE_OUTLINES[type], r as Rotation, -13, 21);
        expect(unitTriangles(moved)).toHaveLength(METATILE_TRIANGLE_AREA[type]);
      }
    }
  });
});

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) [x, y] = [y, x % y];
  return x || 1;
}

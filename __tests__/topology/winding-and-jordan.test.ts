import { describe, expect, it } from 'vitest';
import {
  type Pt,
  angleWinding,
  rayCrossings,
  resampleClosed,
  selfIntersections,
  signedArea,
  windingNumber,
  perimeter,
} from '@/lib/topology/plane-curves';
import { circleMapValue, liftLoop, polynomialWinding, windingProfile } from '@/lib/topology/circle-maps';
import { KOCH_MAX_DEPTH, kochArea, kochPerimeter, kochSnowflake, mazeCurve } from '@/lib/topology/jordan-curves';
import { fullCircle, hornPolylines, hornedSphereRings, linkingNumber, polylineDistance } from '@/lib/topology/horned-sphere';

const square: Pt[] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];

/** A circle traversed `turns` times. */
const loop = (turns: number, n = 200): Pt[] => Array.from({ length: n }, (_, k) => [Math.cos((2 * Math.PI * turns * k) / n), Math.sin((2 * Math.PI * turns * k) / n)]);

describe('winding numbers of polygons', () => {
  it('a square winds once round its inside and not at all round its outside', () => {
    expect(windingNumber(square, [0.5, 0.5])).toBe(1);
    expect(windingNumber(square, [1.5, 0.5])).toBe(0);
    expect(windingNumber([...square].reverse(), [0.5, 0.5])).toBe(-1);
    expect(windingNumber(square, [1, 0.5])).toBeNull();
  });

  it('a doubled circle winds twice, and the angle sum agrees', () => {
    const c = loop(2, 400);
    expect(windingNumber(c, [0.1, 0.2])).toBe(2);
    expect(angleWinding(c, [0.1, 0.2])).toBeCloseTo(2, 10);
    expect(windingNumber(c, [3, 0])).toBe(0);
  });

  it('handles a ray through a vertex: the point level with a corner of a diamond', () => {
    const diamond: Pt[] = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ];
    // The rightward ray from the centre passes exactly through the vertex (1, 0).
    expect(windingNumber(diamond, [0, 0])).toBe(1);
    expect(windingNumber(diamond, [-2, 0])).toBe(0);
    const hits = rayCrossings(diamond, [0, 0], 0);
    expect(hits).toHaveLength(1);
    expect(hits[0].atVertex).toBe(true);
    // From outside, level with two vertices: the ray crosses twice (in at one vertex, out at the other).
    expect(rayCrossings(diamond, [-2, 0], 0)).toHaveLength(2);
  });

  it('a ray that only touches the curve at a vertex counts zero or two crossings, never one', () => {
    const tri: Pt[] = [
      [0, 0],
      [2, 0],
      [1, 1],
    ];
    // Ray from (−1, 1) to the right touches only the apex (1, 1).
    expect(rayCrossings(tri, [-1, 1], 0).length % 2).toBe(0);
    // Ray from (−1, 0) runs along the bottom edge.
    expect(rayCrossings(tri, [-1, 0], 0).length % 2).toBe(0);
  });

  it('parity of crossings matches the winding number for many rays', () => {
    const star: Pt[] = Array.from({ length: 10 }, (_, k) => {
      const r = k % 2 ? 0.4 : 1;
      const a = (Math.PI * k) / 5;
      return [r * Math.cos(a), r * Math.sin(a)];
    });
    for (const p of [
      [0, 0],
      [0.5, 0.1],
      [0.9, 0.9],
      [-0.2, 0.5],
    ] as Pt[]) {
      const w = windingNumber(star, p)!;
      for (let k = 0; k < 24; k++) expect(rayCrossings(star, p, (k * Math.PI) / 12).length % 2).toBe(Math.abs(w) % 2);
    }
  });
});

describe('self-intersections', () => {
  it('a square is simple and a bow tie is not', () => {
    expect(selfIntersections(square)).toHaveLength(0);
    const bow: Pt[] = [
      [0, 0],
      [1, 1],
      [1, 0],
      [0, 1],
    ];
    const hits = selfIntersections(bow);
    expect(hits).toHaveLength(1);
    expect(hits[0].point[0]).toBeCloseTo(0.5);
  });

  it('flags an edge that doubles back on its neighbour', () => {
    expect(selfIntersections([[0, 0], [2, 0], [1, 0], [1, 1]] as Pt[]).length).toBeGreaterThan(0);
  });
});

describe('degree of circle maps', () => {
  it('z ↦ zⁿ has degree n and conjugation has degree −1', () => {
    for (const n of [-3, -1, 0, 1, 2, 5]) expect(liftLoop((t) => circleMapValue('power', 2 * Math.PI * t, { n })).degree).toBe(n);
    expect(liftLoop((t) => circleMapValue('conjugate', 2 * Math.PI * t)).degree).toBe(-1);
  });

  it('the blend zᵃ + c·zᵇ has degree a for |c| < 1 and b for |c| > 1, and is undefined at |c| = 1 where it hits 0', () => {
    const deg = (c: [number, number]) => liftLoop((t) => circleMapValue('blend', 2 * Math.PI * t, { a: 1, b: 3, c })).degree;
    expect(deg([0.6, 0.2])).toBe(1);
    expect(deg([1.2, -0.5])).toBe(3);
    expect(deg([-1, 0])).toBeNull();
  });
});

describe('the fundamental theorem of algebra by winding', () => {
  const roots: [number, number][] = [
    [0.5, 0.2],
    [-1, 1],
    [0.3, -1.6],
  ];

  it('the image of a small circle does not wind round 0; a large one winds deg times', () => {
    expect(polynomialWinding(roots, 0.1).winding).toBe(0);
    expect(polynomialWinding(roots, 5).winding).toBe(3);
    expect(polynomialWinding(roots, 1).winding).toBe(1);
  });

  it('the winding number jumps exactly at the moduli of the roots', () => {
    const { jumps } = windingProfile(roots, 3, 90);
    const moduli = roots.map(([x, y]) => Math.hypot(x, y)).sort((a, b) => a - b);
    expect(jumps).toHaveLength(3);
    jumps.forEach((r, k) => expect(r).toBeCloseTo(moduli[k], 4));
  });

  it('finds every jump when several roots of different moduli share one grid interval', () => {
    // A coarse grid of 4 steps on [0, 2] puts moduli 0.6, 0.7 and 0.8 in the same interval.
    const close: [number, number][] = [
      [0.6, 0],
      [0, 0.7],
      [-0.8, 0],
    ];
    const { jumps } = windingProfile(close, 2, 4);
    expect(jumps).toHaveLength(3);
    [0.6, 0.7, 0.8].forEach((m, k) => expect(jumps[k]).toBeCloseTo(m, 4));
  });

  it('a root on the circle makes the winding number undefined', () => {
    expect(polynomialWinding([[1, 0]], 1).winding).toBeNull();
  });
});

describe('maze curves and the Koch snowflake', () => {
  it('maze boundaries are simple closed curves with the rooms inside', () => {
    for (const [n, seed] of [
      [3, 1],
      [6, 7],
      [10, 42],
    ]) {
      const { polygon, filled, size } = mazeCurve(n, seed);
      expect(selfIntersections(polygon)).toHaveLength(0);
      // Rooms (odd, odd) are always inside; the even-even corners always outside.
      for (let i = 0; i < size; i++) {
        for (let j = 0; j < size; j++) {
          const w = windingNumber(polygon, [i + 0.5, j + 0.5]);
          expect(w !== 0).toBe(filled[i][j]);
        }
      }
      // The area inside equals the number of filled cells: 2n² − 1 for a spanning tree.
      expect(Math.abs(signedArea(polygon))).toBe(2 * n * n - 1);
    }
  });

  it('the snowflake has 3·4ᵈ edges, perimeter 3(4/3)ᵈ and the exact area', () => {
    for (let d = 0; d <= KOCH_MAX_DEPTH; d++) {
      const s = kochSnowflake(d);
      expect(s).toHaveLength(3 * 4 ** d);
      expect(perimeter(s)).toBeCloseTo(kochPerimeter(d), 9);
      expect(signedArea(s)).toBeCloseTo(kochArea(d), 9);
    }
    expect(kochArea(40)).toBeCloseTo((2 * Math.sqrt(3)) / 5, 12);
    expect(selfIntersections(kochSnowflake(3), 1)).toHaveLength(0);
    expect(windingNumber(kochSnowflake(4), [0, 0])).toBe(1);
  });

  it('resampling keeps points on the curve', () => {
    const pts = resampleClosed(square, 40);
    expect(pts).toHaveLength(40);
    expect(pts[10]).toEqual([1, 0]);
  });
});

describe('the horned sphere skeleton', () => {
  it('has 2ᵏ − 1 rings after k stages', () => {
    for (let k = 1; k <= 5; k++) expect(hornedSphereRings(k)).toHaveLength(2 ** k - 1);
  });

  it('sibling rings, completed across their gaps, link once', () => {
    const rings = hornedSphereRings(3);
    for (let p = 0; p < rings.length; p++) {
      const kids = rings.filter((r) => r.parent === p);
      if (kids.length !== 2) continue;
      expect(Math.abs(Math.round(linkingNumber(fullCircle(kids[0]), fullCircle(kids[1]))))).toBe(1);
    }
  });

  it('the horns of different rings stay clear of each other, apart from where a child grows from its parent', () => {
    const rings = hornedSphereRings(3);
    for (let i = 0; i < rings.length; i++) {
      for (let j = i + 1; j < rings.length; j++) {
        if (rings[j].parent === i || rings[i].parent === j) continue;
        const a = hornPolylines(rings[i], 40).flat();
        const b = hornPolylines(rings[j], 40).flat();
        expect(polylineDistance(a, b)).toBeGreaterThan(rings[i].tube + rings[j].tube);
      }
    }
  });
});

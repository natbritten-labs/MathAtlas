import { describe, expect, it, vi } from 'vitest';
import { type Vec, angleAt, dist, distanceToSegment, insidePolygon, isSimplePolygon, polygonArea, vec } from '@/lib/geometry/core';
import {
  type ProofKind,
  PLIMPTON_322,
  SHAPE_AREA_FACTOR,
  YBC_7289,
  altitudeSplit,
  boxDiagonal,
  cosineGap,
  euclidTriple,
  fromSexagesimal,
  gcd,
  piecesArea,
  primitiveTriples,
  proofBounds,
  proofFigure,
  shapeArea,
  shapeOnSide,
  toSexagesimal,
  wholeThirdSide,
} from '@/lib/geometry/pythagoras';

vi.setConfig({ testTimeout: 30_000 });

/** A small deterministic generator, so failures can be replayed. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const KINDS: ProofKind[] = ['rearrangement', 'behold', 'windmill', 'garfield', 'similar'];
const LEGS: [number, number][] = [
  [3, 4],
  [4, 3],
  [1, 1],
  [1, 4.5],
  [4.5, 1],
  [2.2, 3.7],
];

function onAnyEdge(p: Vec, polygons: Vec[][], tol: number): boolean {
  return polygons.some((poly) => poly.some((q, i) => distanceToSegment(p, q, poly[(i + 1) % poly.length]) < tol));
}

/**
 * Sample points over the bounding box: away from every edge, each point inside
 * `target` must lie in exactly one of `parts`, and each point outside it in none.
 */
function expectTiling(parts: Vec[][], target: Vec[][], seed = 1, samples = 4000) {
  const all = [...parts, ...target];
  const xs = all.flat().map((p) => p.x);
  const ys = all.flat().map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const tol = 1e-6 * (x1 - x0 + y1 - y0);
  const random = rng(seed);
  let checked = 0;
  for (let i = 0; i < samples; i++) {
    const p = vec(x0 + (x1 - x0) * random(), y0 + (y1 - y0) * random());
    if (onAnyEdge(p, all, tol)) continue;
    const inTarget = target.some((poly) => insidePolygon(p, poly));
    const count = parts.filter((poly) => insidePolygon(p, poly)).length;
    expect(count).toBe(inTarget ? 1 : 0);
    checked++;
  }
  expect(checked).toBeGreaterThan(samples * 0.9);
}

const area = (points: Vec[]) => Math.abs(polygonArea(points));
const sumArea = (polys: Vec[][]) => polys.reduce((s, p) => s + area(p), 0);

describe('proof figures', () => {
  it('returns null for legs that are not positive and finite', () => {
    for (const kind of KINDS) {
      expect(proofFigure(kind, 0, 3, 0)).toBeNull();
      expect(proofFigure(kind, 3, -1, 0)).toBeNull();
      expect(proofFigure(kind, NaN, 3, 0)).toBeNull();
      expect(proofFigure(kind, 3, Infinity, 0)).toBeNull();
      expect(proofBounds(kind, 0, 1)).toBeNull();
    }
    expect(altitudeSplit(0, 1)).toBeNull();
  });

  it('keeps every piece rigid or area-preserving at every t, for random legs', () => {
    const random = rng(7);
    for (let trial = 0; trial < 40; trial++) {
      const a = 0.5 + 4 * random();
      const b = 0.5 + 4 * random();
      const c = Math.hypot(a, b);
      for (const kind of KINDS) {
        const first = proofFigure(kind, a, b, 0)!;
        for (let i = 0; i <= 20; i++) {
          const figure = proofFigure(kind, a, b, i / 20)!;
          figure.pieces.forEach((piece, k) => {
            expect(area(piece.points)).toBeCloseTo(area(first.pieces[k].points), 9);
            for (const p of piece.points) expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
            // A copy of the whole triangle keeps its three side lengths: the motion is rigid.
            if (piece.sides && kind !== 'similar') {
              const lengths = piece.points.map((p, j) => dist(p, piece.points[(j + 1) % 3]));
              const expected = piece.sides.map((s) => (s === 'a' ? a : s === 'b' ? b : c));
              lengths.forEach((l, j) => expect(l).toBeCloseTo(expected[j], 9));
            }
          });
        }
      }
    }
  });

  it('rearrangement: the big square less four triangles is c² at the start and a² + b² at the end', () => {
    for (const [a, b] of LEGS) {
      const c2 = a * a + b * b;
      const s = a + b;
      for (const t of [0, 0.4, 1]) {
        const f = proofFigure('rearrangement', a, b, t)!;
        expect(s * s - piecesArea(f.pieces)).toBeCloseTo(c2, 9);
      }
      const start = proofFigure('rearrangement', a, b, 0)!;
      const end = proofFigure('rearrangement', a, b, 1)!;
      expect(sumArea(start.start.map((r) => r.points))).toBeCloseTo(c2, 9);
      expect(sumArea(end.end.map((r) => r.points))).toBeCloseTo(c2, 9);
      // Pieces and uncovered regions tile the big square exactly once, at both ends.
      expectTiling([...start.pieces.map((p) => p.points), ...start.start.map((r) => r.points)], start.frames);
      expectTiling([...end.pieces.map((p) => p.points), ...end.end.map((r) => r.points)], end.frames);
    }
  });

  it('rearrangement: no two pieces ever overlap while they slide', () => {
    for (const [a, b] of LEGS) {
      for (let i = 0; i <= 30; i++) {
        const f = proofFigure('rearrangement', a, b, i / 30)!;
        expectTiling(
          f.pieces.map((p) => p.points),
          f.pieces.map((p) => p.points),
          i + 1,
          800,
        );
      }
    }
  });

  it('Behold!: five pieces fill the square on c, then two a × b rectangles and a square on |b − a|', () => {
    for (const [a, b] of LEGS) {
      const c2 = a * a + b * b;
      const start = proofFigure('behold', a, b, 0)!;
      const end = proofFigure('behold', a, b, 1)!;
      expect(piecesArea(start.pieces)).toBeCloseTo(c2, 9);
      expect(sumArea(end.end.map((r) => r.points))).toBeCloseTo((b - a) ** 2 + 2 * a * b, 9);
      expectTiling(start.pieces.map((p) => p.points), start.frames);
      expectTiling(end.pieces.map((p) => p.points), end.end.map((r) => r.points));
      if (a === b) expect(start.pieces).toHaveLength(4);
    }
  });

  it('Behold!: when a < b the end figure is the squares on a and b side by side', () => {
    const [a, b] = [2.2, 3.7];
    const end = proofFigure('behold', a, b, 1)!;
    const chair = [
      [vec(0, 0), vec(b, 0), vec(b, b), vec(0, b)],
      [vec(b, 0), vec(a + b, 0), vec(a + b, a), vec(b, a)],
    ];
    expectTiling(end.pieces.map((p) => p.points), chair, 5);
  });

  it('Euclid’s windmill: the squares on a and b become the two rectangles that fill the square on c', () => {
    for (const [a, b] of LEGS) {
      const start = proofFigure('windmill', a, b, 0)!;
      const end = proofFigure('windmill', a, b, 1)!;
      expect(area(end.pieces[0].points)).toBeCloseTo(a * a, 9);
      expect(area(end.pieces[1].points)).toBeCloseTo(b * b, 9);
      expect(area(end.frames[1])).toBeCloseTo(a * a + b * b, 9);
      expectTiling(start.pieces.map((p) => p.points), start.start.map((r) => r.points), 3);
      // At the end the pieces are exactly the rectangles the altitude cuts from the square on c.
      expectTiling(end.pieces.map((p) => p.points), [end.frames[1]], 4);
      end.pieces.forEach((piece, k) => expectTiling([piece.points], [end.end[k].points], 9 + k, 1500));
    }
  });

  it('Garfield’s trapezoid: two triangles and a right isosceles triangle on c tile it, area ½(a + b)²', () => {
    for (const [a, b] of LEGS) {
      const end = proofFigure('garfield', a, b, 1)!;
      const iso = end.end[0].points;
      expect(dist(iso[0], iso[1])).toBeCloseTo(Math.hypot(a, b), 9);
      expect(dist(iso[0], iso[2])).toBeCloseTo(Math.hypot(a, b), 9);
      expect(angleAt(iso[1], iso[0], iso[2])).toBeCloseTo(Math.PI / 2, 9);
      expect(area(end.frames[0])).toBeCloseTo((a + b) ** 2 / 2, 9);
      expectTiling([...end.pieces.map((p) => p.points), iso], end.frames);
    }
  });

  it('similar triangles: the altitude cuts two copies whose sides give a² = cp and b² = cq', () => {
    const random = rng(11);
    for (let trial = 0; trial < 50; trial++) {
      const a = 0.3 + 5 * random();
      const b = 0.3 + 5 * random();
      const { c, p, q } = altitudeSplit(a, b)!;
      expect(p + q).toBeCloseTo(c, 9);
      expect(c * p).toBeCloseTo(a * a, 9);
      expect(c * q).toBeCloseTo(b * b, 9);
    }
    for (const [a, b] of LEGS) {
      const start = proofFigure('similar', a, b, 0)!;
      const end = proofFigure('similar', a, b, 1)!;
      expectTiling(start.pieces.map((p) => p.points), start.frames);
      // At the end each copy lies on its hypotenuse, which is horizontal, with the right angle above.
      for (const piece of end.pieces) {
        const k = piece.sides!.findIndex((s) => s !== null);
        const [p, q] = [piece.points[k], piece.points[(k + 1) % 3]];
        expect(p.y).toBeCloseTo(q.y, 9);
        const apex = piece.points[(k + 2) % 3];
        expect(apex.y).toBeGreaterThan(p.y);
        expect(angleAt(p, apex, q)).toBeCloseTo(Math.PI / 2, 9);
        // And clear of the big triangle above.
        for (const v of piece.points) expect(v.y).toBeLessThan(-1e-6);
      }
      expectTiling(end.pieces.map((p) => p.points), end.pieces.map((p) => p.points), 2);
    }
  });

  it('bounds are finite and contain every figure for extreme legs', () => {
    for (const kind of KINDS) {
      for (const [a, b] of [...LEGS, [0.01, 10], [10, 0.01]] as [number, number][]) {
        const box = proofBounds(kind, a, b)!;
        expect([box.xMin, box.xMax, box.yMin, box.yMax].every(Number.isFinite)).toBe(true);
        for (const t of [0, 0.33, 0.5, 0.77, 1]) {
          for (const piece of proofFigure(kind, a, b, t)!.pieces) {
            for (const p of piece.points) {
              expect(p.x).toBeGreaterThanOrEqual(box.xMin - 0.05 * (a + b));
              expect(p.x).toBeLessThanOrEqual(box.xMax + 0.05 * (a + b));
              expect(p.y).toBeGreaterThanOrEqual(box.yMin - 0.05 * (a + b));
              expect(p.y).toBeLessThanOrEqual(box.yMax + 0.05 * (a + b));
            }
          }
        }
      }
    }
  });
});

describe('shapes on the sides', () => {
  const SHAPES = ['square', 'semicircle', 'equilateral', 'irregular'] as const;

  it('builds each shape outward with area factor × side²', () => {
    const P = vec(1, 2);
    const Q = vec(4, 6);
    const away = vec(0, 10);
    for (const shape of SHAPES) {
      const poly = shapeOnSide(shape, P, Q, away);
      const tol = shape === 'semicircle' ? 0.002 * shapeArea(shape, 5) : 1e-9;
      expect(Math.abs(area(poly) - shapeArea(shape, 5))).toBeLessThan(tol);
      expect(isSimplePolygon(poly)).toBe(true);
      // Every vertex is on the far side of the line PQ from `away`.
      for (const v of poly) {
        const s = (Q.x - P.x) * (v.y - P.y) - (Q.y - P.y) * (v.x - P.x);
        const sAway = (Q.x - P.x) * (away.y - P.y) - (Q.y - P.y) * (away.x - P.x);
        expect(s * sAway).toBeLessThanOrEqual(1e-9);
      }
    }
    expect(SHAPE_AREA_FACTOR.irregular).toBeGreaterThan(0.2);
    expect(shapeOnSide('square', P, P, away)).toEqual([]);
  });

  it('on a right triangle the shapes on the legs add up to the shape on the hypotenuse (Euclid VI.31)', () => {
    const random = rng(3);
    for (let trial = 0; trial < 30; trial++) {
      const a = 0.5 + 3 * random();
      const b = 0.5 + 3 * random();
      const c = Math.hypot(a, b);
      for (const shape of SHAPES) {
        expect(shapeArea(shape, a) + shapeArea(shape, b)).toBeCloseTo(shapeArea(shape, c), 9);
      }
    }
  });

  it('for any angle C, c² − (a² + b²) = −2ab cos C (the law of cosines)', () => {
    const random = rng(5);
    for (let trial = 0; trial < 50; trial++) {
      const C = vec(0, 0);
      const A = vec(3 * random() - 4, 3 * random() - 4);
      const B = vec(3 * random() + 0.5, 3 * random() - 4);
      const a = dist(C, B);
      const b = dist(C, A);
      const c = dist(A, B);
      expect(c * c - a * a - b * b).toBeCloseTo(cosineGap(a, b, angleAt(A, C, B)), 9);
    }
    expect(cosineGap(2, 3, Math.PI / 2)).toBeCloseTo(0, 12);
  });
});

describe('whole-number right triangles', () => {
  it('Euclid’s formula always gives a right triangle, primitive exactly when m, n are coprime and not both odd', () => {
    for (let m = 2; m <= 30; m++) {
      for (let n = 1; n < m; n++) {
        const t = euclidTriple(m, n)!;
        expect(t.a * t.a + t.b * t.b).toBe(t.c * t.c);
        const expected = gcd(m, n) === 1 && (m - n) % 2 === 1;
        expect(t.primitive).toBe(expected);
        expect(t.reason === 'primitive').toBe(expected);
        if (gcd(m, n) === 1 && m % 2 === 1 && n % 2 === 1) {
          expect(t.reason).toBe('both odd');
          expect(t.factor).toBe(2);
        }
      }
    }
    expect(euclidTriple(2, 1)).toMatchObject({ a: 3, b: 4, c: 5, primitive: true });
    expect(euclidTriple(3, 2)).toMatchObject({ a: 5, b: 12, c: 13 });
    expect(euclidTriple(1, 1)).toBeNull();
    expect(euclidTriple(2.5, 1)).toBeNull();
    expect(euclidTriple(3, 0)).toBeNull();
  });

  it('enumerates the same 158 primitive triples with c ≤ 1000 as a brute-force search', () => {
    const brute: string[] = [];
    for (let c = 1; c <= 1000; c++) {
      for (let a = 1; a < c; a++) {
        const b2 = c * c - a * a;
        const b = Math.round(Math.sqrt(b2));
        if (b * b === b2 && a < b && gcd(a, b) === 1) brute.push([a, b, c].join());
      }
    }
    const listed = primitiveTriples(1000).map((t) => [Math.min(t.a, t.b), Math.max(t.a, t.b), t.c].join());
    expect(brute).toHaveLength(158);
    expect(new Set(listed)).toEqual(new Set(brute));
    expect(listed).toHaveLength(158);
    expect(primitiveTriples(300)).toHaveLength(47);
    expect(primitiveTriples(4)).toEqual([]);
  });

  it('every row of Plimpton 322 (as reconstructed) has a whole-number third side', () => {
    const long = PLIMPTON_322.map((r) => wholeThirdSide(r.short, r.diagonal));
    expect(long).toEqual([120, 3456, 4800, 13500, 72, 360, 2700, 960, 600, 6480, 60, 2400, 240, 2700, 90]);
    // The rows run from nearly half a right angle to about 32°, steadily flatter.
    const angles = PLIMPTON_322.map((r, i) => Math.atan2(r.short, long[i]!));
    for (let i = 1; i < angles.length; i++) expect(angles[i]).toBeLessThan(angles[i - 1]);
    expect(wholeThirdSide(3, 4)).toBeNull();
    expect(wholeThirdSide(5, 3)).toBeNull();
    expect(wholeThirdSide(3, 5)).toBe(4);
  });

  it('writes and reads base 60', () => {
    expect(toSexagesimal(119)).toEqual([1, 59]);
    expect(toSexagesimal(12709)).toEqual([3, 31, 49]);
    expect(toSexagesimal(18541)).toEqual([5, 9, 1]);
    expect(toSexagesimal(0)).toEqual([0]);
    expect(fromSexagesimal([3, 31, 49], 3)).toBe(12709);
    const ybc = fromSexagesimal(YBC_7289);
    expect(ybc).toBeCloseTo(1.41421296, 8);
    expect(Math.abs(ybc - Math.SQRT2)).toBeLessThan(7e-7);
  });

  it('a box diagonal is Pythagoras twice', () => {
    expect(boxDiagonal(2, 3, 6)).toBe(7);
    expect(boxDiagonal(1, 2, 2)).toBe(3);
    expect(boxDiagonal(3, 4, 0)).toBe(5);
    expect(boxDiagonal(1.3, 2.1, 0.7)).toBeCloseTo(Math.hypot(Math.hypot(1.3, 2.1), 0.7), 12);
  });
});

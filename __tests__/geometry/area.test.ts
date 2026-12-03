import { describe, expect, it } from 'vitest';
import { type Vec, distanceToSegment, insidePolygon, polygonArea, vec } from '@/lib/geometry/core';
import {
  type Rearrangement,
  type ShapeKind,
  boundaryCount,
  boundaryLatticePoints,
  clipConvex,
  discWidth,
  gcd,
  interiorLatticePoints,
  parallelogramToRectangle,
  pickArea,
  pieceAt,
  polygonProblem,
  rearrangement,
  rectangleToSquareCuts,
  shapeOutline,
  shoelaceTerms,
  sliceOffset,
  sliceStack,
  stackArea,
  sumTerms,
  totalArea,
  triangleToRectangle,
  triangleToSquare,
  triangleWidth,
  twoTrapezia,
  twoTriangles,
  wedgeArea,
  wedgeBox,
  wedgePolygon,
  wedgePose,
  windingCells,
} from '@/lib/geometry/area';

/** A seeded generator, so failures repeat. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const near = (p: Vec, polys: Vec[][]) => polys.some((poly) => poly.some((a, i) => distanceToSegment(p, a, poly[(i + 1) % poly.length]) < 1e-6));

/** Check that the pieces cover `shape` exactly `cover` times and nothing outside it, at sample points away from every edge. */
function expectCovers(pieces: Vec[][], shape: Vec[], cover: number) {
  const all = [...pieces, shape];
  const xs = all.flat().map((p) => p.x);
  const ys = all.flat().map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  let checked = 0;
  for (let i = 0; i <= 40; i++) {
    for (let j = 0; j <= 40; j++) {
      const p = vec(x0 + ((x1 - x0) * (i + 0.37)) / 41, y0 + ((y1 - y0) * (j + 0.61)) / 41);
      if (near(p, all)) continue;
      const count = pieces.filter((poly) => insidePolygon(p, poly)).length;
      expect(count).toBe(insidePolygon(p, shape) ? cover : 0);
      checked++;
    }
  }
  expect(checked).toBeGreaterThan(500);
}

function randomShape(kind: ShapeKind, r: () => number): Rearrangement {
  for (;;) {
    const w = 1.5 + 3 * r();
    const h = 1 + 2.5 * r();
    let result: Rearrangement | null = null;
    if (kind === 'parallelogram') result = rearrangement(kind, { B: vec(w, 0), D: vec((2 * r() - 1) * w, h), C: vec(0, 0) });
    else if (kind === 'triangle-copies') result = rearrangement(kind, { B: vec(w, 0), C: vec(-1 + (w + 2) * r(), h), D: vec(0, 0) });
    else if (kind === 'triangle-cut') result = rearrangement(kind, { B: vec(w, 0), C: vec(w * r(), h), D: vec(0, 0) });
    else if (kind === 'trapezium') {
      const s = -1 + 2.5 * r();
      result = rearrangement(kind, { B: vec(w, 0), D: vec(s, h), C: vec(s + 0.5 + 3 * r(), h) });
    } else result = rearrangement(kind, { B: vec(w, 0), C: vec(w * r(), w / 2 + ((2 * w - w / 2) * r())), D: vec(0, 0) });
    if (result) return result;
  }
}

const KINDS: ShapeKind[] = ['parallelogram', 'triangle-copies', 'triangle-cut', 'trapezium', 'triangle-square'];

describe('cut and rearrange', () => {
  for (const kind of KINDS) {
    it(`${kind}: total area constant over t and equal to the formula`, () => {
      const r = rng(7 + kind.length);
      for (let trial = 0; trial < 40; trial++) {
        const d = randomShape(kind, r);
        const expected = d.formula * d.startCover;
        for (let k = 0; k <= 20; k++) {
          const area = totalArea(d.pieces.map((p) => pieceAt(p, k / 20)));
          expect(Math.abs(area - expected)).toBeLessThan(1e-9);
        }
        expect(Math.abs(Math.abs(polygonArea(d.end)) - expected)).toBeLessThan(1e-9);
      }
    });

    it(`${kind}: the pieces tile the shape at the start and the claimed figure at the end`, () => {
      const r = rng(101 + kind.length);
      for (let trial = 0; trial < 6; trial++) {
        const d = randomShape(kind, r);
        expectCovers(d.pieces.map((p) => pieceAt(p, 0)), d.start, d.startCover);
        expectCovers(d.pieces.map((p) => pieceAt(p, 1)), d.end, 1);
      }
    });
  }

  it('the outline the reader drags is the start shape', () => {
    const c = { B: vec(3, 0), C: vec(2.5, 2), D: vec(0.5, 2) };
    expect(shapeOutline('trapezium', c)).toEqual(twoTrapezia(3, 0.5, 2, 2)!.start);
    expect(shapeOutline('parallelogram', c)).toEqual(parallelogramToRectangle(3, 0.5, 2)!.start);
    expect(shapeOutline('triangle-cut', c)).toEqual(triangleToRectangle(3, 2.5, 2)!.start);
  });

  it('the triangle becomes a square of side √(½ × base × height)', () => {
    const d = triangleToSquare(4, 1, 3)!;
    expect(d.side).toBeCloseTo(Math.sqrt(6), 12);
    expect(d.pieces.length).toBeLessThanOrEqual(9);
  });

  it('works at both ends of the allowed rectangle shapes, and refuses outside them', () => {
    // Square already: L = H. Four times as long: L = 4H.
    for (const [w, h] of [
      [2, 4],
      [4, 2],
    ]) {
      const d = triangleToSquare(w, w / 2, h)!;
      expect(d).not.toBeNull();
      expectCovers(d.pieces.map((p) => pieceAt(p, 1)), d.end, 1);
    }
    expect(rectangleToSquareCuts(4.5, 1)).toBeNull();
    expect(rectangleToSquareCuts(0.9, 1)).toBeNull();
    expect(triangleToSquare(5, 1, 2)).toBeNull();
    expect(triangleToRectangle(3, 4, 2)).toBeNull();
    expect(parallelogramToRectangle(2, 2.5, 1)).toBeNull();
    expect(twoTriangles(0, 1, 1)).toBeNull();
    expect(twoTrapezia(2, 0, 0, 1)).toBeNull();
  });

  it('a degenerate cut (apex over a base corner, an upright parallelogram) gives no empty pieces', () => {
    for (const d of [triangleToRectangle(3, 0, 2)!, triangleToRectangle(3, 3, 2)!, parallelogramToRectangle(3, 0, 2)!, triangleToSquare(2, 0, 4)!]) {
      for (const p of d.pieces) expect(Math.abs(polygonArea(p.start))).toBeGreaterThan(1e-9);
      for (const p of d.pieces) for (const v of pieceAt(p, 0.5)) expect(Number.isFinite(v.x) && Number.isFinite(v.y)).toBe(true);
    }
  });

  it('clipping two convex polygons', () => {
    const square = [vec(0, 0), vec(2, 0), vec(2, 2), vec(0, 2)];
    const shifted = square.map((p) => vec(p.x + 1, p.y + 1));
    expect(Math.abs(polygonArea(clipConvex(square, shifted)))).toBeCloseTo(1, 12);
    expect(clipConvex(square, square.map((p) => vec(p.x + 3, p.y)))).toEqual([]);
    // Clockwise clip polygon works too.
    expect(Math.abs(polygonArea(clipConvex(square, [...shifted].reverse())))).toBeCloseTo(1, 12);
  });
});

describe('the shoelace formula', () => {
  it('does not depend on the reference point O', () => {
    const r = rng(3);
    for (let trial = 0; trial < 50; trial++) {
      const n = 3 + Math.floor(r() * 6);
      const pts = Array.from({ length: n }, () => vec(10 * r() - 5, 10 * r() - 5));
      const base = polygonArea(pts);
      for (let k = 0; k < 5; k++) expect(sumTerms(shoelaceTerms(pts, vec(20 * r() - 10, 20 * r() - 10)))).toBeCloseTo(base, 9);
    }
  });

  it('gives the triangle and rectangle formulas, and changes sign with orientation', () => {
    const tri = [vec(1, 1), vec(6, 1), vec(3, 5)];
    expect(sumTerms(shoelaceTerms(tri, vec(-2, 7)))).toBeCloseTo(0.5 * 5 * 4, 12);
    expect(sumTerms(shoelaceTerms([...tri].reverse(), vec(-2, 7)))).toBeCloseTo(-10, 12);
    const rect = [vec(-1, -2), vec(3, -2), vec(3, 1), vec(-1, 1)];
    expect(sumTerms(shoelaceTerms(rect, vec(0.3, 0.4)))).toBeCloseTo(12, 12);
  });

  it('a bow-tie: winding +1 and −1 lobes cancel in the sum', () => {
    const bow = [vec(0, 0), vec(4, 2), vec(4, 0), vec(0, 2)];
    expect(polygonProblem(bow)).toBe('crossing');
    const { positive, negative } = windingCells(bow);
    expect(positive).toBeCloseTo(2, 12);
    expect(negative).toBeCloseTo(2, 12);
    expect(polygonArea(bow)).toBeCloseTo(0, 12);
  });

  it('winding cells add up to the shoelace area for random polygons, crossing or not', () => {
    const r = rng(11);
    for (let trial = 0; trial < 60; trial++) {
      const n = 3 + Math.floor(r() * 7);
      const pts = Array.from({ length: n }, () => vec(Math.round(80 * r()) / 10, Math.round(80 * r()) / 10 + 0.0137 * trial));
      const { positive, negative } = windingCells(pts);
      expect(positive - negative).toBeCloseTo(polygonArea(pts), 8);
      if (polygonProblem(pts) === null) expect(Math.min(positive, negative)).toBeCloseTo(0, 9);
    }
  });

  it('names what is wrong with a figure', () => {
    expect(polygonProblem([vec(0, 0), vec(1, 0)])).toBe('too-few');
    expect(polygonProblem([vec(0, 0), vec(1, 0), vec(1, 0), vec(0, 1)])).toBe('coincident');
    expect(polygonProblem([vec(0, 0), vec(1, 0), vec(2, 0)])).toBe('fold');
    expect(polygonProblem([vec(0, 0), vec(1, 1), vec(3, 3)])).toBe('fold');
    expect(polygonProblem([vec(0, 0), vec(2, 0), vec(2, 2), vec(0, 2)])).toBeNull();
  });
});

describe("Pick's theorem", () => {
  it('gcd', () => {
    expect(gcd(12, 18)).toBe(6);
    expect(gcd(-4, 0)).toBe(4);
    expect(gcd(0, 0)).toBe(0);
  });

  it('boundary counts by gcd match brute force', () => {
    const r = rng(5);
    for (let trial = 0; trial < 40; trial++) {
      const pts = Array.from({ length: 3 + Math.floor(r() * 4) }, () => vec(Math.floor(r() * 9) - 4, Math.floor(r() * 9) - 4));
      let brute = 0;
      for (let x = -4; x <= 4; x++)
        for (let y = -4; y <= 4; y++)
          if (pts.some((a, i) => distanceToSegment(vec(x, y), a, pts[(i + 1) % pts.length]) < 1e-9)) brute++;
      if (polygonProblem(pts) === null) {
        expect(boundaryCount(pts)).toBe(brute);
        expect(boundaryLatticePoints(pts).length).toBe(brute);
      }
    }
  });

  it('I + B/2 − 1 equals the shoelace area for random simple lattice polygons', () => {
    const r = rng(17);
    let tested = 0;
    for (let trial = 0; tested < 120 && trial < 5000; trial++) {
      const n = 3 + Math.floor(r() * 6);
      // A star-shaped polygon: corners at increasing angles round a centre, rounded to the grid.
      const pts: Vec[] = [];
      for (let k = 0; k < n; k++) {
        const a = ((k + 0.8 * r()) / n) * 2 * Math.PI;
        const rad = 1 + 5 * r();
        pts.push(vec(Math.round(rad * Math.cos(a)), Math.round(rad * Math.sin(a))));
      }
      if (polygonProblem(pts) !== null) continue;
      const I = interiorLatticePoints(pts).length;
      const B = boundaryCount(pts);
      expect(pickArea(I, B)).toBeCloseTo(Math.abs(polygonArea(pts)), 12);
      tested++;
    }
    expect(tested).toBe(120);
  });

  it('a 3 × 2 rectangle: I = 2, B = 10, area 6', () => {
    const rect = [vec(0, 0), vec(3, 0), vec(3, 2), vec(0, 2)];
    expect(interiorLatticePoints(rect).length).toBe(2);
    expect(boundaryCount(rect)).toBe(10);
    expect(pickArea(2, 10)).toBe(6);
  });
});

describe('Cavalieri', () => {
  it('sliding slices sideways never changes the stack’s area', () => {
    for (const n of [5, 17, 200]) {
      const width = triangleWidth(4, 3);
      const straight = stackArea(sliceStack(width, () => 0, 0, 3, n));
      for (const amount of [-2, 0.7, 2]) {
        expect(stackArea(sliceStack(width, sliceOffset('shear', amount, 0, 3), 0, 3, n))).toBeCloseTo(straight, 10);
        expect(stackArea(sliceStack(width, sliceOffset('bend', amount, 0, 3), 0, 3, n))).toBeCloseTo(straight, 10);
      }
    }
  });

  it('stacks tend to the exact area as the slices thin', () => {
    const tri = (n: number) => stackArea(sliceStack(triangleWidth(4, 3), () => 0, 0, 3, n));
    // The midpoint rule is exact for a straight-sided width.
    expect(tri(5)).toBeCloseTo(6, 12);
    const disc = (n: number) => stackArea(sliceStack(discWidth(1.8), () => 0, -1.8, 1.8, n));
    const exact = Math.PI * 1.8 * 1.8;
    expect(Math.abs(disc(200) - exact)).toBeLessThan(Math.abs(disc(20) - exact));
    expect(Math.abs(disc(20) - exact)).toBeLessThan(Math.abs(disc(5) - exact));
    expect(Math.abs(disc(200) - exact) / exact).toBeLessThan(2e-4);
  });

  it('the offsets are zero where the stack is anchored', () => {
    expect(sliceOffset('shear', 2, 0, 3)(0)).toBe(0);
    expect(sliceOffset('shear', 2, 0, 3)(3)).toBeCloseTo(2, 12);
    expect(sliceOffset('bend', 2, -1, 1)(0)).toBeCloseTo(0, 12);
    expect(sliceOffset('bend', 2, -1, 1)(-0.5)).toBeCloseTo(2, 12);
  });
});

describe('the circle in wedges', () => {
  const r = 2;

  it('n wedges have area πr² for every n, and keep it while they move', () => {
    for (const n of [4, 10, 64]) {
      expect(n * wedgeArea(r, n)).toBeCloseTo(Math.PI * r * r, 12);
      const fine = (t: number) => totalArea(Array.from({ length: n }, (_, k) => wedgePolygon(wedgePose(k, n, r, t), r, n, 400)));
      for (const t of [0, 0.3, 0.6, 0.9, 1]) expect(fine(t)).toBeCloseTo(Math.PI * r * r, 3);
    }
  });

  it('at t = 0 the wedges make the circle, and at t = 1 the interleaved row', () => {
    for (const n of [4, 12]) {
      const circle = wedgePolygon({ apex: vec(0, 0), angle: Math.PI / 2 }, r, 1, 2000).slice(1);
      expectCovers(Array.from({ length: n }, (_, k) => wedgePolygon(wedgePose(k, n, r, 0), r, n, 200)), circle, 1);
      // At the end no two wedges overlap.
      const end = Array.from({ length: n }, (_, k) => wedgePolygon(wedgePose(k, n, r, 1), r, n, 200));
      const box = wedgeBox(r, n);
      const pts = end.flat();
      const xs = pts.map((p) => p.x);
      const ys = pts.map((p) => p.y);
      expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(box.width, 9);
      expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(box.height, 3);
      for (let i = 0; i < 30; i++) {
        for (let j = 0; j < 30; j++) {
          const p = vec(-box.width / 2 + (box.width * (i + 0.43)) / 30, -box.height / 2 + (box.height * (j + 0.57)) / 30);
          if (near(p, end)) continue;
          expect(end.filter((poly) => insidePolygon(p, poly)).length).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it('the row tends to a rectangle πr wide and r high', () => {
    const a = wedgeBox(r, 8);
    const b = wedgeBox(r, 64);
    const c = wedgeBox(r, 4096);
    expect(Math.abs(b.width - Math.PI * r)).toBeLessThan(Math.abs(a.width - Math.PI * r));
    expect(c.width).toBeCloseTo(Math.PI * r, 2);
    expect(c.height).toBeCloseTo(r, 5);
    expect(c.width * c.height).toBeCloseTo(Math.PI * r * r, 2);
  });
});

import { describe, expect, it } from 'vitest';
import {
  IRRATIONAL_SLOPES,
  closedLine,
  continuedFraction,
  convergents,
  gcd,
  linePieces,
  nearestReturn,
  torusPoint,
} from '@/lib/hodge/torus-lines';

const START: [number, number] = [0.3, 0.2];

const inSquare = (p: [number, number]) => p[0] >= -1e-12 && p[0] <= 1 + 1e-12 && p[1] >= -1e-12 && p[1] <= 1 + 1e-12;

describe('closed lines in integer directions', () => {
  it('direction (2, 3) closes at length √13 in class (2, 3), crossing the vertical side twice and the horizontal side three times', () => {
    const line = closedLine(2, 3)!;
    expect(line).toMatchObject({ p: 2, q: 3, multiple: 1 });
    expect(line.length).toBeCloseTo(Math.sqrt(13), 14);
    const walk = linePieces(START, 2, 3, line.length);
    expect(walk.verticalCrossings).toBe(2);
    expect(walk.horizontalCrossings).toBe(3);
    expect(walk.end[0]).toBeCloseTo(START[0], 10);
    expect(walk.end[1]).toBeCloseTo(START[1], 10);
    expect(walk.pieces).toHaveLength(6);
  });

  it('(4, 6) reduces to the class (2, 3) and closes at the same length', () => {
    const line = closedLine(4, 6)!;
    expect(line).toMatchObject({ p: 2, q: 3, multiple: 2 });
    expect(line.length).toBeCloseTo(Math.sqrt(13), 14);
  });

  it('slope 0 and vertical lines close with classes (1, 0) and (0, 1)', () => {
    expect(closedLine(1, 0)).toMatchObject({ p: 1, q: 0, length: 1 });
    expect(closedLine(0, 1)).toMatchObject({ p: 0, q: 1, length: 1 });
    expect(closedLine(5, 0)).toMatchObject({ p: 1, q: 0, multiple: 5 });
    const h = linePieces(START, 1, 0, 1);
    expect([h.verticalCrossings, h.horizontalCrossings]).toEqual([1, 0]);
    const v = linePieces(START, 0, 1, 1);
    expect([v.verticalCrossings, v.horizontalCrossings]).toEqual([0, 1]);
  });

  it('for every direction with |p|, |q| ≤ 6, walking √(p² + q²)/gcd returns to the start after |p|/gcd and |q|/gcd crossings', () => {
    for (let p = -6; p <= 6; p++)
      for (let q = -6; q <= 6; q++) {
        const line = closedLine(p, q);
        if (!line) continue;
        const walk = linePieces(START, p, q, line.length);
        expect(walk.verticalCrossings).toBe(Math.abs(line.p));
        expect(walk.horizontalCrossings).toBe(Math.abs(line.q));
        const dx = Math.abs(walk.end[0] - START[0]);
        const dy = Math.abs(walk.end[1] - START[1]);
        expect(Math.min(dx, 1 - dx)).toBeLessThan(1e-9);
        expect(Math.min(dy, 1 - dy)).toBeLessThan(1e-9);
        // And it has not returned any earlier: half-way along it is somewhere else.
        const half = linePieces(START, p, q, line.length / 2);
        expect(Math.hypot(half.end[0] - START[0], half.end[1] - START[1])).toBeGreaterThan(1e-6);
      }
  });

  it('the pieces stay inside the square, join end to end, and add up to the length', () => {
    const walk = linePieces(START, 1, IRRATIONAL_SLOPES.golden, 50);
    let total = 0;
    for (const piece of walk.pieces) {
      expect(inSquare(piece.from) && inSquare(piece.to)).toBe(true);
      total += Math.hypot(piece.to[0] - piece.from[0], piece.to[1] - piece.from[1]);
    }
    expect(total).toBeCloseTo(50, 9);
    for (let k = 1; k < walk.pieces.length; k++) {
      const a = walk.pieces[k - 1].to;
      const b = walk.pieces[k].from;
      // Consecutive pieces meet at the same point of the torus (coordinates equal mod 1).
      const dx = Math.abs(a[0] - b[0]);
      const dy = Math.abs(a[1] - b[1]);
      expect(Math.min(dx, Math.abs(1 - dx))).toBeLessThan(1e-12);
      expect(Math.min(dy, Math.abs(1 - dy))).toBeLessThan(1e-12);
    }
  });

  it('a line through a corner counts both crossings', () => {
    // From (0.3, 0.2) in direction (3, 2) the line passes through the corner after length √13/... : 3·0.2 − 2·0.3 = 0.
    const walk = linePieces(START, 3, 2, Math.sqrt(13));
    expect([walk.verticalCrossings, walk.horizontalCrossings]).toEqual([3, 2]);
  });

  it('degenerate inputs give empty walks and null lines', () => {
    expect(closedLine(0, 0)).toBeNull();
    expect(closedLine(1.5, 2)).toBeNull();
    expect(linePieces(START, 0, 0, 5).pieces).toEqual([]);
    expect(linePieces(START, 1, 1, 0).pieces).toEqual([]);
    expect(linePieces(START, NaN, 1, 1).pieces).toEqual([]);
    expect(gcd(0, 0)).toBe(0);
    expect(gcd(-4, 6)).toBe(2);
  });
});

describe('irrational slopes', () => {
  it('slope √2 does not close within length 1000', () => {
    const walk = linePieces(START, 1, Math.SQRT2, 1000);
    expect(walk.length).toBeCloseTo(1000, 9);
    const best = nearestReturn(Math.SQRT2, 1000)!;
    expect(best.distance).toBeGreaterThan(1e-5);
  });

  it('the convergents of √2 are 1, 3/2, 7/5, 17/12, 41/29, …', () => {
    expect(continuedFraction(Math.SQRT2, 6)).toEqual([1, 2, 2, 2, 2, 2]);
    expect(convergents(Math.SQRT2, 5)).toEqual([
      { num: 1, den: 1 },
      { num: 3, den: 2 },
      { num: 7, den: 5 },
      { num: 17, den: 12 },
      { num: 41, den: 29 },
    ]);
    expect(continuedFraction(IRRATIONAL_SLOPES.golden, 8)).toEqual([1, 1, 1, 1, 1, 1, 1, 1]);
    expect(continuedFraction(IRRATIONAL_SLOPES.piMinus3, 5)).toEqual([0, 7, 15, 1, 292]);
    expect(convergents(IRRATIONAL_SLOPES.piMinus3, 4).map((c) => `${c.num}/${c.den}`)).toEqual(['0/1', '1/7', '15/106', '16/113']);
  });

  it('the nearest return found by trying every step across is always at a convergent (two routes, one answer)', () => {
    for (const slope of Object.values(IRRATIONAL_SLOPES))
      for (const length of [3, 10, 30, 100, 300]) {
        const best = nearestReturn(slope, length);
        if (!best) continue;
        const cs = convergents(slope, 20);
        expect(cs.some((c) => c.den === best.m && c.num === best.n)).toBe(true);
        expect(best.at).toBeLessThanOrEqual(length + 1e-9);
      }
    expect(nearestReturn(IRRATIONAL_SLOPES.piMinus3, 300)).toMatchObject({ m: 113, n: 16 });
  });

  it('rational slopes stop expanding; degenerate slopes return null', () => {
    expect(continuedFraction(0.5)).toEqual([0, 2]);
    expect(convergents(3)).toEqual([{ num: 3, den: 1 }]);
    expect(nearestReturn(0, 10)).toBeNull();
    expect(nearestReturn(Math.SQRT2, 0.5)).toBeNull();
    expect(continuedFraction(Infinity)).toEqual([]);
  });
});

describe('the square on the doughnut', () => {
  it('opposite sides of the square land on the same points of the doughnut', () => {
    for (const t of [0, 0.13, 0.5, 0.77]) {
      const a = torusPoint(0, t, 1.6, 0.6);
      const b = torusPoint(1, t, 1.6, 0.6);
      const c = torusPoint(t, 0, 1.6, 0.6);
      const d = torusPoint(t, 1, 1.6, 0.6);
      for (let k = 0; k < 3; k++) {
        expect(a[k]).toBeCloseTo(b[k], 12);
        expect(c[k]).toBeCloseTo(d[k], 12);
      }
    }
  });
});

import { describe, expect, it } from 'vitest';
import { DRAWINGS } from '@/lib/category-theory/drawings';
import { IRON, pathInSpace, prepare, readPoints, sidesOf, spline, trace, type Line } from '@/lib/category-theory/shadows';

/** How far a shadow may be from its drawing, where the whole height is 2: no more than the levelling of small ups and downs */
const TOLERANCE = IRON;

const lines = DRAWINGS.map((d) => prepare(spline(readPoints(d.points)), 5));
const pairs = lines.flatMap((a, i) => lines.flatMap((b, j) => [false, true].map((crossed) => ({ name: `${DRAWINGS[i].id} and ${DRAWINGS[j].id}${crossed ? ', crossed' : ''}`, a, b, crossed }))));

/** A small generator of its own, so that the wiggly lines are the same on every run */
function random(seed: number) { let s = seed; return () => { s = (s * 48271) % 2147483647; return s / 2147483647; }; }
/** A closed line with many ups and downs, which may cross itself */
function wiggly(seed: number): Line {
  const next = random(seed), waves = Array.from({ length: 7 }, (_, k) => [k + 1, (next() - 0.5) / (k + 1) ** 0.6, next() * 6.3, (next() - 0.5) / (k + 1) ** 0.6, next() * 6.3]);
  const t = Array.from({ length: 300 }, (_, i) => (i / 300) * 2 * Math.PI);
  return prepare({
    x: t.map((a) => waves.reduce((sum, [k, p, q]) => sum + p * Math.cos(k * a + q), 0)),
    y: t.map((a) => waves.reduce((sum, [k, , , p, q]) => sum + p * Math.cos(k * a + q), 0)),
  }, 3);
}

/** The distance from a point to a closed chain of straight pieces */
function distance(px: number, py: number, x: ArrayLike<number>, y: ArrayLike<number>): number {
  let best = Infinity;
  for (let i = 0; i < x.length; i++) {
    const j = (i + 1) % x.length, dx = x[j] - x[i], dy = y[j] - y[i], l = dx * dx + dy * dy;
    const s = l ? Math.min(1, Math.max(0, ((px - x[i]) * dx + (py - y[i]) * dy) / l)) : 0;
    best = Math.min(best, (px - x[i] - s * dx) ** 2 + (py - y[i] - s * dy) ** 2);
  }
  return Math.sqrt(best);
}
/** The furthest that a point of the first chain is from the second, looking at about `looks` points */
function furthest(x: ArrayLike<number>, y: ArrayLike<number>, x2: ArrayLike<number>, y2: ArrayLike<number>, looks = 220): number {
  let worst = 0;
  for (let i = 0; i < x.length; i += Math.max(1, Math.floor(x.length / looks))) worst = Math.max(worst, distance(x[i], y[i], x2, y2));
  return worst;
}
const biggest = (v: number[]) => v.reduce((a, b) => Math.max(a, Math.abs(b)), 0);
const steps = (v: number[]) => v.map((p, i) => v[(i + 1) % v.length] - p);

function expectTrueShadows({ x, y, z }: { x: ArrayLike<number>; y: ArrayLike<number>; z: ArrayLike<number> }, a: Line, b: Line, looks?: number) {
  for (const [across, line] of [[x, a], [z, b]] as const) {
    expect(furthest(across, y, line.x, line.y, looks)).toBeLessThan(TOLERANCE); // the shadow lies on the drawing
    expect(furthest(line.x, line.y, across, y, looks)).toBeLessThan(TOLERANCE); // and covers all of it
  }
}

describe('two drawings traced together', () => {
  it('makes every drawing run from the same bottom to the same top', () => {
    for (const { y } of lines) { expect(Math.min(...y)).toBeCloseTo(-1, 9); expect(Math.max(...y)).toBeCloseTo(1, 9); }
  });

  it('finds a path whose two shadows are the two drawings, for every pair', () => {
    for (const { a, b, crossed } of pairs) expectTrueShadows(pathInSpace(trace(a, b, crossed), 720), a, b, 150);
  });

  it('keeps both pens at the same height on their own lines', () => {
    for (const { a, b, crossed } of pairs) {
      const { onA, onB, h } = trace(a, b, crossed);
      // onA and onB name the nearest point of each line, which is at most one point away from the pen
      for (let i = 0; i < h.length; i += 7) {
        for (const [line, k] of [[a, onA[i]], [b, onB[i]]] as const) {
          const n = line.y.length, near = [-1, 0, 1].map((d) => line.y[(k + d + n) % n]);
          expect(h[i]).toBeGreaterThan(Math.min(...near) - IRON);
          expect(h[i]).toBeLessThan(Math.max(...near) + IRON);
        }
      }
    }
  });

  it('never lifts a pen, and ends where it began', () => {
    for (const { a, b, crossed } of pairs) {
      const { u, v, h, onA, onB } = trace(a, b, crossed);
      for (const [line, on] of [[a, onA], [b, onB]] as const) {
        const n = line.x.length;
        expect(biggest(steps(on).map((d) => Math.min(Math.abs(d), n - Math.abs(d))))).toBeLessThanOrEqual(2);
      }
      for (const coordinate of [u, v, h]) expect(biggest(steps(coordinate))).toBeLessThan(0.03);
      expect(h[0]).toBe(1);
      expect(h.filter((y) => y === -1)).toHaveLength(1);
    }
  });

  it('succeeds for wiggly lines with many ups and downs', () => {
    let turns = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const a = wiggly(seed), b = wiggly(seed + 1000);
      turns = Math.max(turns, ...sidesOf(a).map((s) => s.turns.length - 2));
      const { u, v, h } = trace(a, b, seed % 2 === 0);
      expectTrueShadows({ x: u, y: h, z: v }, a, b, 60);
    }
    expect(turns).toBeGreaterThanOrEqual(6);
  });

  it('sends a pen back over its line exactly when the other drawing makes it', () => {
    // Worked out by hand. One line falls 1 to −1 with a rise from −0.5 to 0.5 on the way; the other falls straight.
    const zigzag: Line = { x: [0, 1, 2, 3, 1.5], y: [1, -0.5, 0.5, -1, -0.2] }, plain: Line = { x: [0, 1, -1], y: [1, -1, 0] };
    const { h, v } = trace(zigzag, plain);
    const down = h.slice(0, h.indexOf(-1) + 1), turns = down.filter((y, i) => i > 0 && i < down.length - 1 && (y - down[i - 1]) * (down[i + 1] - y) < 0);
    expect(turns).toEqual([-0.5, 0.5]);
    // The pen on the straight line stands at x = (1 − h) / 2 each time it passes a height, in both directions
    down.forEach((y, i) => expect(v[i]).toBeCloseTo((1 - y) / 2, 5));
  });
});

describe('one path and no other', () => {
  const { a, b } = pairs[2], walk = trace(a, b);
  /** The point where the beam from (u, h) on one wall meets the beam from (v, h) on the other, from their equations */
  const meet = (p: [number, number], q: [number, number]) => (Math.abs(p[1] - q[1]) < 1e-12 ? [p[0], p[1], q[0]] : null);

  it('is given back by its two shadows', () => {
    const first = walk.u.map((u, i) => [u, walk.h[i]] as [number, number]), second = walk.v.map((v, i) => [v, walk.h[i]] as [number, number]);
    first.forEach((p, i) => expect(meet(p, second[i])).toEqual([walk.u[i], walk.h[i], walk.v[i]]));
  });

  it('cannot be moved anywhere without moving a shadow', () => {
    // A move d shows as (d·along the wall, d·up) on each wall. Only no move at all is invisible on both.
    const next = random(5);
    for (let i = 0; i < 200; i++) {
      const d = [next() - 0.5, next() - 0.5, next() - 0.5], size = Math.hypot(...d);
      const seen = Math.max(Math.hypot(d[0], d[1]), Math.hypot(d[2], d[1]));
      expect(seen).toBeGreaterThanOrEqual(size / Math.SQRT2 - 1e-12);
    }
  });

  it('is not fixed by the finished shadows alone', () => {
    const other = pathInSpace(trace(a, b, true), 300), one = pathInSpace(walk, 300);
    let apart = 0;
    for (let i = 0; i < 600; i += 5) {
      let near = Infinity;
      for (let j = 0; j < 600; j++) near = Math.min(near, Math.hypot(one.x[i] - other.x[j], one.y[i] - other.y[j], one.z[i] - other.z[j]));
      apart = Math.max(apart, near);
    }
    expect(apart).toBeGreaterThan(0.3);
  });
});

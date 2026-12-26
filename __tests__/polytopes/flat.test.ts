import { describe, expect, it } from 'vitest';
import { area, clip, common, crossesItself, flip, hull2, hullSteps, inside, kernel, lit, mixedArea, nearest, perimeter, pockets, polar, regular, rotate, roundness, route, shift, stretch, sum, symmetrise, tidy, type P2 } from '@/lib/polytopes/flat';
import { caratheodory, centrePoint, depth, fairCut, helly, sides, tverberg } from '@/lib/polytopes/crowds';
import { random } from '@/lib/polytopes/vec';

const cloud = (n: number, seed: number): P2[] => {
  const r = random(seed);
  return Array.from({ length: n }, () => [r() * 2 - 1, r() * 2 - 1]);
};
const square: P2[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const L: P2[] = [[0, 0], [3, 0], [3, 1], [1, 1], [1, 3], [0, 3]];

describe('hulls in the plane', () => {
  it('finds the same hull three ways, with turns to count', () => {
    for (let s = 1; s < 12; s++) {
      const pts = cloud(s * 7, s);
      const want = new Set(hull2(pts).map(String));
      for (const m of ['wrap', 'scan', 'quick'] as const) {
        const f = hullSteps(pts, m);
        const last = f[f.length - 1];
        expect(new Set(last.chain.map((i) => String(pts[i])))).toEqual(want);
        expect(area(last.chain.map((i) => pts[i]))).toBeCloseTo(area(hull2(pts)), 9);
        expect(last.tests).toBeGreaterThan(0);
      }
    }
  });
  it('is not upset by grids, repeats or lines', () => {
    const grid = Array.from({ length: 25 }, (_, i): P2 => [i % 5, Math.floor(i / 5)]);
    expect(hull2([...grid, ...grid])).toHaveLength(4);
    for (const m of ['wrap', 'scan', 'quick'] as const) {
      expect(hullSteps(grid, m).at(-1)!.chain).toHaveLength(4);
      expect(hullSteps([[0, 0], [1, 1], [2, 2], [3, 3]], m).length).toBeGreaterThan(0);
      expect(hullSteps([[0, 0]], m)).toHaveLength(1);
    }
  });
});
describe('cutting, adding and pairing', () => {
  it('adds shapes: a square and a square, and the mixed area formula', () => {
    expect(area(sum(square, square))).toBeCloseTo(16, 12);
    const [a, b] = [hull2(cloud(9, 4)), hull2(cloud(7, 5))];
    const brute = hull2(a.flatMap((p) => b.map((q): P2 => [p[0] + q[0], p[1] + q[1]])));
    expect(area(sum(a, b))).toBeCloseTo(area(brute), 10);
    expect(perimeter(sum(a, b))).toBeCloseTo(perimeter(a) + perimeter(b), 10);
    for (const t of [0.3, 1, 2.5]) expect(area(sum(a, stretch(b, t)))).toBeCloseTo(area(a) + 2 * t * mixedArea(a, b) + t * t * area(b), 9);
    // Brunn–Minkowski, with equality for copies.
    expect(Math.sqrt(area(sum(a, b)))).toBeGreaterThan(Math.sqrt(area(a)) + Math.sqrt(area(b)) - 1e-12);
    expect(Math.sqrt(area(sum(a, stretch(a, 0.4))))).toBeCloseTo(1.4 * Math.sqrt(area(a)), 10);
  });
  it('gives a polar partner that comes back, with product of areas at least 8 for symmetric shapes', () => {
    expect(area(square) * area(polar(square)!)).toBeCloseTo(8, 12);
    expect(area(regular(400)) * area(polar(regular(400))!)).toBeCloseTo(Math.PI ** 2, 2);
    const p = hull2([...cloud(8, 9), ...cloud(8, 9).map(([x, y]): P2 => [-x, -y])]);
    const back = polar(polar(p)!)!;
    expect(area(back)).toBeCloseTo(area(p), 9);
    const product = area(p) * area(polar(p)!);
    expect(product).toBeGreaterThan(8);
    expect(product).toBeLessThan(Math.PI ** 2);
    expect(polar(shift(square, [5, 0]))).toBeNull();
  });
  it('intersects, clips and separates', () => {
    expect(area(common(square, shift(square, [1, 1])))).toBeCloseTo(1, 12);
    expect(common(square, shift(square, [3, 0]))).toHaveLength(0);
    expect(area(clip(square, [1, 0], 0))).toBeCloseTo(2, 12);
    expect(nearest(square, shift(square, [5, 5])).gap).toBeCloseTo(3 * Math.SQRT2, 12);
    expect(nearest(square, shift(square, [1, 1])).gap).toBe(0);
  });
});
describe('dents', () => {
  it('lights a convex room fully, and an L from its inner corner only', () => {
    expect(area(lit(square, [0.3, 0.4]))).toBeCloseTo(4, 3);
    expect(area(lit(L, [0.5, 0.5]))).toBeCloseTo(5, 2);
    expect(area(lit(L, [2.9, 0.5]))).toBeLessThan(4);
    expect(area(kernel(L))).toBeCloseTo(1, 9);
    const u: P2[] = [[0, 0], [5, 0], [5, 3], [4, 3], [4, 1], [1, 1], [1, 3], [0, 3]];
    expect(kernel(u)).toHaveLength(0);
    expect(inside(L, [0.5, 2])).toBe(true);
  });
  it('flips every pocket away in finitely many steps, keeping the sides and adding area', () => {
    const rnd = random(12);
    for (let k = 0; k < 20; k++) {
      let p: P2[] = Array.from({ length: 14 }, (_, i) => {
        const r = 0.35 + rnd();
        return [r * Math.cos((2 * Math.PI * i) / 14), r * Math.sin((2 * Math.PI * i) / 14)];
      });
      const round = perimeter(p);
      let last = area(p);
      let n = 0;
      while (pockets(p).length && n < 500) {
        p = flip(p, pockets(p)[0]);
        expect(area(p)).toBeGreaterThan(last - 1e-9);
        last = area(p);
        n++;
      }
      expect(pockets(p)).toHaveLength(0);
      expect(perimeter(p)).toBeCloseTo(round, 6);
      expect(crossesItself(p)).toBe(false);
    }
  });
  it('makes a room of a scribble, or says no', () => {
    expect(tidy(L, 40)).not.toBeNull();
    expect(area(tidy(L.slice().reverse(), 60)!)).toBeGreaterThan(4);
    expect(tidy([[0, 0], [1, 1], [1, 0], [0, 1]], 20)).toBeNull();
    expect(tidy([[0, 0], [1, 1]])).toBeNull();
    expect(tidy([[2, 2], [2, 2], [2, 2], [2, 2]])).toBeNull();
  });
  it('symmetrises towards a disc without changing the area', () => {
    let p: P2[] = L;
    const rnd = random(1);
    let before = perimeter(p);
    for (let i = 0; i < 40; i++) {
      p = symmetrise(p, rnd() * Math.PI);
      expect(area(p)).toBeCloseTo(5, 4);
      expect(perimeter(p)).toBeLessThan(before * 1.001);
      before = perimeter(p);
    }
    expect(roundness(p)).toBeLessThan(1.01);
    expect(area(symmetrise(L, 0))).toBeCloseTo(5, 6);
  });
  it('finds the shortest way round obstacles, or none', () => {
    const wall = shift(stretch(square, 0.5), [2, 0]);
    const path = route([0, 0], [4, 0], [wall], [-5, 5, -5, 5])!;
    expect(perimeter(path) / 2).toBeCloseTo((2 * Math.hypot(1.5, 0.5) + 1 + 4) / 2, 6);
    expect(route([0, 0], [4, 0], [[[1, -9], [2, -9], [2, 9], [1, 9]]], [-5, 5, -5, 5])).toBeNull();
    expect(route([2, 0], [4, 0], [wall], [-5, 5, -5, 5])).toBeNull();
    expect(route([0, 0], [1, 1], [], [-5, 5, -5, 5])).toHaveLength(2);
  });
});
describe('crowds', () => {
  it('agrees with Helly on random families', () => {
    const rnd = random(77);
    let both = 0;
    for (let k = 0; k < 150; k++) {
      const sets = Array.from({ length: 5 }, () => shift(rotate(regular(3 + Math.floor(rnd() * 5), 0.6 + rnd()), rnd() * 6), [rnd() * 1.4, rnd() * 1.4]));
      const h = helly(sets);
      expect(h.triples).toBe(10);
      if (h.missing) expect(h.shared).toHaveLength(0);
      else expect(h.shared.length).toBeGreaterThan(0);
      if (h.shared.length) both++;
    }
    expect(both).toBeGreaterThan(10);
  });
  it('always splits 4, 7 and 10 points as Radon and Tverberg say', () => {
    for (let s = 1; s < 40; s++) for (const r of [2, 3, 4]) {
      const pts = cloud(3 * r - 2, s * 10 + r);
      const t = tverberg(pts, r)!;
      expect(t).not.toBeNull();
      expect(t.groups).toHaveLength(r);
      expect(t.groups.flat().sort((a, b) => a - b)).toEqual(pts.map((_, i) => i));
    }
  });
  it('mixes any point of a hull from three corners', () => {
    const pts = cloud(12, 6);
    const c = caratheodory(pts, [0.1, 0.1])!;
    expect(c.weights.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    expect(c.weights.every((w) => w >= -1e-9)).toBe(true);
    expect(c.corners.reduce((s, i, k) => s + pts[i][0] * c.weights[k], 0)).toBeCloseTo(0.1, 9);
    expect(caratheodory(pts, [5, 5])).toBeNull();
  });
  it('finds centre points at least a third deep, and fair cuts', () => {
    for (let s = 1; s < 25; s++) {
      const pts = cloud(9 + s, s);
      expect(centrePoint(pts).depth).toBeGreaterThanOrEqual(Math.ceil(pts.length / 3));
      const [a, b] = [cloud(21, s), cloud(33, s + 99).map(([x, y]): P2 => [x + 1, y * 0.4])];
      const cut = fairCut(a, b);
      for (const c of [a, b]) {
        const n = sides(c, cut);
        expect(Math.max(n.above, n.below)).toBeLessThanOrEqual(c.length / 2);
      }
    }
    expect(depth(square, [9, 9]).depth).toBe(0);
    expect(depth(square, [0, 0]).depth).toBeGreaterThanOrEqual(1);
  });
});

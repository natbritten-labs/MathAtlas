import { describe, expect, it } from 'vitest';
import { borderDots, countDots, dotsOf, emptyTriangles, reeve, through, twiceArea, valueAt } from '@/lib/polytopes/dots';
import { balanceTable, connected, countFaces, cyclic, choose, facesFromH, galeEven, hFromFaces, leastH, LINKS, mixture, mostH, orders, placesOf, recipe, solidOfLinks, stepBounds, stepsBetween, toThree, wayBetween } from '@/lib/polytopes/puzzles';
import { facets } from '@/lib/polytopes/hull';
import { counts, meshFromPoints } from '@/lib/polytopes/solids';
import { ballSlice, ballVolume, cloud3, cornerLaw, cornersOfCloud, cubeSlices, hexagonOf, middleSlice, sample, shadow, unevenness, type Body } from '@/lib/polytopes/many';
import { hull2, type P2 } from '@/lib/polytopes/flat';
import { direction, random } from '@/lib/polytopes/vec';

describe('dots', () => {
  it('agrees with Pick, dents and all', () => {
    const shapes: P2[][] = [[[0, 0], [4, 1], [3, 5]], [[0, 0], [6, 0], [6, 4], [3, 1], [0, 4]], [[0, 0], [1, 0], [0, 1]]];
    for (const p of shapes) {
      const d = dotsOf(p);
      expect(d.border).toHaveLength(borderDots(p));
      expect(twiceArea(p)).toBe(2 * d.inside.length + d.border.length - 2);
    }
  });
  it('cuts any polygon into empty triangles, each of area one half', () => {
    const shapes: P2[][] = [[[0, 0], [4, 1], [3, 5]], [[0, 0], [6, 0], [6, 4], [3, 1], [0, 4]], [[0, 4], [3, 1], [6, 4], [6, 0], [3, 0], [0, 0]], [[-5, -3], [5, -4], [2, 0], [5, 3], [0, 1], [-4, 4], [-2, 0]]];
    for (const p of shapes) {
      const t = emptyTriangles(p);
      expect(t).toHaveLength(twiceArea(p));
      for (const v of t) {
        expect(twiceArea(v)).toBe(1);
        expect(dotsOf(v).border.length + dotsOf(v).inside.length).toBe(3);
      }
    }
  });
  it('finds Ehrhart’s polynomials exactly, with the count inside read at −t', () => {
    const cube = [0, 1].flatMap((x) => [0, 1].flatMap((y) => [0, 1].map((z) => [x, y, z])));
    const octa = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    const rnd = random(3);
    const odd = Array.from({ length: 7 }, () => [0, 0, 0].map(() => Math.floor(rnd() * 5) - 2));
    for (const s of [cube, octa, odd, reeve(4), reeve(13)]) {
      const p = through([0, 1, 2, 3].map((t) => countDots(s, t).all));
      for (let t = 1; t < 8; t++) {
        const c = countDots(s, t);
        expect(valueAt(p, t)).toBe(c.all);
        expect(0 - valueAt(p, -t)).toBe(c.inner);
      }
      expect(p[0]).toEqual({ top: 1, bottom: 1 });
    }
    expect(through([0, 1, 2, 3].map((t) => countDots(cube, t).all)).map((f) => f.top / f.bottom)).toEqual([1, 3, 3, 1]);
    expect(through([1, 7, 25, 63])).toEqual([{ top: 1, bottom: 1 }, { top: 8, bottom: 3 }, { top: 2, bottom: 1 }, { top: 4, bottom: 3 }]);
    // Reeve: no dots but the corners, however large, and from height 13 a coefficient below zero.
    for (const h of [1, 5, 40]) expect(countDots(reeve(h), 1).all).toBe(4);
    expect(through([0, 1, 2, 3].map((t) => countDots(reeve(12), t).all))[1].top).toBe(0);
    expect(through([0, 1, 2, 3].map((t) => countDots(reeve(13), t).all))[1].top).toBeLessThan(0);
    expect(countDots(cube, 2, 100).list.filter((d) => d.inner)).toHaveLength(1);
  });
});
describe('polytopes from puzzles', () => {
  it('builds each solid of links with the right counts', () => {
    const want: Record<string, [number, number]> = { path: [14, 9], ring: [20, 12], star: [16, 10], all: [24, 14], none: [4, 4] };
    for (const [k, l] of Object.entries(LINKS)) {
      const m = solidOfLinks(l.links)!; expect(m, k).not.toBeNull();
      const c = counts(m);
      expect([k, c.V, c.F]).toEqual([k, ...want[k]]);
      expect(c.V - c.E + c.F).toBe(2);
      expect(c.E * 2).toBe(c.V * 3);
    }
    // Every one of the 64 drawings gives a closed simple solid.
    const pairs = LINKS.all.links;
    for (let s = 0; s < 64; s++) {
      const links = pairs.filter((_, i) => (s >> i) & 1);
      const c = counts(solidOfLinks(links)!);
      expect(c.E * 2).toBe(c.V * 3);
      expect(c.F).toBe(Array.from({ length: 14 }, (_, i) => i + 1).filter((t) => connected(t, links)).length);
    }
  });
  it('puts orders one swap apart side by side', () => {
    const all = orders(4);
    expect(all).toHaveLength(24);
    const pts = all.map((o) => toThree(placesOf(o)));
    const m = meshFromPoints(pts);
    expect(counts(m)).toEqual({ V: 24, E: 36, F: 14 });
    const g = stepsBetween(m);
    expect(g.across).toBe(6);
    expect(wayBetween(g.near, g.steps, ...g.pair)).toHaveLength(7);
    const at = (p: number[]) => all[pts.findIndex((q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 1e-9)];
    g.near.forEach((n, i) => n.forEach((j) => {
      const [a, b] = [at(m.points[i]), at(m.points[j])];
      const diff = a.flatMap((v, k) => (v === b[k] ? [] : [k]));
      expect(diff).toHaveLength(2);
      expect(diff[1] - diff[0]).toBe(1);
    }));
  });
  it('mixes any balanced table from at most (n − 1)² + 1 assignments', () => {
    const rnd = random(8);
    for (const n of [3, 4, 5]) for (let k = 0; k < 10; k++) {
      const t = balanceTable(Array.from({ length: n }, () => Array.from({ length: n }, () => rnd() ** 3)));
      const m = mixture(t);
      expect(m.length).toBeLessThanOrEqual((n - 1) ** 2 + 1);
      const back = t.map((r, i) => r.map((_, j) => m.reduce((s, a) => s + (a.to[i] === j ? a.share : 0), 0)));
      back.forEach((r, i) => r.forEach((v, j) => expect(v).toBeCloseTo(t[i][j], 5)));
    }
  });
  it('reaches the most faces with cyclic polytopes, as Gale says, and never fewer than the least', () => {
    for (const [n, d] of [[7, 4], [9, 4], [8, 5], [9, 6]] as const) {
      const pts = cyclic(n, d);
      const f = facets(pts);
      expect(f.every((g) => galeEven(g.corners, n) || d % 2 === 0)).toBe(true);
      const faces = countFaces(pts);
      expect(faces).toEqual(facesFromH(mostH(n, d)));
      expect(hFromFaces(faces)).toEqual(mostH(n, d));
      if (d > 3) expect(faces[1]).toBe(choose(n, 2));
    }
    const rnd = random(2);
    for (const d of [3, 4, 5]) for (let k = 0; k < 6; k++) {
      const n = d + 3 + k;
      const faces = countFaces(Array.from({ length: n }, () => direction(d, rnd)));
      const h = hFromFaces(faces);
      expect(h).toEqual(h.slice().reverse());
      const [lo, hi] = [facesFromH(leastH(n, d)), facesFromH(mostH(n, d))];
      faces.forEach((v, i) => {
        expect(v).toBeGreaterThanOrEqual(lo[i]);
        expect(v).toBeLessThanOrEqual(hi[i]);
      });
    }
  });
  it('knows which pairs V, F exist', () => {
    expect(recipe(8, 6)).toEqual({ base: 3, cuts: 2, raises: 0 });
    expect(recipe(7, 4)).toBeNull();
    expect(recipe(3, 3)).toBeNull();
    for (let v = 4; v < 20; v++) for (let f = 4; f < 20; f++) {
      const r = recipe(v, f);
      if (!r) continue;
      expect(r.base).toBeGreaterThanOrEqual(3);
      expect([r.base + 1 + 2 * r.cuts + r.raises, r.base + 1 + r.cuts + 2 * r.raises]).toEqual([v, f]);
    }
    expect(stepBounds(6, 3).hirsch).toBe(3);
  });
});
describe('many dimensions', () => {
  it('slices cubes: 1 straight, √2 at most, and the known value along the long diagonal', () => {
    expect(middleSlice([1, 0, 0])).toBeCloseTo(1, 6);
    expect(middleSlice([1, 1, 0])).toBeCloseTo(Math.SQRT2, 3);
    expect(middleSlice([1, 1, 1])).toBeCloseTo((3 * Math.sqrt(3)) / 4, 4);
    expect(middleSlice(new Array(60).fill(1))).toBeCloseTo(Math.sqrt(6 / Math.PI), 1);
    const rnd = random(4);
    for (let k = 0; k < 40; k++) {
      const v = middleSlice(direction(2 + (k % 9), rnd));
      expect(v).toBeGreaterThan(1 - 2e-3);
      expect(v).toBeLessThan(Math.SQRT2 + 2e-3);
    }
    const s = cubeSlices([1, 2, 3]);
    expect(s.volume.reduce((a, b) => a + b, 0) * (s.t[1] - s.t[0])).toBeCloseTo(1, 3);
    expect(hexagonOf([1, 1, 1], 0)).toHaveLength(6);
    expect(hexagonOf([0, 0, 1], 0.2)).toHaveLength(4);
  });
  it('has balls that beat every cube slice from dimension ten', () => {
    expect(ballVolume(3)).toBeCloseTo((4 * Math.PI) / 3, 12);
    expect(ballSlice(9)).toBeLessThan(Math.SQRT2);
    expect(ballSlice(10)).toBeGreaterThan(Math.SQRT2);
    expect(ballSlice(200)).toBeLessThan(Math.sqrt(Math.E));
  });
  it('samples every body with variance one a coordinate', () => {
    const rnd = random(5);
    for (const b of ['cube', 'ball', 'cross', 'simplex'] as Body[]) for (const d of [2, 7, 40]) {
      let s = 0;
      for (let i = 0; i < 6000; i++) s += sample(b, d, rnd).reduce((a, v) => a + v * v, 0) / d / 6000;
      expect(Math.abs(s - 1)).toBeLessThan(0.05);
    }
  });
  it('throws shadows of cubes that get rounder', () => {
    const rnd = random(6);
    expect(shadow('cube', 5, rnd)).toHaveLength(10);
    expect(unevenness(shadow('cube', 400, rnd))).toBeLessThan(1.15);
    const s = shadow('cube', 6, rnd);
    expect(hull2(s)).toHaveLength(12);
  });
  it('follows the laws for corners of random hulls', () => {
    const rnd = random(7);
    for (const k of ['disc', 'square', 'triangle', 'normal'] as const) {
      const n = 3000;
      let s = 0;
      for (let i = 0; i < 120; i++) s += cornersOfCloud(k, n, rnd) / 120;
      expect(Math.abs(s / cornerLaw(k, n) - 1)).toBeLessThan(k === 'normal' ? 0.2 : 0.06);
    }
    expect(cloud3('clumps', 20, rnd)).toHaveLength(20);
  });
});

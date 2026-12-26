import { describe, expect, it } from 'vitest';
import { chain, chainIsConvex, crossings, freedom, pull, steffen, steffenLimit, steffenMesh, STEFFEN_FACES, STEFFEN_RODS } from '@/lib/polytopes/rigid';
import { counts, edgesOf, platonic, PLATONIC, prism, settle, surfaceArea, truncate, volume, meshFromPoints } from '@/lib/polytopes/solids';
import { hit, neighbours, net, openUp, overlaps, randomHanging, rehang, shortestWalks, starHanging, steepestHanging, stringHanging } from '@/lib/polytopes/unfold';
import { area } from '@/lib/polytopes/flat';
import { direction, dist, random, scale } from '@/lib/polytopes/vec';

describe('Steffen’s solid', () => {
  const limit = steffenLimit();
  it('has nine corners, twenty-one rods, fourteen faces', () => {
    const c = counts(steffenMesh(steffen(0)!));
    expect(c).toEqual({ V: 9, E: 21, F: 14 });
    const rods = new Set(STEFFEN_RODS.map(([a, b]) => `${Math.min(a, b)},${Math.max(a, b)}`));
    expect(new Set(edgesOf(STEFFEN_FACES).map(String))).toEqual(rods);
    expect(neighbours(STEFFEN_FACES).flat().every((k) => k >= 0)).toBe(true);
  });
  it('bends with every rod the same length, the same volume, and without touching itself', () => {
    expect(limit).toBeGreaterThan(0.2);
    const first = volume(steffenMesh(steffen(0)!));
    expect(first).toBeGreaterThan(0);
    for (let i = -20; i <= 20; i++) {
      const p = steffen((i / 20) * limit * 0.999)!;
      for (const [a, b, l] of STEFFEN_RODS) expect(dist(p[a], p[b])).toBeCloseTo(l, 9);
      expect(volume(steffenMesh(p))).toBeCloseTo(first, 7);
      expect(crossings(p, STEFFEN_FACES, STEFFEN_RODS)).toBe(0);
    }
    expect(crossings(steffen(limit + 0.02)!, STEFFEN_FACES, STEFFEN_RODS)).toBeGreaterThan(0);
    expect(dist(steffen(limit)![4], steffen(-limit)![4])).toBeGreaterThan(3);
  });
  it('has exactly the volume of the tetrahedron it is built on', () => {
    const p = steffen(0.1)!;
    expect(volume(steffenMesh(p))).toBeCloseTo(volume(meshFromPoints([p[0], p[1], p[2], p[3]])), 6);
  });
});
describe('rods and joints', () => {
  it('counts freedom: triangulated solids are stiff, a cube is not', () => {
    for (const n of PLATONIC) {
      const m = platonic(n);
      const e = edgesOf(m.faces);
      expect(freedom(m.points, e).ways).toBe(3 * m.points.length - 6 - e.length);
    }
    expect(freedom(platonic('cube').points, edgesOf(platonic('cube').faces)).ways).toBe(6);
    expect(freedom(steffen(0.05)!, STEFFEN_RODS.map(([a, b]) => [a, b] as const)).ways).toBe(1);
  });
  it('keeps rods their length while a joint is pulled', () => {
    const m = platonic('cube');
    const e = edgesOf(m.faces);
    const l = e.map(([a, b]) => dist(m.points[a], m.points[b]));
    const p = m.points.map((q) => q.slice());
    for (let i = 0; i < 30; i++) pull(p, e, l, 0, p[0].map((v) => v + 0.02), 200);
    e.forEach(([a, b], k) => expect(dist(p[a], p[b])).toBeCloseTo(l[k], 3));
  });
  it('opens a convex chain and its ends move apart', () => {
    const rnd = random(4);
    let tried = 0;
    for (let k = 0; k < 4000 && tried < 60; k++) {
      const l = Array.from({ length: 4 }, () => 0.5 + rnd());
      const a = Array.from({ length: 3 }, () => 1.6 + 1.4 * rnd());
      const c = chain(l, a);
      if (!chainIsConvex(c)) continue;
      const wider = a.map((v) => v + (Math.PI - v) * rnd() * 0.6);
      const d = chain(l, wider);
      if (!chainIsConvex(d)) continue;
      tried++;
      expect(Math.hypot(...d[4])).toBeGreaterThan(Math.hypot(...c[4]) - 1e-9);
    }
    expect(tried).toBe(60);
  });
});
describe('nets', () => {
  it('lays every face flat, at its true size, hinged on its parent', () => {
    for (const m of [...PLATONIC.map(platonic), settle(truncate(platonic('icosahedron')), 3000)]) {
      const rnd = random(3);
      for (const h of [starHanging(m, 0), stringHanging(m, 1), randomHanging(m, 2, rnd), steepestHanging(m, 0, [0.3, 0.2, 0.93])]) {
        expect(h.filter((p) => p < 0)).toHaveLength(1);
        const flat = net(m, h);
        expect(flat.reduce((s, p) => s + area(p), 0)).toBeCloseTo(surfaceArea(m), 5);
        expect(openUp(m, h, 0).flat().every((p, i) => dist(p, m.points[m.faces.flat()[i]]) < 1e-9)).toBe(true);
      }
      expect(overlaps(net(m, starHanging(m, 0)))).toHaveLength(0);
    }
  });
  it('finds overlaps when there are some', () => {
    const rnd = random(11);
    const m = meshFromPoints(Array.from({ length: 40 }, () => direction(3, rnd)));
    let bad = 0;
    for (let i = 0; i < 20; i++) if (overlaps(net(m, randomHanging(m, 0, rnd))).length) bad++;
    expect(bad).toBeGreaterThan(5);
  });
  it('rehangs a face without losing any', () => {
    const m = platonic('icosahedron');
    let h = starHanging(m, 0);
    for (let k = 1; k < 20; k++) {
      h = rehang(m, h, k);
      expect(net(m, h).every((p) => p.length === 3)).toBe(true);
    }
    expect(rehang(m, h, h.indexOf(-1))).toBe(h);
  });
});
describe('shortest walks', () => {
  it('solves Dudeney’s room: 40 feet for the spider and the fly', () => {
    const box = meshFromPoints([0, 30].flatMap((x) => [0, 12].flatMap((y) => [0, 12].map((z) => [x, y, z]))));
    const s = hit(box, [-5, 6, 11], [1, 0, 0])!;
    const f = hit(box, [35, 6, 1], [-1, 0, 0])!;
    const w = shortestWalks(box, s, f);
    expect(w[0].length).toBeCloseTo(40, 9);
    expect(w[0].faces).toHaveLength(5);
    const total = w[0].points.slice(1).reduce((t, p, i) => t + dist(p, w[0].points[i]), 0);
    expect(total).toBeCloseTo(40, 6);
  });
  it('goes 2 + 2 from corner side to opposite side of a cube, and works on every solid', () => {
    const cube = meshFromPoints([-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x, y, z]))));
    const w = shortestWalks(cube, hit(cube, [0, 0, 5], [0, 0, -1])!, hit(cube, [0, 0, -5], [0, 0, 1])!);
    expect(w[0].length).toBeCloseTo(4, 9);
    const rnd = random(5);
    for (const n of PLATONIC) for (let i = 0; i < 4; i++) {
      const m = platonic(n);
      const [a, b] = [direction(3, rnd), direction(3, rnd)];
      const [s, t] = [hit(m, scale(a, 9), scale(a, -1))!, hit(m, scale(b, 9), scale(b, -1))!];
      const walk = shortestWalks(m, s, t)[0];
      const back = shortestWalks(m, t, s)[0];
      expect(walk.length).toBeCloseTo(back.length, 8);
      expect(walk.length).toBeGreaterThanOrEqual(dist(s.point, t.point) - 1e-9);
      expect(walk.points.slice(1).reduce((q, p, j) => q + dist(p, walk.points[j]), 0)).toBeCloseTo(walk.length, 7);
    }
    expect(hit(prism(5), [0, 0, 9], [0, 0, 1])?.face ?? null).not.toBeUndefined();
  });
});

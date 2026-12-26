import { describe, expect, it } from 'vitest';
import { cornersOf, eulerSum, faceCounts, faceLattice, facets, Hull } from '@/lib/polytopes/hull';
import { ambo, ARCHIMEDEAN, bend, cornerOrbits, counts, dual, edgesOf, expand, generate, isConvex, kis, meshFromPoints, meshFromWalls, mirrors, mirrorTriangle, missingAngles, nameOf, orbit, PLATONIC, platonic, prism, reflection, rhombicuboctahedron, settle, snub, surfaceArea, symmetries, truncate, volume } from '@/lib/polytopes/solids';
import { add, apply, direction, dist, dot, norm, random, randomTurn, scale, type Vec } from '@/lib/polytopes/vec';

const grid = (n: number, d: number): number[][] => (d === 0 ? [[]] : grid(n, d - 1).flatMap((r) => Array.from({ length: n }, (_, i) => [...r, i])));

describe('convex hulls', () => {
  it('finds the cube inside a full grid of points, with everything coplanar', () => {
    for (const d of [2, 3, 4]) {
      const pts = grid(3, d);
      const f = facets(pts);
      expect(f).toHaveLength(2 * d);
      expect(new Set(f.flatMap((g) => g.corners)).size).toBe(2 ** d);
      expect(f.every((g) => g.corners.length === 2 ** (d - 1))).toBe(true);
    }
  });
  it('survives repeated, collinear, flat and too few points', () => {
    expect(facets([[0, 0, 0], [0, 0, 0], [1, 1, 1]])).toEqual([]);
    expect(facets(grid(3, 2).map((p) => [...p, 5]))).toEqual([]);
    const cube = grid(2, 3);
    expect(facets([...cube, ...cube, [0.5, 0.5, 0], [0.5, 0, 0]])).toHaveLength(6);
    expect(new Hull([]).start).toBeNull();
  });
  it('holds every point behind every facet, turned and squashed any way', () => {
    const rnd = random(5);
    for (const d of [2, 3, 4, 5]) {
      const turn = randomTurn(d, rnd);
      const pts = Array.from({ length: 60 }, () => apply(turn, direction(d, rnd)).map((v, i) => (i ? v : v * 0.01)));
      const f = facets(pts);
      for (const g of f) for (const p of pts) expect(dot(g.normal, p)).toBeLessThan(g.offset + 1e-7);
      const counted = faceCounts(faceLattice(f.map((g) => g.corners), d));
      expect(eulerSum(counted)).toBe(d % 2 ? 2 : 0);
    }
  });
  it('keeps only the horizon when a point is added', () => {
    const rnd = random(2);
    const hull = new Hull(Array.from({ length: 300 }, () => direction(3, rnd)));
    for (let i = 0; i < 300; i++) hull.insert(i);
    expect(hull.alive()).toHaveLength(2 * 300 - 4);
  });
  it('turns walls into corners', () => {
    const walls = [0, 1, 2].flatMap((i) => [1, -1].map((s) => ({ normal: [0, 1, 2].map((j) => (i === j ? s : 0)), offset: s > 0 ? 3 : 0 })));
    const c = cornersOf(walls, [1, 1, 1])!;
    expect(c).toHaveLength(8);
    expect(c.every((k) => k.walls.length === 3)).toBe(true);
    expect(cornersOf(walls.slice(1), [1, 1, 1])).toBeNull();
    const m = meshFromWalls(walls, [1, 1, 1])!;
    expect(volume(m)).toBeCloseTo(27, 8);
    expect(surfaceArea(m)).toBeCloseTo(54, 8);
  });
});

describe('solids', () => {
  const table = { tetrahedron: [4, 6, 4, 12], cube: [8, 12, 6, 24], octahedron: [6, 12, 8, 24], dodecahedron: [20, 30, 12, 60], icosahedron: [12, 30, 20, 60] } as const;
  it.each(PLATONIC)('%s has the right corners, edges, faces and turns', (name) => {
    const m = platonic(name);
    const [V, E, F, order] = table[name];
    expect(counts(m)).toEqual({ V, E, F });
    const s = symmetries(m);
    expect([s.turns.length, s.flips.length]).toEqual([order, order]);
    expect(nameOf(m)).toEqual({ name, family: 'platonic' });
    const lengths = edgesOf(m.faces).map(([a, b]) => dist(m.points[a], m.points[b]));
    expect(Math.max(...lengths) - Math.min(...lengths)).toBeLessThan(1e-9);
    expect(volume(m)).toBeGreaterThan(0);
    expect(counts(dual(m))).toEqual({ V: F, E, F: V });
  });
  it('reaches all thirteen Archimedean solids and their duals by Conway’s operations, with equal edges', () => {
    const [T, C, D] = (['tetrahedron', 'cube', 'dodecahedron'] as const).map(platonic);
    const reached = [truncate(T), ...[C, D].flatMap((m) => [truncate(m), ambo(m), truncate(settle(dual(m))), expand(m), truncate(settle(ambo(m))), snub(m)])].map((m) => settle(m, 6000));
    const names = reached.map((m) => {
      expect(bend(m)).toBeLessThan(1e-5);
      expect(isConvex(m, 1e-4)).toBe(true);
      const l = edgesOf(m.faces).map(([a, b]) => dist(m.points[a], m.points[b]));
      expect(Math.max(...l) / Math.min(...l)).toBeLessThan(1.001);
      expect(new Set(cornerOrbits(m)).size).toBe(1);
      expect(nameOf(dual(m))?.family).toBe('catalan');
      const n = nameOf(m)!;
      expect(n.family).toBe('archimedean');
      return n.name;
    });
    expect(new Set(names)).toEqual(new Set(Object.values(ARCHIMEDEAN).map((a) => a.name)));
  });
  it('tells the rhombicuboctahedron from its twin', () => {
    const [a, b] = [rhombicuboctahedron(), rhombicuboctahedron(Math.PI / 4)];
    expect(counts(a)).toEqual(counts(b));
    expect(symmetries(a).turns.length + symmetries(a).flips.length).toBe(48);
    expect(symmetries(b).turns.length + symmetries(b).flips.length).toBe(16);
    expect(nameOf(a)?.name).toBe('rhombicuboctahedron');
    expect(nameOf(b)?.name).toBe('pseudorhombicuboctahedron');
  });
  it('keeps Euler’s and Descartes’ sums under any operations', () => {
    let m = platonic('cube');
    for (const f of [(x: typeof m) => kis(x, 0.2), ambo, dual, (x: typeof m) => truncate(x, 0.2)]) {
      m = settle(f(m), 200);
      const { V, E, F } = counts(m);
      expect(V - E + F).toBe(2);
      expect(missingAngles(m).reduce((s, v) => s + v, 0)).toBeCloseTo(4 * Math.PI, 1);
    }
    expect(missingAngles(meshFromPoints(platonic('icosahedron').points)).reduce((s, v) => s + v, 0)).toBeCloseTo(4 * Math.PI, 9);
  });
  it('builds kaleidoscopes of 24, 48 and 120 images, and solids from one point in them', () => {
    const sizes = (['3,3', '4,3', '5,3'] as const).map((g) => generate(mirrors(g).map(reflection)).length);
    expect(sizes).toEqual([24, 48, 120]);
    const m = mirrors('5,3');
    const t = mirrorTriangle(m);
    const g = generate(m.map(reflection));
    const at = (w: Vec) => nameOf(meshFromPoints(orbit(g, t.reduce<number[]>((s, v, i) => add(s, scale(v, w[i])), [0, 0, 0]))))?.name;
    expect(new Set([at([1, 0, 0]), at([0, 1, 0]), at([0, 0, 1])])).toEqual(new Set(['dodecahedron', 'icosahedron', 'icosidodecahedron']));
    expect(at([1, 1, 1])).toBe('truncated icosidodecahedron');
  });
  it('makes prisms and antiprisms with equal edges', () => {
    for (const n of [3, 5, 8]) for (const anti of [false, true]) {
      if (n === 3 && anti) continue;
      const m = prism(n, anti);
      expect(edgesOf(m.faces).every(([a, b]) => Math.abs(dist(m.points[a], m.points[b]) - 1) < 1e-9)).toBe(true);
      expect(nameOf(m)?.family).toBe('prism');
    }
    expect(norm(platonic('cube').points[0])).toBeCloseTo(Math.sqrt(1.5), 9);
  });
});

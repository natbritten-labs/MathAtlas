import { describe, expect, it } from 'vitest';
import { CLOUDS, dice, plant } from '@/lib/tda/clouds';
import { computePersistentHomology } from '@/lib/tda';
import { sortSimplicesByFiltration } from '@/lib/tda/complex/simplex';
import type { Simplex } from '@/lib/tda/types';
import { countAt, growGarden, OUTSIDE, poolsAt, raftSizes, triangleAt, type Garden, type Place } from '@/lib/tda/lilies';

/** Counts the pieces and the holes of a union of discs by colouring a fine grid, which knows nothing of triangles */
function countPixels(points: readonly Place[], r: number, cell: number): { rafts: number; pools: number } {
  const [xs, ys] = [points.map((p) => p[0]), points.map((p) => p[1])];
  const [left, low] = [Math.min(...xs) - r - 3 * cell, Math.min(...ys) - r - 3 * cell];
  const wide = Math.ceil((Math.max(...xs) + r - left) / cell) + 3;
  const high = Math.ceil((Math.max(...ys) + r - low) / cell) + 3;
  const wet = new Uint8Array(wide * high).fill(1);
  // 1 where the water is at least most of a pixel away from every disc
  const roomy = new Uint8Array(wide * high).fill(1);
  for (const [x, y] of points) {
    for (let j = Math.max(0, Math.floor((y - r - low) / cell) - 1); j <= (y + r - low) / cell + 2; j++) {
      for (let i = Math.max(0, Math.floor((x - r - left) / cell) - 1); i <= (x + r - left) / cell + 2; i++) {
        const far = Math.hypot(left + i * cell - x, low + j * cell - y);
        if (far <= r) wet[j * wide + i] = 0;
        if (far <= r + 0.8 * cell) roomy[j * wide + i] = 0;
      }
    }
  }
  const seen = new Uint8Array(wet.length);
  const queue = new Int32Array(wet.length);
  // Nothing but water touches the border, so its pixels can be left out and no step leaves the grid
  for (let i = 0; i < wide; i++) seen[i] = seen[(high - 1) * wide + i] = 1;
  for (let j = 0; j < high; j++) seen[j * wide] = seen[j * wide + wide - 1] = 1;
  const found = [0, 0];
  // Corners join too. The radii are chosen so that every gap is wider than that.
  const steps = [1, -1, wide, -wide, wide + 1, wide - 1, 1 - wide, -wide - 1];
  for (let s = 0; s < wet.length; s++) {
    if (seen[s]) continue;
    let waiting = 1;
    queue[0] = s;
    seen[s] = 1;
    let counts = !wet[s];
    while (waiting) {
      const k = queue[--waiting];
      // In the sharp tip between two discs a lone pixel can be cut off from its water. A true pool has room in it.
      if (roomy[k]) counts = true;
      for (const step of steps) {
        if (seen[k + step] || wet[k + step] !== wet[k]) continue;
        seen[k + step] = 1;
        queue[waiting++] = k + step;
      }
    }
    if (counts) found[wet[s]]++;
  }
  return { rafts: found[0], pools: found[1] - 1 };
}

/** The radii at which anything happens */
const events = (g: Garden) => [...g.joins, ...g.pools.flatMap((p) => [p.birth, p.death])];
/** A radius with no event so near that a grid of this fineness could miss it */
function quietNear(g: Garden, r: number, room: number): number | null {
  for (let k = 0; k < 40; k++) {
    const s = r + (k % 2 ? 1 : -1) * k * room * 0.5;
    if (s > 0 && events(g).every((e) => Math.abs(e - s) > room)) return s;
  }
  return null;
}
const random = (seed: number, n: number, size = 1): Place[] => {
  const next = dice(seed);
  return Array.from({ length: n }, () => [next() * size, next() * size]);
};
const spans = (g: Garden) => g.pools.map((p) => [p.birth, p.death]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const close = (a: number[][], b: number[][]) => {
  expect(a.length).toBe(b.length);
  a.forEach((row, i) => row.forEach((x, k) => expect(x).toBeCloseTo(b[i][k], 9)));
};

describe('the union of growing discs', () => {
  it('has as many pieces and holes as a fine grid of pixels shows, at many radii', () => {
    let checked = 0;
    for (let seed = 1; seed <= 14; seed++) {
      const points = random(seed, 6 + seed * 2);
      const garden = growGarden(points);
      const top = Math.max(...events(garden)) * 1.05;
      for (let k = 1; k <= 10; k++) {
        const r = quietNear(garden, (k / 10) * top, 0.0028);
        if (r === null) continue;
        expect(countAt(garden, r), `seed ${seed}, radius ${r}`).toEqual(countPixels(points, r, 0.0016));
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(110);
  }, 60_000);

  it('agrees with the grid for every garden in the room', () => {
    for (const kind of CLOUDS) {
      const points = plant(kind, { noise: 0.35, seed: 5, tall: false });
      const garden = growGarden(points);
      for (const wanted of [0.25, 0.37, 0.6, 1]) {
        const r = quietNear(garden, wanted, 0.0065);
        if (r !== null) expect(countAt(garden, r), `${kind} at ${r}`).toEqual(countPixels(points, r, 0.004));
      }
    }
  }, 60_000);

  it('has the Euler characteristic that its corners, edges and triangles give, at every event', () => {
    for (let seed = 30; seed < 50; seed++) {
      const garden = growGarden(random(seed, 40));
      const all = [0, ...events(garden)].sort((a, b) => a - b);
      for (let i = 0; i < all.length; i++) {
        const r = (all[i] + (all[i + 1] ?? all[i] + 1)) / 2;
        const { rafts, pools } = countAt(garden, r);
        const [e, t] = [garden.edges, garden.triangles].map((list) => list.filter((s) => s.at <= r).length);
        expect(rafts - pools).toBe(40 - e + t);
      }
    }
  });

  it('joins its pieces at half the lengths of the shortest tree through the points', () => {
    for (let seed = 60; seed < 80; seed++) {
      const points = random(seed, 50);
      // Prim’s algorithm, on every pair of points
      const far = points.map(() => Infinity);
      const done = points.map(() => false);
      const tree: number[] = [];
      far[0] = 0;
      for (let k = 0; k < points.length; k++) {
        const i = far.reduce((best, d, j) => (!done[j] && (best < 0 || d < far[best]) ? j : best), -1);
        done[i] = true;
        if (k) tree.push(far[i] / 2);
        points.forEach((p, j) => { if (!done[j]) far[j] = Math.min(far[j], Math.hypot(p[0] - points[i][0], p[1] - points[i][1])); });
      }
      close([growGarden(points).joins], [tree.sort((a, b) => a - b)]);
    }
  });

  it('has the same bars as the whole Čech complex, put through the module’s reduction of the boundary matrix', () => {
    for (let seed = 90; seed < 98; seed++) {
      const points = random(seed, 15);
      const garden = growGarden(points);
      const far = (i: number, j: number) => Math.hypot(points[i][0] - points[j][0], points[i][1] - points[j][1]);
      const simplices: Simplex[] = [];
      const add = (vertices: number[], at: number) => simplices.push({ vertices, dimension: vertices.length - 1, id: vertices.join(','), filtrationValue: at });
      // Every pair and every triple, not only those of Delaunay: each comes in with the smallest disc that holds its corners
      for (let i = 0; i < 15; i++) {
        add([i], 0);
        for (let j = i + 1; j < 15; j++) {
          add([i, j], far(i, j) / 2);
          for (let k = j + 1; k < 15; k++) {
            const [a, b, c] = [far(i, j), far(i, k), far(j, k)].sort((p, q) => p - q);
            const s = (a + b + c) / 2;
            add([i, j, k], a * a + b * b <= c * c ? c / 2 : (a * b * c) / (4 * Math.sqrt(s * (s - a) * (s - b) * (s - c))));
          }
        }
      }
      const sorted = sortSimplicesByFiltration(simplices);
      const { pairs } = computePersistentHomology({
        complex: { simplices: sorted, maxDimension: 2, numVertices: 15 }, values: new Map(sorted.map((x) => [x.id, x.filtrationValue!])), sequence: sorted.map((x) => x.id), maxValue: 2,
      }).result;
      const lasting = (dimension: number) => pairs.filter((p) => p.dimension === dimension && p.death - p.birth > 1e-9);
      close(spans(garden), lasting(1).map((p) => [p.birth, p.death]).sort((a, b) => a[0] - b[0] || a[1] - b[1]));
      close([garden.joins], [lasting(0).filter((p) => p.death < Infinity).map((p) => p.death).sort((a, b) => a - b)]);
    }
  });

  it('opens and closes the pool of a regular polygon exactly when geometry says', () => {
    for (const n of [4, 5, 6, 9, 24]) {
      const points = Array.from({ length: n }, (_, k): Place => [3 + 2 * Math.cos((2 * Math.PI * k) / n + 0.3), 2 * Math.sin((2 * Math.PI * k) / n + 0.3) - 1]);
      const { pools } = growGarden(points);
      expect(pools).toHaveLength(1);
      expect(pools[0].birth).toBeCloseTo(2 * Math.sin(Math.PI / n), 9);
      expect(pools[0].death).toBeCloseTo(2, 9);
      expect(pools[0].spot[0]).toBeCloseTo(3, 9);
      expect(pools[0].spot[1]).toBeCloseTo(-1, 9);
    }
    // In a triangle with a wide angle the third disc covers the long side before a pool can form
    expect(growGarden([[0, 0], [2, 0], [1, 0.3]]).pools).toHaveLength(0);
    const [only] = growGarden([[0, 0], [1, 0], [0.5, Math.sqrt(3) / 2]]).pools;
    expect([only.birth, only.death]).toEqual([expect.closeTo(0.5, 12), expect.closeTo(1 / Math.sqrt(3), 12)]);
  });

  it('copes with none, one, two, twins, points in a line and a square lattice', () => {
    expect(growGarden([])).toMatchObject({ joins: [], pools: [] });
    expect(growGarden([[1, 1]])).toMatchObject({ joins: [], pools: [] });
    expect(growGarden([[0, 0], [3, 4]]).joins).toEqual([2.5]);
    expect(growGarden([[1, 2], [1, 2], [1, 2]]).joins).toEqual([0, 0]);
    const line = growGarden([[0, 0], [3, 3], [1, 1], [7, 7], [1, 1]]);
    expect(line.pools).toHaveLength(0);
    close([line.joins], [[0, Math.SQRT1_2, Math.SQRT2, 2 * Math.SQRT2]]);
    const lattice = growGarden(Array.from({ length: 30 }, (_, k): Place => [k % 6, Math.floor(k / 6)]));
    expect(lattice.pools).toHaveLength(20);
    for (const p of lattice.pools) close([[p.birth, p.death]], [[0.5, Math.SQRT1_2]]);
    expect(lattice.joins).toHaveLength(29);
  });
});

describe('the pools that are drawn', () => {
  it('are the computed ones: water in one pool by the triangles is joined by water, and apart from the rest', () => {
    const points = plant('rings', { noise: 0.35, seed: 5, tall: false });
    const garden = growGarden(points);
    for (const r of [0.3, 0.38, 0.6, 0.9]) {
      const label = poolsAt(garden, r);
      expect(new Set([...label].filter((l) => l >= 0)).size).toBe(countAt(garden, r).pools);
      const next = dice(3);
      for (let k = 0; k < 4000; k++) {
        const [x, y] = [next() * 12 - 6, next() * 6 - 3];
        const t = triangleAt(garden, x, y);
        const wet = points.every((p) => Math.hypot(p[0] - x, p[1] - y) > r);
        // A triangle that is taken as filled has no water in it
        if (t !== OUTSIDE && wet) expect(label[t]).not.toBe(-2);
        // Across a short step of open water the name stays the same
        const [u, v] = [x + 0.01, y + 0.007];
        const s = triangleAt(garden, u, v);
        const clear = points.every((p) => Math.hypot(p[0] - x, p[1] - y) > r + 0.013);
        if (clear) expect(s === OUTSIDE ? OUTSIDE : label[s]).toBe(t === OUTSIDE ? OUTSIDE : label[t]);
      }
    }
  });

  it('close at their own spot, which stays open until then', () => {
    for (const kind of CLOUDS) {
      const garden = growGarden(plant(kind, { noise: 0.5, seed: 8, tall: true }));
      garden.pools.forEach((pool, i) => {
        const near = Math.min(...garden.points.map((p) => Math.hypot(p[0] - pool.spot[0], p[1] - pool.spot[1])));
        expect(near).toBeCloseTo(pool.death, 9);
        const r = (pool.birth + pool.death) / 2;
        expect(poolsAt(garden, r)[triangleAt(garden, ...pool.spot)]).toBe(i);
      });
    }
  });

  it('rest on rafts whose sizes add up', () => {
    const garden = growGarden(random(7, 60));
    for (const r of [0, 0.03, 0.06, 0.1, 1]) expect(raftSizes(garden, r).reduce((s, n) => s + 1 / n, 0)).toBeCloseTo(countAt(garden, r).rafts, 9);
  });
});

describe('the clouds', () => {
  it('have as many long-lived pools as their names say', () => {
    for (const tall of [false, true]) {
      for (const [kind, n] of [['rings', 5], ['ring', 1], ['eight', 2]] as const) {
        const { pools } = growGarden(plant(kind, { noise: 0, seed: 5, tall }));
        const life = pools.map((p) => p.death - p.birth);
        expect(life[n - 1]).toBeGreaterThan(1.1 * (life[n] ?? 0));
        expect(life[n - 1]).toBeGreaterThan(0.25);
      }
    }
  });

  it('scattered by chance seldom hold a pool that lives as long as 0.58', () => {
    const longest = Array.from({ length: 200 }, (_, seed) => { const [p] = growGarden(plant('chance', { noise: 0.35, seed: seed + 5000, tall: false })).pools; return p.death - p.birth; });
    expect(longest.filter((l) => l > 0.58).length).toBeLessThan(20);
  });
});

import { describe, expect, it } from 'vitest';
import { COLLECTION } from '@/components/Topology/Room/collection';
import { boxOf, carry, hollowAt, lasso, meshOf, snare, softAt } from '@/lib/topology/clay';
import { holes, onLoop, throwVessel, type Field } from '@/lib/topology/porcelain';
import { counts, isClosedSurface, isConnected, isOrientable, surfaceName } from '@/lib/topology/triangulation';

type Path = ArrayLike<number>;

/** What surface a mesh is, by the module's own library for the lesson on triangulations */
function surface(triangles: ArrayLike<number>) {
  const used = new Map<number, number>();
  const name = (v: number) => { if (!used.has(v)) used.set(v, used.size); return used.get(v)!; };
  const tris = Array.from({ length: triangles.length / 3 }, (_, i): [number, number, number] => [name(triangles[3 * i]), name(triangles[3 * i + 1]), name(triangles[3 * i + 2])]);
  const t = { n: used.size, tris };
  expect(isClosedSurface(t)).toBe(true);
  expect(isConnected(t)).toBe(true);
  expect(isOrientable(t)).toBe(true);
  return surfaceName(counts(t).chi, true);
}

/** How many pairs of triangles cut through each other */
function crossings(p: Path, triangles: ArrayLike<number>): number {
  const cell = 0.08;
  const n = triangles.length / 3;
  const grid = new Map<number, number[]>();
  const box = new Float64Array(6 * n);
  for (let t = 0; t < n; t++) {
    for (let j = 0; j < 3; j++) {
      const v = [0, 1, 2].map((k) => p[3 * triangles[3 * t + k] + j]);
      box[6 * t + j] = Math.min(...v);
      box[6 * t + 3 + j] = Math.max(...v);
    }
    const [x0, y0, z0, x1, y1, z1] = box.subarray(6 * t, 6 * t + 6).map((v) => Math.floor(v / cell) + 100);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
      const key = (x * 1000 + y) * 1000 + z;
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key)!.push(t);
    }
  }
  const volume = (o: number, a: number, b: number, c: number) => {
    const d = (v: number, j: number) => p[3 * v + j] - p[3 * o + j];
    return d(a, 0) * (d(b, 1) * d(c, 2) - d(b, 2) * d(c, 1)) - d(a, 1) * (d(b, 0) * d(c, 2) - d(b, 2) * d(c, 0)) + d(a, 2) * (d(b, 0) * d(c, 1) - d(b, 1) * d(c, 0));
  };
  const cuts = (a: number, b: number, [q, r, s]: number[]) => {
    if (volume(a, q, r, s) * volume(b, q, r, s) >= 0) return false;
    const w = [volume(a, b, q, r), volume(a, b, r, s), volume(a, b, s, q)];
    return w.every((v) => v > 0) || w.every((v) => v < 0);
  };
  const corners = (t: number) => [triangles[3 * t], triangles[3 * t + 1], triangles[3 * t + 2]];
  const found = new Set<number>();
  for (const list of grid.values()) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const [s, t] = [list[i], list[j]];
    if ([0, 1, 2].some((k) => box[6 * s + k] > box[6 * t + 3 + k] || box[6 * t + k] > box[6 * s + 3 + k])) continue;
    const [a, b] = [corners(s), corners(t)];
    const hit = (q: number[], r: number[]) => q.some((v, k) => { const w = q[(k + 1) % 3]; return !r.includes(v) && !r.includes(w) && cuts(v, w, r); });
    if (hit(a, b) || hit(b, a)) found.add(s * n + t);
  }
  return found.size;
}

/** Gauss's linking number of two closed polygons, summed exactly edge by edge as solid angles */
function linking(p: Path, q: Path): number {
  const at = (path: Path, i: number) => { const k = 3 * (i % (path.length / 3)); return [path[k], path[k + 1], path[k + 2]]; };
  const minus = (a: number[], b: number[]) => a.map((v, i) => v - b[i]);
  const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  /** Signed solid angle of a triangle seen from the origin */
  const solid = (a: number[], b: number[], c: number[]) => {
    const [x, y, z] = [a, b, c].map((v) => Math.sqrt(dot(v, v)));
    return 2 * Math.atan2(dot(a, cross(b, c)), x * y * z + dot(a, b) * z + dot(a, c) * y + dot(b, c) * x);
  };
  let sum = 0;
  for (let i = 0; i < p.length / 3; i++) for (let j = 0; j < q.length / 3; j++) {
    const [a, b, c, d] = [minus(at(q, j), at(p, i)), minus(at(q, j + 1), at(p, i)), minus(at(q, j + 1), at(p, i + 1)), minus(at(q, j), at(p, i + 1))];
    sum += solid(a, b, c) + solid(a, c, d);
  }
  return sum / (4 * Math.PI);
}

const NAMES = ['sphere', 'torus', 'genus 2', 'genus 3'];
const kind = (n: number) => surfaceName(2 - 2 * n, true);

describe('porcelain that softens', () => {
  it('counts holes as the lessons do', () => {
    expect(kind(0)).toMatch(new RegExp(NAMES[0], 'i'));
    expect(kind(1)).toMatch(new RegExp(NAMES[1], 'i'));
    expect(new Set([0, 1, 2, 3].map(kind)).size).toBe(4);
    const all = Object.fromEntries(COLLECTION.map(({ vessel }) => [vessel.name, holes(vessel)]));
    expect(all).toMatchObject({ cup: 1, bowl: 0, vase: 0, jug: 1, 'two-handled cup': 2, pretzel: 3 });
  });

  it.each(COLLECTION.map(({ vessel }) => [vessel.name, vessel] as const))('%s: one closed surface that never tears and never meets itself', (_, vessel) => {
    const one = throwVessel(vessel);
    const keys = 9;
    // The clay itself, meshed afresh at each moment without knowing the moment before
    for (let i = 0; i < keys; i++) {
      const b = softAt(i / (keys - 1));
      expect(surface(meshOf(one.solid(b), boxOf(one, b), 0.06).triangles)).toBe(kind(holes(vessel)));
    }
    // The one mesh that is carried along
    const skin = carry(one, 0.036, keys);
    expect(surface(skin.triangles)).toBe(kind(holes(vessel)));
    for (let key = 0; key < keys; key++) {
      const p = new Float64Array(3 * skin.count);
      for (let i = 0; i < skin.count; i++) for (let j = 0; j < 3; j++) p[3 * i + j] = skin.places[4 * (key * skin.count + i) + j];
      expect(p.every(Number.isFinite)).toBe(true);
      expect(crossings(p, skin.triangles)).toBe(0);
    }
  }, 30000);
});

describe('the threads', () => {
  const one = throwVessel(COLLECTION[0].vessel);
  /** The circle inside the clay that runs round the hole */
  const core = (b: number) => {
    const loop = one.loops(b)[0];
    return Float64Array.from({ length: 3 * 60 }, (_, i) => (i % 3 === 2 ? 0 : onLoop(loop, (2 * Math.PI * Math.floor(i / 3)) / 60)[i % 3]));
  };
  const values = (f: Field, path: Path) => Array.from({ length: path.length / 3 }, (_, i) => f(path[3 * i], path[3 * i + 1], path[3 * i + 2]));

  it('stay linked with the clay when tied through the hole', () => {
    const first = linking(snare(one, 0, 0, -0.12, 0.01, 72), core(0));
    expect(Math.abs(first)).toBeCloseTo(1, 6);
    for (let t = 0; t <= 1; t += 0.05) for (const angle of [-0.12, -0.67]) {
      const b = softAt(t);
      const thread = snare(one, b, 0, angle, 0.01, 72);
      expect(linking(thread, core(b))).toBeCloseTo(first, 6);
      // The circle is inside the clay and the thread outside, so one cannot get past the other without a cut
      expect(Math.max(...values(one.solid(b), core(b)))).toBeLessThan(0);
      expect(Math.min(...values(one.solid(b), thread))).toBeGreaterThan(0);
    }
  });

  it('can shrink to a point along the skin when no hole is behind them', () => {
    const long = (p: Path) => { let sum = 0; for (let i = 0, n = p.length; i < n; i += 3) sum += Math.hypot(p[(i + 3) % n] - p[i], p[(i + 4) % n] - p[i + 1], p[(i + 5) % n] - p[i + 2]); return sum; };
    let before = Infinity;
    for (let size = 1; size > 0; size -= 0.1) {
      const thread = lasso(one, 0, 2.5, size, 0.01, 72);
      const f = values(one.solid(1), thread);
      expect(Math.min(...f)).toBeGreaterThan(0.005);
      expect(Math.max(...f)).toBeLessThan(0.011);
      expect(linking(thread, core(1))).toBeCloseTo(0, 6);
      expect(long(thread)).toBeLessThan(before);
      before = long(thread);
    }
    expect(long(lasso(one, 0, 2.5, 0.001, 0.01, 72))).toBeLessThan(0.01);
  });

  it('start with the finished vessel and end with the simple form', () => {
    expect([hollowAt(0), softAt(0), hollowAt(1), softAt(1)]).toEqual([1, 0, 0, 1]);
  });
});

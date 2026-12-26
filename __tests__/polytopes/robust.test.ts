import { describe, expect, it } from 'vitest';
import { climb, RULES } from '@/lib/polytopes/climb';
import { depth } from '@/lib/polytopes/crowds';
import { toOrder } from '@/lib/polytopes/puzzles';
import { counts, edgesOf, faceNormal, fromWord, isConvex, kis, meshFromPoints, meshFromWalls, prism, settle, truncate, wallAcross, type Mesh } from '@/lib/polytopes/solids';
import { dist, dot, norm, random, scale } from '@/lib/polytopes/vec';

const walls = (m: Mesh) => m.faces.map((f) => {
  const normal = faceNormal(m.points, f);
  return { normal, offset: dot(normal, m.points[f[0]]) };
});
/** How far the edges are from touching the unit ball, and how far the touching points are from balancing round its middle. */
function unsettled(m: Mesh): number {
  const middle = [0, 0, 0];
  let worst = 0;
  const edges = edgesOf(m.faces);
  for (const [a, b] of edges) {
    const [p, q] = [m.points[a], m.points[b]];
    const d = q.map((v, i) => v - p[i]);
    const t = -dot(p, d) / dot(d, d);
    const touch = p.map((v, i) => v + t * d[i]);
    worst = Math.max(worst, Math.abs(1 - norm(touch)));
    touch.forEach((v, i) => (middle[i] += v / edges.length));
  }
  return Math.max(worst, norm(middle));
}

describe('evening a solid out', () => {
  it('makes a regular tetrahedron of a tetrahedron', () => {
    const { points, faces } = fromWord('T');
    const lengths = edgesOf(faces).map(([a, b]) => dist(points[a], points[b]));
    expect(Math.max(...lengths) - Math.min(...lengths)).toBeLessThan(1e-6);
  });
  it('ends with every edge on the ball and the touching points balanced, for spiky and lopsided solids too', () => {
    for (const w of ['T', 'kT', 'kkT', 'dkT', 'dtT', 'ksT', 'ttT', 'tI', 'dsD']) expect(unsettled(fromWord(w)), w).toBeLessThan(1e-6);
    for (const n of [3, 5, 12]) expect(unsettled(settle(prism(n))), `prism ${n}`).toBeLessThan(1e-6);
    for (const [V, F] of [[7, 8], [8, 10], [9, 14], [14, 9], [14, 14]]) expect(unsettled(toOrder(V, F)!), `${V}, ${F}`).toBeLessThan(1e-9);
  });
  it('survives the workshop’s tools one after another', () => {
    const rnd = random(9);
    for (let round = 0; round < 12; round++) {
      let m = fromWord('TCODI'[round % 5]);
      while (edgesOf(m.faces).length * 3 <= 460) m = settle(rnd() < 0.5 ? truncate(m, 0.01 + 0.48 * rnd()) : kis(m, 0.8 * rnd()));
      expect(unsettled(m)).toBeLessThan(1e-9);
      const c = counts(m);
      expect(c.V - c.E + c.F).toBe(2);
      expect(isConvex(m, 1e-9)).toBe(true);
    }
  }, 60000);
});

describe('carving', () => {
  it('cuts off the corner that was tapped and no other, and the partner keeps step', () => {
    const rnd = random(4);
    for (let round = 0; round < 40; round++) {
      let list = walls(fromWord(['C', 'O', 'D', 'aC'][round % 4]));
      for (let step = 0; step < 30; step++) {
        const m = meshFromWalls(list)!;
        const [a, b] = [counts(m), counts(meshFromPoints(list.map((w) => scale(w.normal, 1 / w.offset))))];
        expect([a.V - a.E + a.F, b.V, b.E, b.F]).toEqual([2, a.F, a.E, a.V]);
        if (rnd() < 0.5 && list.length < 26) {
          const w = wallAcross(m, Math.floor(rnd() * m.points.length), 0.42, 0.02);
          if (!w) continue;
          w.offset = Math.max(0.55, w.offset);
          expect(m.points.filter((p) => dot(p, w.normal) > w.offset + 1e-9).length).toBeLessThan(2);
          list = [...list, w];
        } else {
          const i = Math.floor(rnd() * list.length);
          list = list.map((w, j) => (j === i ? { ...w, offset: [0.55, 1.75, 0.55 + 1.2 * rnd()][Math.floor(rnd() * 3)] } : w));
        }
      }
    }
  }, 60000);
  it('keeps three edges at every corner, however often the top is cut off, so that every rule can climb', () => {
    let list = walls(fromWord('D'));
    const rnd = random(5);
    for (let step = 0; step < 40; step++) {
      const m = meshFromWalls(list)!;
      const c = counts(m);
      expect([c.F, 2 * c.E]).toEqual([list.length, 3 * c.V]);
      const height = (i: number) => m.points[i][1] + 0.1 * m.points[i][0] + 0.05 * m.points[i][2];
      const all = m.points.map((_, i) => i);
      const [top, low] = [all.reduce((b, i) => (height(i) > height(b) ? i : b)), all.reduce((b, i) => (height(i) < height(b) ? i : b))];
      const p = { rows: list.map((w) => w.normal), limits: list.map((w) => w.offset), goal: [0.1, 1, 0.05] };
      const start = m.faces.flatMap((f, k) => (f.includes(low) ? [m.wall[k]] : []));
      for (const r of RULES) {
        const { path } = climb(p, start, r.id, random(1), 400);
        expect(dist(path[path.length - 1], m.points[top])).toBeLessThan(1e-6);
      }
      const w = wallAcross(m, step % 2 ? Math.floor(rnd() * m.points.length) : top, 0.4, 1e-3);
      if (w) list = [...list, w];
    }
    expect(list.length).toBeGreaterThan(20);
  });

  it('counts the depth of a point in a crowd that lies on a grid, with many in line', () => {
    const rnd = random(4);
    for (let k = 0; k < 200; k++) {
      const pts = Array.from({ length: 3 + (k % 28) }, (): [number, number] => [Math.floor(7 * rnd()), Math.floor(7 * rnd())]);
      const p: [number, number] = [3, 3];
      const beyond = (a: number) => pts.filter(([x, y]) => Math.cos(a) * (y - p[1]) - Math.sin(a) * (x - p[0]) > -1e-9).length;
      const d = depth(pts, p);
      expect(beyond(d.angle)).toBe(d.depth);
      expect(d.depth).toBe(Math.min(...Array.from({ length: 720 }, (_, i) => beyond(((i + 0.5) * Math.PI) / 360))));
    }
  });
});

import { describe, expect, it } from 'vitest';
import { groupName, homology, loopClasses, type Column } from '@/lib/algebraic-topology/algebra';
import { comb, fromFlow, indicesOf, settle, stroke, totalBend } from '@/lib/algebraic-topology/fields';
import { contours, criticalPoints, flood, heights, pull, reeb } from '@/lib/algebraic-topology/morse';
import { shortestLoops } from '@/lib/algebraic-topology/rooms';
import { eulerCount, filling, isClosedSurface, KINDS, makeSurface, nearest, ringOfHandles, shortWay, surfaceComplex, surfaceOf, walkChain, type Kind } from '@/lib/algebraic-topology/surface';
import { direction, random } from '@/lib/polytopes/vec';

const kinds = Object.keys(KINDS) as Kind[];
const all = Object.fromEntries(kinds.map((k) => [k, makeSurface(k)])) as Record<Kind, ReturnType<typeof makeSurface>>;

describe('surfaces', () => {
  it.each(kinds)('%s is closed, with the right number of handles', (k) => {
    for (const size of [0.1, 0.13, 0.15, 0.155, 0.17, ...(k === 'triple' ? [] : [0.22])]) {
      const s = makeSurface(k, size);
      expect(isClosedSurface(s)).toBe(true);
      expect(eulerCount(s)).toBe(2 - 2 * KINDS[k]);
    }
    const s = all[k];
    expect(s.faces.length).toBeGreaterThan(600);
    expect(s.faces.length).toBeLessThan(4500);
    expect(homology(surfaceComplex(s)).map((g) => g.rank)).toEqual([1, 2 * KINDS[k], 1]);
    // Seen from outside: the volume counted with orientation is positive.
    const volume = s.faces.reduce((t, [a, b, c]) => {
      const [p, q, r] = [s.points[a], s.points[b], s.points[c]];
      return t + (p[0] * (q[1] * r[2] - q[2] * r[1]) - p[1] * (q[0] * r[2] - q[2] * r[0]) + p[2] * (q[0] * r[1] - q[1] * r[0])) / 6;
    }, 0);
    expect(volume).toBeGreaterThan(0.5);
  });
  it('rings of n handles have genus n + 1', () => {
    for (let n = 1; n <= 6; n++) {
      const s = ringOfHandles(n);
      expect(isClosedSurface(s)).toBe(true);
      expect(eulerCount(s)).toBe(2 - 2 * (n + 1));
    }
  });
  it('fills loops that bound and only those', () => {
    const s = all.double;
    const c = surfaceComplex(s);
    const classes = loopClasses(c);
    const loops = shortestLoops(c, classes);
    expect(loops.length).toBe(4);
    const rnd = random(4);
    let bounding = 0;
    for (let t = 0; t < 60; t++) {
      const pts = Array.from({ length: 3 }, () => Math.floor(rnd() * s.points.length));
      const walk = pts.flatMap((p, i) => shortWay(s, p, pts[(i + 1) % 3]).slice(0, -1));
      const chain = walkChain(s, walk);
      const place = classes.places[0].map((_, i) => [...chain].reduce((v, [e, k]) => v + k * classes.places[e][i], 0));
      const w = filling(s, chain);
      expect(w !== null).toBe(place.every((v) => v === 0));
      if (!w) continue;
      bounding++;
      const rim: Column = new Map();
      s.faceEdges.forEach((f, k) => f.forEach(([e, sign]) => rim.set(e, (rim.get(e) ?? 0) + sign * w[k])));
      for (const [e, v] of rim) expect(v).toBe(chain.get(e) ?? 0);
    }
    expect(bounding).toBeGreaterThan(3);
  });
});

describe('hair', () => {
  it.each(kinds)('indices on the %s add up to the Euler characteristic whatever the hair does', (k) => {
    const c = comb(all[k]);
    const chi = 2 - 2 * KINDS[k];
    expect(totalBend(c)).toBe(chi);
    const rnd = random(8);
    const sum = (a: ArrayLike<number>) => indicesOf(c, a).reduce((x, y) => x + y, 0);
    let hair = all[k].points.map(() => rnd() * 6.28);
    expect(sum(hair) + 0).toBe(chi);
    hair = settle(c, hair, 60);
    expect(sum(hair) + 0).toBe(chi);
    hair = stroke(c, hair, all[k].points[5], [1, 0.3, 0], 0.3);
    expect(sum(hair) + 0).toBe(chi);
    expect(sum(fromFlow(c, (p) => [-p[1], p[0], 0.1])) + 0).toBe(chi);
  });
  it('a torus can be combed flat and a sphere rubbed down to two whorls', () => {
    const round = comb(all.torus);
    expect(indicesOf(round, fromFlow(round, (p) => [-p[1], p[0], 0])).some((v) => v)).toBe(false);
    const ball = comb(all.sphere);
    const spin = indicesOf(ball, fromFlow(ball, (p) => [-p[1], p[0], 0])).filter((v) => v);
    expect(spin).toEqual([1, 1]);
  });
});

describe('Morse theory', () => {
  it.each(kinds)('%s: counts agree with the surface for random directions and dents', (k) => {
    const rnd = random(13);
    const s0 = all[k];
    for (let t = 0; t < 12; t++) {
      let points = s0.points;
      for (let b = 0; b < t % 5; b++) points = pull(points, s0.normals, points[Math.floor(rnd() * points.length)], 0.5 * rnd(), 0.3);
      const s = surfaceOf(points, s0.faces);
      const h = heights(points, direction(3, rnd));
      const list = criticalPoints(s, h);
      const count = (kind: string) => list.filter((c) => c.kind === kind).reduce((n, c) => n + c.weight, 0);
      expect(count('pit') - count('pass') + count('peak')).toBe(2 - 2 * KINDS[k]);
      const stages = flood(s, h);
      expect(stages.at(-1)!.betti).toEqual([1, 2 * KINDS[k], 1]);
      expect(stages.length).toBe(list.length);
      expect(count('pass')).toBeGreaterThanOrEqual(2 * KINDS[k]);
      expect(reeb(s, h).loops).toBe(KINDS[k]);
      // Check a few levels against homology computed from scratch.
      for (const at of [0.3, 0.6]) {
        const i = Math.floor(at * stages.length);
        const level = h[stages[i].critical.corner];
        const under = s.points.map((_, v) => h[v] < level || (h[v] === level && v <= stages[i].critical.corner));
        const faces = s.faces.filter((f) => f.every((v) => under[v]));
        const edges = s.edges.filter((e) => e.every((v) => under[v]));
        const [p, q] = [new Map<number, number>(), new Map<string, number>()];
        under.forEach((u, v) => u && p.set(v, p.size));
        edges.forEach(([a, b]) => q.set(`${a},${b}`, q.size));
        const groups = homology({ sizes: [p.size, edges.length, faces.length], d: [[], edges.map(([a, b]) => new Map([[p.get(a)!, -1], [p.get(b)!, 1]])), faces.map((f) => new Map(f.map((a, j): [number, number] => { const b = f[(j + 1) % 3]; return [q.get(a < b ? `${a},${b}` : `${b},${a}`)!, a < b ? 1 : -1]; })))] });
        expect(groups.map((g) => g.rank)).toEqual(stages[i].betti);
      }
    }
  });
  it('level curves are closed and bound what lies below', () => {
    const s = all.double;
    const h = heights(s.points, [1, 0.02, 0.03]);
    const cs = contours(s, h, 0.7);
    expect(cs.length).toBe(2);
    const total: Column = new Map();
    for (const c of cs) for (const [e, v] of walkChain(s, c.map(([, b]) => b))) total.set(e, (total.get(e) ?? 0) + v);
    expect(filling(s, new Map([...total].filter(([, v]) => v)))).not.toBeNull();
    expect(nearest(s.points, s.points[17])).toBe(17);
    expect(groupName(homology(surfaceComplex(s))[1])).toBe('ℤ⁴');
  });
});

import { describe, expect, it } from 'vitest';
import { indicesOf, totalBend, type Combed } from '@/lib/algebraic-topology/fields';
import { stillSpots, triangles } from '@/lib/algebraic-topology/still';
import { eulerCount, isClosedSurface } from '@/lib/algebraic-topology/surface';
import { above, ground, SHAPE_NUMBER, upAt, walkRound, weather, WILDEST, windAt, type Winds, type World } from '@/lib/algebraic-topology/winds';
import { add, cross, dist, dot, norm, scale, sub, unit, type Vec } from '@/lib/polytopes/vec';
import type { V3 } from '@/lib/topology/horned-sphere';
import { mulberry32 } from '@/lib/statistics/random';
import { sphereField, sphereZeros, torusZeros } from '@/lib/topology/vector-fields';

const toV3 = (p: Vec): V3 => [p[0], p[1], p[2]];
const WORLDS: World[] = ['ball', 'ring', 'two'];
const nets = Object.fromEntries(WORLDS.map((w) => [w, triangles(w)])) as Record<World, Combed>;
const steady = (world: World): Winds => weather(world, 0, 0);
/** Weather that the room never makes: whirls and streams of any strength anywhere */
function anyWeather(world: World, seed: number): Winds {
  const rng = mulberry32(seed);
  const { points } = nets[world].s;
  const place = () => points[Math.floor(rng() * points.length)];
  return {
    ...steady(world),
    spin: 0.08 * (rng() - 0.3),
    whirls: Array.from({ length: 4 + Math.floor(rng() * 26) }, () => ({ at: place(), width: 0.24 + 0.3 * rng(), turn: 0.05 * (rng() - 0.5), spread: 0.05 * (rng() - 0.5) })),
    strokes: Array.from({ length: Math.floor(rng() * 8) }, () => {
      const at = place();
      const n = upAt(world, at);
      const a = [rng() - 0.5, rng() - 0.5, rng() - 0.5];
      return { at, width: 0.17, along: scale(unit(sub(a, scale(n, dot(a, n)))), 0.11), hold: 0.9 * rng() };
    }),
  };
}
/** Once round a spot, near enough that no other spot is inside */
function byWalking(w: Winds, at: Vec, others: readonly { at: number[] }[]): number {
  const room = Math.min(0.3, ...others.map((o) => dist(o.at, at)).filter((d) => d > 1e-9));
  const walk = walkRound(w, at, room * 0.4, 400);
  return walk[walk.length - 1].turned;
}

describe('the three worlds', () => {
  it.each(WORLDS)('%s: is cut into triangles without gaps, and its bending gives the expected number', (world) => {
    const { s } = nets[world];
    expect(isClosedSurface(s)).toBe(true);
    expect(eulerCount(s)).toBe(SHAPE_NUMBER[world]);
    expect(totalBend(nets[world])).toBe(SHAPE_NUMBER[world]);
    for (const p of s.points) expect(Math.abs(above(world, p[0], p[1], p[2]))).toBeLessThan(1e-4);
  });
});

describe('the wind', () => {
  it.each(WORLDS)('%s: runs flat along the ground, also under the strokes of a hand', (world) => {
    const w = anyWeather(world, 5);
    for (const p of nets[world].s.points) expect(Math.abs(dot(windAt(w, p), upAt(world, p)))).toBeLessThan(1e-12);
  });
  it.each(WORLDS)('%s: changes smoothly from place to place, also under the strokes of a hand', (world) => {
    const w = anyWeather(world, 11);
    const { points, normals } = nets[world].s;
    for (let i = 0; i < points.length; i += 37) {
      const e = unit(cross(normals[i], [0.3, 0.5, 0.8]));
      const at = (h: number) => windAt(w, ground(world, add(points[i], scale(e, h))));
      // The second difference shrinks with the square of the step
      const bend = (h: number) => norm(add(sub(at(h), scale(at(0), 2)), at(-h)));
      expect(bend(0.01)).toBeLessThan(0.02);
      expect(bend(0.0025)).toBeLessThan(0.1 * bend(0.01) + 1e-6);
    }
  });
  it('agrees with the field of the Topology module', () => {
    const w: Winds = { ...steady('ball'), spin: 0, single: 0.7 };
    for (const p of nets.ball.s.points.slice(0, 300)) {
      const other = sphereField(toV3(p), { rotate: 0, flow: 0, dipole: 0.7, tilt: 0 });
      expect(dist(windAt(w, p), other)).toBeLessThan(1e-9);
    }
    const lean = 0.6;
    const turned: Winds = { ...steady('ball'), spin: 1, bands: 0, lean };
    for (const p of nets.ball.s.points.slice(0, 300)) {
      const push = [0, lean, 0];
      const expected = add([-p[1], p[0], 0], sub(push, scale(p, dot(push, p))));
      expect(dist(windAt(turned, p), expected)).toBeLessThan(1e-9);
    }
  });
});

describe('the sum of the still spots', () => {
  it.each(WORLDS)('%s: never changes, in the weather of the room', (world) => {
    for (let i = 0; i < 60; i++) expect(stillSpots(nets[world], weather(world, (i % 9) / 2, i * 7.3)).sum).toBe(SHAPE_NUMBER[world]);
  });
  it.each(WORLDS)('%s: never changes in any other weather, and is the sum over the spots that were found', (world) => {
    for (let seed = 1; seed <= 60; seed++) {
      const { spots, sum } = stillSpots(nets[world], anyWeather(world, seed));
      expect(sum).toBe(SHAPE_NUMBER[world]);
      expect(spots.reduce((a, s) => a + s.count, 0)).toBe(sum);
    }
  });
  it.each(WORLDS)('%s: the air really is still at the spots, and a walk round each gives the same count', (world) => {
    let walked = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const w = seed % 2 ? anyWeather(world, seed) : weather(world, WILDEST, seed * 11);
      const { spots } = stillSpots(nets[world], w);
      for (const s of spots) {
        expect(norm(windAt(w, s.at))).toBeLessThan(1e-7);
        const turned = byWalking(w, s.at, spots);
        expect(Math.abs(turned - s.count)).toBeLessThan(1e-6);
        walked++;
      }
    }
    expect(walked).toBeGreaterThan(60);
  });
  it('agrees with the finder of the Topology module on the ball', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const w = { ...anyWeather('ball', seed), strokes: [] };
      const other = sphereZeros((p) => toV3(windAt(w, p)), 24);
      const mine = stillSpots(nets.ball, w);
      expect(other.indexSum).toBe(mine.sum);
      for (const z of other.zeros) expect(mine.spots.some((s) => s.count === z.index && dist(s.at, z.point) < 1e-3)).toBe(true);
    }
  });
  it('agrees with the count of the lesson, which looks only at the corners, where the wind turns little between them', () => {
    for (const world of WORLDS) {
      const c = nets[world];
      const w = weather(world, 1, 40);
      const angle = c.s.points.map((p, v) => { const a = windAt(w, p); return Math.atan2(dot(a, c.frames[v][1]), dot(a, c.frames[v][0])); });
      expect(indicesOf(c, angle).reduce((a, b) => a + b, 0)).toBe(SHAPE_NUMBER[world]);
    }
  });
});

describe('single cases', () => {
  it('a steady stream round the ball circles two places, where theory puts them', () => {
    const w = steady('ball');
    const { spots } = stillSpots(nets.ball, w);
    expect(spots.map((s) => s.count)).toEqual([1, 1]);
    for (const s of spots) expect(dist(s.at, [-w.lean, 0, Math.sign(s.at[2]) * Math.sqrt(1 - w.lean ** 2)])).toBeLessThan(1e-7);
  });
  it('the flow round the ring has no still spot, and its slowest air still moves', () => {
    const w = steady('ring');
    expect(stillSpots(nets.ring, w).spots).toEqual([]);
    expect(torusZeros({ around: 1, through: 0, gradient: 0 }).zeros).toEqual([]);
    expect(Math.min(...nets.ring.s.points.map((p) => norm(windAt(w, p))))).toBeGreaterThan(0.01);
  });
  it('the steady stream on the world with two holes has two passes', () => {
    expect(stillSpots(nets.two, steady('two')).spots.map((s) => s.count)).toEqual([-1, -1]);
  });
  it('a wind with one still spot is counted as plus two', () => {
    const w: Winds = { ...steady('ball'), spin: 0, single: 0.05 };
    const { spots, sum } = stillSpots(nets.ball, w);
    expect(sum).toBe(2);
    expect(spots.map((s) => s.count)).toEqual([2]);
    expect(dist(spots[0].at, [0, 0, 1])).toBeLessThan(0.02);
    expect(byWalking(w, [0, 0, 1], [])).toBeCloseTo(2, 6);
  });
});

describe('births and ends', () => {
  it.each(WORLDS)('%s: as many spots of each kind appear as of the other, from one moment to the next', (world) => {
    let [before, changes] = [[0, 0], 0];
    for (let i = 0; i <= 400; i++) {
      // A whirl swells until it has spots of its own, and the rest of the weather goes on
      const w = weather(world, 2.5, 20 + i * 0.05);
      const { spots } = stillSpots(nets[world], w);
      const now = [spots.filter((s) => s.count > 0).length, spots.filter((s) => s.count < 0).length];
      expect(spots.every((s) => Math.abs(s.count) === 1)).toBe(true);
      if (i) {
        expect(now[0] - before[0]).toBe(now[1] - before[1]);
        if (now[0] !== before[0]) changes++;
      }
      before = now;
    }
    expect(changes).toBeGreaterThan(0);
  });
  it('a pair is born at one point: close together at first, further apart later', () => {
    const grown = (hard: number): Winds => ({ ...steady('ball'), whirls: [{ at: unit([0.6, 0.2, 0.3]), width: 0.3, turn: -hard * 0.3 * 0.2, spread: 0 }] });
    let hard = 0;
    while (stillSpots(nets.ball, grown(hard)).spots.length === 2) hard += 0.002;
    const gap = (h: number) => {
      const fresh = stillSpots(nets.ball, grown(h)).spots.filter((s) => s.at[0] > 0);
      expect(fresh.map((s) => s.count).sort()).toEqual([-1, 1]);
      return dist(fresh[0].at, fresh[1].at);
    };
    expect(hard).toBeLessThan(2);
    expect(gap(hard)).toBeLessThan(0.12);
    expect(gap(hard * 1.3)).toBeGreaterThan(gap(hard));
  });
});

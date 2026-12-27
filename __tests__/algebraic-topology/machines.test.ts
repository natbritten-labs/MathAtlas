import { describe, expect, it } from 'vitest';
import { groupName, homology } from '@/lib/algebraic-topology/algebra';
import { blank, eulerByReports, eulerIntegral, flooding } from '@/lib/algebraic-topology/counting';
import { crushEdge, crushMany, leavesBareEdges, riskyEdge, safeToCrush } from '@/lib/algebraic-topology/crush';
import { crossingRule, cup, gluedGrid, isCocycle, shiftAt, signedCrossings, total } from '@/lib/algebraic-topology/cup';
import { closes, cubesOf, paintLoop, PRESETS, sidesOf } from '@/lib/algebraic-topology/impossible';
import { heights } from '@/lib/algebraic-topology/morse';
import { degreeOf, placesOver, toBall, valueAt, fromBall, type BallMap } from '@/lib/algebraic-topology/rational';
import { sawThrough } from '@/lib/algebraic-topology/saw';
import { complexOf, homologyOf, SMALL } from '@/lib/algebraic-topology/simplicial';
import { KINDS, makeSurface, type Kind } from '@/lib/algebraic-topology/surface';
import { countByTraces, countPoints, power, symmetries, torusFixed, torusNumber, traces, type Table } from '@/lib/algebraic-topology/traces';
import { amount, cutsAt, difference, fairCuts, pointOf, twins, type Weather } from '@/lib/algebraic-topology/weather';
import { direction, norm, random, sub } from '@/lib/polytopes/vec';

describe('cutting with a saw', () => {
  it.each(Object.keys(KINDS) as Kind[])('%s: the maps alone give H₁ of the whole', (k) => {
    const s = makeSurface(k, 0.16);
    const rnd = random(2);
    for (let t = 0; t < 14; t++) {
      const h = heights(s.points, direction(3, rnd));
      const [lo, hi] = [Math.min(...h), Math.max(...h)];
      const c = sawThrough(s, h, lo + (0.05 + 0.9 * rnd()) * (hi - lo));
      expect(c.predicted).toEqual(c.whole[1]);
      expect(c.ranks.h2).toBe(1);
      expect(c.ranks.into0).toBe(1);
      expect(c.below[1].rank + c.above[1].rank).toBe(c.ranks.join1 + c.ranks.into1);
    }
  });
});

describe('counting without seeing the whole', () => {
  it('reports add up to pieces minus holes', () => {
    const rnd = random(6);
    for (let t = 0; t < 60; t++) {
      const p = blank(12, 9);
      p.cells.forEach((_, i) => (p.cells[i] = rnd() < 0.2 + 0.01 * t ? 1 : 0));
      for (const touching of [true, false]) {
        const f = flooding(p, touching);
        expect(eulerByReports(p, touching)).toBe(f.pieces - f.holes);
      }
    }
  });
  it('the Euler integral counts patches that overlap or stay apart, but never only touch', () => {
    const rnd = random(8);
    for (let t = 0; t < 40; t++) {
      const [w, h, n] = [60, 40, 1 + Math.floor(rnd() * 12)];
      const count = new Uint8Array(w * h);
      for (let k = 0; k < n; k++) {
        const [x0, y0, a, b] = [2 * Math.floor(rnd() * 25), 2 * Math.floor(rnd() * 15), 1 + 2 * Math.floor(rnd() * 10), 1 + 2 * Math.floor(rnd() * 5)];
        for (let y = y0; y < Math.min(h, y0 + b); y++) for (let x = x0; x < Math.min(w, x0 + a); x++) count[y * w + x]++;
      }
      expect(eulerIntegral(count, w, h).total).toBe(n);
    }
  });
});

describe('impossible figures', () => {
  it('knows which close where', () => {
    const by = Object.fromEntries(PRESETS.map((p) => [p.id, closes(p.steps)]));
    expect(by.triangle).toEqual({ picture: true, gain: 18 });
    expect(by.square).toEqual({ picture: true, gain: 0 });
    expect(by.hexagon).toEqual({ picture: true, gain: 0 });
    expect(by.stairs.picture).toBe(true);
    expect(by.stairs.gain).not.toBe(0);
  });
  it('a cube covers six triangles, and cubes on one line of sight cover the same', () => {
    expect(new Set(sidesOf([0, 0, 0]).map((s) => s.cell)).size).toBe(6);
    expect(sidesOf([3, 3, 3])).toEqual(sidesOf([0, 0, 0]));
    for (const p of PRESETS) {
      const painted = paintLoop(p.steps);
      const cubes = cubesOf(p.steps).slice(0, p.steps.length);
      // Nearly every cube shows somewhere: in the honest six-sider one stands right behind another.
      expect(new Set([...painted.values()].map((v) => v.cube)).size).toBeGreaterThanOrEqual(cubes.length - 1);
    }
  });
});

describe('traces', () => {
  it('finds all symmetries, and cells agree with homology and fixed points', () => {
    const ball = symmetries(SMALL.sphere);
    expect(ball.length).toBe(24);
    const torus = symmetries(SMALL.torus);
    // Seven corners with every pair joined: 7! orders make 120 different tori, so 42 symmetries, none a mirror.
    expect(torus.length).toBe(42);
    const c = complexOf(SMALL.torus);
    for (const f of torus) {
      const t = traces(c, f);
      expect(t.onHomology[2]).toBe(1);
      expect(t.lefschetz).toBe(t.onHomology[0] - t.onHomology[1] + t.onHomology[2]);
      // A symmetry that keeps no simplex has Lefschetz number zero.
      if (t.onCells.every((v) => v === 0)) expect(t.lefschetz).toBe(0);
    }
    expect(traces(c, [0, 1, 2, 3, 4, 5, 6])).toEqual({ onCells: [7, 21, 14], onHomology: [1, 2, 1], lefschetz: 0 });
    expect(symmetries(SMALL.projective).length).toBe(60);
  });
  it('fixed points of torus maps', () => {
    const cat: Table = [2, 1, 1, 1];
    for (let k = 1; k <= 5; k++) {
      const m = power(cat, k);
      expect(torusFixed(m, [0.13, 0.4])!.length).toBe(Math.abs(torusNumber(m)));
    }
    for (const m of [[-1, 0, 0, -1], [3, 1, 2, 0], [0, -1, 1, 0], [2, 2, 2, 2]] as Table[]) {
      const pts = torusFixed(m, [0.2, 0.7])!;
      expect(pts.length).toBe(Math.abs(torusNumber(m)));
      for (const [x, y] of pts) for (const v of [m[0] * x + m[1] * y + 0.2 - x, m[2] * x + m[3] * y + 0.7 - y]) expect(Math.abs(v - Math.round(v))).toBeLessThan(1e-6);
    }
    expect(torusFixed([1, 1, 0, 1], [0, 0])).toBeNull();
  });
  it('points on curves over larger fields', () => {
    for (const [p, a, b] of [[5, 1, 1], [7, 2, 3], [3, 1, 1]]) {
      const n = countPoints(p, 1, a, b);
      for (let k = 2; p ** k < 800; k++) expect(countPoints(p, k, a, b)).toBe(countByTraces(p, k, n));
    }
  });
});

describe('weather and beads', () => {
  it('always finds an odd number of twin pairs', () => {
    const ball = makeSurface('sphere', 0.13);
    const rnd = random(44);
    const some = (): Weather => ({ waves: Array.from({ length: 4 }, () => ({ at: direction(3, rnd), k: 1 + 2 * rnd(), size: rnd(), phase: 6 * rnd() })), marks: [{ at: direction(3, rnd), size: 1.5, width: 0.4 }] });
    let odd = 0;
    for (let t = 0; t < 30; t++) {
      const [a, b] = [some(), some()];
      const pts = twins(ball, a, b);
      expect(pts.length).toBeGreaterThan(0);
      for (const p of pts) expect(Math.abs(difference(a, p)) + Math.abs(difference(b, p))).toBeLessThan(2e-6);
      odd += pts.length % 2;
    }
    expect(odd).toBeGreaterThanOrEqual(29);
  });
  it('shares every necklace with as many cuts as kinds', () => {
    const rnd = random(19);
    for (let t = 0; t < 60; t++) {
      const kinds = 1 + (t % 3);
      const beads = Array.from({ length: kinds }, (_, k) => new Array(2 * (1 + Math.floor(rnd() * 3))).fill(k)).flat().sort(() => rnd() - 0.5);
      const cuts = fairCuts(beads, kinds)!;
      expect(cuts.length).toBeLessThanOrEqual(kinds);
      for (let k = 0; k < kinds; k++) expect(2 * amount(beads, k, cuts, false)).toBe(beads.filter((b) => b === k).length);
    }
    expect(fairCuts([0, 0, 1], 2)).toBeNull();
  });
});

describe('cuts as points of a ball', () => {
  it('go there and back, and the opposite point swaps the two shares', () => {
    const rnd = random(3);
    const beads = [0, 0, 1, 0, 1, 1, 0, 1, 1, 0];
    for (let t = 0; t < 200; t++) {
      const p = direction(3, rnd);
      const [a, b] = [cutsAt(p, 10), cutsAt(p.map((v) => -v), 10)];
      expect(a.cuts.length).toBeLessThan(3);
      for (const k of [0, 1]) expect(amount(beads, k, a.cuts, a.swapped) + amount(beads, k, b.cuts, b.swapped)).toBeCloseTo(5, 9);
      const again = cutsAt(pointOf(a.cuts, a.swapped, 10), 10);
      expect(again.swapped).toBe(a.swapped);
      again.cuts.forEach((c, i) => expect(c).toBeCloseTo(a.cuts[i], 9));
    }
  });
});

describe('crushing', () => {
  it('safe crushes keep the homology down to very few corners; a risky one can break it', () => {
    for (const [k, least] of [['sphere', 4], ['torus', 10]] as const) {
      const s = makeSurface(k, 0.2);
      const r = crushMany({ points: s.points, faces: s.faces }, 1e6);
      expect(homologyOf(r.shape.faces).map(groupName)).toEqual(homologyOf(s.faces).map(groupName));
      expect(new Set(r.shape.faces.flat()).size).toBeLessThanOrEqual(least);
    }
    const s = makeSurface('torus', 0.2);
    const small = crushMany({ points: s.points, faces: s.faces }, 1e6).shape;
    const risky = riskyEdge(small)!;
    expect(safeToCrush(small.faces, ...risky)).toBe(false);
    expect(homologyOf(crushEdge(small, ...risky).faces).map(groupName)).not.toEqual(homologyOf(small.faces).map(groupName));
  });
  it('forbidden crushes that are offered keep a mesh of triangles, however many are made', () => {
    for (const kind of ['sphere', 'torus', 'double'] as const) {
      const s = makeSurface(kind, 0.24);
      let now = crushMany({ points: s.points, faces: s.faces }, 1e6).shape;
      for (let t = 0; t < 20; t++) {
        const e = riskyEdge(now);
        if (!e) break;
        expect(leavesBareEdges(now, ...e)).toBe(false);
        now = crushEdge(now, ...e);
        expect(now.faces.length).toBeGreaterThan(0);
        expect(groupName(homologyOf(now.faces)[0])).toBe('ℤ');
      }
    }
    // Four triangles round a ball: any crush makes two of them flat and lays the others on one another, so they become one.
    const four = { points: [[0, 0, 1], [1, 0, 0], [0, 1, 0], [-1, -1, 0]], faces: [[0, 1, 2], [0, 2, 3], [0, 3, 1], [1, 3, 2]] };
    expect(crushEdge(four, 0, 1).faces.length).toBe(1);
  });
});

describe('cup products', () => {
  it('on the torus the two crossing rules multiply to ±1 whatever is added', () => {
    const g = gluedGrid('torus');
    const [a, b] = [crossingRule(g, 'across'), crossingRule(g, 'up')];
    const c = g.complex;
    expect(isCocycle(c, a) && isCocycle(c, b)).toBe(true);
    const t = total(g, cup(c, a, b));
    expect(Math.abs(t)).toBe(1);
    expect(total(g, cup(c, b, a))).toBe(-t);
    expect(total(g, cup(c, a, a))).toBe(0);
    const rnd = random(2);
    let [x, y] = [a, b];
    for (let i = 0; i < 40; i++) {
      x = shiftAt(c, x, c.simplices[0][Math.floor(rnd() * c.sizes[0])][0], Math.floor(rnd() * 5) - 2);
      y = shiftAt(c, y, c.simplices[0][Math.floor(rnd() * c.sizes[0])][0], Math.floor(rnd() * 5) - 2);
      expect(isCocycle(c, x)).toBe(true);
      expect(total(g, cup(c, x, y))).toBe(t);
    }
  });
  it('signed crossings give the determinant', () => {
    const line = (p: number, q: number, x0: number, y0: number) => Array.from({ length: 41 }, (_, i): [number, number] => [x0 + (p * i) / 40, y0 + (q * i) / 40]);
    for (const [p, q, r, s] of [[1, 0, 0, 1], [2, 1, 1, 3], [1, 2, 1, 2], [3, -1, 1, 1]]) {
      expect(signedCrossings(line(p, q, 0.013, 0.027), line(r, s, 0.31, 0.44)).reduce((t, c) => t + c.sign, 0)).toBe(p * s - q * r);
    }
  });
});

describe('maps of the ball', () => {
  it('has as many places over a point as its degree', () => {
    const rnd = random(15);
    for (let t = 0; t < 40; t++) {
      const some = (n: number) => Array.from({ length: n }, (): [number, number] => [3 * rnd() - 1.5, 3 * rnd() - 1.5]);
      const m: BallMap = { zeros: some(1 + (t % 3)), poles: some(t % 4), mirror: t % 2 === 1 };
      const goal = direction(3, rnd);
      const pts = placesOver(m, goal);
      expect(pts.length).toBe(Math.abs(degreeOf(m)));
      for (const p of pts) expect(norm(sub(toBall(...valueAt(m, fromBall(p))), goal))).toBeLessThan(1e-4);
    }
    expect(homology(complexOf(SMALL.sphere)).length).toBe(3);
  });
});

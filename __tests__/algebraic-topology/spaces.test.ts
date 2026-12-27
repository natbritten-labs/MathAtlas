import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { allCovers, cyclesOf, deckMoves, follow, isRegular, loopsUpstairs, permOf, reduceWord, subgroupCount, swapWires } from '@/lib/algebraic-topology/covers';
import { flatten, framing, hopfMap, linking, over, ribbonEdge, type Ribbon } from '@/lib/algebraic-topology/hopf';
import { arms, cartPlace, elbow, nameSpace, placeOnShell, room, shapeCurve, shapeSpace, shapeSurface, timesRound, type Cart } from '@/lib/algebraic-topology/linkage';
import { after, dehn, isStill, move, segment, tilesNear, tiling, undo, wordMotion } from '@/lib/algebraic-topology/octagon';
import { eulerCount, isClosedSurface } from '@/lib/algebraic-topology/surface';
import { beltTurn, evenly, holonomy, pathLength, rounds, tighten, tug, turnBy } from '@/lib/algebraic-topology/turning';
import { norm, random, sub, unit } from '@/lib/polytopes/vec';

describe('covers', () => {
  it('counts subgroups of known groups', () => {
    const free = [1, 2, 3, 4].map((n) => allCovers(2, [], n));
    expect(free.map((c) => c.length)).toEqual([1, 3, 7, 26]);
    expect(free.map(subgroupCount)).toEqual([1, 3, 13, 71]);
    const torus = [1, 2, 3, 4].map((n) => allCovers(2, [[1, 2, -1, -2]], n));
    expect(torus.map(subgroupCount)).toEqual([1, 3, 4, 7]);
    expect(torus.flat().every(isRegular)).toBe(true);
    const two = [2, 3].map((n) => allCovers(4, [[1, 2, -1, -2, 3, 4, -3, -4]], n));
    expect(two.map(subgroupCount)).toEqual([15, 220]);
  });
  it('lifts words and finds the loops upstairs', () => {
    for (const c of allCovers(2, [], 4)) {
      const gens = loopsUpstairs(c);
      expect(gens.length).toBe(4 + 1);
      for (const w of gens) expect(follow(c, w, 0)).toBe(0);
      const moves = deckMoves(c);
      expect(4 % moves.length).toBe(0);
      for (const m of moves) for (const p of c.perms) p.forEach((t, s) => expect(p[m[s]]).toBe(m[t]));
      const w = [1, 2, -1, 1, 2];
      expect(permOf(c, w)).toEqual(permOf(c, reduceWord(w)));
      expect(permOf(swapWires(c, 0, 0, 1), [1]).slice().sort()).toEqual([0, 1, 2, 3]);
    }
    expect(cyclesOf([1, 0, 2])).toEqual([[0, 1], [2]]);
  });
});

describe('the tiled disc', () => {
  it.each([2, 3])('genus %i: the relator is trivial and tiles fit', (g) => {
    const t = tiling(g);
    expect(t.relator.length).toBe(4 * g);
    expect(isStill(wordMotion(t, t.relator))).toBe(true);
    t.letters.forEach((x, k) => expect(isStill(after(t.across[k], t.across[t.letters.indexOf(-x)]))).toBe(true));
    // Beyond side k the matching side lies on it, run backwards.
    const corner = (k: number): [number, number] => [t.corner * Math.cos((2 * Math.PI * k) / t.sides), t.corner * Math.sin((2 * Math.PI * k) / t.sides)];
    t.letters.forEach((x, k) => {
      const m = t.letters.indexOf(-x);
      expect(norm(sub(move(t.across[k], corner(m)), corner(k + 1)))).toBeLessThan(1e-9);
      expect(norm(sub(move(t.across[k], corner(m + 1)), corner(k)))).toBeLessThan(1e-9);
    });
  });
  it('Dehn’s algorithm agrees with the motions', () => {
    const t = tiling(2);
    const rnd = random(12);
    let trivial = 0;
    for (let i = 0; i < 300; i++) {
      const w = Array.from({ length: 1 + Math.floor(rnd() * 6) }, () => t.letters[Math.floor(rnd() * 8)]);
      const k = Math.floor(rnd() * 8);
      const r = [...t.relator.slice(k), ...t.relator.slice(0, k)];
      const back = (v: number[]) => v.slice().reverse().map((x) => -x);
      const word = i % 2 ? [...w, ...r, ...back(w)] : [...w, ...r, ...w];
      const m = wordMotion(t, word);
      const d = dehn(t, word);
      expect(d.trivial).toBe(isStill(m));
      if (d.trivial) trivial++;
    }
    expect(trivial).toBeGreaterThan(140);
    const near = tilesNear(t, 0.997, 400);
    expect(near.length).toBeGreaterThan(50);
    for (const n of near.slice(0, 80)) expect(isStill(after(undo(wordMotion(t, n.word)), n.motion))).toBe(true);
    expect(norm(sub(segment([0.1, 0.2], [-0.5, 0.3], 10)[10], [-0.5, 0.3]))).toBeLessThan(1e-9);
  });
});

describe('going round twice', () => {
  const pull = (k: number) => {
    let p = rounds(k);
    for (let i = 0; i < 4000; i++) p = i % 10 ? tighten(p) : evenly(tighten(p));
    return pathLength(p);
  };
  it('odd loops tighten to half a great circle, even ones to a point', () => {
    expect(pull(1)).toBeCloseTo(Math.PI, 2);
    expect(pull(2)).toBeLessThan(0.2);
  });
  it('a tug keeps every point on the ball', () => {
    const p = tug(rounds(1), 0, unit([0.2, 1, 0.3]));
    for (const q of p.points) expect(norm(q)).toBeCloseTo(1, 9);
    expect(norm(sub(p.points[0], unit([0.2, 1, 0.3])))).toBeLessThan(1e-9);
  });
  it('belts start untwisted, end where they should, and turn the inside once or twice', () => {
    for (const s of [0, 0.3, 0.7, 1]) for (const n of [1, 2] as const) {
      expect(norm(sub(beltTurn(n, s, 0), [1, 0, 0, 0]))).toBeLessThan(1e-9);
      expect(norm(sub(beltTurn(n, s, 1), [n === 1 ? -1 : 1, 0, 0, 0]))).toBeLessThan(1e-9);
      for (let t = 0; t <= 1; t += 0.1) expect(norm(beltTurn(n, s, t))).toBeCloseTo(1, 9);
      expect(norm(sub(turnBy(beltTurn(n, s, 1), [1, 2, 3]), [1, 2, 3]))).toBeLessThan(1e-9);
    }
    expect(norm(sub(beltTurn(2, 1, 0.4), [1, 0, 0, 0]))).toBeLessThan(1e-9);
  });
  it('carrying an arrow round a circle turns it by the area inside', () => {
    for (const c of [0.3, 0.8, 1.2]) {
      const path = Array.from({ length: 400 }, (_, i) => {
        const t = (2 * Math.PI * i) / 400;
        return [Math.sin(c) * Math.cos(t), Math.cos(c), -Math.sin(c) * Math.sin(t)];
      });
      const area = 2 * Math.PI * (1 - Math.cos(c));
      const d = holonomy(path) - area;
      expect(Math.abs(d - 2 * Math.PI * Math.round(d / (2 * Math.PI)))).toBeLessThan(0.01);
    }
  });
});

describe('Hopf maps', () => {
  it('curves lie over their points, linked pq times', () => {
    for (const [p, q] of [[1, 1], [1, 2], [2, 2], [2, 3], [3, 1]]) {
      const A = over(p, q, 0.4, 0.7);
      const B = over(p, q, -0.3, 2.9);
      for (const c of A) for (const z of c) {
        expect(norm(z)).toBeCloseTo(1, 9);
        const h = hopfMap(p, q, z);
        expect(h.height).toBeCloseTo(0.4, 6);
        expect(Math.cos(h.angle - 0.7)).toBeCloseTo(1, 6);
      }
      const total = A.reduce((s, a) => s + B.reduce((t, b) => t + linking(a.map((z) => flatten(z)), b.map((z) => flatten(z))), 0), 0);
      expect(Math.abs(total)).toBe(p * q);
    }
  });
  it('ribbons: twists and links add up', () => {
    const one = (twists: number, x = 0) => ({ at: [x, 0, 0], axis: [0, 0, 1], r: 0.5, twists });
    // A turn to the right counts +1, by the same rule of signs as the crossings of two loops.
    for (const t of [-3, -1, 1, 2]) expect(framing([one(t)])).toBe(t);
    const pair: Ribbon[] = [{ at: [-0.39, 0, 0], axis: [0, 0, 1], r: 0.62, twists: 2 }, { at: [0.39, 0, 0], axis: [0, 1, 0], r: 0.62, twists: -3 }];
    const link = linking(ribbonEdge(pair[0], 0), ribbonEdge(pair[1], 0));
    expect(Math.abs(link)).toBe(1);
    expect(framing(pair)).toBe(2 - 3 + 2 * link);
    expect(framing([one(3), one(-2, 3)])).toBe(framing([one(1)]));
    const linked = [one(0), { at: [0.5, 0, 0], axis: [0, 1, 0], r: 0.5, twists: 0 }];
    expect(Math.abs(framing(linked))).toBe(2);
  });
});

describe('chains of rods', () => {
  it('known spaces of shapes', () => {
    expect(shapeSpace([1, 1, 1, 1, 1]).betti).toEqual([1, 8, 1]);
    expect(shapeSpace([1, 1, 1, 1, 3.5]).betti).toEqual([1, 0, 1]);
    expect(shapeSpace([1, 1, 1, 1, 5]).betti).toEqual([0, 0, 0]);
    expect(shapeSpace([0.2, 2, 2, 0.2, 2]).betti).toEqual([2, 4, 2]);
    expect(shapeSpace([1, 1, 1, 1]).generic).toBe(false);
    expect(nameSpace([1, 8, 1])).toBe('a surface with 4 handles');
  });
  it('the drawn surface has the counted number of handles', () => {
    const rnd = random(31);
    let checked = 0;
    const kinds = new Set<string>();
    for (let t = 0; t < 200; t++) {
      const l = Array.from({ length: 5 }, () => Math.round((0.4 + 1.6 * rnd()) * 20) / 20);
      const total = l.reduce((a, b) => a + b, 0);
      let gap = Infinity;
      for (let s = 0; s < 32; s++) gap = Math.min(gap, Math.abs(total - 2 * l.reduce((x, v, i) => x + (s & (1 << i) ? v : 0), 0)));
      if (gap < 0.35 || Math.abs(l[1] - l[2]) < 0.1) continue;
      const { betti } = shapeSpace(l);
      const s = shapeSurface(l, 72);
      if (!s) {
        expect(betti[0]).toBe(0);
        continue;
      }
      expect(isClosedSurface(s)).toBe(true);
      expect(eulerCount(s)).toBe(betti[0] - betti[1] + betti[2]);
      const volume = s.faces.reduce((v, [a, b, c]) => {
        const [p, q, r] = [s.points[a], s.points[b], s.points[c]];
        return v + p[0] * (q[1] * r[2] - q[2] * r[1]) - p[1] * (q[0] * r[2] - q[2] * r[0]) + p[2] * (q[0] * r[1] - q[1] * r[0]);
      }, 0);
      expect(volume).toBeGreaterThan(0);
      kinds.add(nameSpace(betti));
      checked++;
    }
    expect(checked).toBeGreaterThan(8);
    expect(kinds.size).toBeGreaterThan(2);
    expect(eulerCount(shapeSurface([1, 1, 1, 1, 1])!)).toBe(-6);
  });
  it('rods keep their lengths and four rods make one circle or two', () => {
    const l = [1, 0.8, 0.9, 1.1, 1.2];
    for (let i = 0; i < 40; i++) {
      const [a, b] = [i * 0.7, i * 1.3];
      if (room(l, a, b) <= 0) continue;
      const A = arms(l, a, b);
      const e = elbow(l, A, i % 2 ? 1 : -1);
      expect(norm(sub(e, A.P))).toBeCloseTo(l[1], 9);
      expect(norm(sub(e, A.Q))).toBeCloseTo(l[2], 9);
    }
    const pieces = (l4: number[]) => {
      const seg = shapeCurve(l4);
      const key = (p: number[]) => p.map((v) => Math.round((v % (2 * Math.PI)) * 1e5) % 628319).join();
      const next = new Map<string, string[]>();
      for (const [p, q] of seg) for (const [x, y] of [[key(p), key(q)], [key(q), key(p)]]) next.set(x, [...(next.get(x) ?? []), y]);
      let n = 0;
      const seen = new Set<string>();
      for (const s of next.keys()) {
        if (seen.has(s)) continue;
        n++;
        const stack = [s];
        while (stack.length) {
          const x = stack.pop()!;
          if (seen.has(x)) continue;
          seen.add(x);
          stack.push(...next.get(x)!);
        }
      }
      return n;
    };
    for (const l4 of [[0.5, 1.2, 1, 1.4], [1.5, 1.1, 0.7, 1], [0.6, 1.3, 1.1, 1.5]]) expect(pieces(l4)).toBe(shapeSpace(l4).betti[0]);
    expect(placeOnShell(0, 0, 0)).toEqual([1.52, 0, -0]);
  });
  it('two carts on a Y: the picture is continuous and swapping them goes half way round', () => {
    const steps: [Cart, Cart][] = [];
    const go = (from: [Cart, Cart], to: [Cart, Cart]) => {
      for (let i = 0; i <= 20; i++) steps.push(from.map((c, k) => ({ arm: c.arm, at: c.at + ((to[k].at - c.at) * i) / 20 })) as [Cart, Cart]);
    };
    const c = (arm: number, at: number): Cart => ({ arm, at });
    // a waits on arm 1 while b passes, then a goes on: the two change places.
    go([c(0, 1), c(1, 1)], [c(0, 1), c(1, 0)]);
    go([c(0, 1), c(2, 0)], [c(0, 1), c(2, 1)]);
    go([c(0, 1), c(2, 1)], [c(0, 0), c(2, 1)]);
    go([c(1, 0), c(2, 1)], [c(1, 1), c(2, 1)]);
    go([c(1, 1), c(2, 1)], [c(1, 1), c(2, 0)]);
    go([c(1, 1), c(0, 0)], [c(1, 1), c(0, 1)]);
    const path = steps.map(([a, b]) => cartPlace(a, b));
    for (let i = 1; i < path.length; i++) expect(norm(sub(path[i], path[i - 1]))).toBeLessThan(0.08);
    expect(Math.abs(timesRound(path))).toBeCloseTo(0.5, 6);
    expect(norm(sub(cartPlace(c(1, 0.001), c(1, 0.8)), cartPlace(c(0, 0.001), c(1, 0.8))))).toBeLessThan(0.01);
    expect(norm(sub(cartPlace(c(1, 0.8), c(1, 0.001)), cartPlace(c(1, 0.8), c(2, 0.001))))).toBeLessThan(0.01);
  });
});

describe('the opening position of the robot arm', () => {
  it('is one that the rods can reach', () => {
    const source = readFileSync('components/AlgebraicTopology/Uses/RobotArmsDemo.tsx', 'utf8');
    const [, a, b] = source.match(/alpha: ([\d.]+), beta: ([\d.]+), side: 1/)!;
    expect(room([1, 1, 1, 1, 1], Number(a), Number(b))).toBeGreaterThan(0.01);
  });
});

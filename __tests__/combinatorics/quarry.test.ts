import { describe, expect, it } from 'vitest';
import { canLower, canRaise, lozenges, macMahon, type Heights, type Room } from '@/lib/combinatorics/boxes';
import { allStacks, arctic, between, chance, flat, frozen, read, settle, write } from '@/lib/combinatorics/quarry';
import { QUARRY } from '@/lib/combinatorics/quarry-sample';
import { makeRng } from '@/lib/combinatorics/random';

const cube = (n: number): Room => ({ a: n, b: n, c: n });
const BIG = cube(60);
const sample = read(BIG, QUARRY.text);
const SHAPES: Room[] = [cube(1), cube(2), cube(3), { a: 2, b: 3, c: 4 }, { a: 4, b: 2, c: 3 }, { a: 1, b: 5, c: 2 }];

const legal = ({ a, b, c }: Room, h: ArrayLike<number>) => {
  for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) {
    const v = h[i * b + j];
    if (v < 0 || v > c || (i && h[(i - 1) * b + j] < v) || (j && h[i * b + j - 1] < v)) return false;
  }
  return true;
};

/** A tile as somebody sees it who knows nothing of depth: its kind and its place in the plane, in half steps */
const seen = (room: Room, h: Heights) => lozenges(room, h).map(({ kind, i, j, k }) => `${kind} ${j - i} ${2 * k - i - j}`);

/** The stack that a flat picture shows. Only the tops are needed: those with the same j − i lie one behind the other. */
const stackOf = ({ a, b }: Room, tiles: string[]): Heights => {
  const h = new Uint8Array(a * b);
  const lines = new Map<number, number[]>();
  for (const t of tiles) {
    const [kind, x, y] = t.split(' ');
    if (kind === 'top') lines.set(+x, [...(lines.get(+x) ?? []), +y]);
  }
  for (const [x, ys] of lines) {
    // Seen from the front, what lies further back lies higher up
    ys.sort((p, q) => q - p).forEach((y, n) => {
      const i = n + Math.max(0, -x);
      const j = i + x;
      h[i * b + j] = (y + i + j) / 2;
    });
  }
  return h;
};

describe('counting stacks', () => {
  it('agrees with listing them', () => {
    expect(allStacks(cube(2))).toHaveLength(20);
    for (const room of SHAPES) {
      const all = allStacks(room);
      expect(BigInt(all.length)).toBe(macMahon(room));
      expect(new Set(all.map((h) => h.join())).size).toBe(all.length);
      expect(all.every((h) => legal(room, h))).toBe(true);
    }
  });

  it('gives the numbers the room shows', () => {
    expect(macMahon(cube(6)).toString()).toBe('1478619421136');
    // Once more, with logarithms of the full triple product instead of whole numbers
    let log = 0;
    for (let i = 1; i <= 60; i++) for (let j = 1; j <= 60; j++) for (let k = 1; k <= 60; k++) log += Math.log10((i + j + k - 1) / (i + j + k - 2));
    expect(macMahon(BIG).toString()).toHaveLength(1227);
    expect(Math.floor(log) + 1).toBe(1227);
  });
});

describe('stacks as tilings', () => {
  const rooms: [Room, Heights[]][] = [...SHAPES.map((r): [Room, Heights[]] => [r, allStacks(r)]), [BIG, [sample]]];
  it('always has the same number of tiles of each kind', () => {
    for (const [room, stacks] of rooms) for (const h of stacks) {
      const count = { top: 0, left: 0, right: 0 };
      for (const { kind } of lozenges(room, h)) count[kind]++;
      expect(count).toEqual({ top: room.a * room.b, left: room.b * room.c, right: room.a * room.c });
    }
  });

  it('loses nothing when the depth goes', () => {
    for (const [room, stacks] of rooms) {
      const pictures = stacks.map((h) => seen(room, h));
      pictures.forEach((tiles, n) => {
        expect(new Set(tiles).size).toBe(tiles.length);
        expect(stackOf(room, tiles)).toEqual(stacks[n]);
      });
      expect(new Set(pictures.map((t) => t.sort().join())).size).toBe(stacks.length);
    }
  });

  it('covers the hexagon once', () => {
    // Each tile is two triangles. No triangle may be used twice, and together they fill the hexagon.
    const h = read(BIG, QUARRY.text);
    const used = new Set<string>();
    const P = { top: [[1, 0, 0], [0, 1, 0]], left: [[0, 1, 0], [0, 0, 1]], right: [[1, 0, 0], [0, 0, 1]] };
    for (const { kind, i, j, k } of lozenges(BIG, h)) {
      const [p, q] = P[kind];
      const at = (...steps: number[][]) => steps.reduce((s, v) => s.map((w, n) => w + v[n]), [i, j, k]);
      const corner = ([x, y, z]: number[]) => [y - x, 2 * z - x - y];
      // The short diagonal joins the corners that are one edge apart
      const four = [at(), at(p), at(p, q), at(q)].map(corner);
      const near = (m: number[], n: number[]) => 3 * (m[0] - n[0]) ** 2 + (m[1] - n[1]) ** 2 === 4;
      const halves = near(four[0], four[2]) ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]];
      for (const t of halves) used.add(t.map((n) => four[n].join()).sort().join(' '));
    }
    expect(used.size).toBe(2 * 3 * 60 * 60);
  });
});

describe('fair stacks', () => {
  it('draws every stack of a small box equally often', () => {
    for (const room of [cube(2), { a: 3, b: 2, c: 2 }]) {
      const all = allStacks(room).map((h) => h.join());
      const tally = new Map(all.map((k) => [k, 0]));
      const draws = 300 * all.length;
      for (let s = 1; s <= draws; s++) { const k = settle(room, s, new Uint8Array(room.a * room.b), 1)[0].join(); tally.set(k, tally.get(k)! + 1); }
      const chi = [...tally.values()].reduce((sum, n) => sum + (n - 300) ** 2 / 300, 0);
      const freedom = all.length - 1;
      // Four standard deviations
      expect(chi).toBeLessThan(freedom + 4 * Math.sqrt(2 * freedom));
      expect(tally.size).toBe(all.length);
    }
  });

  it('ends at the same stack wherever it starts', () => {
    const room = { a: 12, b: 9, c: 10 };
    const starts = [new Uint8Array(108), new Uint8Array(108).fill(10), settle(room, 99, new Uint8Array(108), 1)[0]];
    const ends = starts.map((h) => settle(room, 4, h, 7));
    for (const shown of ends) {
      expect(shown).toHaveLength(7);
      expect(shown.every((h) => legal(room, h))).toBe(true);
      expect(shown[6]).toEqual(ends[0][6]);
    }
  });

  it('made the stack that is shipped', () => {
    const shown = settle(BIG, QUARRY.seed, new Uint8Array(3600), 84);
    expect(shown[83]).toEqual(sample);
    expect(write(BIG, sample)).toBe(QUARRY.text);
    // What is drawn between two of these is a stack as well
    const v = new Float32Array(3600);
    for (let n = 1; n < shown.length; n++) for (const s of [0, 0.13, 0.5, 0.77, 1]) {
      between(shown[n - 1], shown[n], s, v);
      expect(legal(BIG, v.map((x) => Math.floor(x + 1e-4)))).toBe(true);
    }
  });

  it('goes on block by block without ever breaking the rule', () => {
    const room = cube(6);
    const h = new Uint8Array(36);
    const rng = makeRng(3);
    let [up, down] = [0, 0];
    for (let n = 0; n < 20000; n++) {
      const m = chance(room, h, rng);
      if (!m) continue;
      expect((m.up ? canRaise : canLower)(room, h, m.i, m.j)).toBe(true);
      h[m.i * 6 + m.j] += m.up ? 1 : -1;
      if (m.up) up++; else down++;
      expect(legal(room, h)).toBe(true);
    }
    expect(Math.min(up, down)).toBeGreaterThan(1000);
  });
});

describe('the arctic circle', () => {
  it('touches each side of the hexagon once', () => {
    for (const room of [BIG, { a: 60, b: 60, c: 30 }, { a: 3, b: 5, c: 9 }]) {
      const { a, b, c } = room;
      const e = arctic(room);
      const inside = ([u, v]: number[]) => { const [x, y] = [u - e.centre[0], v - e.centre[1]]; return e.p * x * x + 2 * e.q * x * y + e.r * y * y; };
      const corners = [[0, 0, c], [0, b, c], [0, b, 0], [a, b, 0], [a, 0, 0], [a, 0, c]].map(([x, y, z]) => flat(x, y, z));
      corners.forEach((p, n) => {
        const q = corners[(n + 1) % 6];
        let least = Infinity;
        for (let s = 0; s <= 20000; s++) least = Math.min(least, inside([p[0] + ((q[0] - p[0]) * s) / 20000, p[1] + ((q[1] - p[1]) * s) / 20000]));
        expect(least).toBeCloseTo(1, 6);
      });
    }
    // For equal sides n it is the circle of radius n√3/2
    const { p, q, r } = arctic(BIG);
    expect(1 / Math.sqrt(p)).toBeCloseTo(30 * Math.sqrt(3), 9);
    expect(r).toBeCloseTo(p, 12);
    expect(q).toBeCloseTo(0, 12);
  });

  it('leaves the corners of the stack in order', () => {
    const { outside, aligned } = frozen(BIG, sample);
    // The hexagon has area 6n² · √3/4 and the circle 3πn²/4, and a tile has area √3/2
    expect(outside).toBeGreaterThan(0.9 * (10800 - (0.75 * Math.PI * 3600) / (Math.sqrt(3) / 2)));
    expect([outside, aligned]).toEqual([1007, 1005]);
    // Of a stack that is not random, far fewer fit
    const even = Uint8Array.from({ length: 3600 }, (_, k) => Math.max(0, 60 - Math.floor(k / 60) - (k % 60)));
    expect(legal(BIG, even)).toBe(true);
    const plain = frozen(BIG, even);
    expect(plain.aligned / plain.outside).toBeLessThan(0.7);
  });

  it('holds for other fair stacks, and for an ellipse', () => {
    for (const room of [cube(40), { a: 48, b: 48, c: 24 }]) for (const seed of [1, 2, 3]) {
      const { outside, aligned } = frozen(room, settle(room, seed, new Uint8Array(room.a * room.b), 1)[0]);
      expect(aligned / outside).toBeGreaterThan(0.95);
    }
  });
});

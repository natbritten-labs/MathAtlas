import { describe, expect, it } from 'vitest';
import { CUBES, DODECA_VERTICES, ROTATIONS, ROTATION_CLASSES, dodecaEdges } from '@/lib/simple-groups/icosahedral';
import { TURNS, attempts, cubeAxes, cycles, nearestTurn, part, swaps, thereAndBack, turnBetween, turnsFacing, type Quat } from '@/lib/simple-groups/jewel';

/** a after b, by Hamilton's rule */
const mul = (a: Quat, b: Quat): Quat => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
const back = (q: Quat): Quat => [-q[0], -q[1], -q[2], q[3]];
const turn = (q: Quat, v: readonly number[]) => mul(mul(q, [v[0], v[1], v[2], 0]), back(q)).slice(0, 3);
const same = (a: Quat, b: Quat) => Math.abs(a.reduce((s, x, i) => s + x * b[i], 0)) > 1 - 1e-9;
const find = (q: Quat) => TURNS.findIndex((t) => same(t, q));
const corner = (v: readonly number[]) => DODECA_VERTICES.findIndex((w) => Math.hypot(w[0] - v[0], w[1] - v[1], w[2] - v[2]) < 1e-6);
const key = (list: readonly number[]) => [...list].sort((a, b) => a - b).join();

/** Everything below is worked out from the quaternions alone */
const moved = TURNS.map((q) => DODECA_VERTICES.map((v) => corner(turn(q, v))));
const shuffles = moved.map((to) => CUBES.map((cube) => CUBES.findIndex((other) => key(other) === key(cube.map((i) => to[i])))));
const product = TURNS.map((a) => TURNS.map((b) => find(mul(a, b))));

describe('the sixty turns of the jewel', () => {
  it('are sixty different turns, each keeping the dodecahedron', () => {
    expect(TURNS).toHaveLength(60);
    TURNS.forEach((a, i) => TURNS.forEach((b, j) => expect(same(a, b)).toBe(i === j)));
    const edges = new Set(dodecaEdges().map(key));
    for (const to of moved) {
      expect(new Set(to).size).toBe(20);
      expect(to).not.toContain(-1);
      for (const [a, b] of dodecaEdges()) expect(edges.has(key([to[a], to[b]]))).toBe(true);
    }
  });

  it('carry cubes to cubes, no two in the same way, always evenly', () => {
    expect(shuffles.flat()).not.toContain(-1);
    expect(new Set(shuffles.map((s) => s.join())).size).toBe(60);
    for (const s of shuffles) {
      // The parity counted by pairs out of order, and by swaps
      let crossed = 0;
      for (let i = 0; i < 5; i++) for (let j = 0; j < i; j++) if (s[j] > s[i]) crossed++;
      expect(crossed % 2).toBe(0);
      expect(swaps(s) % 2).toBe(0);
    }
    expect(shuffles).toEqual(ROTATIONS.map((r) => r.cubePerm));
  });

  it('shuffle the cubes one after another as the turns are done one after another', () => {
    for (let a = 0; a < 60; a++) for (let b = 0; b < 60; b++) {
      expect(product[a][b]).toBeGreaterThanOrEqual(0);
      expect(shuffles[product[a][b]]).toEqual(shuffles[b].map((place) => shuffles[a][place]));
    }
  });

  it('lead from any position to any other', () => {
    for (let a = 0; a < 60; a++) for (let b = 0; b < 60; b++) expect(product[turnBetween(a, b)][a]).toBe(b);
  });
});

describe('the families', () => {
  it('are the turns that are alike, 1, 15, 20, 12 and 12 of them', () => {
    const left = new Set(TURNS.keys()), families: number[][] = [];
    for (const g of left) {
      const family = new Set(TURNS.map((h) => find(mul(mul(h, TURNS[g]), back(h)))));
      family.forEach((i) => left.delete(i));
      families.push([...family]);
    }
    expect(families.map((f) => f.length).sort((a, b) => a - b)).toEqual([1, 12, 12, 15, 20]);
    expect(families.map(key).sort()).toEqual(ROTATION_CLASSES.map((c) => key(c.members)).sort());
  });

  it('never close up together, except the one alone and all sixty', () => {
    const closed: number[] = [];
    for (let mask = 0; mask < 16; mask++) {
      const families = [0, ...[1, 2, 3, 4].filter((i) => mask & (1 << (i - 1)))];
      const members = families.flatMap((f) => ROTATION_CLASSES[f].members), inside = new Set(members);
      const closes = members.every((a) => members.every((b) => inside.has(product[a][b])));
      if (closes) closed.push(members.length);
      const p = part(families);
      expect([p.size, p.closed, p.left]).toEqual([members.length, closes, 60 % members.length]);
      // By Lagrange's theorem a closed part divides 60. Here the converse holds as well.
      expect(p.left === 0).toBe(closes);
    }
    expect(closed).toEqual([1, 60]);
  });

  it('give these totals', () => {
    expect(attempts().map((p) => p.size)).toEqual([1, 13, 16, 21, 25, 28, 33, 36, 40, 45, 48, 60]);
    for (const p of attempts()) expect(p.families[0]).toBe(0);
  });
});

describe('letting go of the jewel', () => {
  // Any fixed spread of positions will do. Multiples of irrational numbers cover them evenly.
  const held: Quat[] = Array.from({ length: 400 }, (_, i) => {
    const [u, v, w] = [0.754877, 0.569840, 0.362417].map((a) => (0.5 + a * (i + 1)) % 1);
    const [p, q] = [Math.sqrt(1 - u), Math.sqrt(u)];
    return [p * Math.sin(2 * Math.PI * v), p * Math.cos(2 * Math.PI * v), q * Math.sin(2 * Math.PI * w), q * Math.cos(2 * Math.PI * w)];
  });

  it('finds the position with the smallest turn still to make', () => {
    for (const q of held) {
      // Independently: the angle from the trace of the turn that is left
      const angles = TURNS.map((t) => {
        const rest = mul(t, back(q));
        const trace = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].reduce((s, e, i) => s + turn(rest, e)[i], 0);
        return Math.acos(Math.min(1, Math.max(-1, (trace - 1) / 2)));
      });
      const { turn: found, angle } = nearestTurn(q);
      expect(angles[found]).toBeCloseTo(Math.min(...angles), 6);
      expect(angle).toBeCloseTo(Math.min(...angles), 6);
      // The sixty turns and their negatives are the corners of a 600-cell: nothing is further away than this
      const furthest = 2 * Math.acos((3 + Math.sqrt(5)) / (4 * Math.SQRT2));
      expect(angle).toBeLessThanOrEqual(furthest + 1e-9);
    }
  });

  it('does not mind a small nudge, nor the sign of the quaternion', () => {
    const nudge: Quat = [0.1, -0.05, 0.08, Math.sqrt(1 - 0.0189)];
    TURNS.forEach((t, i) => {
      expect(nearestTurn(mul(nudge, t)).turn).toBe(i);
      expect(nearestTurn(t.map((x) => -x) as unknown as Quat).turn).toBe(i);
    });
  });
});

describe('the cubes', () => {
  it('have perpendicular edges, and corners at eight corners of the dodecahedron', () => {
    for (let k = 0; k < 5; k++) {
      const axes = cubeAxes(k);
      axes.forEach((a, i) => axes.forEach((b, j) => expect(a.reduce((s, x, n) => s + x * b[n], 0)).toBeCloseTo(i === j ? 1 : 0, 9)));
      const corners: number[] = [];
      for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) corners.push(corner([0, 1, 2].map((n) => x * axes[0][n] + y * axes[1][n] + z * axes[2][n])));
      expect(key(corners)).toBe(key(CUBES[k]));
    }
  });

  it('are shuffled in cycles', () => {
    expect(cycles([1, 0, 2, 4, 3])).toEqual([[0, 1], [3, 4]]);
    expect(swaps([1, 2, 3, 4, 0])).toBe(4);
  });

  it('come home after a half-turn, a third and a fifth', () => {
    for (const towards of [[0, 0, 1], [0.3, -0.5, 0.8]]) {
      const [h, t, f] = thereAndBack(towards);
      expect([h, t, f].map((i) => ROTATIONS[i].kind)).toEqual(['edge', 'vertex', 'face72']);
      expect(product[f][product[t][h]]).toBe(0);
      const facing = turnsFacing('vertex', towards).map((i) => Math.abs(ROTATIONS[i].axis.reduce((s, v, j) => s + v * towards[j], 0)));
      for (let i = 1; i < facing.length; i++) expect(facing[i]).toBeLessThanOrEqual(facing[i - 1]);
    }
  });
});

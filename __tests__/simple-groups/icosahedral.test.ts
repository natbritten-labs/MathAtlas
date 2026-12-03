import { describe, it, expect } from 'vitest';
import {
  CUBES,
  ROTATIONS,
  ROTATION_CLASSES,
  analyseUnion,
  composeRotations,
  cubeEdges,
  dodecaEdges,
  inversions,
  sign,
  thenPerm,
} from '@/lib/simple-groups/icosahedral';
import { conjugacyClasses, generateGroup } from '@/lib/simple-groups/permutation-groups';

describe('rotation group of the dodecahedron', () => {
  it('has 60 distinct rotations, identity first', () => {
    expect(ROTATIONS).toHaveLength(60);
    expect(new Set(ROTATIONS.map((r) => r.vertexPerm.join(','))).size).toBe(60);
    expect(ROTATIONS[0].kind).toBe('identity');
  });

  it('is closed under composition', () => {
    for (let a = 0; a < 60; a++) for (let b = 0; b < 60; b++) expect(composeRotations(a, b)).toBeGreaterThanOrEqual(0);
  });

  it('has classes of sizes 1, 15, 20, 12, 12 by axis type', () => {
    expect(ROTATION_CLASSES.map((c) => c.members.length)).toEqual([1, 15, 20, 12, 12]);
  });

  it('those are exactly the conjugacy classes', () => {
    for (const cls of ROTATION_CLASSES) {
      const g = cls.members[0];
      const conj = new Set<number>();
      for (let h = 0; h < 60; h++) {
        const hInv = ROTATIONS.findIndex((_, k) => composeRotations(h, k) === 0);
        conj.add(composeRotations(composeRotations(h, g), hInv));
      }
      expect([...conj].sort((a, b) => a - b)).toEqual([...cls.members].sort((a, b) => a - b));
    }
  });

  it('has 30 edges, and five cubes of 12 edges each sharing every vertex twice', () => {
    expect(dodecaEdges()).toHaveLength(30);
    expect(CUBES).toHaveLength(5);
    for (const c of CUBES) expect(cubeEdges(c)).toHaveLength(12);
    const count = new Array(20).fill(0);
    CUBES.flat().forEach((v) => count[v]++);
    expect(count.every((k) => k === 2)).toBe(true);
  });
});

describe('the action on the five cubes', () => {
  it('is a homomorphism', () => {
    for (let a = 0; a < 60; a += 7)
      for (let b = 0; b < 60; b++) {
        // a·b means b first, then a; on cubes that is b's permutation then a's.
        expect(ROTATIONS[composeRotations(a, b)].cubePerm).toEqual(thenPerm(ROTATIONS[b].cubePerm, ROTATIONS[a].cubePerm));
      }
  });

  it('is faithful and even, so its image is A₅', () => {
    const images = new Set(ROTATIONS.map((r) => r.cubePerm.join(',')));
    expect(images.size).toBe(60);
    expect(ROTATIONS.every((r) => sign(r.cubePerm) === 1)).toBe(true);
    const G = generateGroup(ROTATIONS.map((r) => r.cubePerm));
    expect(G.order).toBe(60);
    expect(conjugacyClasses(G).map((c) => c.length).sort((a, b) => a - b)).toEqual([1, 12, 12, 15, 20]);
  });

  it('sends half-turns to double transpositions, thirds to 3-cycles, fifths to 5-cycles', () => {
    const fixed = (p: number[]) => p.filter((x, i) => x === i).length;
    for (const r of ROTATIONS) {
      if (r.kind === 'edge') expect(fixed(r.cubePerm)).toBe(1);
      if (r.kind === 'vertex') expect(fixed(r.cubePerm)).toBe(2);
      if (r.kind === 'face72' || r.kind === 'face144') expect(fixed(r.cubePerm)).toBe(0);
    }
  });
});

describe('class unions', () => {
  it('only {e} and the whole group are subgroups', () => {
    const subgroups: number[][] = [];
    for (let mask = 1; mask < 32; mask++) {
      const idx = [0, 1, 2, 3, 4].filter((i) => mask & (1 << i));
      const u = analyseUnion(idx);
      if (u.hasIdentity && u.dividesOrder) expect(u.closed).toBe(true);
      if (u.closed) subgroups.push(idx);
    }
    expect(subgroups).toEqual([[0], [0, 1, 2, 3, 4]]);
  });

  it('reports a product that escapes', () => {
    const u = analyseUnion([0, 1]);
    expect(u.size).toBe(16);
    expect(u.closed).toBe(false);
    const [a, b, ab] = u.witness!;
    expect(composeRotations(a, b)).toBe(ab);
    expect(ROTATIONS[ab].kind).not.toMatch(/identity|edge/);
  });
});

describe('parity', () => {
  it('counts crossings as inversions, and parity adds', () => {
    expect(inversions([1, 0, 2])).toEqual([[0, 1]]);
    expect(inversions([4, 3, 2, 1, 0])).toHaveLength(10);
    const a = [2, 0, 1, 4, 3];
    const b = [1, 2, 3, 4, 0];
    expect(sign(thenPerm(a, b))).toBe(sign(a) * sign(b));
  });
});

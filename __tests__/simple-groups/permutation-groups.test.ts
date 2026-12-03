import { describe, it, expect } from 'vitest';
import {
  GROUP_PRESETS,
  conjugacyClasses,
  cosetIndex,
  cycleString,
  elementOrder,
  fromCycles,
  generateGroup,
  identifySmallGroup,
  isAbelian,
  isClosed,
  normalSubgroups,
  quotientGroup,
} from '@/lib/simple-groups/permutation-groups';

const preset = (id: string) => {
  const p = GROUP_PRESETS.find((g) => g.id === id)!;
  const G = generateGroup(p.generators);
  const classes = conjugacyClasses(G);
  return { G, classes, normals: normalSubgroups(G, classes) };
};
const sizes = (xs: { length: number }[]) => xs.map((x) => x.length).sort((a, b) => a - b);

describe('preset groups', () => {
  it.each([
    ['Z5', 5], ['Z6', 6], ['S3', 6], ['D4', 8], ['Q8', 8], ['A4', 12], ['S4', 24], ['A5', 60], ['PSL27', 168],
  ])('%s has order %i', (id, n) => {
    expect(preset(id as string).G.order).toBe(n);
  });

  it('A5 has class sizes 1, 12, 12, 15, 20 and is simple', () => {
    const { G, classes, normals } = preset('A5');
    expect(sizes(classes)).toEqual([1, 12, 12, 15, 20]);
    expect(normals.map((N) => N.elements.length)).toEqual([1, 60]);
    expect(isAbelian(G)).toBe(false);
  });

  it('PSL(2,7) has 6 classes of sizes 1, 21, 42, 56, 24, 24 and is simple', () => {
    const { classes, normals } = preset('PSL27');
    expect(classes).toHaveLength(6);
    expect(sizes(classes)).toEqual([1, 21, 24, 24, 42, 56]);
    expect(normals.map((N) => N.elements.length)).toEqual([1, 168]);
  });

  it('S4 has normal subgroups {e}, V4, A4, S4', () => {
    const { G, normals } = preset('S4');
    expect(normals.map((N) => N.elements.length)).toEqual([1, 4, 12, 24]);
    const V4 = normals[1].elements.map((i) => cycleString(G.elements[i])).sort();
    expect(V4).toEqual(['(1 2)(3 4)', '(1 3)(2 4)', '(1 4)(2 3)', 'e'].sort());
    expect(identifySmallGroup(quotientGroup(G, normals[1].elements))).toBe('S₃');
    expect(identifySmallGroup(quotientGroup(G, normals[2].elements))).toBe('Z₂');
  });

  it('Z5 is simple; Z6 is not', () => {
    expect(preset('Z5').normals).toHaveLength(2);
    expect(preset('Z6').normals.map((N) => N.elements.length)).toEqual([1, 2, 3, 6]);
  });

  it('every subgroup of Q8 is normal; D4 has 6 normal subgroups', () => {
    const q8 = preset('Q8');
    expect(isAbelian(q8.G)).toBe(false);
    expect(q8.normals.map((N) => N.elements.length)).toEqual([1, 2, 4, 4, 4, 8]);
    expect(q8.G.elements.filter((_, g) => elementOrder(q8.G, g) === 2)).toHaveLength(1);
    expect(preset('D4').normals.map((N) => N.elements.length)).toEqual([1, 2, 4, 4, 4, 8]);
    expect(identifySmallGroup(quotientGroup(q8.G, q8.normals[1].elements))).toBe('V₄');
  });

  it('A4 has normal subgroups {e}, V4, A4 and S3 has {e}, A3, S3', () => {
    expect(preset('A4').normals.map((N) => N.elements.length)).toEqual([1, 4, 12]);
    expect(preset('S3').normals.map((N) => N.elements.length)).toEqual([1, 3, 6]);
  });

  it('normal subgroups are unions of classes and closed', () => {
    for (const p of GROUP_PRESETS) {
      const { G, classes, normals } = preset(p.id);
      for (const N of normals) {
        expect(isClosed(G, N.elements)).toBe(true);
        expect(N.classes.reduce((s, c) => s + classes[c].length, 0)).toBe(N.elements.length);
        expect(G.order % N.elements.length).toBe(0);
      }
    }
  });

  it('chooses generators whose Cayley graphs are polyhedra', () => {
    // Orders (2, 5) with product of order 3: the truncated icosahedron.
    const a5 = preset('A5').G;
    const [s, t] = a5.generators;
    expect([elementOrder(a5, s), elementOrder(a5, t), elementOrder(a5, a5.mul[s][t])]).toEqual([2, 5, 3]);
    const s4 = preset('S4').G;
    const [u, v] = s4.generators;
    expect([elementOrder(s4, u), elementOrder(s4, v), elementOrder(s4, s4.mul[u][v])]).toEqual([2, 4, 3]);
    const psl = preset('PSL27').G;
    const [x, y] = psl.generators;
    expect([elementOrder(psl, x), elementOrder(psl, y), elementOrder(psl, psl.mul[x][y])]).toEqual([2, 3, 7]);
  });

  it('cosets partition the group evenly', () => {
    const { G, normals } = preset('S4');
    const coset = cosetIndex(G, normals[1].elements);
    const counts = new Map<number, number>();
    coset.forEach((c) => counts.set(c, (counts.get(c) ?? 0) + 1));
    expect([...counts.values()]).toEqual([4, 4, 4, 4, 4, 4]);
  });

  it('writes cycles from 1', () => {
    expect(cycleString(fromCycles(5, [[0, 1, 2], [3, 4]]))).toBe('(1 2 3)(4 5)');
  });
});

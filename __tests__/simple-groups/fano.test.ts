import { describe, it, expect } from 'vitest';
import {
  FANO_GENERATORS,
  FANO_LINES,
  IDENTITY,
  allCollineations,
  applyMatrix,
  composeMatrices,
  lineImage,
  matrixOrder,
  type FanoMatrix,
} from '@/lib/simple-groups/fano';
import { conjugacyClasses, generateGroup, normalSubgroups } from '@/lib/simple-groups/permutation-groups';

const asPerm = (m: FanoMatrix) => Array.from({ length: 7 }, (_, i) => applyMatrix(m, i + 1) - 1);

describe('Fano plane', () => {
  it('has 7 lines of 3 points, any two points on exactly one line', () => {
    expect(FANO_LINES).toHaveLength(7);
    for (const [a, b, c] of FANO_LINES) expect(a ^ b).toBe(c);
    for (let a = 1; a <= 7; a++)
      for (let b = a + 1; b <= 7; b++)
        expect(FANO_LINES.filter((l) => l.includes(a) && l.includes(b))).toHaveLength(1);
  });

  it('has 168 = 7 × 6 × 4 collineations, each sending lines to lines', () => {
    const all = allCollineations();
    expect(all).toHaveLength(168);
    for (const m of all) {
      const images = FANO_LINES.map((_, i) => lineImage(m, i));
      expect(new Set(images).size).toBe(7);
      expect(images.every((i) => i >= 0)).toBe(true);
    }
  });

  it('generators have orders 7, 3, 2 and generate a simple group of order 168', () => {
    expect(FANO_GENERATORS.map((g) => matrixOrder(g.matrix))).toEqual([7, 3, 2]);
    const G = generateGroup(FANO_GENERATORS.map((g) => asPerm(g.matrix)));
    expect(G.order).toBe(168);
    const classes = conjugacyClasses(G);
    expect(classes.map((c) => c.length).sort((a, b) => a - b)).toEqual([1, 21, 24, 24, 42, 56]);
    expect(normalSubgroups(G, classes)).toHaveLength(2);
  });

  it('composes left to right', () => {
    const [s] = FANO_GENERATORS;
    let m = IDENTITY;
    for (let i = 0; i < 7; i++) m = composeMatrices(m, s.matrix);
    expect(m).toEqual(IDENTITY);
  });
});

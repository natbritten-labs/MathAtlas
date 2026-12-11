import { describe, expect, it } from 'vitest';
import {
  allTopologies, boundary, closeUp, closure, countContinuous, discrete, familyOf, firstDiscontinuity, firstFailure, indiscrete, interior,
  isConnected, isHausdorff, isHomeomorphism, isT0, isT1, isTopology, nested, specialisationCovers, topologyClasses,
} from '@/lib/topology/finiteSpaces';

describe('topologies on a finite set', () => {
  it('counts the labelled topologies on 0 to 4 points (OEIS A000798: 1, 1, 4, 29, 355)', () => {
    expect([0, 1, 2, 3, 4].map((n) => allTopologies(n).length)).toEqual([1, 1, 4, 29, 355]);
  });

  it('counts them up to homeomorphism (OEIS A001930: 1, 1, 3, 9, 33)', () => {
    expect([0, 1, 2, 3, 4].map((n) => topologyClasses(n).length)).toEqual([1, 1, 3, 9, 33]);
    for (const n of [1, 2, 3, 4]) expect(topologyClasses(n).reduce((s, c) => s + c.labelledCount, 0)).toBe(allTopologies(n).length);
  });

  it('counts the T₀ topologies, the labelled partial orders (OEIS A001035: 1, 3, 19, 219)', () => {
    expect([1, 2, 3, 4].map((n) => allTopologies(n).filter((f) => isT0(f, n)).length)).toEqual([1, 3, 19, 219]);
  });

  it('finds only the discrete topology Hausdorff or T₁ on a finite set', () => {
    for (const n of [1, 2, 3, 4]) {
      expect(allTopologies(n).filter((f) => isHausdorff(f, n))).toEqual([discrete(n)]);
      expect(allTopologies(n).filter((f) => isT1(f, n))).toEqual([discrete(n)]);
    }
  });

  it('reports the failing axiom with a witness', () => {
    // {a} and {b} without {a, b} on three points.
    const f = familyOf([0, 0b001, 0b010, 0b111]);
    expect(firstFailure(f, 3)).toEqual({ kind: 'union', a: 0b001, b: 0b010, result: 0b011 });
    expect(firstFailure(familyOf([0b111]), 3)).toEqual({ kind: 'empty' });
    expect(firstFailure(familyOf([0, 0b011, 0b110, 0b111]), 3)).toEqual({ kind: 'intersection', a: 0b011, b: 0b110, result: 0b010 });
  });

  it('closes a family up to the smallest topology containing it', () => {
    const f = closeUp(familyOf([0b011, 0b110]), 3);
    expect(isTopology(f, 3)).toBe(true);
    expect(f).toBe(familyOf([0, 0b010, 0b011, 0b110, 0b111]));
  });

  it('computes interior, closure and boundary', () => {
    const sierpinski = familyOf([0, 0b01, 0b11]);
    expect(closure(sierpinski, 2, 0b01)).toBe(0b11);
    expect(closure(sierpinski, 2, 0b10)).toBe(0b10);
    expect(interior(sierpinski, 2, 0b10)).toBe(0);
    expect(boundary(sierpinski, 2, 0b10)).toBe(0b10);
    expect(boundary(indiscrete(3), 3, 0b001)).toBe(0b111);
    expect(boundary(discrete(3), 3, 0b001)).toBe(0);
  });

  it('draws the specialisation order of the nested topology as a chain', () => {
    expect(specialisationCovers(nested(3), 3)).toEqual([
      [1, 0],
      [2, 1],
    ]);
    expect(isConnected(nested(3), 3)).toBe(true);
    expect(isConnected(discrete(2), 2)).toBe(false);
  });

  it('checks continuity by preimages of open sets', () => {
    const s = familyOf([0, 0b01, 0b11]);
    // The identity from the indiscrete two-point space to Sierpiński space is not continuous.
    expect(firstDiscontinuity([0, 1], indiscrete(2), s, 2)).toBe(0b01);
    expect(isHomeomorphism([0, 1], discrete(2), 2, discrete(2), 2)).toBe(true);
    // Continuous bijection, not a homeomorphism: discrete → Sierpiński.
    expect(firstDiscontinuity([0, 1], discrete(2), s, 2)).toBeNull();
    expect(isHomeomorphism([0, 1], discrete(2), 2, s, 2)).toBe(false);
    // Maps into Sierpiński space correspond to open sets: as many as there are open sets.
    expect(countContinuous(nested(3), 3, s, 2).continuous).toBe(4);
    expect(countContinuous(discrete(3), 3, s, 2)).toEqual({ continuous: 8, total: 8 });
  });
});

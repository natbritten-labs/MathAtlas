import { describe, expect, it } from 'vitest';
import { allPaths, binomial, completeGraph, degrees, pathAt, pathIndex, pathOfSubset, randomGraph, restrictEdges, subsetOfPath, toggleEdge } from '@/lib/proofs/doubleCounting';
import { bracketsAt, bracketsIndex, bracketsOfTriangulation, catalan, dyckHeights, treeOf, triangulationOf } from '@/lib/proofs/catalan';
import { brackets } from '@/lib/proofs/binaryTrees';

const B = BigInt;

describe('the handshake lemma', () => {
  it('sum of degrees is twice the number of edges, and odd vertices come in pairs', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const n = 2 + (seed % 11);
      const edges = randomGraph(n, (seed % 10) / 10, seed);
      const deg = degrees(n, edges);
      expect(deg.reduce((a, b) => a + b, 0)).toBe(2 * edges.length);
      expect(deg.filter((d) => d % 2 === 1).length % 2).toBe(0);
    }
    expect(degrees(5, completeGraph(5))).toEqual([4, 4, 4, 4, 4]);
  });

  it('toggles and restricts edges', () => {
    let e = toggleEdge([], 2, 0);
    expect(e).toEqual([[0, 2]]);
    e = toggleEdge(e, 0, 2);
    expect(e).toEqual([]);
    expect(toggleEdge([[0, 1]], 1, 1)).toEqual([[0, 1]]);
    expect(restrictEdges([[0, 1], [1, 4]], 3)).toEqual([[0, 1]]);
  });
});

describe('lattice paths and Pascal', () => {
  it('binomial coefficients satisfy Pascal’s identity and the row sum', () => {
    for (let n = 1; n <= 60; n++) {
      let row = B(0);
      for (let k = 0; k <= n; k++) {
        expect(binomial(n, k)).toBe(binomial(n - 1, k) + binomial(n - 1, k - 1));
        row += binomial(n, k);
      }
      expect(row).toBe(B(2) ** B(n));
    }
    expect(binomial(100, 50).toString()).toBe('100891344545564193334812497256');
    expect(binomial(5, 7)).toBe(B(0));
  });

  it('pathAt and pathIndex are inverse, and enumerate distinct paths', () => {
    for (let n = 0; n <= 9; n++)
      for (let k = 0; k <= n; k++) {
        const paths = allPaths(n, k)!;
        expect(paths).toHaveLength(Number(binomial(n, k)));
        expect(new Set(paths).size).toBe(paths.length);
        paths.forEach((p, i) => {
          expect([...p].filter((c) => c === 'U')).toHaveLength(k);
          expect(pathIndex(p)).toBe(B(i));
        });
        // Split by the last step: ending in R leaves C(n−1, k) paths, ending in U leaves C(n−1, k−1).
        if (n > 0) {
          expect(paths.filter((p) => p.endsWith('R'))).toHaveLength(Number(binomial(n - 1, k)));
          expect(paths.filter((p) => p.endsWith('U'))).toHaveLength(Number(binomial(n - 1, k - 1)));
        }
      }
    expect(allPaths(40, 20)).toBeNull();
    const big = pathAt(60, 30, B(10) ** B(16));
    expect(pathIndex(big)).toBe(B(10) ** B(16));
    expect(pathAt(4, 2, B(-1))).toBe(pathAt(4, 2, B(5)));
  });

  it('subsets and paths correspond', () => {
    expect(subsetOfPath('RUURU')).toEqual([2, 3, 5]);
    expect(pathOfSubset(5, [2, 3, 5])).toBe('RUURU');
  });
});

describe('Catalan objects', () => {
  it('Catalan numbers match OEIS A000108', () => {
    const a000108 = [1, 1, 2, 5, 14, 42, 132, 429, 1430, 4862, 16796, 58786, 208012, 742900, 2674440, 9694845, 35357670];
    expect(a000108.map((_, n) => Number(catalan(n)))).toEqual(a000108);
    expect(catalan(30).toString()).toBe('3814986502092304');
  });

  it('bracketsAt enumerates every balanced string once, in order, and bracketsIndex inverts it', () => {
    for (let n = 0; n <= 7; n++) {
      const all = Array.from({ length: Number(catalan(n)) }, (_, i) => bracketsAt(n, B(i)));
      expect(new Set(all).size).toBe(all.length);
      expect([...all].sort()).toEqual(all);
      all.forEach((s, i) => {
        expect(bracketsIndex(s)).toBe(B(i));
        const h = dyckHeights(s);
        expect(Math.min(...h)).toBe(0);
        expect(h[h.length - 1]).toBe(0);
      });
    }
  });

  it('triangulations correspond to trees and back', () => {
    for (let n = 1; n <= 7; n++) {
      const seenTri = new Set<string>();
      for (let i = 0; i < Number(catalan(n)); i++) {
        const s = bracketsAt(n, B(i));
        const tree = treeOf(s)!;
        expect(brackets(tree)).toBe(s);
        const tri = triangulationOf(tree);
        expect(tri.sides).toBe(n + 2);
        expect(tri.triangles).toHaveLength(n);
        expect(tri.diagonals).toHaveLength(n - 1);
        // Diagonals never cross.
        for (const [a, b] of tri.diagonals)
          for (const [c, d] of tri.diagonals) expect(a < c && c < b && b < d).toBe(false);
        expect(bracketsOfTriangulation(tri)).toBe(s);
        seenTri.add(JSON.stringify([...tri.diagonals].sort()));
      }
      expect(seenTri.size).toBe(Number(catalan(n)));
    }
    expect(treeOf('(()')).toBeNull();
  });
});

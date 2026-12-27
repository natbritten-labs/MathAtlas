import { describe, expect, it } from 'vitest';
import { countIrreducible, evalAt, factorMod, frobeniusWalk, gf, orbitPoly, orbits } from '@/lib/galois/gf';
import { allTrees, grow, isTree, passport, prune, SEED, treeKey, treeOf, trueShape } from '@/lib/galois/dessins';
import { factorPattern, polyMul, reducePoly } from '@/lib/langlands/polymod';

describe('finite fields', () => {
  it('are cyclic, and the orbits of Frobenius are the irreducible polynomials', () => {
    for (const [p, n] of [[2, 4], [2, 6], [3, 3], [5, 2], [2, 8]]) {
      const F = gf(p, n);
      expect(new Set(F.powers.map((v) => v.join())).size).toBe(p ** n - 1);
      const os = orbits(p, n);
      for (let d = 1; d <= n; d++) if (n % d === 0) expect(os.filter((o) => o.length === d).length + (d === 1 ? 1 : 0)).toBe(countIrreducible(p, d));
      let all = [0, 1];
      for (const o of os) { const g = orbitPoly(F, o); expect(factorMod(g, p)).toHaveLength(1); all = polyMul(all, g, p); }
      const want = new Array<number>(p ** n + 1).fill(0); want[1] = p - 1; want[p ** n] = 1;
      expect(all).toEqual(want);
      for (let k = 1; k <= n; k++) if (n % k === 0) expect(orbits(p, n, k).filter((o) => o.length === 1)).toHaveLength(p ** k - 1);
    }
  });
  it('break polynomials up, with roots that are p-th powers of one another', () => {
    for (const f of [[-1, -1, 0, 0, 0, 1], [-2, 0, 0, 1], [1, 0, -10, 0, 1]]) for (const p of [3, 5, 7, 11, 13, 17]) {
      const g = factorMod(f, p);
      const pattern = factorPattern(f, p);
      expect(g.map((x) => x.length - 1).sort((a, b) => b - a)).toEqual(pattern.degrees);
      expect(g.reduce((a, b) => polyMul(a, b, p), [1])).toEqual(reducePoly(f, p));
      for (const h of g) for (const z of frobeniusWalk(h, p)) expect(evalAt(h, z, h, p)).toEqual([]);
    }
  });
});
describe('dessins', () => {
  it('counts the plane trees with coloured corners', () => {
    expect([1, 2, 3, 4, 5, 6].map((n) => allTrees(n).length)).toEqual([1, 2, 3, 6, 10, 28]);
  });
  it('finds the true shape of every small tree', () => {
    const bad: string[] = [];
    for (const n of [1, 2, 3, 4, 5, 6, 7]) for (const t of allTrees(n)) {
      expect(isTree(t)).toBe(true);
      const s = trueShape(t);
      if (!s) { bad.push(`${n}: ${passport(t)}`); continue; }
      expect(treeKey(treeOf(s))).toBe(treeKey(t));
    }
    expect(bad).toEqual([]);
  }, 60000);
  it('grows and prunes', () => {
    const t = grow(grow(grow(SEED, 0, true), 1, false), 0, true);
    expect(isTree(t)).toBe(true);
    const leaf = t.black.findIndex((v, i) => v === i || t.white[i] === i);
    expect(isTree(prune(t, leaf)!)).toBe(true);
    expect(prune(SEED, 0)).toBeNull();
  });
});

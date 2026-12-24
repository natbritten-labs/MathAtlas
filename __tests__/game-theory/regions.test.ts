import { describe, expect, it } from 'vitest';
import { makeRng } from '@/lib/codes/random';
import { allEquilibria, pureEquilibria, solveZeroSum } from '@/lib/game-theory/bimatrix';
import { noPureChance } from '@/lib/game-theory/counting';
import { matrix, toNumber } from '@/lib/game-theory/exact';
import { bestReplyRegion, blotto, correlatedRegion, hull, lookalikes } from '@/lib/game-theory/regions';

describe('regions and counts', () => {
  it('matches the chance of having no pure equilibrium', () => {
    expect(noPureChance(1)).toBeCloseTo(0, 12);
    expect(noPureChance(2)).toBeCloseTo(1 / 8, 12);
    expect(noPureChance(200)).toBeCloseTo(Math.exp(-1), 2);
    const rng = makeRng(3);
    const roll = () => matrix(Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => Math.floor(rng() * 1e6))));
    let none = 0;
    for (let i = 0; i < 2000; i++) if (pureEquilibria({ a: roll(), b: roll() }).length === 0) none++;
    expect(Math.abs(none / 2000 - noPureChance(3))).toBeLessThan(0.035);
  });

  it('cuts the triangle of mixes by best reply', () => {
    const a = [[0, -1, 1], [1, 0, -1], [-1, 1, 0]];
    for (const r of [0, 1, 2]) {
      const shape = bestReplyRegion(a, r);
      expect(shape.length).toBeGreaterThanOrEqual(3);
      expect(shape.some((p) => p.every((v) => Math.abs(v - 1 / 3) < 1e-9))).toBe(true);
    }
    expect(bestReplyRegion([[2, 2, 2], [1, 1, 1], [0, 0, 0]], 1)).toEqual([]);
  });

  it('finds the correlated equilibria of chicken, wider than the Nash payoffs', () => {
    const g = { a: matrix([[6, 2], [7, 0]]), b: matrix([[6, 7], [2, 0]]) };
    const shape = correlatedRegion(g);
    const nash = allEquilibria(g).flatMap((s) => s.corners.map((e) => [toNumber(e.rowGets), toNumber(e.columnGets)] as const));
    const best = Math.max(...shape.map((p) => p[0] + p[1]));
    expect(best).toBeCloseTo(10.5, 9);
    expect(best).toBeGreaterThan(Math.max(...nash.map((p) => p[0] + p[1])));
    expect(hull([...shape, ...nash])).toHaveLength(shape.length);
  });

  it('groups squares that look the same from every side', () => {
    expect(lookalikes(Array(9).fill(0)).map((g) => g.length).sort()).toEqual([1, 4, 4]);
    expect(Math.min(...lookalikes(Array(16).fill(0)).map((g) => g.length))).toBe(4);
    const odd = Array(16).fill(0); odd[1] = 1;
    expect(lookalikes(odd).every((g) => g.length === 1)).toBe(true);
  });

  it('scores Blotto fairly', () => {
    const { splits, sixths } = blotto(5);
    expect(splits).toHaveLength(5);
    sixths.forEach((r, i) => r.forEach((v, j) => expect(v + sixths[j][i]).toBe(0)));
    expect(toNumber(solveZeroSum(matrix(sixths)).value)).toBe(0);
  });
});

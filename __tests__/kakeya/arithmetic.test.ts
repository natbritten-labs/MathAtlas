import { describe, expect, it } from 'vitest';
import {
  allPairs,
  baseSet,
  differencesAlong,
  pairsByRule,
  popularSums,
  slicesOf,
  sumDifferenceStats,
  sumsAlong,
  togglePair,
} from '@/lib/kakeya/arithmetic';
import { FORMULA_BOUNDS, bestFormulaAt, overtakesAt } from '@/lib/kakeya/bound-formulas';
import { R3_BOUNDS } from '@/lib/kakeya/history';

describe('sums and differences along a graph', () => {
  it('gives 2n − 1 sums and differences for a full progression', () => {
    const A = baseSet('progression', 10);
    const G = allPairs(A, A);
    expect(G.length).toBe(100);
    expect(sumsAlong(G).length).toBe(19);
    expect(differencesAlong(G).length).toBe(19);
  });

  it('collapses the sums of the antidiagonal (a bush) and the differences of the diagonal (parallel lines)', () => {
    const A = baseSet('progression', 9);
    const bush = pairsByRule(A, 'one-sum');
    expect(sumsAlong(bush)).toEqual([8]);
    expect(differencesAlong(bush).length).toBe(9);
    const parallel = pairsByRule(A, 'one-difference');
    expect(differencesAlong(parallel)).toEqual([0]);
    expect(sumsAlong(parallel).length).toBe(9);
  });

  it('keeps at most n sums with the popular-sums rule', () => {
    for (const kind of ['progression', 'random'] as const) {
      const A = baseSet(kind, 12, 5);
      const G = pairsByRule(A, 'popular-sums');
      expect(sumsAlong(G).length).toBeLessThanOrEqual(12);
      const s = sumDifferenceStats({ A, B: A, G });
      expect(s.N).toBe(12);
      expect(s.exponent).toBeLessThan(2);
    }
    // For the progression, the n most popular sums are the middle ones.
    const P = baseSet('progression', 6);
    expect(sumsAlong(popularSums(P, P, 3))).toEqual([4, 5, 6]);
    expect(popularSums(P, P, 0)).toEqual([]);
  });

  it('gives random sets almost all sums and differences distinct', () => {
    const A = baseSet('random', 20, 3);
    expect(new Set(A).size).toBe(20);
    const s = sumDifferenceStats({ A, B: A, G: allPairs(A, A) });
    expect(s.sums).toBeGreaterThan(150);
    expect(s.differences).toBeGreaterThan(300);
  });

  it('clamps sizes and handles empty pair sets', () => {
    expect(baseSet('progression', 1).length).toBe(3);
    expect(baseSet('random', 1000).length).toBe(24);
    const s = sumDifferenceStats({ A: [1, 2], B: [3], G: [] });
    expect(s.sums).toBe(0);
    expect(s.exponent).toBeNaN();
  });

  it('toggles pairs and slices lines', () => {
    let G = togglePair([], [1, 2]);
    expect(G).toEqual([[1, 2]]);
    G = togglePair(G, [1, 2]);
    expect(G).toEqual([]);
    expect(slicesOf([2, 6])).toEqual([2, 4, 6]);
  });

  it('keeps about half the pairs with the random rule', () => {
    const A = baseSet('progression', 20);
    const G = pairsByRule(A, 'random-half', 2);
    expect(G.length).toBeGreaterThan(150);
    expect(G.length).toBeLessThan(250);
  });
});

describe('dimension formulas', () => {
  it('recovers the four formulas from the history file', () => {
    expect(FORMULA_BOUNDS.map((b) => b.formulaText)).toEqual(['(n + 1)/2', '(n + 2)/2', '13n/25 + 12/25', '(4n + 3)/7']);
    for (const b of FORMULA_BOUNDS) {
      const entry = R3_BOUNDS.find((r) => r.formulaText === b.formulaText);
      expect(b.f(3)).toBeCloseTo(entry?.value ?? Number.NaN, 12);
    }
  });

  it('has Wolff best until Katz–Tao overtakes at n = 9', () => {
    expect(bestFormulaAt(3)?.bound.who).toBe('Wolff');
    expect(bestFormulaAt(8)?.bound.who).toBe('Wolff');
    expect(bestFormulaAt(9)?.bound.who).toBe('Katz and Tao');
    expect(bestFormulaAt(50)?.bound.who).toBe('Katz and Tao');
    const [drury, wolff, bourgain, kt] = FORMULA_BOUNDS;
    expect(overtakesAt(wolff, drury)).toBe(2);
    expect(overtakesAt(kt, wolff)).toBe(9);
    expect(overtakesAt(bourgain, wolff)).toBe(27);
    expect(overtakesAt(bourgain, kt)).toBeNull();
  });
});

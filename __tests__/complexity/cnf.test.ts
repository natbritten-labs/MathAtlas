import { describe, expect, it } from 'vitest';
import {
  assignmentFromIndex,
  bruteForceSolve,
  countSolutions,
  forEachAssignment,
  formatFormula,
  isSatisfied,
  mulberry32,
  plantedKCnf,
  randomKCnf,
  type Formula,
} from '@/lib/complexity/cnf';

const XOR: Formula = { n: 2, clauses: [[1, 2], [-1, -2]] };

describe('cnf', () => {
  it('evaluates and counts', () => {
    expect(countSolutions(XOR)).toBe(2);
    expect(isSatisfied(XOR, [false, true, false])).toBe(true);
    expect(isSatisfied(XOR, [false, true, true])).toBe(false);
    expect(countSolutions({ n: 3, clauses: [] })).toBe(8);
    expect(countSolutions({ n: 1, clauses: [[1], [-1]] })).toBe(0);
  });

  it('counts assignments in binary order with x1 most significant', () => {
    expect(assignmentFromIndex(3, 0)).toEqual([false, false, false, false]);
    expect(assignmentFromIndex(3, 4)).toEqual([false, true, false, false]);
    const seen: number[] = [];
    forEachAssignment(3, (a) => {
      seen.push((a[1] ? 4 : 0) + (a[2] ? 2 : 0) + (a[3] ? 1 : 0));
    });
    expect(seen).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });

  it('brute force stops at the first solution', () => {
    const { solution, tried } = bruteForceSolve(XOR);
    expect(solution).toEqual([false, false, true]);
    expect(tried).toBe(2);
    expect(bruteForceSolve({ n: 1, clauses: [[1], [-1]] })).toEqual({ solution: null, tried: 2 });
  });

  it('random formulas are reproducible and well formed', () => {
    const f = randomKCnf(10, 30, 3, mulberry32(7));
    const g = randomKCnf(10, 30, 3, mulberry32(7));
    expect(f).toEqual(g);
    for (const c of f.clauses) {
      expect(c).toHaveLength(3);
      expect(new Set(c.map(Math.abs)).size).toBe(3);
    }
  });

  it('planted formulas are satisfied by the planted assignment', () => {
    const { formula, planted } = plantedKCnf(12, 80, 3, mulberry32(3));
    expect(isSatisfied(formula, planted)).toBe(true);
  });

  it('formats', () => {
    expect(formatFormula(XOR)).toBe('(x₁ ∨ x₂) ∧ (¬x₁ ∨ ¬x₂)');
  });
});

import { describe, expect, it } from 'vitest';
import { DEMO_MAX_WORK, colouringFrom, createSolver, monochromaticTriple, pythagoreanProblem, pythagoreanTriples, runSolver, schurProblem, schurTriples } from '@/lib/proofs/sat';

const solve = (p: ReturnType<typeof schurProblem>, natural = false, cap = 400_000_000) => runSolver(createSolver(p.cnf, cap, natural), Number.MAX_SAFE_INTEGER);

describe('the triples', () => {
  it('lists Pythagorean triples', () => {
    expect(pythagoreanTriples(20)).toEqual([
      [3, 4, 5],
      [5, 12, 13],
      [6, 8, 10],
      [8, 15, 17],
      [9, 12, 15],
      [12, 16, 20],
    ]);
  });
  it('lists Schur triples, with x = y allowed', () => {
    expect(schurTriples(4)).toEqual([
      [1, 1, 2],
      [1, 2, 3],
      [1, 3, 4],
      [2, 2, 4],
    ]);
  });
});

describe('the DPLL solver', () => {
  it('finds the Schur numbers S(1) = 1, S(2) = 4, S(3) = 13', () => {
    for (const [k, s] of [
      [1, 1],
      [2, 4],
      [3, 13],
    ]) {
      const yes = schurProblem(s, k);
      const sYes = solve(yes, true);
      expect(sYes.status).toBe('sat');
      expect(monochromaticTriple(yes.triples, colouringFrom(yes, sYes))).toBeNull();
      expect(solve(schurProblem(s + 1, k), true).status).toBe('unsat');
    }
  });

  it('S(4) = 44: 1 … 44 can be 4-coloured and 1 … 45 cannot (Baumert 1965)', () => {
    const yes = schurProblem(44, 4);
    const s = solve(yes, true);
    expect(s.status).toBe('sat');
    expect(monochromaticTriple(yes.triples, colouringFrom(yes, s))).toBeNull();
    expect(solve(schurProblem(45, 4), true, DEMO_MAX_WORK).status).toBe('unsat');
  }, 60_000);

  it('colours 1 … 3000 with no monochromatic Pythagorean triple, checked independently', () => {
    const p = pythagoreanProblem(3000);
    const s = solve(p);
    expect(s.status).toBe('sat');
    const colouring = colouringFrom(p, s);
    expect(monochromaticTriple(p.triples, colouring)).toBeNull();
    expect(new Set(colouring.slice(1))).toEqual(new Set([0, 1]));
  });

  it('stops at its cap with status capped', () => {
    const s = runSolver(createSolver(pythagoreanProblem(7825).cnf, 20_000), Number.MAX_SAFE_INTEGER);
    expect(s.status).toBe('capped');
  });

  it('runs in chunks: the same answer however the work is split', () => {
    const p = schurProblem(14, 3);
    const s = createSolver(p.cnf, 1_000_000, true);
    let chunks = 0;
    while (s.status === 'running' && chunks < 10_000) {
      runSolver(s, 50);
      chunks++;
    }
    expect(s.status).toBe('unsat');
    expect(chunks).toBeGreaterThan(5);
  });

  it('handles trivial and contradictory formulas', () => {
    expect(runSolver(createSolver({ numVars: 1, clauses: [[1], [-1]] }), 100).status).toBe('unsat');
    expect(runSolver(createSolver({ numVars: 1, clauses: [] }), 100).status).toBe('sat');
    expect(runSolver(createSolver({ numVars: 1, clauses: [[]] }), 100).status).toBe('unsat');
    expect(runSolver(createSolver({ numVars: 2, clauses: [[1, -1], [2]] }), 100).status).toBe('sat');
    expect(pythagoreanProblem(1).triples).toEqual([]);
    expect(runSolver(createSolver(pythagoreanProblem(1).cnf), 100).status).toBe('sat');
  });
});

import { describe, expect, it } from 'vitest';
import { countSolutions, isSatisfied, mulberry32, plantedKCnf, randomKCnf } from '@/lib/complexity/cnf';
import { dpll } from '@/lib/complexity/dpll';

describe('dpll', () => {
  it('agrees with brute force on random 3-SAT around the threshold', () => {
    const rng = mulberry32(11);
    for (let t = 0; t < 200; t++) {
      const n = 4 + (t % 9);
      const f = randomKCnf(n, Math.round(n * (2 + (t % 5))), 3, rng);
      for (const unitPropagation of [true, false]) {
        const r = dpll(f, { unitPropagation });
        expect(r.satisfiable).toBe(countSolutions(f) > 0);
        if (r.solution) expect(isSatisfied(f, r.solution)).toBe(true);
      }
    }
  });

  it('unit propagation never needs more nodes on these instances, and usually far fewer', () => {
    const rng = mulberry32(5);
    let withUp = 0;
    let without = 0;
    for (let t = 0; t < 30; t++) {
      const f = randomKCnf(30, 128, 3, rng);
      withUp += dpll(f).nodes;
      without += dpll(f, { unitPropagation: false }).nodes;
    }
    expect(withUp * 3).toBeLessThan(without);
  });

  it('solves planted 3-SAT with 150 variables', () => {
    const { formula } = plantedKCnf(150, 600, 3, mulberry32(2));
    const r = dpll(formula, { maxNodes: 1e6 });
    expect(r.satisfiable).toBe(true);
    expect(isSatisfied(formula, r.solution!)).toBe(true);
  });

  it('respects the node budget', () => {
    const f = randomKCnf(60, 256, 3, mulberry32(1));
    const r = dpll(f, { maxNodes: 10 });
    expect(r.aborted).toBe(true);
    expect(r.nodes).toBeLessThanOrEqual(10);
  });

  it('handles the empty formula and the empty clause', () => {
    expect(dpll({ n: 3, clauses: [] }).satisfiable).toBe(true);
    expect(dpll({ n: 3, clauses: [[]] }).satisfiable).toBe(false);
  });
});

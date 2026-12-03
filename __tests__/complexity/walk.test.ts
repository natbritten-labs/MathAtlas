import { describe, expect, it } from 'vitest';
import { clauseSatisfied, isSatisfied, mulberry32, plantedKCnf, randomKCnf } from '@/lib/complexity/cnf';
import { SchoeningWalk, runSchoening } from '@/lib/complexity/walk';

describe('SchoeningWalk', () => {
  it('each flip changes exactly one variable, which lies in a clause that was unsatisfied', () => {
    const rng = mulberry32(1);
    const { formula, planted } = plantedKCnf(20, 84, 3, rng);
    const walk = new SchoeningWalk(formula, { rng: mulberry32(2), reference: planted });
    for (let s = 0; s < 3000 && !walk.solved; s++) {
      const before = walk.assignment.slice();
      const unsatBefore = walk.unsatisfiedClauses();
      const e = walk.step();
      if (e.kind !== 'flip') continue;
      expect(unsatBefore).toContain(e.clause);
      expect(clauseSatisfied(formula.clauses[e.clause], before)).toBe(false);
      expect(formula.clauses[e.clause].map(Math.abs)).toContain(e.variable);
      const changed = before.map((b, v) => (b !== walk.assignment[v] ? v : -1)).filter((v) => v >= 0);
      expect(changed).toEqual([e.variable]);
      expect(Math.abs(e.distanceAfter! - e.distanceBefore!)).toBe(1);
    }
  });

  it('keeps its unsatisfied-clause set and distance in sync with the assignment', () => {
    const rng = mulberry32(7);
    const { formula, planted } = plantedKCnf(16, 67, 3, rng);
    const walk = new SchoeningWalk(formula, { rng: mulberry32(8), reference: planted });
    for (let s = 0; s < 2000 && !walk.solved; s++) {
      walk.step();
      const expected = formula.clauses
        .map((c, i) => (clauseSatisfied(c, walk.assignment) ? -1 : i))
        .filter((i) => i >= 0);
      expect(walk.unsatisfiedClauses().sort((a, b) => a - b)).toEqual(expected);
      let d = 0;
      for (let v = 1; v <= formula.n; v++) if (walk.assignment[v] !== planted[v]) d++;
      expect(walk.distance).toBe(d);
      expect(walk.flipsThisTry).toBeLessThanOrEqual(3 * formula.n);
    }
  });

  it('restarts after 3n flips', () => {
    const { formula } = plantedKCnf(12, 50, 3, mulberry32(3));
    const walk = new SchoeningWalk(formula, { rng: mulberry32(4) });
    let flips = 0;
    for (let s = 0; s < 5000 && !walk.solved; s++) {
      const e = walk.step();
      if (e.kind === 'flip') flips++;
      if (e.kind === 'restart') {
        expect(flips).toBe(36);
        flips = 0;
      }
    }
  });

  it('solves small planted instances, and the answer satisfies the formula', () => {
    const rng = mulberry32(10);
    for (let t = 0; t < 60; t++) {
      const n = 6 + (t % 10);
      const { formula } = plantedKCnf(n, Math.round(4.2 * n), 3, rng);
      const r = runSchoening(formula, mulberry32(100 + t), 1e6);
      expect(r.solved).toBe(true);
      expect(isSatisfied(formula, r.solution!)).toBe(true);
      expect(r.tries).toBeGreaterThanOrEqual(1);
    }
  });

  it('first-clause choice also works', () => {
    const { formula } = plantedKCnf(14, 58, 3, mulberry32(12));
    const walk = new SchoeningWalk(formula, { rng: mulberry32(13), clauseChoice: 'first' });
    expect(walk.run(1e6)).toBe(true);
    expect(isSatisfied(formula, walk.assignment)).toBe(true);
  });

  it('is deterministic under a seed', () => {
    const { formula, planted } = plantedKCnf(18, 76, 3, mulberry32(5));
    const trace = (seed: number) => {
      const walk = new SchoeningWalk(formula, { rng: mulberry32(seed), reference: planted });
      return Array.from({ length: 400 }, () => JSON.stringify(walk.step()));
    };
    expect(trace(42)).toEqual(trace(42));
    expect(trace(42)).not.toEqual(trace(43));
  });

  it('gives up within the flip budget on an unsatisfiable formula', () => {
    // all eight sign patterns on x1, x2, x3: unsatisfiable
    const clauses = [];
    for (let s = 0; s < 8; s++) clauses.push([1, 2, 3].map((v, i) => ((s >> i) & 1 ? v : -v)));
    const r = runSchoening({ n: 3, clauses }, mulberry32(1), 500);
    expect(r.solved).toBe(false);
    expect(r.flips).toBe(500);
    // and random formulas far above the threshold behave the same
    expect(runSchoening(randomKCnf(10, 100, 3, mulberry32(2)), mulberry32(3), 2000).flips).toBeLessThanOrEqual(2000);
  });
});

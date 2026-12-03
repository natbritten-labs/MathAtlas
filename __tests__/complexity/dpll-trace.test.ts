import { describe, expect, it } from 'vitest';
import { bruteForceSolve, countSolutions, isSatisfied, mulberry32, plantedKCnf, randomKCnf } from '@/lib/complexity/cnf';
import type { Formula } from '@/lib/complexity/cnf';
import { bruteForceWork, clauseStatus, literalsAt, traceDpll, valuesAt } from '@/lib/complexity/dpll-trace';

function randomFormulas(seed: number, count: number): Formula[] {
  const rng = mulberry32(seed);
  return Array.from({ length: count }, (_, t) => {
    const n = 4 + (t % 9);
    return randomKCnf(n, Math.round(n * (2 + (t % 5) * 0.75)), 3, rng);
  });
}

describe('traceDpll', () => {
  it('agrees with brute-force satisfiability, with and without unit propagation', () => {
    for (const f of randomFormulas(3, 250)) {
      const sat = countSolutions(f) > 0;
      for (const unitPropagation of [true, false]) {
        const t = traceDpll(f, { unitPropagation, maxNodes: 1e6 });
        expect(t.aborted).toBe(false);
        expect(t.satisfiable).toBe(sat);
        expect(t.solutionNode !== null).toBe(sat);
      }
    }
  });

  it('the solution leaf’s literals satisfy the formula', () => {
    for (const f of randomFormulas(8, 200)) {
      for (const unitPropagation of [true, false]) {
        const t = traceDpll(f, { unitPropagation, maxNodes: 1e6 });
        if (t.solutionNode === null) continue;
        expect(isSatisfied(f, t.solution!)).toBe(true);
        const values = valuesAt(t, f.n, t.solutionNode);
        expect(f.clauses.every((c) => clauseStatus(c, values) === 'sat')).toBe(true);
      }
    }
  });

  it('unit propagation never makes the tree bigger', () => {
    let withUp = 0;
    let without = 0;
    for (const f of randomFormulas(21, 250)) {
      const a = traceDpll(f, { maxNodes: 1e6 }).nodes.length;
      const b = traceDpll(f, { unitPropagation: false, maxNodes: 1e6 }).nodes.length;
      expect(a).toBeLessThanOrEqual(b);
      withUp += a;
      without += b;
    }
    expect(withUp * 2).toBeLessThan(without);
  });

  it('builds a consistent tree: conflicts are falsified clauses, propagations come from unit clauses', () => {
    for (const f of randomFormulas(5, 120)) {
      const t = traceDpll(f, { maxNodes: 1e6 });
      expect(t.conflicts).toBe(t.nodes.filter((nd) => nd.status === 'conflict').length);
      expect(t.decisions).toBe(t.nodes.length - 1);
      for (const node of t.nodes) {
        if (node.parent !== null) {
          expect(t.nodes[node.parent].children).toContain(node.id);
          expect(node.depth).toBe(t.nodes[node.parent].depth + 1);
        }
        if (node.status === 'branch') expect(node.children.length).toBeGreaterThan(0);
        else expect(node.children.length).toBe(0);
        if (node.status === 'conflict') {
          const values = valuesAt(t, f.n, node.id);
          expect(clauseStatus(f.clauses[node.conflict!], values)).toBe('falsified');
        }
        // each propagated literal was the last open literal of its reason clause
        const before = new Int8Array(f.n + 1);
        const lits = literalsAt(t, node.id);
        const own = node.propagated.length;
        for (const lit of lits.slice(0, lits.length - own)) before[Math.abs(lit)] = lit > 0 ? 1 : -1;
        for (const p of node.propagated) {
          expect(clauseStatus(f.clauses[p.reason], before)).toBe('unit');
          expect(f.clauses[p.reason]).toContain(p.lit);
          before[Math.abs(p.lit)] = p.lit > 0 ? 1 : -1;
        }
      }
    }
  });

  it('respects the node budget', () => {
    const rng = mulberry32(99);
    const f = randomKCnf(30, 128, 3, rng);
    const t = traceDpll(f, { unitPropagation: false, maxNodes: 50 });
    expect(t.nodes.length).toBeLessThanOrEqual(50);
    if (t.aborted) expect(t.satisfiable).toBeNull();
  });
});

describe('bruteForceWork', () => {
  it('equals the number of assignments brute force tries in counting order', () => {
    for (const f of randomFormulas(13, 200)) {
      expect(bruteForceWork(f).tried).toBe(bruteForceSolve(f).tried);
    }
    const rng = mulberry32(4);
    for (let t = 0; t < 20; t++) {
      const { formula } = plantedKCnf(14, 60, 3, rng);
      expect(bruteForceWork(formula).tried).toBe(bruteForceSolve(formula).tried);
    }
  });
});

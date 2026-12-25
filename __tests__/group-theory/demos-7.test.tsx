import { describe, expect, it } from 'vitest';
import { CarriedTurn } from '@/components/GroupTheory/Conjugacy/CarriedTurn';
import { ClassEquation } from '@/components/GroupTheory/Conjugacy/ClassEquation';
import { RelabelledCycles, classSize, partitions } from '@/components/GroupTheory/Conjugacy/RelabelledCycles';
import { classes, conj } from '@/lib/group-theory/finite';
import { conjugate, cycles, fromCycles, inverse, samePerm, seeded, shuffled } from '@/lib/group-theory/perm';
import { apply, axisAngle, dot, turnGroup } from '@/lib/group-theory/solids';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Group theory demos: conjugacy', { CarriedTurn, RelabelledCycles, ClassEquation });

describe('conjugacy', () => {
  it('undoing g, doing x and doing g turns about the axis that g carries x’s axis to', () => {
    for (const name of ['cube', 'tetrahedron', 'dodecahedron'] as const) {
      const { turns, group: G } = turnGroup(name);
      const r = seeded(4);
      for (let k = 0; k < 60; k++) {
        const x = 1 + Math.floor(r() * (G.n - 1));
        const g = Math.floor(r() * G.n);
        const y = conj(G, x, G.inv[g]);
        const [X, Y] = [axisAngle(turns[x]), axisAngle(turns[y])];
        expect(Y.angle).toBeCloseTo(X.angle, 6);
        // For half-turns the two ends of an axis are alike.
        const d = dot(apply(turns[g], X.axis), Y.axis);
        expect(Math.abs(X.angle - Math.PI) < 1e-6 ? Math.abs(d) : d).toBeCloseTo(1, 6);
      }
    }
  });
  it('the tetrahedron has two classes of 120° turns', () => {
    expect(classes(turnGroup('tetrahedron').group).map((c) => c.length).sort()).toEqual([1, 3, 4, 4]);
  });
  it('conjugating a permutation renames its cycles', () => {
    const r = seeded(9);
    for (let k = 0; k < 100; k++) {
      const n = 3 + (k % 7);
      const [x, g] = [shuffled(n, r), shuffled(n, r)];
      expect(samePerm(conjugate(x, inverse(g)), fromCycles(cycles(x).map((c) => c.map((i) => g[i])), n))).toBe(true);
    }
  });
  it('class sizes add up to n!', () => {
    expect([3, 4, 5, 6, 7, 8, 9].map((n) => partitions(n).length)).toEqual([3, 5, 7, 11, 15, 22, 30]);
    for (let n = 3; n <= 9; n++) expect(partitions(n).reduce((s, t) => s + classSize(t), 0)).toBe([0, 1, 2, 6, 24, 120, 720, 5040, 40320, 362880][n]);
  });
});

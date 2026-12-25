import { expect, it, describe } from 'vitest';
import { imagesAt, DihedralGenerator } from '@/components/GroupTheory/Symmetry/DihedralGenerator';
import { SymmetryComposition } from '@/components/GroupTheory/Symmetry/SymmetryComposition';
import { SymmetryExplorer } from '@/components/GroupTheory/Symmetry/SymmetryExplorer';
import { AssociativityChecker } from '@/components/GroupTheory/Axioms/AssociativityChecker';
import { ClosureVisualizer, inspect } from '@/components/GroupTheory/Axioms/ClosureVisualizer';
import { IdentityInverseFinder, judge } from '@/components/GroupTheory/Axioms/IdentityInverseFinder';
import { units, failures, formula, isLatin, larger, rockPaperScissors } from '@/lib/group-theory/operations';
import { exerciseComponent } from '../proofs/driveDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Group theory demos: symmetry and axioms', { SymmetryExplorer, DihedralGenerator, SymmetryComposition, ClosureVisualizer, AssociativityChecker });

describe('symmetry and axioms', () => {
  it('drives the table that can be edited', () => exerciseComponent(IdentityInverseFinder), 30000);
  it('counts images in two mirrors', () => expect([90, 60, 45, 36, 40, 37].map(imagesAt)).toEqual([4, 6, 8, 10, 18, 360]));
  it('finds groups hiding inside multiplication', () => {
    expect(inspect(15, 'times', [3, 6, 9, 12]).group).toBe(true);
    expect(inspect(12, 'times', [1, 5, 7, 11]).group).toBe(true);
    expect(inspect(12, 'add', [0, 3, 6]).escapes).toEqual([[3, 6, 9], [6, 6, 0]].filter(([, , c]) => c === 9));
    expect(inspect(12, 'add', []).group).toBe(false);
    expect(inspect(10, 'times', [0]).group).toBe(true);
    expect(inspect(10, 'times', [0, 1]).stranded).toEqual([0]);
  });
  it('sixteen of the tables that keep rows and columns distinct are groups', () => {
    let groups = 0;
    const t: number[] = [];
    const go = (i: number) => {
      if (i === 16) {
        const v = judge(4, t);
        if (v.identity !== null && !v.stuck.length && !v.triple) groups++;
        return;
      }
      for (let x = 0; x < 4; x++) {
        let ok = true;
        for (let k = i - (i % 4); k < i && ok; k++) ok = t[k] !== x;
        for (let k = i - 4; k >= 0 && ok; k -= 4) ok = t[k] !== x;
        if (ok) {
          t[i] = x;
          go(i + 1);
        }
      }
    };
    go(0);
    expect(groups).toBe(16);
  });
  it('knows which rules are associative', () => {
    expect(failures(units(4))).toHaveLength(0);
    expect(isLatin(units(8))).toBe(true);
    // Ordered triples of octonion units whose product depends on the brackets: 168 of the 343 imaginary ones, with all signs.
    expect(failures(units(8))).toHaveLength(168 * 8);
    expect(failures(formula(9, 1, 1, 0))).toHaveLength(0);
    expect(failures(formula(9, 1, 1, 1))).toHaveLength(0);
    expect(failures(formula(7, 1, 6, 0)).length).toBeGreaterThan(0);
    expect(failures(larger(5))).toHaveLength(0);
    expect(failures(rockPaperScissors()).length).toBeGreaterThan(0);
  });
});

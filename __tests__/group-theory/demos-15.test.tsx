import { describe, expect, it } from 'vitest';
import { ClassSums } from '@/components/GroupTheory/Blocks/ClassSums';
import { CommutatorSeries } from '@/components/GroupTheory/Blocks/CommutatorSeries';
import { TakeApart } from '@/components/GroupTheory/Blocks/TakeApart';
import { cyclic, dihedral, group, projectiveSpecialLinear } from '@/lib/group-theory/catalogue';
import { classes, direct, normalSubgroups } from '@/lib/group-theory/finite';
import { classUnions, routes } from '@/lib/group-theory/routes';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Group theory demos: building blocks', { TakeApart, ClassSums, CommutatorSeries });

describe('building blocks', () => {
  it('every route gives the same pieces', () => {
    for (const G of [cyclic(12), dihedral(12), group('S_4'), group('Q_8'), direct(group('S_3'), group('S_3')), group('S_5')]) {
      const R = routes(G);
      const seen = new Set<string>();
      let count = 0;
      const walk = (at: number, factors: string[]) => {
        if (R.nodes[at].members.length === 1) {
          seen.add([...factors].sort().join());
          count++;
        }
        R.edges.filter((e) => e.from === at).forEach((e) => walk(e.to, [...factors, e.factor]));
      };
      walk(0, []);
      expect(seen.size).toBe(1);
      expect(count).toBe(R.ways[0]);
    }
    expect(routes(cyclic(12)).ways[0]).toBe(3);
  });
  it('A5 is simple by arithmetic alone, and the unions that are subgroups are the normal ones', () => {
    const A5 = group('A_5');
    expect(classes(A5).map((c) => c.length).sort((a, b) => a - b)).toEqual([1, 12, 12, 15, 20]);
    expect(classUnions(A5, normalSubgroups(A5)).filter((u) => u.divides).map((u) => u.size)).toEqual([1, 60]);
    for (const G of [group('S_4'), group('Q_8'), dihedral(9), projectiveSpecialLinear(7)]) {
      const N = normalSubgroups(G);
      const u = classUnions(G, N);
      expect(u.length).toBe(2 ** (classes(G).length - 1));
      expect(u.filter((x) => x.subgroup).length).toBe(N.length);
      expect(u.filter((x) => x.subgroup).every((x) => x.divides)).toBe(true);
    }
  });
});

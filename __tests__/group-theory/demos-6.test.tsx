import { describe, expect, it } from 'vitest';
import { CosetPainter } from '@/components/GroupTheory/Subgroups/CosetPainter';
import { LagrangeVisual, copiesOf } from '@/components/GroupTheory/Subgroups/LagrangeVisual';
import { SubgroupHighlighter } from '@/components/GroupTheory/Subgroups/SubgroupHighlighter';
import { group } from '@/lib/group-theory/catalogue';
import { allSubgroups, contains, isSubgroup } from '@/lib/group-theory/finite';
import { huntBySize, lattice } from '@/lib/group-theory/lattice';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Group theory demos: subgroups', { SubgroupHighlighter, CosetPainter, LagrangeVisual });

describe('subgroups', () => {
  it('testing every subset finds the same subgroups as the lattice', () => {
    for (const name of ['Z_12', 'D_6', 'A_4', 'D_4', 'Q_8', 'Z_2 × Z_2 × Z_2']) {
      const G = group(name);
      const hunt = huntBySize(G);
      hunt.forEach(({ size, found }) => expect(found, `${name} ${size}`).toBe(allSubgroups(G).filter((H) => H.length === size).length));
      expect(hunt.reduce((s, x) => s + x.tried, 0)).toBe(2 ** (G.n - 1));
    }
    expect(huntBySize(group('A_4'))[5]).toEqual({ size: 6, tried: 462, found: 0 });
  });
  it('joins each subgroup to those directly below it', () => {
    const L = lattice(group('S_4'));
    expect(L.subgroups).toHaveLength(30);
    expect(L.families).toHaveLength(11);
    L.below.forEach((bs, i) => bs.forEach((b) => {
      expect(L.subgroups[b].length).toBeLessThan(L.subgroups[i].length);
      expect(contains(L.subgroups[i], L.subgroups[b])).toBe(true);
    }));
    expect(new Set(L.rows.flat()).size).toBe(30);
  });
  it('copies cover each element equally often, and once for a subgroup', () => {
    const G = group('A_4');
    for (const S of [[0, 1], [0, 1, 2], [0, 3, 5, 7], [0, 2, 4, 6, 8]]) {
      const copies = copiesOf(G.n, G.mul, S);
      const often = Array.from({ length: G.n }, (_, x) => copies.filter((c) => c.includes(x)).length);
      expect(new Set(often).size).toBe(1);
      // Every set here contains e, and such a set tiles only if it is a subgroup.
      expect(often[0] === 1).toBe(isSubgroup(G, S));
    }
  });
});

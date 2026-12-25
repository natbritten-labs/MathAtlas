import { describe, expect, it } from 'vitest';
import { AbelianComparison } from '@/components/GroupTheory/Tables/AbelianComparison';
import { CayleyTableBuilder } from '@/components/GroupTheory/Tables/CayleyTableBuilder';
import { TableColoring, subgroupChoices } from '@/components/GroupTheory/Tables/TableColoring';
import { group, groupsOfOrder } from '@/lib/group-theory/catalogue';
import { commutingShare, groupFault, isAbelian } from '@/lib/group-theory/finite';
import { allTables, consistent } from '@/lib/group-theory/tables';
import { exerciseComponent } from '../proofs/driveDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Group theory demos: tables', { TableColoring, AbelianComparison });

describe('tables', () => {
  it('drives the table that fills itself in', () => exerciseComponent(CayleyTableBuilder), 30000);
  it('counts the labelled group tables', () => {
    // (n − 1)! divided by the number of automorphisms, added over the groups of order n.
    expect([3, 4, 5, 6, 7, 8].map((n) => allTables(n).tables.length)).toEqual([1, 4, 6, 80, 120, 2760]);
    for (const t of allTables(6).tables) expect(groupFault(6, t)).toBeNull();
    expect(consistent(allTables(6), new Array(36).fill(-1)).kinds).toHaveLength(2);
  });
  it('no group up to order 63 lies between five eighths and one', () => {
    for (let n = 1; n <= 63; n++) for (const G of groupsOfOrder(n)) {
      const s = commutingShare(G);
      expect(s === 1).toBe(isAbelian(G));
      expect(s === 1 || s <= 5 / 8).toBe(true);
    }
    expect(commutingShare(group('D_4'))).toBe(5 / 8);
    expect(commutingShare(group('Q_8'))).toBe(5 / 8);
  });
  it('S_4 has a normal and an ordinary Klein subgroup', () => {
    const fours = subgroupChoices(group('S_4')).filter((c) => c.name === 'Z_2 × Z_2');
    expect(fours.map((c) => c.normal).sort()).toEqual([false, true]);
  });
});

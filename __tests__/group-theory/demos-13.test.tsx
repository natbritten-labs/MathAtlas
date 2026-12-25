import { describe, expect, it } from 'vitest';
import { GroupFamilyGallery } from '@/components/GroupTheory/Zoo/GroupFamilyGallery';
import { GroupPropertiesCalculator } from '@/components/GroupTheory/Zoo/GroupPropertiesCalculator';
import { profileOf } from '@/lib/group-theory/tasks';
import { SmallGroupsAtlas } from '@/components/GroupTheory/Zoo/SmallGroupsAtlas';
import { describe as nameOf, groupsOfOrder } from '@/lib/group-theory/catalogue';
import { isAbelian } from '@/lib/group-theory/finite';
import { GROUP_COUNTS, LAST_COUNTED, abelianCount, factors, holder } from '@/lib/group-theory/group-counts';
import { readGroup } from '@/lib/group-theory/parse-group';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Group theory demos: the group zoo', { SmallGroupsAtlas, GroupFamilyGallery, GroupPropertiesCalculator });

describe('the numbers of groups', () => {
  it('match the groups built here, and the formulas', () => {
    expect(LAST_COUNTED).toBe(2047);
    expect(GROUP_COUNTS[1024]).toBe(49_487_367_289);
    // The heaviest orders are built in the library's own tests.
    for (const n of [1, 6, 8, 12, 16, 20, 24, 27, 36, 40, 50, 60, 63]) {
      const all = groupsOfOrder(n);
      expect(all.length).toBe(GROUP_COUNTS[n]);
      expect(all.filter(isAbelian).length).toBe(abelianCount(n));
    }
    for (let n = 1; n <= LAST_COUNTED; n++) {
      const f = factors(n);
      if (f.every(([, k]) => k === 1)) expect(holder(n), String(n)).toBe(GROUP_COUNTS[n]);
      if (f.length === 1 && f[0][1] === 2) expect(GROUP_COUNTS[n]).toBe(2);
      if (f.length === 1 && f[0][1] === 3) expect(GROUP_COUNTS[n]).toBe(5);
      expect(GROUP_COUNTS[n]).toBeGreaterThanOrEqual(abelianCount(n));
      // Only one group exactly when no prime repeats and none divides another less one.
      const alone = f.every(([p, k]) => k === 1 && f.every(([q]) => (q - 1) % p !== 0));
      expect(GROUP_COUNTS[n] === 1, String(n)).toBe(alone);
    }
  });
});

describe('reading a group', () => {
  const G = (s: string) => {
    const r = readGroup(s);
    if (!('group' in r)) throw new Error(JSON.stringify(r, (_, v) => (typeof v === 'bigint' ? String(v) : v)));
    return r.group;
  };
  it('understands names, products and permutations', () => {
    expect(nameOf(G('s4'))).toBe('S_4');
    expect(nameOf(G('C_2 x C_3'))).toBe('Z_6');
    expect(G('D_5 × Z_3').n).toBe(30);
    expect(nameOf(G('(1 2 3 4), (1 3)'))).toBe('D_4');
    expect(nameOf(G('(1 2 3 4 5), (1 2 3)'))).toBe('A_5');
    expect(nameOf(G('(1 2 3 4 5 6 7), (2 3)(4 7)'))).toBe('PSL(2, 7)');
    expect(G('SL(2, 3)').n).toBe(24);
    expect(G('S_6').n).toBe(720);
    expect(readGroup('S_10')).toEqual({ order: BigInt(3628800) });
    expect(readGroup('(1 2 3 4 5 6 7 8), (1 2)')).toEqual({ order: BigInt(40320) });
    for (const bad of ['', 'M_11', 'Z_0', 'S_4 ×', 'D_2', '(1 2', 'S_40', 'PSL(2, 11)']) expect(readGroup(bad), bad).toHaveProperty('error');
  });
  it('profiles agree with known values', () => {
    expect(profileOf(G('S_4'))).toEqual({ abelian: false, centre: 1, classes: 5, derived: 12, exponent: 12, simple: false, solvable: true, steps: [24, 12, 4, 1], normal: 4, subgroups: 30, name: 'S_4' });
    expect(profileOf(G('A_5'))).toMatchObject({ classes: 5, simple: true, solvable: false, subgroups: 59 });
    expect(profileOf(G('Q_8'))).toMatchObject({ classes: 5, centre: 2, subgroups: 6, normal: 6 });
    expect(profileOf(G('S_6'))).toMatchObject({ classes: 11, solvable: false, steps: [720, 360], subgroups: null });
  });
});

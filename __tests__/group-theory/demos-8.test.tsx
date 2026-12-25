import { describe, expect, it } from 'vitest';
import { DirectProductBuilder, twisted, twists } from '@/components/GroupTheory/Quotients/DirectProductBuilder';
import { NormalVsNonNormal } from '@/components/GroupTheory/Quotients/NormalVsNonNormal';
import { QuotientCollapse, clashIn } from '@/components/GroupTheory/Quotients/QuotientCollapse';
import { subgroupChoices } from '@/components/GroupTheory/Tables/TableColoring';
import { describe as nameOf, group } from '@/lib/group-theory/catalogue';
import { blockOf, leftCosets, times } from '@/lib/group-theory/finite';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Group theory demos: products and quotients', { DirectProductBuilder, QuotientCollapse, NormalVsNonNormal });

describe('products and quotients', () => {
  it('ring j steps by the twist to the power j, and b goes straight across', () => {
    for (const [m, n] of [[7, 3], [5, 4], [8, 2], [9, 3], [12, 2]]) for (const k of twists(m, n)) {
      const G = twisted(m, n, k);
      let stride = 1;
      for (let j = 0; j < n; j++) {
        for (let i = 0; i < m; i++) {
          expect(times(G, j * m + i, 1)).toBe(j * m + ((i + stride) % m));
          expect(times(G, j * m + i, m)).toBe(((j + 1) % n) * m + i);
        }
        stride = (stride * k) % m;
      }
    }
    expect(twists(7, 3)).toEqual([1, 2, 4]);
    expect(nameOf(twisted(6, 2, 5))).toBe('D_6');
  });
  it('a clash is found exactly when the subgroup is not normal', () => {
    for (const name of ['S_3', 'D_4', 'D_6', 'A_4', 'S_4', 'Q_8', 'Z_12']) {
      const G = group(name);
      for (const { H, normal } of subgroupChoices(G)) {
        const cosets = leftCosets(G, H);
        const block = blockOf(G.n, cosets);
        const c = clashIn(G, cosets, block);
        expect(c === null).toBe(normal);
        if (!c) continue;
        expect(block[c.a]).toBe(block[c.a2]);
        expect(block[c.b]).toBe(block[c.b2]);
        expect(block[times(G, c.a, c.b)]).not.toBe(block[times(G, c.a2, c.b2)]);
      }
    }
  });
});

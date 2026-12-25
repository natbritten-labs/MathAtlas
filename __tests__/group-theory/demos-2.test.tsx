import { describe, expect, it } from 'vitest';
import { PerfectShuffles } from '@/components/GroupTheory/Permutations/PerfectShuffles';
import { SlidingTiles } from '@/components/GroupTheory/Permutations/SlidingTiles';
import { StringDiagram, crossings } from '@/components/GroupTheory/Permutations/StringDiagram';
import { seeded, shuffled, sign } from '@/lib/group-theory/perm';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Group theory demos: permutations', { StringDiagram, PerfectShuffles, SlidingTiles });

describe('strings', () => {
  it('cross an even number of times exactly when the permutation is even', () => {
    const r = seeded(5);
    for (let k = 0; k < 200; k++) {
      const p = shuffled(3 + (k % 8), r);
      const c = crossings(p);
      expect(sign(p)).toBe(c.length % 2 ? -1 : 1);
      expect(c.every(({ s }) => s > 0 && s < 1)).toBe(true);
    }
  });
});

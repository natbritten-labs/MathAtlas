import { describe, expect, it } from 'vitest';
import { ConjugacyAnimator, carrier } from '@/components/GroupTheory/Sylow/ConjugacyAnimator';
import { SylowCountingVerifier } from '@/components/GroupTheory/Sylow/SylowCountingVerifier';
import { CASES, SylowSubgroupFinder } from '@/components/GroupTheory/Sylow/SylowSubgroupFinder';
import { isSubgroup } from '@/lib/group-theory/finite';
import { apply, axisAngle, dot, turnGroup } from '@/lib/group-theory/solids';
import { allowedCounts, primePart, subsetOrbits, sylowSubgroups } from '@/lib/group-theory/sylow';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Group theory demos: Sylow theorems', { ConjugacyAnimator, SylowSubgroupFinder, SylowCountingVerifier });

describe('Sylow demos', () => {
  it('every case can be listed, and the useful orbits lead to Sylow subgroups', () => {
    for (const c of CASES) for (const p of c.primes) {
      const G = c.make();
      const q = primePart(G.n, p);
      const r = subsetOrbits(G, q)!;
      expect(r, c.name).not.toBeNull();
      expect(r.subsets.length % p).not.toBe(0);
      r.orbits.forEach((o, i) => {
        expect(o.length * r.stabilisers[i].length).toBe(G.n);
        if (o.length % p) {
          expect(r.stabilisers[i].length).toBe(q);
          expect(isSubgroup(G, r.stabilisers[i])).toBe(true);
        }
      });
    }
  });
  it('a turn carries the axes of any Sylow subgroup to those of any other', () => {
    for (const [name, p, n] of [['icosahedron', 2, 5], ['icosahedron', 3, 10], ['icosahedron', 5, 6], ['cube', 2, 3], ['cube', 3, 4], ['tetrahedron', 3, 4], ['tetrahedron', 2, 1]] as const) {
      const { turns, group: G } = turnGroup(name);
      const all = sylowSubgroups(G, p);
      expect(all.length).toBe(n);
      expect(allowedCounts(G.n, p)).toContain(n);
      const lines = (H: readonly number[]) => H.filter((h) => h).map((h) => axisAngle(turns[h]).axis);
      for (const K of all) {
        const g = carrier(name, all[0], K);
        expect(g).toBeGreaterThanOrEqual(0);
        for (const a of lines(all[0])) expect(lines(K).some((b) => Math.abs(Math.abs(dot(apply(turns[g], a), b)) - 1) < 1e-6)).toBe(true);
      }
    }
  });
});

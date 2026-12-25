import { describe, expect, it } from 'vitest';
import { HomomorphismMapper } from '@/components/GroupTheory/Homomorphisms/HomomorphismMapper';
import { IsomorphismDetector } from '@/components/GroupTheory/Homomorphisms/IsomorphismDetector';
import { KernelVisualizer, shadow } from '@/components/GroupTheory/Homomorphisms/KernelVisualizer';
import { alternating, cyclic, describe as nameOf, group } from '@/lib/group-theory/catalogue';
import { asGroup, fromPerms, homomorphisms, image, isNormal, kernel, times } from '@/lib/group-theory/finite';
import { compose } from '@/lib/group-theory/perm';
import { turnGroup } from '@/lib/group-theory/solids';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Group theory demos: homomorphisms', { HomomorphismMapper, KernelVisualizer, IsomorphismDetector });

describe('homomorphisms', () => {
  it('each way of watching the cube turns products into products', () => {
    const { group: G } = turnGroup('cube');
    const want = { diagonals: [1, 'S_4'], axes: [4, 'S_3'], tetrahedra: [12, 'Z_2'], faces: [1, 'S_4'] } as const;
    for (const [sight, [size, name]] of Object.entries(want)) {
      const acts = shadow(sight as keyof typeof want);
      for (let a = 0; a < 24; a++) for (let b = 0; b < 24; b++) expect(acts[times(G, a, b)]).toEqual(compose(acts[a], acts[b]));
      const K = acts.flatMap((p, i) => (p.every((v, j) => v === j) ? [i] : []));
      expect(K).toHaveLength(size);
      expect(isNormal(G, K)).toBe(true);
      expect(nameOf(fromPerms(acts)!)).toBe(name);
      if (sight === 'axes') expect(nameOf(asGroup(G, K).group)).toBe('Z_2 × Z_2');
    }
  });
  it('kernel times image is the order, and A_4 has no interesting map to Z_2', () => {
    expect(homomorphisms(alternating(4), cyclic(2))).toHaveLength(1);
    for (const h of homomorphisms(group('S_4'), group('S_3'))) expect(kernel(h.map).length * image(h.map).length).toBe(24);
  });
});

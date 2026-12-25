import { describe, expect, it } from 'vitest';
import { CayleyDiagramBuilder } from '@/components/GroupTheory/Cayley/CayleyDiagramBuilder';
import { CayleyDiagramExplorer } from '@/components/GroupTheory/Cayley/CayleyDiagramExplorer';
import { PathTracer, walk } from '@/components/GroupTheory/Cayley/PathTracer';
import { group } from '@/lib/group-theory/catalogue';
import { INFINITE, ball } from '@/lib/group-theory/growing';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Group theory demos: Cayley diagrams', { CayleyDiagramBuilder, PathTracer, CayleyDiagramExplorer });

describe('Cayley diagrams', () => {
  it('a word that closes from one element closes from all of them', () => {
    for (const name of ['D_4', 'Q_8', 'A_4', 'S_4']) {
      const G = group(name);
      for (const w of [[0, 0], [0, 2, 0, 2], [0, 0, 0, 0], [0, 2, 1, 3], [0, 2, 0, 2, 0, 2]]) {
        const homes = Array.from({ length: G.n }, (_, g) => walk(G, G.gens, w, g).at(-1) === g);
        expect(new Set(homes).size).toBe(1);
      }
    }
  });
  it('every infinite group has a place for each element, no two the same', () => {
    for (const G of INFINITE) {
      const b = ball(G, G.id === 'surface' ? 2 : 5);
      expect(b.places).not.toBeNull();
      if (G.id === 'doubling') continue; // Its picture lets distant elements lie close.
      const seen = new Set(b.places!.map((p) => p.map((v) => v.toFixed(6)).join()));
      expect(seen.size, G.id).toBe(b.distance.length);
    }
  });
});

import { describe as suite, expect, it } from 'vitest';
import { RootsFromRoots } from '@/components/GaloisTheory/Splitting/RootsFromRoots';
import { SplitItUp } from '@/components/GaloisTheory/Splitting/SplitItUp';
import { ThreeCopies } from '@/components/GaloisTheory/Splitting/ThreeCopies';
import { orbitsOf, rootFromRoot } from '@/components/GaloisTheory/Splitting/orbits';
import { readPoly, showP, type Rat } from '@/lib/galois/exact';
import { findGroup, type Finding } from '@/lib/galois/finder';
import { testDemos } from '../quantum-mechanics/demoHarness';

const of = (s: string) => { const p = (readPoly(s) as { p: Rat[] }).p; return { p, g: findGroup(p) as Finding }; };
suite('roots from roots', () => {
  it('finds the known formulas', () => {
    const { p, g } = of('x^3 - 3x + 1');
    const found = g.roots.flatMap((_, b) => (b ? [showP(rootFromRoot(p, g.roots, g.perms, 0, b)!)] : [])).sort();
    expect(found).toEqual(['x^{2} − 2', '−x^{2} − x + 2'].sort());
  });
  it('finds one exactly when the group allows it', () => {
    for (const s of ['x^3 - 4x + 1', 'x^4 - 10x^2 + 1', 'x^4 - 4x^2 + 2', 'x^4 - 2', 'x^5 + x^4 - 4x^3 - 3x^2 + 3x + 1', 'x^4 - 5x^2 + 2', '2x^3 - 6x + 2']) {
      const { p, g } = of(s);
      g.roots.forEach((_, b) => { const allowed = g.perms.every((q) => q[0] !== 0 || q[b] === b); expect(rootFromRoot(p, g.roots, g.perms, 0, b) !== null, `${s} ${b}`).toBe(allowed); });
    }
  });
  it('splits x^4 − 2 into 1, 1, 2 over one root', () => {
    const { g } = of('x^4 - 2');
    expect(orbitsOf(g.perms.filter((q) => q[0] === 0), 4).map((o) => o.length)).toEqual([2, 1, 1]);
  });
});
testDemos('splitting fields', { SplitItUp, ThreeCopies, RootsFromRoots });

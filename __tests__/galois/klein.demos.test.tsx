import { describe as suite, expect, it } from 'vitest';
import { BringSolver, follow } from '@/components/GaloisTheory/Klein/BringSolver';
import { ShrinkTheQuintic } from '@/components/GaloisTheory/Klein/ShrinkTheQuintic';
import { LOOPS, START, TurningIcosahedron } from '@/components/GaloisTheory/Klein/TurningIcosahedron';
import { DrawSeventeen } from '@/components/GaloisTheory/Seventeen/DrawSeventeen';
import { FoldTheHeptagon } from '@/components/GaloisTheory/Seventeen/FoldTheHeptagon';
import { GaussSplits } from '@/components/GaloisTheory/Seventeen/GaussSplits';
import { abs, add, cx, powInt, sub } from '@/lib/complex/arithmetic';
import { five, liftPath } from '@/lib/galois/icosahedron';
import { cycleType } from '@/lib/group-theory/perm';
import { testDemos } from '../quantum-mechanics/demoHarness';

suite('following the five solutions', () => {
  it('ends at five different solutions', () => {
    for (const a of [cx(-1), cx(0.3, 2), cx(40, -9), cx(900, 5)]) {
      const e = follow(a).map((p) => p[p.length - 1]);
      e.forEach((w) => expect(abs(add(add(powInt(w, 5), w), a)) / (1 + abs(a))).toBeLessThan(1e-9));
      expect(new Set(e.map((w) => `${w.re.toFixed(6)} ${w.im.toFixed(6)}`)).size).toBe(5);
    }
  });
});
suite('loops over the icosahedron', () => {
  it('moves the five solutions as the page says', () => {
    const first = five(START);
    const types = Object.values(LOOPS).map((l) => { const p = liftPath(START, l.path)!; return cycleType(five(p[p.length - 1]).map((r) => first.findIndex((f) => abs(sub(f, r)) < 1e-5))); });
    expect(types).toEqual([[3, 1, 1], [2, 2, 1], [5]]);
  });
});
testDemos('the 17-gon and the quintic', { GaussSplits, DrawSeventeen, FoldTheHeptagon, TurningIcosahedron, BringSolver, ShrinkTheQuintic });

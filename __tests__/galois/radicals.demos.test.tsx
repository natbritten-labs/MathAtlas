import { describe as suite, expect, it } from 'vitest';
import { PeelTheQuartic } from '@/components/GaloisTheory/Radicals/PeelTheQuartic';
import { factorOf, LEFT, rebuild } from '@/components/GaloisTheory/Radicals/peel';
import { SolvableQuintic } from '@/components/GaloisTheory/Radicals/SolvableQuintic';
import { TurnThePeriods } from '@/components/GaloisTheory/Radicals/TurnThePeriods';
import { abs, cx, sub } from '@/lib/complex/arithmetic';
import { testDemos } from '../quantum-mechanics/demoHarness';

suite('peeling the quartic', () => {
  it('leaves 24, 12, 4, 2, 1 shuffles', () => expect(LEFT.map((l) => l.length)).toEqual([24, 12, 4, 2, 1]));
  it('has powers that every remaining shuffle keeps', () => LEFT.slice(0, 4).forEach((l, k) => l.forEach((i) => expect(factorOf(k, i)).not.toBeNull())));
  it('gives the roots back', () => { const r = [cx(1, 2), cx(-1, 0.3), cx(0.2, -1), cx(2, 2)]; rebuild(r).forEach((z, i) => expect(abs(sub(z, r[i]))).toBeLessThan(1e-12)); });
});
testDemos('radicals', { PeelTheQuartic, TurnThePeriods, SolvableQuintic });

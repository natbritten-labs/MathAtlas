import { describe, expect, it } from 'vitest';
import { BracketGapDemo, insideAndOutside } from '@/components/NumberSystems/Eight/BracketGapDemo';
import { FanoDemo } from '@/components/NumberSystems/Eight/FanoDemo';
import { TripleCubeDemo } from '@/components/NumberSystems/Eight/TripleCubeDemo';
import { associator, randomSource, size, times } from '@/lib/number-systems/hypercomplex';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('the last of the family', { FanoDemo, TripleCubeDemo, BracketGapDemo });

describe('the gap between the brackets', () => {
  it('vanishes on everything made from x and y, and stays below 2', () => {
    for (let s = 1; s <= 40; s++) {
      const r = randomSource(s);
      const v = () => { const a = Array.from({ length: 8 }, () => 2 * r() - 1); return times(1 / size(a), a); };
      const [x, y] = [v(), v()];
      const { base, out } = insideAndOutside(x, y, s);
      expect(base).toHaveLength(4);
      for (const b of base) expect(size(associator(x, y, b))).toBeLessThan(1e-12);
      expect(size(associator(x, y, out))).toBeLessThanOrEqual(2 + 1e-12);
      expect(size(associator(x, y, out))).toBeGreaterThan(0);
    }
  });
});

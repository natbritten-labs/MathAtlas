import { describe, expect, it } from 'vitest';
import { ChooseSquareDemo } from '@/components/NumberSystems/Plane/ChooseSquareDemo';
import { OrderDemo, positive } from '@/components/NumberSystems/Plane/OrderDemo';
import { TurnStretchDemo } from '@/components/NumberSystems/Plane/TurnStretchDemo';
import { ArrowsDemo } from '@/components/NumberSystems/Rules/ArrowsDemo';
import { DominoDemo } from '@/components/NumberSystems/Rules/DominoDemo';
import { LadderDemo } from '@/components/NumberSystems/Rules/LadderDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('the square root of minus one', { ChooseSquareDemo, TurnStretchDemo, OrderDemo });
testDemos('one rule', { ArrowsDemo, LadderDemo, DominoDemo });
describe('half-planes as positive numbers', () => {
  it('always pick exactly one of z and −z, and always fail for products', () => {
    for (let turn = -180; turn <= 180; turn++) {
      for (let k = 0; k < 24; k++) { const a = (k * Math.PI) / 12; expect(positive([Math.cos(a), Math.sin(a)], turn)).toBe(!positive([-Math.cos(a), -Math.sin(a)], turn)); }
      const i = positive([0, 1], turn) || positive([0, -1], turn);
      expect(i).toBe(true);
      // The square of the positive one of ±i is −1, and the square of −1 is 1.
      expect(positive([-1, 0], turn) && positive([1, 0], turn)).toBe(false);
    }
  });
});

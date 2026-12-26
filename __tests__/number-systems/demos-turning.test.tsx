import { describe, expect, it } from 'vitest';
import { BeltDemo, beltPath, beltShape } from '@/components/NumberSystems/Turning/BeltDemo';
import { FlyDemo } from '@/components/NumberSystems/Turning/FlyDemo';
import { GimbalDemo } from '@/components/NumberSystems/Turning/GimbalDemo';
import { TwoOrdersDemo } from '@/components/NumberSystems/Turning/TwoOrdersDemo';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('numbers that turn space', { FlyDemo, TwoOrdersDemo, GimbalDemo, BeltDemo });

describe('the belt', () => {
  it('keeps the first end at 1 and the last at 1 or −1 through the whole move', () => {
    for (const turns of [1, 2] as const) for (let h = 0; h <= 1; h += 0.1) {
      const [first, last] = [beltPath(turns, 0, h), beltPath(turns, 1, h)];
      expect(first[0]).toBeCloseTo(1, 9);
      expect(last[0]).toBeCloseTo(turns === 2 ? 1 : -1, 9);
      for (let s = 0; s <= 1; s += 0.1) expect(Math.hypot(...beltPath(turns, s, h))).toBeCloseTo(1, 9);
    }
  });
  it('ends flat for two turns', () => {
    const flat = beltShape(2, 1);
    for (const { q } of flat) expect(Math.abs(q[0])).toBeCloseTo(1, 9);
  });
});

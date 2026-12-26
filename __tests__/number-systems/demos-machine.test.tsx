import { describe, expect, it } from 'vitest';
import { FormatDemo } from '@/components/NumberSystems/Machine/FormatDemo';
import { bitsOf, fromBits, fullDecimal, MagnifierDemo, nearest, readExact } from '@/components/NumberSystems/Machine/MagnifierDemo';
import { RaceDemo } from '@/components/NumberSystems/Machine/RaceDemo';
import { exact } from '@/lib/real-analysis/rational';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('numbers in a computer', { MagnifierDemo, RaceDemo, FormatDemo });
describe('the magnifier', () => {
  it('stores what the language itself stores', () => {
    for (const s of ['0.1', '0.3', '1000000.1', '16777217', '9007199254740993', '-2.675', '0', '123456789012345678901234']) {
      expect(nearest(readExact(s)!, false), s).toBe(Number(s));
      expect(nearest(readExact(s)!, true), s).toBe(Math.fround(Number(s)));
    }
    expect(nearest(readExact('1/3')!, false)).toBe(1 / 3);
  });
  it('gives the well-known digits of 0.1 and takes bits apart and together', () => {
    expect(fullDecimal(exact(0.1))).toBe('0.1000000000000000055511151231257827021181583404541015625');
    for (const x of [0.1, -7.25, 1e300, 5e-324]) expect(fromBits(bitsOf(x, false))).toBe(x);
    expect(fromBits(bitsOf(0.5, true))).toBe(0.5);
  });
  it('refuses what is not a number', () => { for (const s of ['', 'x', '1/0', '1e5', '--1', '.']) expect(readExact(s), s).toBeNull(); });
});

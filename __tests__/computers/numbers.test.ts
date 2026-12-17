import { describe, expect, it } from 'vitest';
import { incrementFlips, patternOf, utf8Layout, wheelAdd } from '@/lib/computers/numbers';

describe('counting', () => {
  it('flips the trailing ones and the lowest zero', () => {
    expect(incrementFlips(0b0111, 4)).toEqual({ result: 0b1000, flipped: 4, wrapped: false });
    expect(incrementFlips(0b0100, 4)).toEqual({ result: 0b0101, flipped: 1, wrapped: false });
    expect(incrementFlips(0b1111, 4)).toEqual({ result: 0, flipped: 4, wrapped: true });
    expect(incrementFlips(65535, 16).wrapped).toBe(true);
  });
});

describe('the two’s complement wheel', () => {
  it('reports the unsigned and signed seams separately', () => {
    expect(wheelAdd(7, 1, 4)).toMatchObject({ to: 8, unsignedWrap: false, signedOverflow: true, signedTrue: 8 });
    expect(wheelAdd(15, 1, 4)).toMatchObject({ to: 0, unsignedWrap: true, signedOverflow: false, signedTrue: 0 });
    expect(wheelAdd(8, -1, 4)).toMatchObject({ to: 7, unsignedWrap: false, signedOverflow: true, signedTrue: -9 });
    expect(wheelAdd(3, -5, 4)).toMatchObject({ to: 14, unsignedWrap: true, signedOverflow: false });
  });

  it('agrees with modular arithmetic for every move on a 5-bit wheel', () => {
    for (let p = 0; p < 32; p++)
      for (let k = -40; k <= 40; k++) {
        const m = wheelAdd(p, k, 5);
        expect(m.to).toBe((((p + k) % 32) + 32) % 32);
        expect(m.unsignedWrap).toBe(p + k < 0 || p + k > 31);
      }
  });

  it('writes negative numbers as patterns', () => {
    expect(patternOf(-1, 8)).toBe(255);
    expect(patternOf(-128, 8)).toBe(128);
  });
});

describe('UTF-8 layout', () => {
  it('splits bytes into markers and payload that reassemble the code point', () => {
    for (const cp of [0x41, 0x7f, 0x80, 0xe9, 0x7ff, 0x800, 0x4e16, 0xffff, 0x10000, 0x1f642, 0x10ffff]) {
      const l = utf8Layout(cp);
      expect(l.bytes.map((b) => b.payload).join('')).toBe(l.codeBits);
      expect(parseInt(l.codeBits, 2)).toBe(cp);
      for (const b of l.bytes) expect(parseInt(b.marker + b.payload, 2)).toBe(b.value);
      expect(l.bytes.map((b) => b.value)).toEqual([...new TextEncoder().encode(String.fromCodePoint(cp))]);
    }
  });

  it('uses the RFC 3629 markers', () => {
    expect(utf8Layout(0xe9).bytes.map((b) => b.marker)).toEqual(['110', '10']);
    expect(utf8Layout(0x1f642).groups).toEqual([3, 6, 6, 6]);
    expect(utf8Layout(0x41).groups).toEqual([7]);
  });
});

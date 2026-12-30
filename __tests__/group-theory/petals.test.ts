import { describe, expect, it } from 'vitest';
import { kaleidoscope, type Copy } from '@/lib/group-theory/petals';
import { apply, length, sub, turn, type Vec } from '@/lib/group-theory/solids';

const PHI = (1 + Math.sqrt(5)) / 2;
const CASES = [
  ['icosahedron', [0, 1, PHI], false, 60, 5],
  ['octahedron', [0, 0, 1], false, 24, 4],
  ['tetrahedron', [1, 1, 1], false, 12, 3],
  ['icosahedron', [0, 1, PHI], true, 120, 5],
] as const;
const carry = (c: Copy, v: Vec): Vec => apply(turn(c.axis, c.angle), [v[0] * c.flip, v[1] * c.flip, v[2] * c.flip]);

describe('the kaleidoscope', () => {
  it.each(CASES)('of the %s about %j (mirrors: %s) has %d copies, %d of them about the corner', (name, corner, mirrors, count, about) => {
    const k = kaleidoscope(name, corner, mirrors);
    expect(k.copies).toHaveLength(count);
    expect(k.copies.filter((c) => c.wait === 0)).toHaveLength(about);
    // No two copies of a stroke fall in the same place, and copying a copy gives nothing new
    const p: Vec = [0.31, 0.77, 0.52];
    const all = k.copies.map((c) => carry(c, p));
    all.forEach((a, i) => all.slice(i + 1).forEach((b) => expect(length(sub(a, b))).toBeGreaterThan(1e-3)));
    for (const c of k.copies.slice(0, 40)) for (const a of all) {
      const q = carry(c, a);
      expect(Math.min(...all.map((b) => length(sub(b, q))))).toBeLessThan(1e-6);
    }
  });
});

import { describe, expect, it } from 'vitest';
import { jones } from '@/lib/knots/bracket';
import { alexanderPolynomial } from '@/lib/knots/alexander';
import { isPlanar, writhe } from '@/lib/knots/diagram';
import { equals } from '@/lib/knots/poly';
import { findKnot } from '@/lib/knots/table';
import { perkoPath, perkoWrithes } from '@/lib/knots/perko';
import { signature } from '@/lib/knots/signature';

describe('a Perko-type pair', () => {
  it('reaches a second 10-crossing diagram of 10_161 with a different writhe, by moves alone', () => {
    const path = perkoPath();
    const first = path[0].diagram, last = path[path.length - 1].diagram;
    expect(first.x.length).toBe(10);
    expect(last.x.length).toBe(10);
    expect(perkoWrithes(path)).toEqual([10, 8]);
    expect(Math.max(...path.map((s) => s.diagram.x.length))).toBeGreaterThan(10);
    for (const s of path) expect(isPlanar(s.diagram)).toBe(true);
    // Moves cannot change the knot; the invariants agree as a check on the moves themselves.
    const k = findKnot('10_161')!;
    expect(equals(jones(last), k.jones)).toBe(true);
    expect(alexanderPolynomial(last)).toEqual(k.alexander);
    expect(signature(last)).toBe(k.signature);
    expect(writhe(first)).not.toBe(writhe(last));
  });
});

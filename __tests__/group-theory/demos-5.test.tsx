import { describe, expect, it } from 'vitest';
import { LargerGroupsShowcase, nested } from '@/components/GroupTheory/Remarkable/LargerGroupsShowcase';
import { Order8Gallery } from '@/components/GroupTheory/Remarkable/Order8Gallery';
import { QuaternionTable } from '@/components/GroupTheory/Remarkable/QuaternionTable';
import { LINKS, carry, dot, endsAt, relax, straight, twist, times as qtimes, type Quat } from '@/lib/group-theory/belt';
import { group, groupsOfOrder } from '@/lib/group-theory/catalogue';
import { times } from '@/lib/group-theory/finite';
import { QUESTIONS, piles } from '@/lib/group-theory/tests-of-kind';
import { testDemos } from '../quantum-mechanics/demoHarness';

testDemos('Group theory demos: remarkable tables', { QuaternionTable, Order8Gallery, LargerGroupsShowcase });

describe('the box on ribbons', () => {
  it('half-turns about axes on the box multiply like the quaternion group, read from left to right', () => {
    const Q = group('Q_8');
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
      const path = twist(twist(straight(), a, Math.PI), b, Math.PI);
      expect(endsAt(path)).toBe(times(Q, 2 + 2 * a, 2 + 2 * b));
    }
    expect(Q.names[times(Q, 2, 4)]).toBe('k');
    expect(Q.names[times(Q, 4, 2)]).toBe('−k');
  });
  it('two full turns come undone and one does not', () => {
    const two = twist(straight(), 1, 4 * Math.PI);
    const box = two[LINKS];
    expect(relax(two, 9000)).toBeLessThan(0.004);
    expect(two[LINKS]).toEqual(box);
    expect(Math.min(...two.map((q) => q[0]))).toBeGreaterThan(0.99);
    const one = twist(straight(), 1, 2 * Math.PI);
    relax(one, 9000);
    // The middle of the ribbon is still half a turn round, and the box still at −1.
    expect(endsAt(one)).toBe(1);
    expect(Math.abs(one[LINKS / 2][0])).toBeLessThan(0.05);
  });
  it('turns vectors the way the product says', () => {
    const [p, q]: Quat[] = [[Math.SQRT1_2, Math.SQRT1_2, 0, 0], [0.5, 0.5, 0.5, 0.5]];
    const v = [0.3, -0.2, 0.9] as const;
    carry(qtimes(p, q), v).forEach((x, i) => expect(x).toBeCloseTo(carry(p, carry(q, v))[i], 12));
    expect(dot(p, p)).toBeCloseTo(1);
  });
});
describe('telling groups apart', () => {
  it('the orders of the elements settle order eight, but not order sixteen', () => {
    expect(piles(groupsOfOrder(8), [])).toHaveLength(1);
    expect(piles(groupsOfOrder(8), ['orders'])).toHaveLength(5);
    expect(piles(groupsOfOrder(8), ['classes', 'centre', 'squares']).map((p) => p.members.length).sort()).toEqual([1, 1, 1, 2]);
    expect(piles(groupsOfOrder(16), ['orders']).length).toBeLessThan(14);
    expect(piles(groupsOfOrder(16), QUESTIONS.map((q) => q.id)).length).toBeGreaterThan(9);
  });
  it('lists every element once when nesting cosets', () => {
    for (const n of ['Q_8', 'S_4', 'A_5', 'S_5', 'PSL(2, 7)']) expect(new Set(nested(group(n))).size).toBe(group(n).n);
  });
});

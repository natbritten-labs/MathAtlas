import { describe, expect, it } from 'vitest';
import { connectedSum, mirror, switchCrossings } from '@/lib/knots/diagram';
import { signature } from '@/lib/knots/signature';
import { diagramOf, findKnot, knotsTo10 } from '@/lib/knots/table';
import { bestLowerBound, choose, descendingChanges, fewestChanges, formatU, isUnknotDiagram, uHigh, uLow } from '@/lib/knots/unknotting';

const knot = (name: string) => diagramOf(findKnot(name)!);

describe('unknotting on a diagram', () => {
  it('descending changes unknot every table knot to 10 crossings, using at most half the crossings', () => {
    for (const k of knotsTo10()) {
      const d = diagramOf(k);
      const s = descendingChanges(d);
      expect(s.length).toBeLessThanOrEqual(Math.floor(d.x.length / 2));
      expect(isUnknotDiagram(switchCrossings(d, s))).toBe(true);
    }
  });

  it('the exhaustive search agrees with KnotInfo except for 10_8, whose standard diagram needs 3', () => {
    const odd: string[] = [];
    for (const k of knotsTo10()) {
      const r = fewestChanges(diagramOf(k));
      expect(r.capped).toBe(false);
      expect(r.changes).not.toBeNull();
      const n = r.changes!.length;
      expect(n).toBeGreaterThanOrEqual(uLow(k.unknotting));
      expect(Math.abs(k.signature) / 2).toBeLessThanOrEqual(n);
      if (n !== uHigh(k.unknotting)) odd.push(`${k.name}:${n}`);
    }
    expect(odd).toEqual(['10_8:3']);
  });

  it('the live signature bound never exceeds the table value', () => {
    for (const k of knotsTo10()) expect(Math.abs(signature(diagramOf(k))) / 2).toBeLessThanOrEqual(uLow(k.unknotting));
  });

  it('7_1 # 7_1 and 7_1 # mirror 7_1: signature 12 versus 0, and both standard diagrams need 6 changes', () => {
    const a = knot('7_1');
    const same = connectedSum(a, a);
    const opp = connectedSum(a, mirror(a));
    expect(Math.abs(signature(same))).toBe(12);
    expect(signature(opp)).toBe(0);
    const r = fewestChanges(opp, { budget: 1e6 });
    expect(r.changes?.length).toBe(6);
    expect(r.ruledOutBelow).toBe(6);
  });

  it('respects the budget and the size cap', () => {
    const r = fewestChanges(knot('7_1'), { budget: 5 });
    expect(r.capped).toBe(true);
    expect(r.changes).toBeNull();
    expect(r.tried).toBe(5);
    const s = fewestChanges(knot('7_1'), { maxSize: 2 });
    expect(s.changes).toBeNull();
    expect(s.ruledOutBelow).toBe(3);
    expect(fewestChanges(diagramOf(findKnot('0_1')!)).changes).toEqual([]);
  });

  it('helpers', () => {
    expect(choose(14, 5)).toBe(2002);
    expect(choose(3, 5)).toBe(0);
    expect(formatU([2, 3])).toBe('2–3');
    expect(formatU(3)).toBe('3');
    expect(bestLowerBound({ signature: 1, tau: 2, rasmussen: 1 }, { signature: true, tau: false, rasmussen: true })).toBe(1);
    expect(() => isUnknotDiagram(connectedSum(connectedSum(knot('10_1'), knot('10_2')), connectedSum(knot('10_3'), knot('3_1'))))).toThrow();
  });
});

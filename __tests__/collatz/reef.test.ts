import { describe, expect, it } from 'vitest';
import { flightOf, orbit, totalStoppingTime } from '@/lib/collatz/core';
import { follow, growReef, nearReef, shapeGuest, shapeReef, sharing, sharingOfAll, wayDown, type Plot } from '@/lib/collatz/reef';
import { formatDate, STATUS_CARDS } from '@/lib/collatz/status';
import { predecessors } from '@/lib/collatz/tree';
import { CHECKED, MOST, OPENINGS, PLOTS } from '@/components/CollatzConjecture/Room/words';

const reef = growReef(5000);
const counts = sharing(reef);
const plots: Plot[] = Object.values(PLOTS);

/** The rule again, written differently and in big integers */
const next = (v: bigint) => (v.toString(2).endsWith('0') ? v / BigInt(2) : v + v + v + BigInt(1));
const slowPath = (n: number) => {
  const out = [n];
  for (let v = BigInt(n); v !== BigInt(1); ) { v = next(v); out.push(Number(v)); }
  return out;
};

describe('the numbers in the coral', () => {
  it('has known step counts and highest values', () => {
    for (const [n, steps, peak] of [[7, 16, 52], [27, 111, 9232], [97, 118, 9232], [703, 170, 250504], [871, 178, 190996], [2919, 216, 250504], [3711, 237, 481624], [4096, 12, 4096]]) {
      const way = wayDown(reef, reef.index.get(n)!).map((i) => reef.values[i]);
      expect(way.length - 1).toBe(steps);
      expect(Math.max(...way)).toBe(peak);
      expect(reef.steps[reef.index.get(n)!]).toBe(steps);
      expect(flightOf(n)).toEqual({ steps, peak });
    }
  });

  it('joins every number to the next one by the rule, and leads each down to 1', () => {
    for (let i = 1; i < reef.values.length; i++) {
      const [v, m] = [reef.values[i], reef.values[reef.parent[i]]];
      expect(Number(next(BigInt(v)))).toBe(m);
      expect(predecessors(m)).toContain(v);
      expect(reef.parent[i]).toBeLessThan(i);
    }
    for (let n = 1; n <= 5000; n += 7) expect(wayDown(reef, reef.index.get(n)!).map((i) => reef.values[i])).toEqual(slowPath(n));
  });

  it('holds exactly the numbers the paths meet, each once', () => {
    const met = new Set<number>();
    for (let n = 1; n <= 5000; n++) for (const v of slowPath(n)) met.add(v);
    expect(reef.values.length).toBe(met.size);
    expect(new Set(reef.values)).toEqual(met);
  });

  it.each([100, 1000, 5000])('counts the paths of 1 to %i through each stem', (upTo) => {
    const slow = new Map<number, number>();
    for (let n = 1; n <= upTo; n++) for (const v of slowPath(n)) slow.set(v, (slow.get(v) ?? 0) + 1);
    const fast = sharing(reef, upTo);
    for (let i = 0; i < fast.length; i++) expect(fast[i]).toBe(slow.get(reef.values[i]) ?? 0);
    expect(fast[0]).toBe(upTo);
  });

  it('can also hold every number within so many steps of 1', () => {
    // OEIS A005186 counts the numbers at each number of steps: 1, 1, 1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 10
    const near = nearReef(12);
    expect(near.values.length).toBe(1 + 1 + 1 + 1 + 1 + 2 + 2 + 4 + 4 + 6 + 6 + 8 + 10);
    near.values.forEach((v, i) => {
      expect(totalStoppingTime(BigInt(v))).toBe(near.steps[i]);
      if (i) expect(near.values[near.parent[i]]).toBe(Number(next(BigInt(v))));
    });
    const slow = new Map<number, number>();
    for (const n of near.values) for (const v of slowPath(n)) slow.set(v, (slow.get(v) ?? 0) + 1);
    sharingOfAll(near).forEach((c, i) => expect(c).toBe(slow.get(near.values[i])));
  });

  it('meets 7 and 27 at 40, and not before', () => {
    const seven = new Set(slowPath(7));
    expect(slowPath(27).find((v) => seven.has(v))).toBe(40);
  });

  it('refuses a reef it cannot vouch for', () => {
    expect(() => growReef(0)).toThrow(RangeError);
    expect(() => growReef(1e6)).toThrow(RangeError);
  });
});

describe('the shape of the coral', () => {
  it.each(plots)('bends left at every halving and right at every tripling, plan %#', (plot) => {
    const { at, heading } = shapeReef(reef, counts, plot);
    for (let i = 1; i < heading.length; i++) {
      const turn = heading[i] - heading[reef.parent[i]];
      expect(Math.sign(turn)).toBe(reef.values[i] % 2 === 0 ? 1 : -1);
    }
    expect(at.every(Number.isFinite)).toBe(true);
    // The same seen in the drawn points: the cross product of two steps running on from each other
    const p = (i: number) => [at[3 * i], at[3 * i + 1]];
    for (let i = 1; i < heading.length; i++) {
      const b = reef.parent[i];
      const a = reef.parent[b];
      if (a === undefined || a < 0 || Math.abs(heading[i] - heading[b]) > 3) continue;
      const [[ax, ay], [bx, by], [cx, cy]] = [p(a), p(b), p(i)];
      const cross = (bx - ax) * (cy - by) - (by - ay) * (cx - bx);
      if (Math.abs(cross) > 1e-6) expect(Math.sign(cross)).toBe(reef.values[i] % 2 === 0 ? 1 : -1);
    }
  });
});

describe('a visitor’s number', () => {
  const form = shapeReef(reef, counts, plots[0]);
  it('joins the reef by the rule', () => {
    for (const n of [6171, 77671, 837799, 999_999_999_999]) {
      const g = follow(reef, BigInt(n));
      expect(g.steps).toBe(totalStoppingTime(BigInt(n)));
      expect(g.halvings + g.triplings).toBe(g.steps);
      expect(g.peak).toBe(orbit(BigInt(n)).peak);
      expect(g.own.length + reef.steps[g.joins]).toBe(g.steps);
      expect(Number(next(g.own[g.own.length - 1]))).toBe(reef.values[g.joins]);
      expect(shapeGuest(form, g, plots[0]).every(Number.isFinite)).toBe(true);
    }
    expect(follow(reef, BigInt(837799)).steps).toBe(524);
  });

  it('stays exact beyond 2⁵³', () => {
    // 319,804,831 climbs to 1,414,236,446,719,942,480 (OEIS A006884 and A006885), far past 2⁵³
    expect(follow(reef, BigInt(319804831)).peak).toBe(BigInt('1414236446719942480'));
  });

  it('gives a number of the reef no shoot of its own', () => {
    expect(follow(reef, BigInt(27)).own).toEqual([]);
  });
});

describe('the words', () => {
  it('quote the module’s own figures', () => {
    const card = STATUS_CARDS.find((c) => c.id === 'verification')!;
    expect(CHECKED).toContain(formatDate(card.date).replace(/^\d+ /, ''));
    expect(CHECKED).toContain('2⁷¹');
    expect(card.summary).toContain('2.36 × 10²¹');
    expect(CHECKED).toContain('2.36 × 10²¹');
    expect((2 ** 71).toExponential(2)).toBe('2.36e+21');
    expect(STATUS_CARDS.find((c) => c.id === 'conjecture')!.status).toBe('open');
  });
  it('name the size of the coral that is drawn', () => {
    expect(OPENINGS.large.some(([, line]) => line.includes(MOST.large.toLocaleString('en')))).toBe(true);
    expect(OPENINGS.small.some(([, line]) => line.includes(MOST.small.toLocaleString('en')))).toBe(true);
  });
});

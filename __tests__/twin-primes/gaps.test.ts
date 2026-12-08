import { describe, expect, it } from 'vitest';
import { GRANVILLE_CONSTANT, cramerModel, createGapScan, currentChampions, gapMeasures, lnDecimal, mulberry32, runGapScanFor, scanGaps, sixReignStart } from '@/lib/twin-primes/gaps';
import { MAXIMAL_GAPS } from '@/lib/twin-primes/maximal-gaps';
import { TWIN_COUNTS } from '@/lib/twin-primes/twin-counts';

describe('jumping champions', () => {
  it('matches the published table for small x (MathWorld, after Odlyzko, Rubinstein and Wolf)', () => {
    const s = scanGaps(1000);
    const at = (x: number) => {
      let cur: number[] = [];
      for (const h of s.history) if (h.x <= x) cur = h.champions;
      return cur;
    };
    expect(at(3)).toEqual([1]);
    expect(at(5)).toEqual([1, 2]);
    expect(at(100)).toEqual([2]);
    expect(at(101)).toEqual([2, 4]);
    expect(at(131)).toEqual([4]);
    expect(at(179)).toEqual([2, 4, 6]);
    expect(at(389)).toEqual([6]);
    expect(at(379)).toEqual([2, 6]);
  });

  it('finds that 6 reigns alone from 947 on, up to 10^7', () => {
    const s = createGapScan(1e7);
    while (runGapScanFor(s, 3));
    expect(sixReignStart(s)).toBe(947);
    expect(currentChampions(s)).toEqual([6]);
    expect(s.counts[2]).toBe(58_980);
  });
});

describe('maximal gaps against Cramér', () => {
  it('reads logs of big decimal strings', () => {
    expect(lnDecimal('1000')).toBeCloseTo(Math.log(1000), 12);
    expect(lnDecimal('18446744073709551616')).toBeCloseTo(64 * Math.LN2, 9);
  });

  it('gives the record Cramér–Shanks–Granville ratio 0.9206 at the gap of 1132', () => {
    const row = MAXIMAL_GAPS.find((r) => r.gap === 1132)!;
    expect(row.p).toBe('1693182318746371');
    expect(gapMeasures(row.p, row.gap).csg).toBeCloseTo(0.9206386, 6);
    // Beyond p = 7 no row comes close to 1, let alone Granville's 1.1229.
    const later = MAXIMAL_GAPS.filter((r) => BigInt(r.p) > BigInt(7)).map((r) => gapMeasures(r.p, r.gap).csg);
    expect(Math.max(...later)).toBeCloseTo(0.9206386, 6);
    expect(GRANVILLE_CONSTANT).toBeCloseTo(1.1229, 4);
  });
});

describe('Cramér’s random model', () => {
  it('is reproducible and gets small gaps wrong', () => {
    const a = cramerModel(1e6, 7);
    const b = cramerModel(1e6, 7);
    expect(a).toEqual(b);
    expect(mulberry32(1)()).not.toBe(mulberry32(2)());
    // Roughly the right number of "primes" (π(10⁶) = 78,498), but odd gaps galore.
    expect(Math.abs(a.count / 78_498 - 1)).toBeLessThan(0.05);
    expect(a.oddGaps).toBeGreaterThan(10_000);
    // Too few twins: about x/(log x)², not 2C₂ times that.
    expect(a.twins / TWIN_COUNTS[5].count).toBeLessThan(0.9);
    const odd = cramerModel(1e6, 7, true);
    expect(odd.oddGaps).toBe(0);
    expect(odd.twins / TWIN_COUNTS[5].count).toBeGreaterThan(1.2);
    expect(cramerModel(-4, 1).N).toBe(10);
  });
});

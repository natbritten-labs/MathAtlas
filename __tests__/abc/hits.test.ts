import { describe, expect, it } from 'vitest';
import { HIT_COUNTS, QUALITY_THRESHOLDS } from '@/lib/abc/hit-counts';
import { buildRadTables, candidatesFor, countHits, createHitSearch, findHits, MAX_SEARCH_N, runHitSearchFor } from '@/lib/abc/hits';
import { gcdNumber } from '@/lib/abc/bigint';
import { radicalSieve } from '@/lib/abc/radical';

/** Brute force: every coprime a < b with a + b = c ≤ N and rad(abc) < c. */
function bruteHits(N: number) {
  const r = radicalSieve(N);
  const out: string[] = [];
  for (let c = 3; c <= N; c++)
    for (let a = 1; 2 * a < c; a++) {
      const b = c - a;
      if (gcdNumber(a, b) === 1 && r[a] * r[b] * r[c] < c) out.push(`${a}+${b}=${c}`);
    }
  return out;
}

describe('the hit search', () => {
  it('finds exactly the hits a brute-force search finds', () => {
    const fast = findHits(3000).map((h) => `${h.a}+${h.b}=${h.c}`);
    expect(fast.sort()).toEqual(bruteHits(3000).sort());
  });

  it('starts with 1 + 8 = 9 and 5 + 27 = 32', () => {
    const hits = findHits(100);
    expect(hits[0]).toMatchObject({ a: 1, b: 8, c: 9, rad: 6 });
    expect(hits.some((h) => h.a === 5 && h.b === 27 && h.c === 32)).toBe(true);
  });

  it('recomputes the published counts of hits below 10^2, 10^3, 10^4 and 10^5', () => {
    const hits = findHits(100_000);
    for (const row of HIT_COUNTS.filter((r) => r.exponent <= 5)) {
      const bound = 10 ** row.exponent;
      const mine = QUALITY_THRESHOLDS.map((q) => countHits(hits, bound, q));
      expect(mine, `c < 10^${row.exponent}`).toEqual([...row.counts]);
    }
  });

  it('finds the best triple below 10^5 and its quality', () => {
    const best = findHits(100_000).reduce((m, h) => (h.quality > m.quality ? h : m));
    expect(best).toMatchObject({ a: 1, b: 4374, c: 4375 }); // 1 + 2·3^7 = 5^4·7, de Weger
    expect(best.quality).toBeCloseTo(1.5679, 4);
  });

  it('counts triples with rad(abc) < c^λ for λ ≠ 1', () => {
    const strict = findHits(20_000, 0.8);
    const all = findHits(20_000, 1);
    expect(strict.length).toBeLessThan(all.length);
    for (const h of strict) expect(h.rad).toBeLessThan(Math.pow(h.c, 0.8));
  });

  it('runs in slices and arrives at the same answer', () => {
    let t = 0;
    const s = createHitSearch(30_000);
    while (runHitSearchFor(s, 1, 30_000, () => (t += 0.4))) {
      /* keep going */
    }
    expect(s.hits.length).toBe(findHits(30_000).length);
  });

  it('stays finite at the extremes', () => {
    expect(findHits(0)).toEqual([]);
    expect(findHits(Number.NaN)).toEqual([]);
    expect(buildRadTables(10 ** 9).N).toBe(MAX_SEARCH_N);
  });

  it('explains how few candidates it tries', () => {
    const tables = buildRadTables(5000);
    const info = candidatesFor(4375, tables);
    expect(info.hits.some((h) => h.a === 1 && h.b === 4374)).toBe(true);
    expect(info.tried.length).toBeLessThan(info.bruteForce / 10);
  });
});

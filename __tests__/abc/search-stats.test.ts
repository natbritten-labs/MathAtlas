import { describe, expect, it } from 'vitest';
import { bruteForcePairs, discoveriesByYear, liveCountRows, triplesByFinder } from '@/lib/abc/search-stats';
import { advanceHitSearch, buildRadTables, candidatesFor, createHitSearch, findHits } from '@/lib/abc/hits';
import { RECORD_TRIPLES } from '@/lib/abc/records';

describe('search statistics', () => {
  it('reproduces the published rows below 10^6 from a live search', () => {
    const rows = liveCountRows(findHits(1_000_000), 1_000_000);
    expect(rows.map((r) => r.exponent)).toEqual([1, 2, 3, 4, 5, 6]);
    for (const r of rows) if (r.published) expect(r.counts).toEqual([...r.published]);
    expect(rows[0].counts[0]).toBe(1); // only 1 + 8 = 9 below 10
  });

  it('only reports bounds the search has covered', () => {
    expect(liveCountRows(findHits(5000), 5000).map((r) => r.exponent)).toEqual([1, 2, 3]);
  });

  it('counts brute-force pairs', () => {
    expect(bruteForcePairs(5)).toBe(1 + 1 + 2);
    expect(bruteForcePairs(Number.NaN)).toBe(0);
  });

  it('counts discoveries by year and finder', () => {
    const years = discoveriesByYear();
    const dated = RECORD_TRIPLES.filter((r) => r.date).length;
    expect(years.reduce((s, y) => s + y.count, 0)).toBe(dated);
    expect(years.find((y) => y.year === 1993)!.byFinder.AN).toBeGreaterThan(50);
    expect(triplesByFinder()[0][0]).toBe('AN');
  });
});

describe('the per-c view in How the Search Works', () => {
  it('tries exactly the pairs the whole search checks, and finds the same hits', () => {
    const N = 20_000;
    const t = buildRadTables(N);
    let tried = 0;
    let hits = 0;
    for (let c = 3; c <= N; c++) {
      const info = candidatesFor(c, t);
      tried += info.tried.length;
      hits += info.hits.length;
    }
    const s = createHitSearch(N, 1, t);
    advanceHitSearch(s, N);
    expect(tried).toBe(s.checked);
    expect(hits).toBe(s.hits.length);
    expect(tried).toBeLessThan(bruteForcePairs(N) / 100);
  });
});

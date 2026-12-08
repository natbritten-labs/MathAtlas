import { describe, expect, it } from 'vitest';
import { gcd, ln } from '@/lib/abc/bigint';
import { factor, isProbablePrime } from '@/lib/abc/factor';
import { finderNames, RECORD_TRIPLES, recordFactors } from '@/lib/abc/records';
import { radFromFactors } from '@/lib/abc/radical';

describe('the bundled table of good abc triples', () => {
  it('has all 241 triples of quality above 1.4, in rank order', () => {
    expect(RECORD_TRIPLES).toHaveLength(241);
    RECORD_TRIPLES.forEach((r, i) => expect(r.rank).toBe(i + 1));
  });

  it('checks every row: a + b = c, coprime, factorisations prime, radical and quality recomputed', () => {
    for (const r of RECORD_TRIPLES) {
      expect(r.a + r.b, `#${r.rank}`).toBe(r.c);
      expect(gcd(r.a, r.b), `#${r.rank}`).toBe(BigInt(1));
      const { fa, fb, fc } = recordFactors(r);
      for (const { p } of [...fa, ...fb, ...fc]) expect(isProbablePrime(p), `#${r.rank}: ${p}`).toBe(true);
      // Factor afresh rather than trusting the printed factorisations.
      const radical = [r.a, r.b, r.c].reduce((acc, n) => {
        const f = factor(n);
        expect(f.complete, `#${r.rank}`).toBe(true);
        return acc * radFromFactors(f.factors);
      }, BigInt(1));
      expect(radical, `#${r.rank}`).toBe(r.rad);
      const q = ln(r.c) / ln(radical);
      expect(Math.abs(q - r.publishedQuality), `#${r.rank}`).toBeLessThan(5.1e-5);
      expect(r.quality).toBeCloseTo(q, 12);
      expect(r.rad < r.c).toBe(true);
    }
  });

  it('is sorted by quality, with Reyssat’s triple first', () => {
    for (let i = 1; i < RECORD_TRIPLES.length; i++) expect(RECORD_TRIPLES[i].quality).toBeLessThanOrEqual(RECORD_TRIPLES[i - 1].quality + 1e-9);
    const top = RECORD_TRIPLES[0];
    expect([top.a, top.b, top.c]).toEqual([BigInt(2), BigInt(6436341), BigInt(6436343)]);
    expect(top.rad).toBe(BigInt(15042));
    expect(top.quality).toBeCloseTo(1.629912, 5);
    expect(finderNames(top.finders)).toBe('Eric Reyssat');
    expect(finderNames('JB JB AN')).toBe('Jerzy Browkin and Juliusz Brzeziński; Abderrahmane Nitaj');
  });

  it('includes triples with c beyond 10^25', () => {
    expect(RECORD_TRIPLES.some((r) => r.c > BigInt(10) ** BigInt(25))).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import { analyseFrey, countPointsModP, freyModel, freyReductionTable } from '@/lib/abc/frey';
import { invariants, type Weierstrass } from '@/lib/abc/tate';
import { RECORD_TRIPLES } from '@/lib/abc/records';
import { findHits } from '@/lib/abc/hits';
import { primesUpTo } from '@/lib/abc/factor';

const n = (x: number) => BigInt(x);

describe('the Frey curve', () => {
  it('has discriminant 16(abc)²', () => {
    for (const [a, b] of [[1, 8], [5, 27], [2, 6436341]]) {
      const c = a + b;
      expect(invariants(freyModel(n(a), n(b))).disc).toBe(n(16) * (n(a) * n(b) * n(c)) ** n(2));
    }
  });

  it('is semistable with conductor rad(abc) when a ≡ −1 mod 4 and 32 | b (Frey and Serre)', () => {
    const f = analyseFrey(n(31), n(32));
    expect(f.conductor).toBe(n(1302));
    expect(f.local.every((L) => L.f <= 1)).toBe(true);
    expect(f.minimalDiscriminant).toBe((n(31) * n(32) * n(63)) ** n(2) / n(256));
    const g = analyseFrey(n(3), n(16 * 5)); // 3 + 80 = 83, 16 ∥ b: good at 2
    expect(g.conductor).toBe(n(3 * 5 * 83));
  });

  it('has conductor rad(abc) times a power of 2 for every hit below 3000', () => {
    for (const h of findHits(3000)) {
      const f = analyseFrey(n(h.a), n(h.b));
      const odd = (x: bigint) => {
        while (x % n(2) === n(0)) x /= n(2);
        return x;
      };
      expect(odd(f.conductor)).toBe(odd(f.rad));
      expect(f.szpiro).toBeGreaterThan(0);
      expect(Number.isFinite(f.szpiro)).toBe(true);
    }
  });

  it('computes Szpiro ratios for the record triples, between 2q and 6q roughly', () => {
    for (const r of RECORD_TRIPLES.slice(0, 20)) {
      const f = analyseFrey(r.a, r.b);
      expect(f.complete).toBe(true);
      expect(f.szpiro).toBeGreaterThan(1.5 * f.quality);
      expect(f.szpiro).toBeLessThan(6.5 * f.quality);
    }
  });
});

describe('counting points mod p', () => {
  it('reproduces a_p for 11a1', () => {
    const E = [0, -1, 1, -10, -20].map(n) as unknown as Weierstrass;
    const ap = (p: number) => p + 1 - countPointsModP(E, p);
    expect([ap(2), ap(3), ap(5), ap(7), ap(13)]).toEqual([-2, -1, 1, -2, 4]);
  });

  it('marks exactly the odd primes of abc as bad, and stays inside Hasse’s bound at good primes', () => {
    const rows = freyReductionTable(n(2), n(6436341), primesUpTo(200));
    expect(rows.filter((r) => r.bad).map((r) => r.p)).toEqual([3, 23, 109]);
    for (const r of rows) if (!r.bad) expect(Math.abs(r.ap)).toBeLessThanOrEqual(2 * Math.sqrt(r.p));
    // The Frey curve has full 2-torsion, so 4 divides the number of points at a good odd prime.
    for (const r of rows) if (!r.bad) expect(r.points % 4).toBe(0);
  });
});

describe('the Frey demo inputs', () => {
  it('parses typed numbers and rejects bad ones', async () => {
    const { parsePositive } = await import('@/components/AbcConjecture/Frey/shared');
    expect(parsePositive('6 436 341')).toBe(BigInt(6436341));
    expect(parsePositive('0')).toBeNull();
    expect(parsePositive('-5')).toBeNull();
    expect(parsePositive('1'.repeat(19), 18)).toBeNull();
    expect(parsePositive('abc')).toBeNull();
  });

  it('analyses the largest typed inputs quickly', () => {
    const t = performance.now();
    const f = analyseFrey(BigInt('999999999999999989'), BigInt('999999999999999998'));
    expect(f.complete).toBe(true);
    expect(performance.now() - t).toBeLessThan(3000);
  });
});

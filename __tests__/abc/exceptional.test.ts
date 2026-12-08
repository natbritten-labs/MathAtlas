import { describe, expect, it } from 'vitest';
import {
  bestExponent,
  countExceptional,
  EXPONENT_BOUNDS,
  LAMBDA_MAX,
  localExponent,
  radicalExponent,
  sampleTriples,
  seededRandom,
  totalTriples,
} from '@/lib/abc/exceptional';
import { findHits } from '@/lib/abc/hits';
import { HIT_COUNTS } from '@/lib/abc/hit-counts';

describe('counting exceptional triples', () => {
  const wide = findHits(100_000, LAMBDA_MAX);

  it('reduces to the hit count at λ = 1', () => {
    // c < 10^5 in the table, c ≤ X here.
    expect(countExceptional(wide, 99_999, 1)).toBe(HIT_COUNTS.find((r) => r.exponent === 5)!.counts[0]);
  });

  it('agrees with a direct search at every λ', () => {
    for (const lambda of [0.8, 0.9, 0.95, 1.05, 1.1]) {
      expect(countExceptional(wide, 100_000, lambda), `λ = ${lambda}`).toBe(findHits(100_000, lambda).length);
    }
  });

  it('is monotone in λ and X', () => {
    let prev = -1;
    for (let l = 0.7; l <= LAMBDA_MAX; l += 0.05) {
      const n = countExceptional(wide, 100_000, l);
      expect(n).toBeGreaterThanOrEqual(prev);
      prev = n;
    }
    expect(countExceptional(wide, 1000, 1)).toBeLessThan(countExceptional(wide, 100_000, 1));
  });

  it('reads a growth exponent from the data, or none', () => {
    const e = localExponent(wide, 100_000, 1)!;
    expect(e).toBeGreaterThan(0.3);
    expect(e).toBeLessThan(0.66);
    expect(localExponent(wide, 100_000, 0.5)).toBeNull();
  });

  it('gives exponents as 1/quality', () => {
    expect(radicalExponent({ c: 9, rad: 6 })).toBeCloseTo(Math.log(6) / Math.log(9), 12);
  });
});

describe('the proved exponents', () => {
  it('match the papers', () => {
    const at = (id: string, l: number) => EXPONENT_BOUNDS.find((b) => b.id === id)!.exponent(l);
    expect(at('debruijn', 1)).toBeCloseTo(2 / 3, 12);
    expect(at('blt', 0.99)).toBe(0.66);
    expect(at('blt', 1)).toBeNull();
    expect(at('bernert', 1)).toBeCloseTo(0.65, 12);
    expect(at('li', 0.99)).toBeCloseTo(0.658824, 6);
    expect(at('merged', 0.95)).toBe(0.6);
    expect(at('merged', 1.5)).toBeCloseTo((23 * 1.5 + 3) / 40, 12);
  });

  it('picks the best bound at each λ', () => {
    expect(bestExponent(0.95)).toEqual({ exponent: 0.6, id: 'merged' });
    // Below 9/10 the classical bound is already better than 0.6.
    expect(bestExponent(0.8)!.id).toBe('debruijn');
    expect(bestExponent(1)!.exponent).toBeCloseTo(0.65, 12);
    expect(bestExponent(0)).toBeNull();
    expect(bestExponent(Number.NaN)).toBeNull();
  });
});

describe('random triples', () => {
  it('is repeatable and coprime', () => {
    const s = sampleTriples(1e6, 200, 7);
    expect(s).toEqual(sampleTriples(1e6, 200, 7));
    expect(s).toHaveLength(200);
    for (const t of s) {
      expect(t.a + t.b).toBe(t.c);
      expect(t.c).toBeLessThanOrEqual(1e6);
      expect(Number.isFinite(t.exponent)).toBe(true);
    }
    // A typical triple has rad(abc) close to abc, about c^2.5 or more.
    const median = s.map((t) => t.exponent).sort((x, y) => x - y)[100];
    expect(median).toBeGreaterThan(2);
  });

  it('copes with silly inputs', () => {
    expect(sampleTriples(Number.NaN, 5)).toHaveLength(5);
    expect(sampleTriples(1e6, -3)).toEqual([]);
    const r = seededRandom(1);
    for (let i = 0; i < 1000; i++) {
      const x = r();
      expect(x >= 0 && x < 1).toBe(true);
    }
  });

  it('counts all coprime triples exactly', () => {
    // φ(c)/2 for c = 3, …, 10: 1 + 1 + 2 + 1 + 3 + 2 + 3 + 2.
    expect(totalTriples(10)).toBe(15);
    expect(totalTriples(1000)).toBeCloseTo((3 / (2 * Math.PI ** 2)) * 1000 ** 2, -4);
    expect(totalTriples(Number.NaN)).toBe(0);
  });
});

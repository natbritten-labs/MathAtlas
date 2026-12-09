import { describe, expect, it } from 'vitest';
import { ZERO } from '@/lib/skolem/bigint';
import { makeRecurrence, terms } from '@/lib/skolem/recurrence';
import { analysePair, bakerHorizon, horizonSides, isCandidate, lastCandidate, nearMisses } from '@/lib/skolem/baker';
import { exampleById } from '@/lib/skolem/data';
import { classify } from '@/lib/skolem/classify';

const rec = (id: string) => {
  const e = exampleById(id);
  return makeRecurrence(e.coeffs, e.init);
};

describe('a dominant conjugate pair', () => {
  it('reads off Berstel’s roots and coefficients', () => {
    const pa = analysePair(rec('berstel'))!;
    // x³ − 2x² + 4x − 4: a real root ≈ 1.2956 and a pair of modulus √(4/1.2956) ≈ 1.7571.
    expect(pa.modulus).toBeCloseTo(1.757094, 5);
    expect(pa.modulus ** 2 * 1.295598).toBeCloseTo(4, 4);
    expect(pa.rho).toBeCloseTo(1.295598 / 1.757094, 5);
    expect(pa.restDegree).toBe(0);
    expect(analysePair(rec('fibonacci'))).toBeNull();
    expect(analysePair(rec('order-five-wall'))).toBeNull();
  });

  it('every zero is a candidate, and every non-candidate is a nonzero term', () => {
    for (const id of ['berstel', 'bavencoffe-4', 'bavencoffe-5']) {
      const r = rec(id);
      const pa = analysePair(r)!;
      const misses = nearMisses(pa, 400);
      const vals = terms(r, 400, 20000).values;
      const zeros = exampleById(id).zeros!;
      for (const n of zeros) expect(isCandidate(misses[n]), `${id} zero ${n}`).toBe(true);
      misses.forEach((m) => {
        if (!isCandidate(m)) expect(vals[m.n], `${id} at ${m.n}`).not.toBe(ZERO);
      });
      expect(lastCandidate(misses)).toBe(zeros[zeros.length - 1]);
    }
  });
});

describe('Baker’s horizon', () => {
  const pa = analysePair(rec('berstel'))!;

  it('is finite, grows with C, and past it the decay wins', () => {
    let prev = 0;
    for (const lc of [0, 2, 6, 10, 12, 15, 30]) {
      const h = bakerHorizon(pa, lc);
      expect(Number.isFinite(h)).toBe(true);
      expect(h).toBeGreaterThanOrEqual(prev);
      prev = h;
      const s = horizonSides(pa, lc, h + 1);
      expect(s.decay).toBeGreaterThan(s.baker);
    }
    // With C = 10¹², about 10¹⁴: astronomically far past Berstel’s last zero, 52, but finite.
    const h12 = bakerHorizon(pa, 12);
    expect(h12).toBeGreaterThan(1e13);
    expect(h12).toBeLessThan(1e15);
  });

  it('handles the extremes', () => {
    expect(bakerHorizon({ rho: 0, K: 1, restDegree: 0 }, 12)).toBe(Infinity);
    expect(bakerHorizon({ rho: 1, K: 1, restDegree: 0 }, 12)).toBe(Infinity);
    expect(bakerHorizon({ rho: 0.999999, K: 1e6, restDegree: 2 }, 300)).toBeGreaterThan(1e300);
  });
});

describe('a conjugate pair with no smaller roots', () => {
  it('claims no horizon, since an exact zero of the cosine can come late', () => {
    // u(n + 2) = u(n + 1) − 3u(n): roots (1 ± i√11)/2 and nothing else, with a zero at n = 3.
    const r = makeRecurrence([1, -3], [2, -3]);
    expect(terms(r, 4).values[3]).toBe(ZERO);
    const pa = analysePair(r)!;
    expect(pa.rho).toBe(0);
    expect(bakerHorizon(pa, 12)).toBe(Infinity);
    expect(classify(r).pair?.horizon).toBe(Infinity);
  });
});

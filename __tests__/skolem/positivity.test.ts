import { describe, expect, it } from 'vitest';
import {
  OW_COEFFS,
  OW_EXACT_LIMIT,
  OW_T,
  advanceOwScan,
  analysePositivity,
  firstNegative,
  minimalOf,
  newOwScan,
  owDelta,
  owRecurrence,
  owSignFloat,
  owStatistic,
  owTerms,
  skolemViaPositivity,
} from '@/lib/skolem/positivity';
import { findRecurrence } from '@/lib/skolem/closed-form';
import { makeRecurrence, nthTerm, terms } from '@/lib/skolem/recurrence';
import { exampleById } from '@/lib/skolem/data';

const rec = (id: string) => {
  const e = exampleById(id);
  return makeRecurrence(e.coeffs, e.init);
};

describe('the positivity checker', () => {
  it('proves positivity behind a dominant positive root, and the threshold holds far beyond', () => {
    for (const r of [rec('fibonacci'), rec('lucas'), rec('tribonacci'), makeRecurrence([4, -4], [1, 3]), makeRecurrence([3, -2], [1, 1])]) {
      const p = analysePositivity(r);
      expect(p.status).toBe('positive');
      expect(p.case).toBe('dominant-positive');
      expect(p.threshold).not.toBeNull();
      const vals = terms(r, 3000, 1e6).values;
      expect(vals.slice(p.threshold!).every((v) => v > BigInt(0))).toBe(true);
    }
  });

  it('finds a slow threshold when the two largest roots are close', () => {
    // Roots 11 and 10: u(n) = 11ⁿ − 9·10ⁿ goes positive only at n = 24.
    const r = makeRecurrence([21, -110], [-8, -79]);
    const p = analysePositivity(r);
    expect(p.status).toBe('not-positive');
    expect(p.firstNegative).toBe(0);
    const vals = terms(r, 200).values;
    const lastNeg = vals.map((v, i) => (v < BigInt(0) ? i : -1)).reduce((a, b) => Math.max(a, b), -1);
    expect(lastNeg).toBe(23);
    expect(p.threshold!).toBeGreaterThan(lastNeg);
  });

  it('gives exact witnesses when the dominant coefficient is negative', () => {
    // 2·2ⁿ − 3ⁿ: first negative at n = 2.
    expect(analysePositivity(makeRecurrence([5, -6], [1, 1])).firstNegative).toBe(2);
    // (1 − n/2)·2ⁿ: negative from n = 3.
    expect(analysePositivity(makeRecurrence([4, -4], [1, 1])).firstNegative).toBe(3);
  });

  it('applies Bell and Gerhold when no dominant root is positive', () => {
    const p = analysePositivity(rec('berstel'));
    expect(p.status).toBe('not-positive');
    expect(p.case).toBe('no-positive-dominant');
    expect(p.firstNegative).toBe(5);
    // A dominant negative root.
    expect(analysePositivity(makeRecurrence([-3], [1])).firstNegative).toBe(1);
  });

  it('refuses the tie between a positive root and complex roots of the same modulus', () => {
    const p = analysePositivity(owRecurrence(1, 0));
    expect(p.case).toBe('tie');
    expect(p.status).toBe('undecided');
  });

  it('splits degenerate sequences and handles roots at zero and the zero sequence', () => {
    const p = analysePositivity(rec('alternating'));
    expect(p.case).toBe('degenerate');
    expect(p.status).toBe('positive');
    expect(p.period).toBe(2);
    // 2ⁿ − (−2)ⁿ is 0, 4, 0, 16, … : non-negative but not strictly positive.
    const q = makeRecurrence([0, 4], [0, 4]);
    expect(analysePositivity(q).status).toBe('positive');
    expect(analysePositivity(q, { strict: true }).firstNegative).toBe(0);
    // (−2)ⁿ − 2ⁿ: negative at odd n.
    expect(analysePositivity(makeRecurrence([0, 4], [0, -4])).firstNegative).toBe(1);
    expect(analysePositivity(makeRecurrence([1, 1], [0, 0])).case).toBe('zero');
    // A root at 0: u = 5, then 2ⁿ⁻¹·3.
    const z = analysePositivity(makeRecurrence([2, 0], [5, 3]));
    expect(z.status).toBe('positive');
    expect(analysePositivity(makeRecurrence([2, 0], [5, -3])).firstNegative).toBe(1);
  });

  it('works on a lower-order sequence through its minimal recurrence', () => {
    // Coefficients of order 3 whose start picks out 2ⁿ only.
    const r = makeRecurrence([6, -11, 6], [1, 2, 4]);
    expect(minimalOf(r)!.coeffs.map(Number)).toEqual([2]);
    expect(analysePositivity(r).status).toBe('positive');
    expect(firstNegative([BigInt(1), BigInt(0), BigInt(-1)])).toBe(2);
    expect(firstNegative([BigInt(1), BigInt(0)], true)).toBe(1);
  });
});

describe('Ouaknine and Worrell’s order-6 sequence', () => {
  it('is an integer recurrence of order 6 with roots 5, 5, λ, λ, λ̄, λ̄', () => {
    for (const [b, c] of [[1, 0], [3, 7], [-2, 1], [0, 0]]) {
      const f = findRecurrence(owTerms(30, b, c));
      expect(f.order).toBe(6);
      expect(f.coeffs!.map(Number)).toEqual([...OW_COEFFS]);
      expect(terms(owRecurrence(b, c), 40).values).toEqual(owTerms(40, b, c));
    }
  });

  it('computes θ/2π = atan(1/2)/π to 60 digits', () => {
    expect(OW_T.toString().slice(0, 16)).toBe('1475836176504332');
    expect(OW_T.toString().length).toBe(60);
    expect(Math.abs(owDelta(1) - (Math.atan(0.5) / Math.PI))).toBeLessThan(1e-15);
    // n·t is never an integer: δ is never 0.
    for (let n = 1; n < 2000; n++) expect(owDelta(n)).not.toBe(0);
  });

  it('decides the sign by the tan criterion, agreeing with the exact terms', () => {
    for (const [b, c] of [[1, 0], [2, 0], [3, 4], [-1, 0], [5, 2]]) {
      const exact = owTerms(OW_EXACT_LIMIT, b, c);
      for (let n = 1; n < OW_EXACT_LIMIT; n++) {
        const s = owSignFloat(n, b, c);
        expect(s === 'negative', `b=${b} c=${c} n=${n}`).toBe(exact[n] < BigInt(0));
      }
    }
  });

  it('with b = 1, c = 0 the first negative term is far out, at n = 2690, confirmed exactly', () => {
    const s = newOwScan(1, 0);
    expect(s.firstNegative).toBeNull();
    advanceOwScan(s, 4000);
    expect(s.firstNegative).toBe(2690);
    expect(nthTerm(owRecurrence(1, 0), 2690) < BigInt(0)).toBe(true);
    expect(nthTerm(owRecurrence(1, 0), 2689) >= BigInt(0)).toBe(true);
    expect(owStatistic(2690, 0)).toBeGreaterThan(-1);
    expect(owStatistic(2690, 0)).toBeLessThan(0);
    expect(s.tooClose).toEqual([]);
  });

  it('is non-negative for b = 0, and negative early for large b', () => {
    const s0 = advanceOwScan(newOwScan(0, 0), 20000);
    expect(s0.firstNegative).toBeNull();
    const s4 = newOwScan(4, 0);
    expect(s4.firstNegative).toBe(6);
    expect(owTerms(7, 4, 0)[6] < BigInt(0)).toBe(true);
  });
});

describe('Skolem reduces to Positivity', () => {
  it('squares a recurrence of order k into one of order k(k + 1)/2', () => {
    for (const [id, k] of [['fibonacci', 2], ['tribonacci', 3], ['berstel', 3]] as const) {
      const s = skolemViaPositivity(rec(id));
      expect(s.order).toBe(k);
      expect(s.squareOrder).toBeLessThanOrEqual((k * (k + 1)) / 2);
      expect(s.w!.coeffs.length).toBeLessThanOrEqual((k * (k + 1)) / 2 + 1);
    }
  });

  it('answers the Skolem question when the positivity checker decides', () => {
    // Lucas has no zero: u² − 1 is proved non-negative.
    const lucas = skolemViaPositivity(rec('lucas'));
    expect(lucas.positivity!.status).toBe('positive');
    expect(lucas.firstZero).toBeNull();
    // Fibonacci has u(0) = 0: w(0) = −1.
    const fib = skolemViaPositivity(rec('fibonacci'));
    expect(fib.positivity!.status).toBe('not-positive');
    expect(fib.positivity!.firstNegative).toBe(0);
    // Berstel: the square has a tie on its dominant circle, so the checker cannot decide; the zeros are found directly.
    const b = skolemViaPositivity(rec('berstel'));
    expect(b.firstZero).toBe(0);
  });

  it('reads w ≡ 0 as never zero, not as zero from the start', () => {
    // u ≡ 1 and u = (−1)ⁿ: u² − 1 vanishes identically, so w ≥ 0 trivially and u has no zero.
    for (const [coeffs, init] of [
      [[1], [1]],
      [[-1], [1]],
      [[0, 1], [1, -1]],
    ]) {
      const s = skolemViaPositivity(makeRecurrence(coeffs, init));
      expect(s.wIdenticallyZero).toBe(true);
      expect(s.w).toBeNull();
      expect(s.firstZero).toBeNull();
    }
    // u ≡ 0 is the opposite: w ≡ −1, and u(0) = 0.
    const zero = skolemViaPositivity(makeRecurrence([1], [0]));
    expect(zero.wIdenticallyZero).toBe(false);
    expect(zero.firstZero).toBe(0);
    expect(skolemViaPositivity(rec('lucas')).wIdenticallyZero).toBe(false);
  });
});

describe('the Skolem-to-Positivity demo stays fast', () => {
  it('skips the checker when w is beyond the order limit (order 4 after one click from Lucas)', () => {
    const t0 = performance.now();
    const s = skolemViaPositivity(makeRecurrence([1, 1, 0, 1], [2, 1, 0, 0]));
    const s2 = skolemViaPositivity(makeRecurrence([1, 1, 1, 0], [0, 0, 1, 0]));
    expect(performance.now() - t0).toBeLessThan(500);
    expect(s.tooLarge).toBe(true);
    expect(s.positivity).toBeNull();
    expect(s2.tooLarge).toBe(true);
  });
});

describe('eventually zero sequences', () => {
  it('reports a negative leading term instead of calling every term zero', () => {
    const r = analysePositivity(makeRecurrence([BigInt(0), BigInt(0)], [BigInt(-1), BigInt(3)]));
    expect(r.case).toBe('eventually-zero');
    expect(r.status).toBe('not-positive');
    expect(r.firstNegative).toBe(0);
    expect(r.threshold).toBe(2);
  });

  it('proves positivity when the leading terms are non-negative', () => {
    const r = analysePositivity(makeRecurrence([BigInt(0), BigInt(0)], [BigInt(2), BigInt(3)]));
    expect(r.case).toBe('eventually-zero');
    expect(r.status).toBe('positive');
  });

  it('keeps the all-zero case separate', () => {
    expect(analysePositivity(makeRecurrence([BigInt(0), BigInt(0)], [BigInt(0), BigInt(0)])).case).toBe('zero');
  });
});

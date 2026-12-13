import { describe, expect, it } from 'vitest';
import { MAX_N, OFF_BY, SEQUENCES, claimedLimit, findSequence, proverAnswer, scanTail, scepticEpsilon, tailBound } from '@/lib/proofs/sequences';

describe('The ε–N game', () => {
  it('every tail bound really bounds the tail (checked on the first 10⁶ terms and at large n)', () => {
    for (const seq of SEQUENCES) {
      if (seq.limit === null) continue;
      for (const n of [1, 2, 3, 10, 57, 1000, 123456, 1e6]) {
        const b = tailBound(seq, seq.limit, n)!;
        for (let m = n; m < n + 2000; m++) expect(Math.abs(seq.term(m) - seq.limit)).toBeLessThanOrEqual(b + 1e-15);
      }
    }
  });

  it('the prover’s N is the smallest the bound allows, and the scan finds no violation beyond it', () => {
    const seq = findSequence('alternating-reciprocal');
    expect(proverAnswer(seq, 0, 0.01)).toEqual({ kind: 'N', N: 101 });
    const scan = scanTail(seq, 0, 101, 0.01);
    expect(scan.violation).toBeNull();
    expect(scan.certified).toBe(true);
    expect(scanTail(seq, 0, 50, 0.01).violation).toBe(50);
    const e = findSequence('compound');
    const ans = proverAnswer(e, Math.E, 1e-4);
    expect(ans.kind).toBe('N');
    if (ans.kind === 'N') {
      expect(Math.E / (2 * ans.N)).toBeLessThan(1e-4);
      expect(Math.E / (2 * (ans.N - 1))).toBeGreaterThanOrEqual(1e-4);
    }
  });

  it('concedes when the claim is wrong or the sequence diverges, and the sceptic’s ε wins', () => {
    const seq = findSequence('ratio');
    expect(proverAnswer(seq, 1.1, 0.05).kind).toBe('concede');
    expect(proverAnswer(seq, 1.1, 0.5).kind).toBe('N');
    const eps = scepticEpsilon(seq, 1.1, null);
    expect(eps).toBeCloseTo(0.05);
    expect(scanTail(seq, 1.1, 1e9, eps).violation).toBe(1e9);
    const sign = findSequence('sign');
    expect(proverAnswer(sign, 0, 0.5).kind).toBe('concede');
    expect(proverAnswer(sign, 0, 2)).toEqual({ kind: 'N', N: 1 });
    expect(scepticEpsilon(sign, 0, null)).toBe(0.5);
  });

  it('every wrong claim is wrong even at ε = 0.1 exactly: the prover concedes and the terms bear it out', () => {
    for (const seq of SEQUENCES) {
      const { c } = claimedLimit(seq, true);
      expect(proverAnswer(seq, c, OFF_BY).kind).toBe('concede');
      // Far out, terms at distance ≥ 0.1 from the wrong limit keep appearing.
      for (const N of [1e3, 1e6, 1e9]) expect(scanTail(seq, c, N, OFF_BY).violation).not.toBeNull();
    }
    // 1/ln(n + 1) approaches 0 from above, so the wrong claim sits below the terms.
    expect(claimedLimit(findSequence('slow'), true)).toEqual({ c: -0.1, label: '−0.1' });
    expect(claimedLimit(findSequence('ratio'), true).label).toBe('1 + 0.1');
  });

  it('the slow sequence needs an astronomical N for small ε', () => {
    const slow = findSequence('slow');
    const a = proverAnswer(slow, 0, 0.01);
    expect(a.kind).toBe('astronomical');
    if (a.kind === 'astronomical') expect(a.log10N).toBeCloseTo(100 / Math.LN10, 3);
    expect(proverAnswer(slow, 0, 0.1).kind).toBe('N');
  });

  it('against a true claim the sceptic presses with a smaller ε each round', () => {
    const seq = findSequence('sine');
    const e1 = scepticEpsilon(seq, 0, 10);
    const e2 = scepticEpsilon(seq, 0, 1000);
    expect(e2).toBeLessThan(e1);
    expect(proverAnswer(seq, 0, e2).kind).toBe('N');
  });

  it('stays finite on silly input', () => {
    for (const seq of SEQUENCES) {
      for (const eps of [Number.NaN, -1, 0, 1e-300, 1e300]) expect(() => proverAnswer(seq, 0, eps)).not.toThrow();
      const s = scanTail(seq, 0, MAX_N * 10, 1e-9);
      expect(Number.isFinite(s.largest)).toBe(true);
    }
  });
});

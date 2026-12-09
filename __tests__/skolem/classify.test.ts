import { describe, expect, it } from 'vitest';
import { charPoly, makeRecurrence } from '@/lib/skolem/recurrence';
import { classify } from '@/lib/skolem/classify';
import { dominantShape } from '@/lib/skolem/shapes';
import { exampleById } from '@/lib/skolem/data';

const rec = (id: string) => {
  const e = exampleById(id);
  return makeRecurrence(e.coeffs, e.init);
};

describe('the low-order classifier', () => {
  it('picks the method for each preset', () => {
    const fib = classify(rec('fibonacci'));
    expect(fib.method).toBe('threshold');
    expect(fib.zeros).toEqual([0]);
    const b = classify(rec('berstel'));
    expect(b.method).toBe('baker');
    expect(b.decided).toBe(true);
    expect(b.zeros).toEqual([0, 1, 4, 6, 13, 52]);
    expect(b.pair!.horizon).toBeGreaterThan(1e13);
    const alt = classify(rec('alternating'));
    expect(alt.method).toBe('split');
    expect(alt.period).toBe(2);
    expect(alt.pieces.map((p) => p.shape)).toEqual(['single-real', 'zero']);
    const wall = classify(rec('order-five-wall'));
    expect(wall.method).toBe('open');
    expect(wall.decided).toBe(false);
    expect(classify(makeRecurrence([1, 1], [0, 0])).method).toBe('trivial');
  });

  it('two pairs on one circle at order 4: a p-adic place always exists (Lemma 24)', () => {
    const c = classify(makeRecurrence([5, -16, 25, -25], [0, 0, 0, 1]));
    expect(c.shape).toBe('two-pairs');
    expect(c.method).toBe('padic-place');
    expect(c.report!.padicPrime).toBe(5);
    // Every quartic with small coefficients of that shape has such a prime.
    let seen = 0;
    const R = [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6];
    for (const a1 of R)
      for (const a2 of R)
        for (const a3 of R)
          for (const a4 of R) {
            if (a4 === 0) continue;
            const s = dominantShape(charPoly([a1, a2, a3, a4].map((x) => BigInt(x))));
            if (s.shape !== 'two-pairs') continue;
            seen++;
            expect(s.padicPrime, `${[a1, a2, a3, a4]}`).not.toBeNull();
          }
    expect(seen).toBeGreaterThan(0);
  }, 60_000);

  it('a minimal recurrence of lower order is classified as such', () => {
    // Order 3 written for the constant sequence 1, 1, 1, …
    const c = classify(makeRecurrence([2, 1, -2], [1, 1, 1]));
    expect(c.minimalOrder).toBe(1);
    expect(c.method).toBe('threshold');
    expect(c.zeros).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import type { Curve } from '@/lib/langlands/elliptic';
import { etaQuotient } from '@/lib/langlands/qseries';
import { createProduct, MARKS, PAIRS, PRIMES, REACH, settled, share, solutions } from '@/lib/langlands/reflection';

/** Every x and every y, tried one after the other */
function byHand({ a1, a2, a3, a4, a6 }: Curve, p: number): number {
  let found = 0;
  for (let x = 0; x < p; x++) {
    for (let y = 0; y < p; y++) {
      if ((y * y + a1 * x * y + a3 * y - (x ** 3 + a2 * x * x + a4 * x + a6)) % p === 0) found++;
    }
  }
  return found;
}
const counted = (E: Curve) => PRIMES.map((p) => p - solutions(E, p));

describe('counting', () => {
  it('finds every solution on small clocks, for each equation and its spoilt twin', () => {
    for (const { curve, spoilt } of PAIRS) {
      for (const E of [curve, spoilt.curve]) for (const p of PRIMES.filter((q) => q < 80)) expect(solutions(E, p)).toBe(byHand(E, p));
    }
  });
  it('finds 9 solutions with 7 hours, and 10 with 11 hours, where the first curve is singular', () => {
    expect(solutions(PAIRS[0].curve, 7)).toBe(9);
    expect(solutions(PAIRS[0].curve, 11)).toBe(10);
    expect(PAIRS.map((c) => c.bad)).toEqual([[11], [3, 5], [2]]);
  });
  it('stays within Hasse’s bound', () => {
    for (const { curve, spoilt } of PAIRS) {
      for (const E of [curve, spoilt.curve]) counted(E).forEach((a, i) => expect(Math.abs(share(PRIMES[i], a))).toBeLessThanOrEqual(1));
    }
  });
});

describe('multiplying', () => {
  it('begins as the known form of level 11 does', () => {
    // Coefficients of q² to q³¹ at the primes, checked by multiplying the product out separately
    const product = createProduct(PAIRS[0].brackets, 40);
    product.advance(REACH);
    expect(Array.from(product.at(MARKS.length - 1)).slice(0, 11)).toEqual([-2, -1, 1, -2, 1, 4, -2, 0, -1, 0, 7]);
  });
  it('agrees with Euler’s pentagonal numbers, which reach the same product without multiplying brackets', () => {
    for (const { brackets } of PAIRS) {
      const product = createProduct(brackets, 3000);
      product.advance(REACH);
      const known = etaQuotient(brackets, 3000);
      product.at(MARKS.length - 1).forEach((a, i) => expect(a).toBe(known[PRIMES[i]]));
    }
  });
  it('has the final number for every prime that counts as settled', () => {
    for (const { brackets } of PAIRS) {
      const product = createProduct(brackets, 1500);
      product.advance(REACH);
      const last = product.at(MARKS.length - 1);
      MARKS.forEach((done, step) => {
        const still = Math.min(last.length, settled(brackets, done));
        expect(product.at(step).slice(0, still)).toEqual(last.slice(0, still));
      });
    }
  });
});

describe('the two lists', () => {
  it('are equal at every prime, bad ones included', () => {
    for (const { curve, brackets } of PAIRS) {
      const product = createProduct(brackets);
      expect(product.advance(REACH)).toBe(true);
      expect(Array.from(product.at(MARKS.length - 1), (a) => a + 0)).toEqual(counted(curve).map((a) => a + 0));
    }
  });
  it('differ at most primes once the equation is spoilt', () => {
    for (const { curve, spoilt } of PAIRS) {
      const [a, b] = [counted(curve), counted(spoilt.curve)];
      expect(a.filter((x, i) => x === b[i]).length).toBeLessThan(PRIMES.length / 20);
    }
  });
});

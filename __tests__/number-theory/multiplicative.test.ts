import { describe, expect, it } from 'vitest';
import { divisors, gcd } from '@/lib/number-theory/divisibility';
import { KNOWN, bottoms, tableOf, undoSum } from '@/lib/number-theory/multiplicative';
import { r2 } from '@/lib/number-theory/squares';
import { parseExpression, valueMod, valueOf } from '@/lib/number-theory/weave';

const N = 400;
const all = Array.from({ length: N }, (_, i) => i + 1);

describe('multiplicative functions', () => {
  it('match their definitions', () => {
    const [d, sigma, phi, circle] = [tableOf(KNOWN.d, N), tableOf(KNOWN.sigma, N), tableOf(KNOWN.phi, N), tableOf(KNOWN.circle, N)];
    for (const n of all) {
      expect(d[n]).toBe(divisors(n).length);
      expect(sigma[n]).toBe(divisors(n).reduce((a, b) => a + b, 0));
      expect(phi[n]).toBe(all.filter((k) => k <= n && gcd(k, n) === 1).length);
      expect(4 * circle[n]).toBe(r2(n));
      expect(bottoms(n, phi).reduce((s, b) => s + b.many, 0)).toBe(n);
    }
  });
  it('undoing a sum over divisors gives Möbius, Euler and Liouville', () => {
    expect(undoSum([0, ...all.map((n) => (n === 1 ? 1 : 0))])).toEqual(Array.from(tableOf(KNOWN.mu, N)));
    expect(undoSum([0, ...all])).toEqual(Array.from(tableOf(KNOWN.phi, N)));
    expect(undoSum([0, ...all.map((n) => (Number.isInteger(Math.sqrt(n)) ? 1 : 0))])).toEqual(Array.from(tableOf(KNOWN.lambda, N)));
  });
  it('reads formulas in p and k, with division and any exponent', () => {
    const read = (s: string) => { const e = parseExpression(s, 'pk', true); if ('error' in e) throw new Error(e.error); return e.node; };
    expect(valueOf(read('p^k - p^(k-1)'), 5, 3)).toBe(100);
    expect(valueOf(read('(p^(k+1) - 1)/(p-1)'), 3, 2)).toBe(13);
    expect(valueOf(read('k + 1'), 3, 2)).toBe(3);
    expect(valueMod(read('p^k'), 3, 2, 7)).toBeNaN();
    expect(parseExpression('x + 1', 'pk', true)).toHaveProperty('error');
    expect(parseExpression('x/2')).toHaveProperty('error');
  });
});

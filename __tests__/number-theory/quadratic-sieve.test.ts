import { describe, expect, it } from 'vitest';
import { combinations, combine, smallSieve, type SmallSieve } from '@/lib/number-theory/quadratic-sieve';
import { primeFactorization, sieveOfEratosthenes } from '@/lib/number-theory/primes';

const made = (n: number) => { const s = smallSieve(n); if ('error' in s) throw new Error(`${n}: ${s.error}`); return s as SmallSieve; };

describe('the small quadratic sieve', () => {
  it.each([1649, 87463, 603089, 16843009, 100160063, 100192063])('finds every value of x² − %i that breaks up, and no others', (n) => {
    const s = made(n);
    const base = s.base.map((b) => b.p);
    const smooth = s.values.flatMap((v, i) => (primeFactorization(v).factors.every((f) => base.includes(f.prime)) ? [s.first + i] : []));
    expect(s.relations.map((r) => r.x)).toEqual(smooth);
    expect((s.first - 1) ** 2).toBeLessThan(n);
    for (const r of s.relations) {
      expect(r.value).toBe(r.x ** 2 - n);
      expect(r.powers.reduce((v, e, k) => v * base[k] ** e, 1)).toBe(r.value);
    }
  });

  it('strikes at even spacing exactly the values a prime divides', () => {
    const s = made(87463);
    s.base.forEach(({ p }, k) => s.values.forEach((v, i) => {
      let rest = s.left[k][i];
      while (rest % p === 0) rest /= p;
      expect(s.left[k + 1][i]).toBe(rest);
      expect(s.left[k + 1][i] !== s.left[k][i]).toBe(v % p === 0);
    }));
  });

  it('offers only choices that make a square, each telling the truth about the factor', () => {
    for (const n of [1649, 87463, 603089, 16843009, 100160063, 100192063]) {
      const s = made(n);
      const ways = combinations(s);
      expect(ways.length).toBeGreaterThanOrEqual(s.relations.length - s.base.length);
      for (const rows of ways) {
        const c = combine(s, rows);
        expect(c.square).toBe(true);
        expect((BigInt(c.X) ** BigInt(2) - BigInt(c.Y) ** BigInt(2)) % BigInt(n)).toBe(BigInt(0));
        if (c.factor) expect(n % c.factor).toBe(0);
        else expect([0, n]).toContain((c.X === c.Y ? 0 : c.X + c.Y));
      }
      expect(ways.some((rows) => combine(s, rows).factor)).toBe(true);
    }
  });

  it('does not call an odd product or an empty one a square', () => {
    const s = made(87463);
    expect(combine(s, []).square).toBe(false);
    const single = s.relations.findIndex((r) => r.powers.some((e) => e % 2));
    expect(combine(s, [single])).toMatchObject({ square: false, factor: null });
  });

  it('splits products of two primes up to six digits', () => {
    const primes = sieveOfEratosthenes(1000).filter((p) => p > 13);
    for (let i = 0; i < 160; i++) {
      const [p, q] = [primes[(i * 37) % primes.length], primes[(i * 53 + 11) % primes.length]];
      if (p === q || p * q < 1000) continue;
      const s = made(p * q);
      expect(combinations(s).map((rows) => combine(s, rows).factor).find(Boolean)).toSatisfy((f: number) => f === p || f === q);
    }
  });

  it('turns away what it cannot use', () => {
    for (const [n, why] of [[999, /4 to 9/], [1e9, /4 to 9/], [1.5, /4 to 9/], [NaN, /4 to 9/], [-8051, /4 to 9/], [7919, /prime/], [8052, /2 divides/], [2041, /13 divides/], [17 ** 4, /289 to the power 2/], [101 ** 3, /101 to the power 3/]] as const) {
      const s = smallSieve(n);
      expect('error' in s && s.error, String(n)).toMatch(why);
    }
  });
});

import { describe, expect, it } from 'vitest';
import { binomial } from '@/lib/combinatorics/exact';
import { base, carries, residue } from '@/lib/combinatorics/pascal';
import { detect, readSummand, sums } from '@/lib/combinatorics/summand';

const look = (text: string) => {
  const e = readSummand(text);
  if (!e.ok) throw new Error(e.error);
  const a = sums(e.value, 36);
  if (!a.ok) throw new Error(a.error);
  return { a: a.value, ...detect(a.value) };
};

describe('Pascal’s triangle modulo a prime', () => {
  it('agrees with the entries themselves', () => {
    for (const p of [2, 3, 5, 7]) for (let n = 0; n <= 70; n++) for (let k = 0; k <= n; k++) {
      let c = binomial(n, k);
      if (residue(n, k, p) !== Number(c % BigInt(p))) throw new Error(`residue ${n} ${k} ${p}`);
      let times = 0;
      while (c % BigInt(p) === BigInt(0)) {
        c /= BigInt(p);
        times++;
      }
      if (carries(n, k, p) !== times) throw new Error(`carries ${n} ${k} ${p}`);
    }
    expect(base(10, 2, 6)).toEqual([0, 0, 1, 0, 1, 0]);
    expect(residue(2 ** 30, 1, 2)).toBe(0);
    expect(residue(2 ** 30 - 1, 123456, 2)).toBe(1);
    expect(residue(1e12, 5e11, 3)).toBeLessThan(3);
  });
});

describe('sums over k', () => {
  it.each([
    ['C(n,k)', '2^{n}'],
    ['C(n,k)^2', 'C(2n, n)'],
    ['k*C(n,k)', 'n 2^{n} / 2'],
    ['(-1)^k*C(n,k)', '1 for n = 0, and 0 after that'],
    ['C(n,k)/(k+1)', null],
    ['1', '(n + 1)'],
    ['k', 'n (n + 1) / 2'],
    ['k^2', 'n (n + 1) (2n + 1) / 6'],
    ['k^3', 'n^{2} (n + 1)^{2} / 4'],
    ['2^k C(n,k)', '3^{n}'],
    ['(-1)^k C(n,k)/(k+1)', '1 / (n + 1)'],
    ['C(n,k)^3', null],
    ['k-k', '0'],
  ])('%s', (text, closed) => {
    expect(look(text).closed).toBe(closed);
  });
  it('finds Franel’s recurrence for cubes, of order two', () => {
    // (n + 2)² a(n + 2) = (7n² + 21n + 16) a(n + 1) + 8 (n + 1)² a(n)
    expect(look('C(n,k)^3').recurrence).toEqual([[-8, -16, -8].map(BigInt), [-16, -21, -7].map(BigInt), [4, 4, 1].map(BigInt)]);
  });
  it('says what is wrong', () => {
    const wrong = (t: string) => {
      const e = readSummand(t);
      if (!e.ok) return e.error;
      const a = sums(e.value, 36);
      return a.ok ? '' : a.error;
    };
    expect(wrong('')).toMatch(/type a formula/);
    expect(wrong('C(n')).toMatch(/comma/);
    expect(wrong('C(n,k')).toMatch(/closed/);
    expect(wrong('x')).toMatch(/does not fit/);
    expect(wrong('1/k')).toMatch(/division by zero/);
    expect(wrong('(k-1)!')).toMatch(/negative/);
    expect(wrong('2^(n*n*n)')).toMatch(/too large/);
    expect(wrong('C(n,k/2)')).toMatch(/whole/);
    expect(wrong('n+')).toMatch(/too soon/);
    expect(wrong('1111111')).toMatch(/six digits/);
    expect(wrong('0^(0-k)')).toMatch(/zero/);
  });
});

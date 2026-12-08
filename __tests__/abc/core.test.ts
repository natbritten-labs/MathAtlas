import { describe, expect, it } from 'vitest';
import { digitCount, gcd, grouped, iroot, ln, modPow, perfectPower, shortBig } from '@/lib/abc/bigint';
import { factor, factorNumber, isProbablePrime, primesUpTo, product } from '@/lib/abc/factor';
import {
  consecutivePowerful,
  meanRadRatioConstant,
  partialRadicalSieve,
  powerfulNumbers,
  rad,
  radicalSieve,
  radRatioStats,
  SQUAREFREE_DENSITY,
} from '@/lib/abc/radical';
import { analyseTriple, formatFactors, parseFactorString } from '@/lib/abc/triple';

describe('BigInt helpers', () => {
  it('computes gcds, powers and roots exactly', () => {
    expect(gcd(84n, -36n)).toBe(12n);
    expect(modPow(2n, 1092n, 1093n * 1093n)).toBe(1n); // 1093 is a Wieferich prime
    expect(iroot(23n ** 5n, 5)).toBe(23n);
    expect(iroot(23n ** 5n - 1n, 5)).toBe(22n);
    expect(iroot(10n ** 40n, 2)).toBe(10n ** 20n);
    expect(perfectPower(6436343n)).toEqual({ base: 23n, exponent: 5 });
    expect(perfectPower(2n ** 12n)).toEqual({ base: 2n, exponent: 12 });
    expect(perfectPower(6436341n)).toBeNull();
  });

  it('takes logarithms of numbers beyond 2^53', () => {
    expect(ln(10n ** 30n)).toBeCloseTo(30 * Math.LN10, 9);
    expect(ln(3n ** 4096n) / Math.log(3)).toBeCloseTo(4096, 6);
  });

  it('formats big numbers the same everywhere', () => {
    expect(grouped(6436343n)).toBe('6 436 343');
    expect(digitCount(-12345n)).toBe(5);
    expect(shortBig(3n ** 100n)).toBe('5.153 × 10^47');
  });
});

describe('factoring', () => {
  it('factors the Reyssat triple and record-sized numbers', () => {
    expect(formatFactors(factor(6436341n).factors)).toBe('3¹⁰·109');
    expect(formatFactors(factor(2n * 3n ** 3n * 5n ** 23n * 953n).factors)).toBe('2·3³·5²³·953');
    // F_6 = 2^64 + 1 = 274177 · 67280421310721 (Landry, 1880)
    expect(factor(2n ** 64n + 1n).factors).toEqual([
      { p: 274177n, e: 1 },
      { p: 67280421310721n, e: 1 },
    ]);
    // 2^67 − 1 = 193707721 · 761838257287 (Cole, 1903)
    expect(factor(2n ** 67n - 1n).factors.map((f) => f.p)).toEqual([193707721n, 761838257287n]);
  });

  it('agrees with trial division on every n up to 3000', () => {
    for (let n = 1; n <= 3000; n++) {
      const big = factor(BigInt(n)).factors.map(({ p, e }) => [Number(p), e]);
      expect(big).toEqual(factorNumber(n));
      expect(product(factor(BigInt(n)).factors)).toBe(BigInt(n));
    }
  });

  it('reports an incomplete factorisation instead of guessing when the budget runs out', () => {
    const p = 1000000000000000003n;
    const q = 1000000000000000009n;
    const f = factor(p * q, 50);
    expect(f.complete).toBe(false);
    expect(f.cofactor).toBe(p * q);
  });

  it('recognises primes', () => {
    const primes = primesUpTo(2000);
    for (let n = 1; n <= 2000; n++) expect(isProbablePrime(BigInt(n))).toBe(primes.includes(n));
    expect(isProbablePrime(2n ** 61n - 1n)).toBe(true);
    expect(isProbablePrime(2n ** 61n + 1n)).toBe(false);
  });
});

describe('the radical', () => {
  it('sieves rad(n) correctly', () => {
    const r = radicalSieve(1000);
    expect(r[72]).toBe(6);
    expect(r[1]).toBe(1);
    expect(r[997]).toBe(997);
    for (let n = 1; n <= 1000; n++) expect(BigInt(r[n])).toBe(rad(BigInt(n)));
  });

  it('builds the sieve one prime at a time', () => {
    const r = partialRadicalSieve(100, 3);
    expect(r[30]).toBe(6);
    expect(r[49]).toBe(1);
  });

  it('lists powerful numbers and consecutive pairs', () => {
    expect(powerfulNumbers(50)).toEqual([1, 4, 8, 9, 16, 25, 27, 32, 36, 49]);
    expect(consecutivePowerful(10000)).toEqual([
      [8, 9],
      [288, 289],
      [675, 676],
      [9800, 9801],
    ]);
  });

  it('matches the densities of squarefree numbers and of rad(n)/n', () => {
    const s = radRatioStats(200_000);
    expect(s.squarefree / s.count).toBeCloseTo(SQUAREFREE_DENSITY, 2);
    expect(meanRadRatioConstant()).toBeCloseTo(0.7044, 3);
    expect(s.mean).toBeCloseTo(meanRadRatioConstant(), 2);
    expect(s.histogram.reduce((a, b) => a + b, 0)).toBe(200_000);
  });
});

describe('triples', () => {
  it('analyses Reyssat’s triple', () => {
    const t = analyseTriple(2n, 6436341n);
    expect(t.c).toBe(6436343n);
    expect(t.rad).toBe(15042n);
    expect(t.quality).toBeCloseTo(1.62991, 4);
    expect(t.hit && t.coprime && t.complete).toBe(true);
  });

  it('handles non-coprime and ordinary pairs', () => {
    const t = analyseTriple(4n, 6n);
    expect(t.coprime).toBe(false);
    expect(t.hit).toBe(false);
    const u = analyseTriple(5n, 7n);
    expect(u.rad).toBe(5n * 7n * 3n * 2n);
    expect(u.hit).toBe(false);
  });

  it('parses factor strings', () => {
    expect(parseFactorString('2^8*3^22*5^4')).toEqual([
      { p: 2n, e: 8 },
      { p: 3n, e: 22 },
      { p: 5n, e: 4 },
    ]);
  });
});

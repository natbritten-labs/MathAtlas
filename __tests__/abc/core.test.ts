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
    expect(gcd(BigInt(84), -BigInt(36))).toBe(BigInt(12));
    expect(modPow(BigInt(2), BigInt(1092), BigInt(1093) * BigInt(1093))).toBe(BigInt(1)); // 1093 is a Wieferich prime
    expect(iroot(BigInt(23) ** BigInt(5), 5)).toBe(BigInt(23));
    expect(iroot(BigInt(23) ** BigInt(5) - BigInt(1), 5)).toBe(BigInt(22));
    expect(iroot(BigInt(10) ** BigInt(40), 2)).toBe(BigInt(10) ** BigInt(20));
    expect(perfectPower(BigInt(6436343))).toEqual({ base: BigInt(23), exponent: 5 });
    expect(perfectPower(BigInt(2) ** BigInt(12))).toEqual({ base: BigInt(2), exponent: 12 });
    expect(perfectPower(BigInt(6436341))).toBeNull();
  });

  it('takes logarithms of numbers beyond 2^53', () => {
    expect(ln(BigInt(10) ** BigInt(30))).toBeCloseTo(30 * Math.LN10, 9);
    expect(ln(BigInt(3) ** BigInt(4096)) / Math.log(3)).toBeCloseTo(4096, 6);
  });

  it('formats big numbers the same everywhere', () => {
    expect(grouped(BigInt(6436343))).toBe('6 436 343');
    expect(digitCount(-BigInt(12345))).toBe(5);
    expect(shortBig(BigInt(3) ** BigInt(100))).toBe('5.153 × 10^47');
  });
});

describe('factoring', () => {
  it('factors the Reyssat triple and record-sized numbers', () => {
    expect(formatFactors(factor(BigInt(6436341)).factors)).toBe('3¹⁰·109');
    expect(formatFactors(factor(BigInt(2) * BigInt(3) ** BigInt(3) * BigInt(5) ** BigInt(23) * BigInt(953)).factors)).toBe('2·3³·5²³·953');
    // F_6 = 2^64 + 1 = 274177 · 67280421310721 (Landry, 1880)
    expect(factor(BigInt(2) ** BigInt(64) + BigInt(1)).factors).toEqual([
      { p: BigInt(274177), e: 1 },
      { p: BigInt(67280421310721), e: 1 },
    ]);
    // 2^67 − 1 = 193707721 · 761838257287 (Cole, 1903)
    expect(factor(BigInt(2) ** BigInt(67) - BigInt(1)).factors.map((f) => f.p)).toEqual([BigInt(193707721), BigInt(761838257287)]);
  });

  it('agrees with trial division on every n up to 3000', () => {
    for (let n = 1; n <= 3000; n++) {
      const big = factor(BigInt(n)).factors.map(({ p, e }) => [Number(p), e]);
      expect(big).toEqual(factorNumber(n));
      expect(product(factor(BigInt(n)).factors)).toBe(BigInt(n));
    }
  });

  it('reports an incomplete factorisation instead of guessing when the budget runs out', () => {
    const p = BigInt('1000000000000000003');
    const q = BigInt('1000000000000000009');
    const f = factor(p * q, 50);
    expect(f.complete).toBe(false);
    expect(f.cofactor).toBe(p * q);
  });

  it('recognises primes', () => {
    const primes = primesUpTo(2000);
    for (let n = 1; n <= 2000; n++) expect(isProbablePrime(BigInt(n))).toBe(primes.includes(n));
    expect(isProbablePrime(BigInt(2) ** BigInt(61) - BigInt(1))).toBe(true);
    expect(isProbablePrime(BigInt(2) ** BigInt(61) + BigInt(1))).toBe(false);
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
    const t = analyseTriple(BigInt(2), BigInt(6436341));
    expect(t.c).toBe(BigInt(6436343));
    expect(t.rad).toBe(BigInt(15042));
    expect(t.quality).toBeCloseTo(1.62991, 4);
    expect(t.hit && t.coprime && t.complete).toBe(true);
  });

  it('handles non-coprime and ordinary pairs', () => {
    const t = analyseTriple(BigInt(4), BigInt(6));
    expect(t.coprime).toBe(false);
    expect(t.hit).toBe(false);
    const u = analyseTriple(BigInt(5), BigInt(7));
    expect(u.rad).toBe(BigInt(5) * BigInt(7) * BigInt(3) * BigInt(2));
    expect(u.hit).toBe(false);
  });

  it('parses factor strings', () => {
    expect(parseFactorString('2^8*3^22*5^4')).toEqual([
      { p: BigInt(2), e: 8 },
      { p: BigInt(3), e: 22 },
      { p: BigInt(5), e: 4 },
    ]);
  });
});

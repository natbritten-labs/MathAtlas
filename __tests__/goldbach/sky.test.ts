import { describe, expect, it } from 'vitest';
import { waysOf } from '@/lib/goldbach/partitions';
import { above, along, aside, buildComet, divisors, evenAt, grainOf, numberOf, sweep } from '@/lib/goldbach/sky';

const LIMIT = 200_000;
const comet = buildComet(LIMIT);
const ways = (n: number) => comet.ways[grainOf(n)];

/** Counting by hand, sharing nothing with the library: no sieve, no transform */
const isPrime = (n: number) => { for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return n > 1; };
const slow = (n: number) => { let c = 0; for (let p = 2; p <= n / 2; p++) if (isPrime(p) && isPrime(n - p)) c++; return c; };

describe('the counts behind the comet', () => {
  it('has the known values', () => {
    // OEIS A065577: unordered ways to write 10^k
    expect([10, 100, 1000, 10_000, 100_000].map(ways)).toEqual([2, 6, 28, 127, 810]);
  });

  it('agrees with trial division over a range, and with the lessons’ own count further out', () => {
    for (let n = 4; n <= 3000; n += 2) expect(ways(n), `${n}`).toBe(slow(n));
    for (let n = LIMIT - 400; n <= LIMIT; n += 2) expect(ways(n), `${n}`).toBe(waysOf(n, comet.primes));
  });

  it('covers every even number from 4 to the limit, and none is without a way', () => {
    expect(comet.ways.length).toBe(LIMIT / 2 - 1);
    expect(numberOf(comet.ways.length - 1)).toBe(LIMIT);
    expect(comet.ways.every((w) => w > 0)).toBe(true);
  });

  it('counts a million right', () => {
    const big = buildComet(1_000_000);
    expect(big.ways[grainOf(1_000_000)]).toBe(5402);
    expect(big.ways.every((w) => w > 0)).toBe(true);
  });
});

describe('the bands', () => {
  const mean = (keep: (n: number) => boolean) => {
    let [sum, count] = [0, 0];
    for (let n = 100_000; n <= LIMIT; n += 2) if (keep(n)) { sum += ways(n); count++; }
    return sum / count;
  };
  it('a multiple of 3 has about twice as many ways', () => {
    expect(mean((n) => n % 3 === 0) / mean((n) => n % 3 !== 0)).toBeCloseTo(2, 1);
  });
  it('5 and 7 give the smaller advantages (p − 1)/(p − 2) that Hardy and Littlewood predicted', () => {
    expect(mean((n) => n % 5 === 0) / mean((n) => n % 5 !== 0)).toBeCloseTo(4 / 3, 1);
    expect(mean((n) => n % 7 === 0) / mean((n) => n % 7 !== 0)).toBeCloseTo(6 / 5, 1);
  });
  it('reads divisibility off the number itself', () => {
    expect([8, 6, 10, 14, 30, 42, 70, 210].map(divisors)).toEqual([0, 1, 2, 4, 3, 5, 6, 7]);
  });
});

describe('the arrangement', () => {
  it('puts more ways higher, and none on the water', () => {
    expect(above(0)).toBe(0);
    for (let w = 0; w < 2000; w++) expect(above(w + 1)).toBeGreaterThan(above(w));
  });
  it('puts larger numbers further along, and can be read back', () => {
    for (const n of [4, 10, 1000, 65_536, 999_998]) {
      expect(along(n + 2)).toBeGreaterThan(along(n));
      expect(evenAt(along(n))).toBe(n);
    }
  });
  it('gives the picture exactly these places', () => {
    for (const n of [4, 10, 2310, 30_030, LIMIT]) {
      const at = [...comet.places.slice(4 * grainOf(n), 4 * grainOf(n) + 4)];
      expect(at[0]).toBeCloseTo(along(n), 4);
      expect(at[1]).toBeCloseTo(above(ways(n)), 4);
      expect(at[2]).toBeCloseTo(sweep(along(n)) + aside(n), 4);
      expect(Math.floor(at[3])).toBe(divisors(n));
    }
  });
  it('has no shift in depth at the head, and only a small one along the tail', () => {
    for (let n = 4; n <= 60; n += 2) expect(aside(n)).toBeCloseTo(0, 12);
    for (let n = 62; n <= LIMIT; n += 2) if (Math.abs(aside(n)) > 0.19 * along(n)) throw new Error(String(n));
  });
});

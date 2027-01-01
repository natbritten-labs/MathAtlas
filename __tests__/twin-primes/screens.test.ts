import { describe, expect, it } from 'vitest';
import { constellationPrediction } from '@/lib/twin-primes/constellations';
import { blocks, createLedger, expectedPairs, FACING, HEIGHTS, SCREENS, screensFor, shaded, SLANT, SUN, windowAt, type Gap } from '@/lib/twin-primes/screens';
import { TWIN_COUNTS } from '@/lib/twin-primes/twin-counts';

const [ONE, TWO] = [BigInt(1), BigInt(2)];
const ZERO = BigInt(0);

/** Miller–Rabin in exact integers. These bases settle every number below 3.4 · 10¹⁴. */
function millerRabin(n: number): boolean {
  if (n < 2) return false;
  const bases = [2, 3, 5, 7, 11, 13, 17];
  for (const p of bases) if (n % p === 0) return n === p;
  const N = BigInt(n);
  let d = N - ONE;
  let r = 0;
  while (d % TWO === ZERO) { d /= TWO; r++; }
  return bases.every((a) => {
    let [x, b, e] = [ONE, BigInt(a), d];
    while (e > ZERO) { if (e & ONE) x = (x * b) % N; b = (b * b) % N; e >>= ONE; }
    if (x === ONE || x === N - ONE) return true;
    for (let i = 1; i < r; i++) { x = (x * x) % N; if (x === N - ONE) return true; }
    return false;
  });
}

describe('light through the screens', () => {
  const windows: [number, number][] = [[2, 20_000], [999_000, 3000], [2_999_500, 2000], [4_999_000, 1000], [87_654_321, 600]];
  it.each(windows)('from %i on, lit means prime once every screen is in place', (from, count) => {
    const dark = shaded(from, count, screensFor(from + count - 1));
    for (let i = 0; i < count; i++) expect(dark[i] === 0, String(from + i)).toBe(millerRabin(from + i));
  });

  it('agrees with the rule for a single number, whichever screens are in place', () => {
    for (const primes of [[], [3], [2, 7], [...SCREENS]]) {
      const dark = shaded(2, 500, primes);
      for (let n = 2; n < 502; n++) expect(dark[n - 2] === 1).toBe(primes.some((p) => blocks(p, n)));
    }
  });

  it('four screens are enough below 121, and six below 289', () => {
    const lit = (top: number, primes: number[]) => [...shaded(2, top - 1, primes)].every((d, i) => (d === 0) === millerRabin(i + 2));
    expect(lit(120, [2, 3, 5, 7])).toBe(true);
    expect(lit(121, [2, 3, 5, 7])).toBe(false);
    expect(lit(288, [...SCREENS])).toBe(true);
    expect(lit(289, [...SCREENS])).toBe(false);
  });
});

describe('the sun and the windows', () => {
  it('every window lies on the straight line from its tile to the sun', () => {
    for (const h of HEIGHTS) for (const n of [2, 11, 1019]) {
      const [x, y, z] = windowAt(n, h);
      const t = y / SUN[1];
      expect(x).toBeCloseTo(SUN[0] * t, 10);
      expect(z + n).toBeCloseTo(SUN[2] * t, 10);
      expect(x * FACING[0] + y * FACING[1]).toBeCloseTo(h, 10);
    }
    expect(Math.hypot(...FACING)).toBeCloseTo(1, 12);
    expect(SLANT).toBeLessThan(0);
  });
});

describe('pairs', () => {
  const ledger = createLedger(1_000_000);
  it('counts the twins as published', () => {
    for (const { exponent, count } of TWIN_COUNTS.slice(0, 6)) expect(ledger.count(10 ** exponent, 2)).toBe(count);
  });

  it.each([2, 4, 6] as Gap[])('finds the pairs %i apart one after another', (gap) => {
    let [p, found] = [ledger.next(0, gap), 0];
    while (p !== null && p <= 30_000) {
      expect(millerRabin(p) && millerRabin(p + gap)).toBe(true);
      found++;
      p = ledger.next(p + 1, gap);
    }
    expect(found).toBe(ledger.count(30_000, gap));
  });

  it('every twin pair after 3 and 5 has a multiple of 6 between its primes', () => {
    for (let p = ledger.next(4, 2); p !== null; p = ledger.next(p + 1, 2)) expect((p + 1) % 6).toBe(0);
  });

  it('the estimate agrees with the one for prime constellations, and with the counts', () => {
    for (const gap of [2, 4, 6] as Gap[]) {
      const x = 1_000_000;
      expect(expectedPairs(x, gap) / constellationPrediction([0, gap], x)).toBeCloseTo(1, 4);
      expect(Math.abs(ledger.count(x, gap) / expectedPairs(x, gap) - 1)).toBeLessThan(0.02);
    }
  });
});

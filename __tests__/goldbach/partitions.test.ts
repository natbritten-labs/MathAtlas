import { describe, expect, it } from 'vitest';
import { isProbablePrime } from '@/lib/abc/factor';
import { orderedByConvolution, pairsOf, partRecords, primeTable, smallestPart, waysByConvolution, waysDirect, waysOf } from '@/lib/goldbach/partitions';
import { EVEN_RECORDS, LEMOINE_RECORDS } from '@/lib/goldbach/records';
import { PROVEN_LIMIT, parseEven, parseWhole, splitLarge, splitWindow } from '@/lib/goldbach/window';

// OEIS A045917: unordered ways to write 2n, n = 1, 2, 3, …
const A045917 = [0, 1, 1, 1, 2, 1, 2, 2, 2, 2, 3, 3, 3, 2, 3, 2, 4, 4, 2, 3, 4, 3];

describe('counting pairs', () => {
  it('matches the OEIS', () => {
    const w = waysDirect(100);
    A045917.forEach((v, i) => expect(w[2 * (i + 1)], `${2 * (i + 1)}`).toBe(v));
  });

  it('the direct count and the convolution agree everywhere', () => {
    const N = 60_000;
    expect(waysByConvolution(N)).toEqual(waysDirect(N));
  });

  it('counting one number agrees with counting all', () => {
    const N = 3000;
    const table = primeTable(N);
    const all = waysDirect(N);
    const ordered = orderedByConvolution(N);
    for (let n = 0; n <= N; n++) {
      expect(waysOf(n, table)).toBe(all[n]);
      expect(pairsOf(n, table).length).toBe(all[n]);
      expect(ordered[n]).toBe(2 * all[n] - (n % 2 === 0 && table[n / 2] ? 1 : 0));
    }
  });

  it('every even number from 4 on has a pair, as far as we look', () => {
    const w = waysByConvolution(200_000);
    for (let n = 4; n <= 200_000; n += 2) if (!w[n]) throw new Error(String(n));
  });
});

describe('records', () => {
  it('recomputes the published records below four million', () => {
    const mine = partRecords(4_000_000);
    expect(mine.map((r) => [String(r.n), r.p])).toEqual(EVEN_RECORDS.filter(([n]) => Number(n) <= 4_000_000));
  });

  it('every published record splits as stated, and no smaller prime works', () => {
    for (const [n, p] of EVEN_RECORDS) expect(splitLarge(BigInt(n)).p, n).toBe(p);
  });

  it('every Lemoine record works, with no smaller p', () => {
    for (const [n, p] of LEMOINE_RECORDS) {
      const N = BigInt(n);
      const ok = (k: number) => isProbablePrime((N - BigInt(k)) / BigInt(2));
      expect(ok(p), n).toBe(true);
      const table = primeTable(p);
      for (let k = 3; k < p; k += 2) if (table[k] && Number(N) > 2 * k) expect(ok(k) && (N - BigInt(k)) % BigInt(2) === BigInt(0), `${n} ${k}`).toBe(false);
    }
  });
});

describe('large numbers', () => {
  it('a window agrees with one number at a time, small and large', () => {
    for (const start of ['4', '1000', '12000', '1000000000000000000', '3325581707333960520', '3317044064679887385961900']) {
      const w = splitWindow(BigInt(start), 12);
      expect(w.map((s) => s.p)).toEqual(w.map((s) => splitLarge(s.n).p));
    }
    const table = primeTable(5000);
    for (const s of splitWindow(BigInt(4), 1000)) expect(s.p).toBe(smallestPart(Number(s.n), table));
  });

  it('knows how far its primality test is a proof', () => {
    // 3317044064679887385961981 is the first strong pseudoprime to the first 13 prime bases.
    expect(PROVEN_LIMIT.toString()).toBe('3317044064679887385961981');
    expect(isProbablePrime(PROVEN_LIMIT)).toBe(false); // caught by the extra bases
  });

  it('reads numbers as people type them, and refuses the rest', () => {
    const ok = (t: string) => parseEven(t).n?.toString();
    expect(ok('1 000')).toBe('1000');
    expect(ok('10^18 + 2')).toBe('1000000000000000002');
    expect(ok('4e18')).toBe('4000000000000000000');
    expect(ok('4*10^18')).toBe('4000000000000000000');
    expect(ok('4,000')).toBe('4000');
    for (const bad of ['', '7', '2', '0', '-4', 'abc', '3.5', '1/0', '10^999999', '9'.repeat(400), '9e9999', '1+', '^']) expect(parseEven(bad).error, bad).toBeTruthy();
    expect(parseWhole('7').n).toBe(BigInt(7));
  });
});

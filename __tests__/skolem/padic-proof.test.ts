import { describe, expect, it } from 'vitest';
import { makeRecurrence } from '@/lib/skolem/recurrence';
import { padicAnalysis } from '@/lib/skolem/padic';
import { PROOF_PRESETS, classZeros, differenceValuations, usablePrimes, valuationSeries } from '@/lib/skolem/padic-proof';
import { exampleById } from '@/lib/skolem/data';

const rec = (id: string) => {
  const e = exampleById(id);
  return makeRecurrence(e.coeffs, e.init);
};

describe('primes and valuations', () => {
  it('offers only primes not dividing a_k, with their periods', () => {
    const ups = usablePrimes(rec('berstel'));
    expect(ups.find((u) => u.p === 3)?.T).toBe(13);
    expect(ups.find((u) => u.p === 5)?.T).toBe(62);
    expect(ups.some((u) => u.p === 2)).toBe(false);
    // a₅ = 25 rules out 5 for the order-five example.
    expect(usablePrimes(rec('order-five-wall')).some((u) => u.p === 5)).toBe(false);
    for (const id of PROOF_PRESETS) expect(usablePrimes(rec(id)).length).toBeGreaterThan(1);
  });

  it('gives infinite valuation exactly at the zeros', () => {
    const v = valuationSeries(rec('berstel'), 3, 60);
    expect(v.map((x, n) => (x === Infinity ? n : -1)).filter((n) => n >= 0)).toEqual([0, 1, 4, 6, 13, 52]);
    // u(7) = 16 = 2⁴ is prime to 3.
    expect(v[7]).toBe(0);
  });

  it('has Δʲ divisible by pʲ on every class', () => {
    for (const id of PROOF_PRESETS) {
      const r0 = rec(id);
      for (const { p, T } of usablePrimes(r0).slice(0, 3)) {
        for (const r of [0, 1, Math.floor(T / 2), T - 1]) {
          const d = differenceValuations(r0, p, T, r, 12);
          d.forEach((v, j) => expect(v, `${id} p=${p} r=${r} j=${j}`).toBeGreaterThanOrEqual(j));
        }
      }
    }
  });
});

describe('reading the p-adic zeros of a class', () => {
  const zerosOf = (id: string, p: number) => padicAnalysis(rec(id), p, { searchTo: 400 })!;

  it('Berstel, p = 3: the class of 0 holds exactly the zeros 0, 13, 52', () => {
    const a = zerosOf('berstel', 3);
    const z = classZeros(rec('berstel'), 3, a.L, 0, a.zerosFound)!;
    expect(z.map((x) => [x.kind, x.n])).toEqual([
      ['natural', 0],
      ['natural', 13],
      ['natural', 52],
    ]);
  });

  it('Berstel, p = 5: the stray zero of class 21 is x = 1/2, landing on n = 52', () => {
    const a = zerosOf('berstel', 5);
    expect(a.L).toBe(62);
    const z = classZeros(rec('berstel'), 5, 62, 21, a.zerosFound)!;
    expect(z).toHaveLength(1);
    expect(z[0].kind).toBe('rational-hit');
    expect(z[0].x).toEqual({ num: BigInt(1), den: BigInt(2) });
    expect(z[0].n).toBe(52);
    expect(z[0].digits.slice(0, 6)).toEqual([3, 2, 2, 2, 2, 2]);
  });

  it('Fibonacci, p = 3: class 4 sees the zero at 0 through x = −1/2', () => {
    const a = zerosOf('fibonacci', 3);
    const z = classZeros(rec('fibonacci'), 3, a.L, 4, a.zerosFound)!;
    expect(z.map((x) => [x.kind, x.n])).toEqual([['rational-hit', 0]]);
    expect(z[0].x).toEqual({ num: BigInt(-1), den: BigInt(2) });
  });

  it('Tribonacci, p = 7: class 0 holds the zero 0 and the negative zero −16 (x = −1/3)', () => {
    const a = zerosOf('tribonacci', 7);
    expect(a.zerosFound.filter((n) => n < 0)).toEqual([-16, -3]);
    const z = classZeros(rec('tribonacci'), 7, a.L, 0, a.zerosFound)!;
    expect(z.map((x) => [x.kind, x.n])).toEqual([
      ['natural', 0],
      ['rational-hit', -16],
    ]);
  });

  it('Tribonacci, p = 5: some p-adic zeros are not recognisably rational', () => {
    const a = zerosOf('tribonacci', 5);
    const z = classZeros(rec('tribonacci'), 5, a.L, 0, a.zerosFound)!;
    expect(z.map((x) => x.kind)).toEqual(['natural', 'unrecognised']);
    const other = classZeros(rec('tribonacci'), 5, a.L, 20, a.zerosFound)!;
    expect(other[0].kind).toBe('rational');
    expect(other[0].x).toEqual({ num: BigInt(-2), den: BigInt(3) });
  });

  it('never finds more p-adic zeros in a class than Strassmann allows', () => {
    for (const id of PROOF_PRESETS) {
      const r0 = rec(id);
      for (const { p } of usablePrimes(r0).slice(0, 2)) {
        const a = padicAnalysis(r0, p, { searchTo: 300 });
        if (!a) continue;
        for (const c of a.classes) {
          if (c.bound === null || c.status === 'vanishing' || c.status === 'excluded') continue;
          const z = classZeros(r0, p, a.L, c.r, a.zerosFound, 10);
          if (z) expect(z.length, `${id} p=${p} r=${c.r}`).toBeLessThanOrEqual(c.bound);
        }
      }
    }
  });
});

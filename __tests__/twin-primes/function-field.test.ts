import { describe, expect, it } from 'vitest';
import { countTwinPolys, createPolySieve, digits, irreducibleCount, polySieve, polyText, runPolySieveFor, singularSeries, singularSeriesPartials, smallestExponent, twinPolynomialPrediction } from '@/lib/twin-primes/function-field';

describe('primes in F_q[T]', () => {
  it('counts monic irreducibles by Gauss’s formula', () => {
    expect([1, 2, 3, 4, 5, 6].map((n) => irreducibleCount(2, n))).toEqual([2, 1, 2, 3, 6, 9]);
    expect([1, 2, 3, 4].map((n) => irreducibleCount(3, n))).toEqual([3, 3, 8, 18]);
    expect(irreducibleCount(5, 0)).toBe(0);
  });

  it('sieves exactly the irreducibles Gauss counts', () => {
    for (const [q, n] of [[2, 10], [3, 9], [5, 6], [7, 5]]) {
      const c = countTwinPolys(polySieve(q, n));
      expect(c.irreducibles, `q = ${q}, n = ${n}`).toBe(irreducibleCount(q, n));
    }
  });

  it('works in slices and caps the size', () => {
    const s = createPolySieve(3, 99);
    expect(3 ** s.n).toBeLessThanOrEqual(1_000_000);
    let slices = 0;
    while (runPolySieveFor(s, 0)) slices++;
    expect(slices).toBeGreaterThan(10);
    expect(countTwinPolys(s).irreducibles).toBe(irreducibleCount(3, s.n));
    expect(createPolySieve(3, 1).done).toBe(true);
  });

  it('finds the twins by hand for tiny cases', () => {
    // Over F_3, degree 2: irreducibles T² + 1, T² + T + 2, T² + 2T + 2. Shifts by 1: T²+1 → T²+2 (reducible),
    // T²+T+2 → T²+T (reducible), T²+2T+2 → T²+2T (reducible). Shift by 2: T²+1 → T²+0, T²+T+2 → T²+T+1 = (T+2)²... none.
    const c = countTwinPolys(polySieve(3, 2));
    expect(c.irreducibles).toBe(3);
    expect(c.twinsByShift).toEqual([0, 0]);
    // Over F_2 every f with f and f + 1 both irreducible has degree 1: T or T + 1 divides one of them.
    for (let n = 2; n <= 12; n++) expect(countTwinPolys(polySieve(2, n)).twinsByShift[0]).toBe(0);
    expect(polyText(digits(1 + 2 * 3, 3, 2).reduce((a, d, i) => a + d * 3 ** i, 0), 3, 2)).toBe('T² + 2T + 1');
  });

  it('has a singular series that is 0 for q = 2 and converges for odd q', () => {
    expect(singularSeries(2)).toBe(0);
    const p = singularSeriesPartials(3, 30);
    expect(p[29]).toBeCloseTo(singularSeries(3), 10);
    expect(singularSeries(3)).toBeCloseTo(0.3961042817, 8);
    // By hand: (3/4)³ from the degree-1 primes, (63/64)³ from degree 2, (675/676)⁸ from degree 3, …
    expect(singularSeriesPartials(3, 3)[2]).toBeCloseTo((3 / 4) ** 3 * (63 / 64) ** 3 * (675 / 676) ** 8, 12);
    expect(singularSeries(1009)).toBeGreaterThan(0.998);
  });

  it('matches the prediction ever better as q or n grows', () => {
    const ratio = (q: number, n: number) => countTwinPolys(polySieve(q, n)).average / twinPolynomialPrediction(q, n);
    expect(Math.abs(ratio(7, 7) - 1)).toBeLessThan(0.03);
    expect(Math.abs(ratio(3, 12) - 1)).toBeLessThan(0.15);
    expect(Math.abs(ratio(3, 12) - 1)).toBeLessThan(Math.abs(ratio(3, 8) - 1));
  });

  it('reproduces Sawin and Shusterman’s smallest fields', () => {
    // Their list: F_{3^15}, F_{5^11}, F_{7^9}, F_{11^8}; and for p > 685090, F_{p^3}.
    expect([3, 5, 7, 11].map(smallestExponent)).toEqual([15, 11, 9, 8]);
    expect(smallestExponent(685093)).toBe(3);
  });
});

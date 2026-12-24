import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/complexity/cnf';
import {
  determinantByElimination,
  eliminationOperations,
  eliminationStep,
  equal,
  expansionOperations,
  formatFrac,
  frac,
  isZero,
  permanentByRyser,
  ryserOperations,
  signedSums,
  toMatrix,
  type Matrix,
} from '@/lib/pnp/determinant-permanent';

const randomMatrix = (n: number, rng: () => number, max = 4): Matrix =>
  toMatrix(Array.from({ length: n }, () => Array.from({ length: n }, () => Math.floor(rng() * max))));
const plus = (a: ReturnType<typeof frac>, b: ReturnType<typeof frac>, sign: 1 | -1) =>
  frac(a.p * b.q + BigInt(sign) * b.p * a.q, a.q * b.q);

describe('determinant and permanent', () => {
  it('knows small cases', () => {
    const m = toMatrix([
      [1, 2],
      [3, 4],
    ]);
    expect(formatFrac(determinantByElimination(m).value)).toBe('−2');
    expect(formatFrac(permanentByRyser(m).value)).toBe('10');
    const ones = toMatrix(Array.from({ length: 5 }, () => [1, 1, 1, 1, 1]));
    expect(formatFrac(permanentByRyser(ones).value)).toBe('120');
    expect(isZero(determinantByElimination(ones).value)).toBe(true);
  });

  it('agrees with the full expansion: determinant = even − odd, permanent = even + odd', () => {
    const rng = mulberry32(7);
    for (let trial = 0; trial < 120; trial++) {
      const n = 2 + (trial % 4);
      const m = randomMatrix(n, rng);
      const { even, odd, terms } = signedSums(m);
      expect(terms).toBe([0, 0, 2, 6, 24, 120][n]);
      expect(equal(determinantByElimination(m).value, plus(even, odd, -1))).toBe(true);
      expect(equal(permanentByRyser(m).value, plus(even, odd, 1))).toBe(true);
    }
  });

  it('elimination steps keep the determinant and end with a triangle, where the two agree', () => {
    const rng = mulberry32(11);
    for (let trial = 0; trial < 120; trial++) {
      const n = 2 + (trial % 4);
      let m = randomMatrix(n, rng, 3);
      const det = determinantByElimination(m).value;
      let steps = 0;
      for (let step = eliminationStep(m); step; step = eliminationStep(m)) {
        m = step.matrix;
        expect(equal(determinantByElimination(m).value, det)).toBe(true);
        expect(++steps).toBeLessThanOrEqual((n * (n - 1)) / 2 + n);
      }
      for (let r = 1; r < n; r++) for (let c = 0; c < r; c++) expect(isZero(m[r][c])).toBe(true);
      expect(equal(permanentByRyser(m).value, det)).toBe(true);
    }
  });

  it('matches the operation formulas to the measured counts', () => {
    for (let n = 2; n <= 8; n++) {
      // A Vandermonde matrix on 1, 2, …, n has no zero pivots.
      const m: Matrix = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => frac(BigInt(r + 1) ** BigInt(c))));
      expect(determinantByElimination(m).operations).toBe(eliminationOperations(n));
      expect(permanentByRyser(m).operations).toBe(ryserOperations(n));
    }
    // n! products of n factors, added up: n!(n − 1) multiplications and n! − 1 additions.
    expect([2, 3, 4].map(expansionOperations)).toEqual([3, 17, 95]);
    expect(eliminationOperations(20)).toBeLessThan(6000);
    expect(ryserOperations(20)).toBeGreaterThan(4e7);
  });
});

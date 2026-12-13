import { describe, expect, it } from 'vitest';
import {
  MAX_MODULUS,
  checkDivisibility,
  continueDivisibilityCheck,
  evalPoly,
  evalPolyMod,
  excludedResidues,
  fixedDivisor,
  formatPoly,
  isSquarefree,
  mod,
  nonzeroSquareRootsOfZero,
  parsePoly,
  powerResidues,
  powerTable,
  representAsSquares,
  squareCasesUpToSign,
  startDivisibilityCheck,
  sumOfSquaresCases,
} from '@/lib/proofs/residues';

const big = (xs: number[]) => xs.map((x) => BigInt(x));
const poly = (text: string) => {
  const r = parsePoly(text);
  if (!('poly' in r)) throw new Error(r.error);
  return r.poly;
};

describe('powers modulo m', () => {
  it('gives the textbook square and cube residues', () => {
    expect(powerResidues(3, 2)).toEqual([0, 1]);
    expect(powerResidues(4, 2)).toEqual([0, 1]);
    expect(powerResidues(8, 2)).toEqual([0, 1, 4]);
    expect(powerResidues(7, 3)).toEqual([0, 1, 6]);
    expect(powerResidues(9, 3)).toEqual([0, 1, 8]);
    expect(powerResidues(16, 4)).toEqual([0, 1]);
    expect(excludedResidues(4, 2)).toEqual([2, 3]);
    expect(excludedResidues(5, 3)).toEqual([]);
  });

  it('agrees with direct computation on actual integers, negative ones included', () => {
    for (const m of [2, 5, 12, 40]) {
      const table = powerTable(m, 2);
      for (let n = -200; n <= 200; n++) expect(mod(n * n, m)).toBe(table[mod(n, m)]);
    }
  });

  it('needs only ⌊m/2⌋ + 1 cases for squares, since r and m − r square alike', () => {
    for (let m = 2; m <= 40; m++) {
      const reps = squareCasesUpToSign(m);
      const table = powerTable(m, 2);
      expect(new Set(reps.map((r) => table[r]))).toEqual(new Set(table));
    }
  });

  it('finds nonzero square roots of zero exactly when m has a square factor', () => {
    expect(nonzeroSquareRootsOfZero(4)).toEqual([2]);
    expect(nonzeroSquareRootsOfZero(12)).toEqual([6]);
    expect(nonzeroSquareRootsOfZero(30)).toEqual([]);
    for (let m = 2; m <= 200; m++) expect(nonzeroSquareRootsOfZero(m).length === 0).toBe(isSquarefree(m));
  });
});

describe('sums of squares by cases', () => {
  it('counts every one of the m^t cases', () => {
    for (const [m, t] of [
      [4, 2],
      [8, 3],
      [24, 4],
      [7, 1],
    ]) {
      const { counts, cases } = sumOfSquaresCases(m, t);
      expect(cases).toBe(m ** t);
      expect(counts.reduce((a, b) => a + b, 0)).toBe(m ** t);
    }
  });

  it('rules out 3 mod 4 for two squares and 7 mod 8 for three, and nothing for four', () => {
    expect(sumOfSquaresCases(4, 2).counts[3]).toBe(0);
    const three = sumOfSquaresCases(8, 3).counts;
    expect(three.map((c, i) => (c === 0 ? i : -1)).filter((i) => i >= 0)).toEqual([7]);
    for (let m = 2; m <= 24; m++) expect(sumOfSquaresCases(m, 4).counts.every((c) => c > 0)).toBe(true);
  });

  it('finds representations exactly as the classical theorems predict', () => {
    const legendreExcluded = (n: number) => {
      while (n % 4 === 0 && n > 0) n /= 4;
      return n % 8 === 7;
    };
    const twoSquares = (n: number) => {
      for (let p = 2; p * p <= n; p++) {
        let e = 0;
        while (n % p === 0) {
          n /= p;
          e++;
        }
        if (p % 4 === 3 && e % 2 === 1) return false;
      }
      return n % 4 !== 3;
    };
    for (let n = 1; n <= 600; n++) {
      const r3 = representAsSquares(n, 3);
      expect(r3 === null).toBe(legendreExcluded(n));
      if (r3) expect(r3.reduce((a, x) => a + x * x, 0)).toBe(n);
      expect(representAsSquares(n, 2) === null).toBe(!twoSquares(n));
      expect(representAsSquares(n, 4)).not.toBeNull();
    }
    expect(representAsSquares(2000, 4)).not.toBeNull();
    expect(representAsSquares(-1, 2)).toBeNull();
  });
});

describe('polynomial claims', () => {
  it('parses typed polynomials and rejects bad input with a message', () => {
    expect(poly('n^5 - n')).toEqual(big([0, -1, 0, 0, 0, 1]));
    expect(poly('3n² + 2n + 1')).toEqual(big([1, 2, 3]));
    expect(poly('n^2 − n + n')).toEqual(big([0, 0, 1]));
    expect(poly('-7')).toEqual(big([-7]));
    expect(poly('n - n')).toEqual(big([0]));
    for (const bad of ['', ' ', 'n(n+1)', '1/0', 'abc', '√2', '3.5', 'n^99', '1234567890123n', 'n +', '++n']) {
      expect('error' in parsePoly(bad)).toBe(true);
    }
  });

  it('formats polynomials with Unicode exponents', () => {
    expect(formatPoly(poly('n^5 - n'))).toBe('n⁵ − n');
    expect(formatPoly(poly('-2n^12 + 3'))).toBe('−2n¹² + 3');
    expect(formatPoly(big([0]))).toBe('0');
  });

  it('evaluates exactly and modulo d', () => {
    const f = poly('n^13 - n');
    for (let r = 0; r < 50; r++) expect(evalPolyMod(f, r, 97)).toBe(Number(((evalPoly(f, BigInt(r)) % BigInt(97)) + BigInt(97)) % BigInt(97)));
  });

  it('proves the classical divisibilities by checking every residue', () => {
    expect(checkDivisibility(poly('n^3 - n'), 6)).toMatchObject({ done: true, failure: null, checked: 6 });
    expect(checkDivisibility(poly('n^5 - n'), 30).failure).toBeNull();
    expect(checkDivisibility(poly('n^7 - n'), 42).failure).toBeNull();
    expect(checkDivisibility(poly('n^13 - n'), 2730).failure).toBeNull();
    expect(checkDivisibility(poly('n^4 + 6n^3 + 11n^2 + 6n'), 24).failure).toBeNull();
  });

  it('finds the first failing residue of a false claim', () => {
    expect(checkDivisibility(poly('n^2 + n + 1'), 3).failure).toBe(0);
    expect(checkDivisibility(poly('n^2 - 1'), 8).failure).toBe(0);
    expect(checkDivisibility(poly('n^7 - n'), 999983).failure).toBe(2);
  });

  it('gives the same answer in chunks as in one go, up to the largest modulus', () => {
    const f = poly('1000000n^2 + 1000000n');
    let s = startDivisibilityCheck(MAX_MODULUS);
    let rounds = 0;
    while (!s.done) {
      s = continueDivisibilityCheck(f, s, 250_000);
      rounds++;
    }
    expect(rounds).toBe(4);
    expect(s).toEqual(checkDivisibility(f, MAX_MODULUS));
    expect(s.failure).toBeNull();
  });

  it('computes the largest fixed divisor', () => {
    expect(fixedDivisor(poly('n^3 - n'))).toBe(BigInt(6));
    expect(fixedDivisor(poly('n^5 - n'))).toBe(BigInt(30));
    expect(fixedDivisor(poly('n^13 - n'))).toBe(BigInt(2730));
    expect(fixedDivisor(poly('n^4 + 6n^3 + 11n^2 + 6n'))).toBe(BigInt(24));
    expect(fixedDivisor(poly('n^2 + n + 1'))).toBe(BigInt(1));
    expect(fixedDivisor(big([0]))).toBe(BigInt(0));
  });
});

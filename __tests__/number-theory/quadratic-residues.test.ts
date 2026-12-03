import { describe, it, expect } from 'vitest';
import {
  legendreSymbol,
  jacobiSymbol,
  isQuadraticResidue,
  quadraticResidues,
  quadraticNonResidues,
  isGaussianPrime,
  gaussianNorm,
  sumOfTwoSquares,
  squareRootMod,
} from '@/lib/number-theory/quadratic-residues';
import { mod } from '@/lib/number-theory/modular';

describe('legendreSymbol', () => {
  it('returns 1 for quadratic residues', () => {
    expect(legendreSymbol(1, 7)).toBe(1);
    expect(legendreSymbol(2, 7)).toBe(1);
    expect(legendreSymbol(4, 7)).toBe(1);
  });

  it('returns -1 for non-residues', () => {
    expect(legendreSymbol(3, 7)).toBe(-1);
    expect(legendreSymbol(5, 7)).toBe(-1);
  });

  it('returns 0 when p divides a', () => {
    expect(legendreSymbol(0, 7)).toBe(0);
    expect(legendreSymbol(7, 7)).toBe(0);
    expect(legendreSymbol(14, 7)).toBe(0);
  });

  it('returns 0 for non-prime p', () => {
    expect(legendreSymbol(2, 4)).toBe(0);
  });
});

describe('jacobiSymbol', () => {
  it('agrees with Legendre for prime n', () => {
    expect(jacobiSymbol(2, 7)).toBe(legendreSymbol(2, 7));
    expect(jacobiSymbol(3, 7)).toBe(legendreSymbol(3, 7));
    expect(jacobiSymbol(5, 11)).toBe(legendreSymbol(5, 11));
  });

  it('computes for composite odd n', () => {
    // (2/15) = (2/3)(2/5) = (-1)(−1) = 1
    expect(jacobiSymbol(2, 15)).toBe(1);
  });

  it('returns 0 for even n', () => {
    expect(jacobiSymbol(3, 4)).toBe(0);
  });

  it('returns 0 for n <= 0', () => {
    expect(jacobiSymbol(3, 0)).toBe(0);
    expect(jacobiSymbol(3, -1)).toBe(0);
  });
});

describe('isQuadraticResidue', () => {
  it('identifies residues mod 7', () => {
    expect(isQuadraticResidue(1, 7)).toBe(true);
    expect(isQuadraticResidue(2, 7)).toBe(true);
    expect(isQuadraticResidue(4, 7)).toBe(true);
  });

  it('identifies non-residues mod 7', () => {
    expect(isQuadraticResidue(3, 7)).toBe(false);
    expect(isQuadraticResidue(5, 7)).toBe(false);
    expect(isQuadraticResidue(6, 7)).toBe(false);
  });
});

describe('quadraticResidues', () => {
  it('returns QR mod 7', () => {
    expect(quadraticResidues(7)).toEqual([1, 2, 4]);
  });

  it('returns QR mod 5', () => {
    expect(quadraticResidues(5)).toEqual([1, 4]);
  });

  it('returns QR mod 11', () => {
    expect(quadraticResidues(11)).toEqual([1, 3, 4, 5, 9]);
  });
});

describe('quadraticNonResidues', () => {
  it('returns NR mod 7', () => {
    expect(quadraticNonResidues(7)).toEqual([3, 5, 6]);
  });

  it('QR and NR partition {1, ..., p-1}', () => {
    const qr = quadraticResidues(11);
    const nr = quadraticNonResidues(11);
    expect(qr.length + nr.length).toBe(10);
    // No overlap
    expect(qr.filter(x => nr.includes(x))).toEqual([]);
  });
});

describe('isGaussianPrime', () => {
  it('3 is Gaussian prime (3 ≡ 3 mod 4)', () => {
    expect(isGaussianPrime({ re: 3, im: 0 })).toBe(true);
  });

  it('7 is Gaussian prime (7 ≡ 3 mod 4)', () => {
    expect(isGaussianPrime({ re: 7, im: 0 })).toBe(true);
  });

  it('5 is not Gaussian prime (5 = 1² + 2²)', () => {
    expect(isGaussianPrime({ re: 5, im: 0 })).toBe(false);
  });

  it('1+i is Gaussian prime (norm = 2 is prime)', () => {
    expect(isGaussianPrime({ re: 1, im: 1 })).toBe(true);
  });

  it('2+i is Gaussian prime (norm = 5 is prime)', () => {
    expect(isGaussianPrime({ re: 2, im: 1 })).toBe(true);
  });

  it('2+2i is not Gaussian prime (norm = 8 is not prime)', () => {
    expect(isGaussianPrime({ re: 2, im: 2 })).toBe(false);
  });
});

describe('gaussianNorm', () => {
  it('computes norm correctly', () => {
    expect(gaussianNorm({ re: 3, im: 4 })).toBe(25);
    expect(gaussianNorm({ re: 1, im: 1 })).toBe(2);
    expect(gaussianNorm({ re: 0, im: 0 })).toBe(0);
  });
});

describe('sumOfTwoSquares', () => {
  it('decomposes 5 = 2² + 1²', () => {
    const result = sumOfTwoSquares(5);
    expect(result).not.toBeNull();
    expect(result).toContainEqual([2, 1]);
  });

  it('decomposes 25 = 5² + 0² = 4² + 3²', () => {
    const result = sumOfTwoSquares(25);
    expect(result).not.toBeNull();
    expect(result!.length).toBe(2);
  });

  it('returns null for 3 (3 ≡ 3 mod 4, prime)', () => {
    expect(sumOfTwoSquares(3)).toBeNull();
  });

  it('returns [[0, 0]] for 0', () => {
    expect(sumOfTwoSquares(0)).toEqual([[0, 0]]);
  });

  it('returns null for negative', () => {
    expect(sumOfTwoSquares(-1)).toBeNull();
  });
});

describe('squareRootMod', () => {
  it('finds square root of 2 mod 7', () => {
    const r = squareRootMod(2, 7);
    expect(r).not.toBeNull();
    expect(mod(r! * r!, 7)).toBe(2);
  });

  it('finds square root of 4 mod 7', () => {
    const r = squareRootMod(4, 7);
    expect(r).not.toBeNull();
    expect(mod(r! * r!, 7)).toBe(4);
  });

  it('returns null for non-residues', () => {
    expect(squareRootMod(3, 7)).toBeNull();
    expect(squareRootMod(5, 7)).toBeNull();
  });

  it('handles p ≡ 3 (mod 4) case', () => {
    const r = squareRootMod(2, 7); // 7 ≡ 3 (mod 4)
    expect(r).not.toBeNull();
    expect(mod(r! * r!, 7)).toBe(2);
  });

  it('handles Tonelli-Shanks case (p ≡ 1 mod 4)', () => {
    const r = squareRootMod(2, 17); // 17 ≡ 1 (mod 4)
    expect(r).not.toBeNull();
    expect(mod(r! * r!, 17)).toBe(2);
  });
});
